import { createHash } from 'node:crypto';
import { CountrySyncStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service';
import { CountrySourceGateway } from '../../application/ports/country-source.gateway';
import type { CountrySnapshot } from '../../domain/country.types';

const SYNC_LOCK_ID = 735_024_091;

export class CountrySyncWorker {
  constructor(
    private readonly prisma: PrismaService,
    private readonly source: CountrySourceGateway,
  ) {}

  async execute() {
    let locked = false;
    let runId: string | undefined;

    try {
      const lockResult = await this.prisma.$queryRaw<Array<{ locked: boolean }>>`
        SELECT pg_try_advisory_lock(${SYNC_LOCK_ID}) AS locked
      `;
      locked = lockResult[0]?.locked === true;
      if (!locked) return null;

      const run = await this.prisma.countrySyncRun.create({ data: {} });
      runId = run.id;

      const fetched = await this.source.fetchAll();
      const snapshots = fetched.countries;
      assertConsistentSnapshot(snapshots);

      const existingCountries = await this.prisma.country.findMany({
        where: { alpha2: { in: snapshots.map((country) => country.alpha2) } },
        select: { alpha2: true, externalData: { select: { dataHash: true } } },
      });
      const existingByCode = new Map(
        existingCountries.map((country) => [country.alpha2, country.externalData?.dataHash]),
      );
      const hashes = new Map(snapshots.map((country) => [country.alpha2, snapshotHash(country)]));
      const createdCount = snapshots.filter(
        (country) => !existingByCode.has(country.alpha2),
      ).length;
      const unchangedCount = snapshots.filter(
        (country) => existingByCode.get(country.alpha2) === hashes.get(country.alpha2),
      ).length;
      const updatedCount = snapshots.length - createdCount - unchangedCount;
      const synchronizedAt = new Date();

      await this.prisma.$transaction(
        async (transaction) => {
          for (const snapshot of snapshots) {
            const country = await transaction.country.upsert({
              where: { alpha2: snapshot.alpha2 },
              create: {
                alpha2: snapshot.alpha2,
                alpha3: snapshot.alpha3,
                numericCode: snapshot.numericCode,
                slug: snapshot.slug,
              },
              update: {
                alpha3: snapshot.alpha3,
                numericCode: snapshot.numericCode,
                slug: snapshot.slug,
              },
            });

            const dataHash = hashes.get(snapshot.alpha2)!;
            const unchanged = existingByCode.get(snapshot.alpha2) === dataHash;
            await transaction.countryExternalData.upsert({
              where: { countryId: country.id },
              create: externalData(snapshot, country.id, synchronizedAt, dataHash),
              update: unchanged
                ? { lastSuccessfulSync: synchronizedAt }
                : externalData(snapshot, country.id, synchronizedAt, dataHash),
            });

            for (const translation of snapshot.translations) {
              await transaction.countryTranslation.upsert({
                where: {
                  countryId_locale: { countryId: country.id, locale: translation.locale },
                },
                create: { countryId: country.id, ...translation },
                update: {
                  commonName: translation.commonName,
                  officialName: translation.officialName,
                },
              });
            }
          }
        },
        { maxWait: 10_000, timeout: 120_000 },
      );

      return await this.prisma.countrySyncRun.update({
        where: { id: runId },
        data: {
          status: CountrySyncStatus.SUCCEEDED,
          finishedAt: new Date(),
          attemptCount: fetched.attemptCount,
          fetchedCount: fetched.countries.length,
          createdCount,
          updatedCount,
          unchangedCount,
        },
      });
    } catch (error) {
      if (runId) {
        await this.prisma.countrySyncRun.update({
          where: { id: runId },
          data: {
            status: CountrySyncStatus.FAILED,
            finishedAt: new Date(),
            attemptCount: this.source.requestAttempts,
            errorSummary: safeErrorMessage(error),
          },
        });
      }
      throw error;
    } finally {
      if (locked) {
        await this.prisma.$queryRaw`SELECT pg_advisory_unlock(${SYNC_LOCK_ID})`;
      }
    }
  }
}

function externalData(
  snapshot: CountrySnapshot,
  countryId: string,
  synchronizedAt: Date,
  dataHash: string,
) {
  return {
    countryId,
    dataHash,
    region: snapshot.region,
    subregion: snapshot.subregion,
    capitalName: snapshot.capital?.name,
    capitalLatitude: snapshot.capital?.latitude,
    capitalLongitude: snapshot.capital?.longitude,
    areaKm2: snapshot.areaKm2,
    population: snapshot.population,
    densityPerKm2: snapshot.densityPerKm2,
    latitude: snapshot.coordinates?.latitude,
    longitude: snapshot.coordinates?.longitude,
    flagEmoji: snapshot.flag.emoji,
    flagSvgUrl: snapshot.flag.svgUrl,
    flagPngUrl: snapshot.flag.pngUrl,
    flagDescription: snapshot.flag.description,
    aliases: snapshot.aliases,
    borders: snapshot.borders,
    callingCodes: snapshot.callingCodes,
    currencies: snapshot.currencies,
    languages: snapshot.languages,
    timezones: snapshot.timezones,
    tlds: snapshot.tlds,
    lastSuccessfulSync: synchronizedAt,
  } satisfies Prisma.CountryExternalDataUncheckedCreateInput;
}

function snapshotHash(snapshot: CountrySnapshot) {
  return createHash('sha256')
    .update(
      JSON.stringify(snapshot, (_key, value: unknown) =>
        typeof value === 'bigint' ? value.toString() : value,
      ),
    )
    .digest('hex');
}

export function assertConsistentSnapshot(countries: CountrySnapshot[]) {
  if (countries.length < 200) throw new Error('REST Countries returned an incomplete snapshot');

  const alpha2 = new Set<string>();
  const alpha3 = new Set<string>();
  const slugs = new Set<string>();
  for (const country of countries) {
    if (country.alpha2.length !== 2 || country.alpha3.length !== 3) {
      throw new Error('REST Countries returned an invalid ISO code');
    }
    if (alpha2.has(country.alpha2) || alpha3.has(country.alpha3) || slugs.has(country.slug)) {
      throw new Error('REST Countries returned duplicate country identifiers');
    }
    alpha2.add(country.alpha2);
    alpha3.add(country.alpha3);
    slugs.add(country.slug);
  }

  for (const country of countries) {
    if (country.borders.some((border) => !alpha3.has(border))) {
      throw new Error(`REST Countries returned an unknown border for ${country.alpha3}`);
    }
  }
}

function safeErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : 'Unknown synchronization error';
  return message.replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]').slice(0, 1000);
}
