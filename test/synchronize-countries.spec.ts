import { CountrySyncAlreadyRunningError } from '../src/shared/domain/errors';
import { CountrySyncExecutor } from '../src/modules/countries/application/ports/country-sync.executor';
import { SynchronizeCountriesUseCase } from '../src/modules/countries/application/use-cases/synchronize-countries.use-case';

class FakeCountrySyncExecutor extends CountrySyncExecutor {
  constructor(private readonly result: Awaited<ReturnType<CountrySyncExecutor['execute']>>) {
    super();
  }

  execute() {
    return Promise.resolve(this.result);
  }
}

describe('SynchronizeCountriesUseCase', () => {
  it('retorna o resumo da sincronização manual', async () => {
    const useCase = new SynchronizeCountriesUseCase(
      new FakeCountrySyncExecutor({
        runId: 'run-1',
        fetchedCount: 254,
        createdCount: 254,
        updatedCount: 0,
        unchangedCount: 0,
        attemptCount: 3,
        finishedAt: new Date('2026-07-28T06:00:00.000Z'),
      }),
    );

    await expect(useCase.execute()).resolves.toMatchObject({
      runId: 'run-1',
      fetchedCount: 254,
      finishedAt: '2026-07-28T06:00:00.000Z',
    });
  });

  it('rejeita uma execução concorrente', async () => {
    const useCase = new SynchronizeCountriesUseCase(new FakeCountrySyncExecutor(null));

    await expect(useCase.execute()).rejects.toBeInstanceOf(CountrySyncAlreadyRunningError);
  });
});
