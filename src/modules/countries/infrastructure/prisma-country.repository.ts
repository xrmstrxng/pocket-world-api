import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ResourceNotFoundError } from '../../../shared/domain/errors';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import {
  CountryRepository,
  type UpsertEditorialSectionInput,
} from '../application/ports/country.repository';

@Injectable()
export class PrismaCountryRepository extends CountryRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(locale: string) {
    const countries = await this.prisma.country.findMany({
      where: { externalData: { isNot: null } },
      include: {
        externalData: true,
        translations: { where: { locale } },
      },
      orderBy: { alpha2: 'asc' },
    });

    return countries.map((country) => ({
      id: country.id,
      slug: country.slug,
      alpha2: country.alpha2,
      alpha3: country.alpha3,
      name: country.translations[0]?.commonName ?? country.alpha3,
      officialName: country.translations[0]?.officialName ?? country.alpha3,
      region: country.externalData?.region,
      subregion: country.externalData?.subregion,
      capital: country.externalData?.capitalName,
      population: numberFromBigInt(country.externalData?.population),
      flag: {
        emoji: country.externalData?.flagEmoji,
        svgUrl: country.externalData?.flagSvgUrl,
        pngUrl: country.externalData?.flagPngUrl,
      },
      lastSuccessfulSync: country.externalData?.lastSuccessfulSync.toISOString(),
    }));
  }

  async findBySlug(slug: string, locale: string) {
    const country = await this.prisma.country.findUnique({
      where: { slug },
      include: {
        externalData: true,
        translations: { where: { locale } },
        sections: {
          where: { locale },
          include: { sources: { orderBy: { createdAt: 'asc' } } },
          orderBy: { position: 'asc' },
        },
      },
    });
    if (!country?.externalData) return null;

    return {
      id: country.id,
      slug: country.slug,
      codes: {
        alpha2: country.alpha2,
        alpha3: country.alpha3,
        numeric: country.numericCode,
      },
      names: {
        common: country.translations[0]?.commonName ?? country.alpha3,
        official: country.translations[0]?.officialName ?? country.alpha3,
      },
      flag: {
        emoji: country.externalData.flagEmoji,
        svgUrl: country.externalData.flagSvgUrl,
        pngUrl: country.externalData.flagPngUrl,
        description: country.externalData.flagDescription,
      },
      capital: country.externalData.capitalName
        ? {
            name: country.externalData.capitalName,
            latitude: country.externalData.capitalLatitude,
            longitude: country.externalData.capitalLongitude,
          }
        : null,
      region: country.externalData.region,
      subregion: country.externalData.subregion,
      areaKm2: country.externalData.areaKm2,
      population: numberFromBigInt(country.externalData.population),
      densityPerKm2: country.externalData.densityPerKm2,
      coordinates:
        country.externalData.latitude !== null && country.externalData.longitude !== null
          ? {
              latitude: country.externalData.latitude,
              longitude: country.externalData.longitude,
            }
          : null,
      aliases: country.externalData.aliases,
      borders: country.externalData.borders,
      callingCodes: country.externalData.callingCodes,
      currencies: country.externalData.currencies,
      languages: country.externalData.languages,
      timezones: country.externalData.timezones,
      tlds: country.externalData.tlds,
      lastSuccessfulSync: country.externalData.lastSuccessfulSync.toISOString(),
      editorial: country.sections.map((section) => ({
        id: section.id,
        type: section.type,
        title: section.title,
        summary: section.summary,
        paragraphs: section.paragraphs,
        structuredContent: section.structuredContent,
        position: section.position,
        sources: section.sources.map((source) => ({
          id: source.id,
          label: source.label,
          publisher: source.publisher,
          url: source.url,
          accessedAt: source.accessedAt.toISOString().slice(0, 10),
        })),
        createdAt: section.createdAt.toISOString(),
        updatedAt: section.updatedAt.toISOString(),
      })),
    };
  }

  async upsertEditorialSection(input: UpsertEditorialSectionInput) {
    const country = await this.prisma.country.findUnique({
      where: { alpha2: input.alpha2.toUpperCase() },
      select: { id: true },
    });
    if (!country) throw new ResourceNotFoundError();

    return this.prisma.$transaction(async (transaction) => {
      const section = await transaction.countryEditorialSection.upsert({
        where: {
          countryId_locale_type: {
            countryId: country.id,
            locale: input.locale,
            type: input.type,
          },
        },
        create: {
          countryId: country.id,
          locale: input.locale,
          type: input.type,
          title: input.title,
          summary: input.summary,
          paragraphs: input.paragraphs,
          structuredContent: input.structuredContent as Prisma.InputJsonValue | undefined,
          position: input.position,
        },
        update: {
          title: input.title,
          summary: input.summary,
          paragraphs: input.paragraphs,
          structuredContent: input.structuredContent as Prisma.InputJsonValue | undefined,
          position: input.position,
        },
      });

      await transaction.countryEditorialSource.deleteMany({ where: { sectionId: section.id } });
      if (input.sources.length) {
        await transaction.countryEditorialSource.createMany({
          data: input.sources.map((source) => ({ sectionId: section.id, ...source })),
        });
      }

      return transaction.countryEditorialSection.findUniqueOrThrow({
        where: { id: section.id },
        include: { sources: true },
      });
    });
  }
}

function numberFromBigInt(value: bigint | null | undefined) {
  return value === null || value === undefined ? undefined : Number(value);
}
