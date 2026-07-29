import { CountrySyncAlreadyRunningError } from '../../../../shared/domain/errors';
import { CountrySyncExecutor } from '../ports/country-sync.executor';

export class SynchronizeCountriesUseCase {
  constructor(private readonly executor: CountrySyncExecutor) {}

  async execute() {
    const result = await this.executor.execute();
    if (!result) throw new CountrySyncAlreadyRunningError();
    return {
      ...result,
      finishedAt: result.finishedAt.toISOString(),
    };
  }
}
