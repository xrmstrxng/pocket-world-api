import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service';
import { CountrySyncExecutor } from '../../application/ports/country-sync.executor';
import { RestCountriesGateway } from '../rest-countries/rest-countries.gateway';
import { CountrySyncWorker } from './country-sync.worker';

@Injectable()
export class NestCountrySyncExecutor extends CountrySyncExecutor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async execute() {
    const source = new RestCountriesGateway(
      this.config.get<string>(
        'REST_COUNTRIES_API_URL',
        'https://api.restcountries.com/countries/v5',
      ),
      this.config.get<string>('REST_COUNTRIES_API_KEY', ''),
      this.config.get<number>('REST_COUNTRIES_REQUEST_TIMEOUT_MS', 15_000),
    );
    const run = await new CountrySyncWorker(this.prisma, source).execute();
    if (!run?.finishedAt) return null;

    return {
      runId: run.id,
      fetchedCount: run.fetchedCount,
      createdCount: run.createdCount,
      updatedCount: run.updatedCount,
      unchangedCount: run.unchangedCount,
      attemptCount: run.attemptCount,
      finishedAt: run.finishedAt,
    };
  }
}
