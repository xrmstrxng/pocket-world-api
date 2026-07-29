import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { CountrySyncAlreadyRunningError } from '../../../../shared/domain/errors';
import { SynchronizeCountriesUseCase } from '../../application/use-cases/synchronize-countries.use-case';

export const COUNTRY_SYNC_CRON = '0 0 3 * * *';
export const COUNTRY_SYNC_TIME_ZONE = 'America/Sao_Paulo';

@Injectable()
export class CountrySyncScheduler {
  private readonly logger = new Logger(CountrySyncScheduler.name);

  constructor(private readonly synchronizeCountries: SynchronizeCountriesUseCase) {}

  @Cron(COUNTRY_SYNC_CRON, {
    name: 'daily-country-sync',
    timeZone: COUNTRY_SYNC_TIME_ZONE,
    waitForCompletion: true,
  })
  async synchronizeDaily() {
    try {
      const run = await this.synchronizeCountries.execute();
      this.logger.log(
        `countries.sync.succeeded runId=${run.runId} fetched=${run.fetchedCount} created=${run.createdCount} updated=${run.updatedCount} unchanged=${run.unchangedCount}`,
      );
    } catch (error) {
      if (error instanceof CountrySyncAlreadyRunningError) {
        this.logger.log('countries.sync.skipped.concurrent');
        return;
      }
      this.logger.error('countries.sync.failed');
    }
  }
}
