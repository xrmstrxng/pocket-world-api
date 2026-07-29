import { CountryRepository } from '../ports/country.repository';

export class ListCountriesUseCase {
  constructor(private readonly countries: CountryRepository) {}

  execute(locale: string) {
    return this.countries.list(locale);
  }
}
