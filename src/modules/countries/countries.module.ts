import { Module } from '@nestjs/common';
import { CountryRepository } from './application/ports/country.repository';
import { CountrySyncExecutor } from './application/ports/country-sync.executor';
import { GetCountryUseCase } from './application/use-cases/get-country.use-case';
import { ListCountriesUseCase } from './application/use-cases/list-countries.use-case';
import { UpsertEditorialSectionUseCase } from './application/use-cases/upsert-editorial-section.use-case';
import { SynchronizeCountriesUseCase } from './application/use-cases/synchronize-countries.use-case';
import { PrismaCountryRepository } from './infrastructure/prisma-country.repository';
import { CountrySyncScheduler } from './infrastructure/sync/country-sync.scheduler';
import { NestCountrySyncExecutor } from './infrastructure/sync/nest-country-sync.executor';
import { AdminCountryEditorialController } from './presentation/admin-country-editorial.controller';
import { CountriesController } from './presentation/countries.controller';

@Module({
  controllers: [CountriesController, AdminCountryEditorialController],
  providers: [
    PrismaCountryRepository,
    NestCountrySyncExecutor,
    CountrySyncScheduler,
    { provide: CountryRepository, useExisting: PrismaCountryRepository },
    { provide: CountrySyncExecutor, useExisting: NestCountrySyncExecutor },
    {
      provide: ListCountriesUseCase,
      inject: [CountryRepository],
      useFactory: (countries: CountryRepository) => new ListCountriesUseCase(countries),
    },
    {
      provide: GetCountryUseCase,
      inject: [CountryRepository],
      useFactory: (countries: CountryRepository) => new GetCountryUseCase(countries),
    },
    {
      provide: UpsertEditorialSectionUseCase,
      inject: [CountryRepository],
      useFactory: (countries: CountryRepository) => new UpsertEditorialSectionUseCase(countries),
    },
    {
      provide: SynchronizeCountriesUseCase,
      inject: [CountrySyncExecutor],
      useFactory: (executor: CountrySyncExecutor) => new SynchronizeCountriesUseCase(executor),
    },
  ],
})
export class CountriesModule {}
