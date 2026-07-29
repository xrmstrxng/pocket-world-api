import type { UpsertEditorialSectionInput } from '../ports/country.repository';
import { CountryRepository } from '../ports/country.repository';

export class UpsertEditorialSectionUseCase {
  constructor(private readonly countries: CountryRepository) {}

  execute(input: UpsertEditorialSectionInput) {
    return this.countries.upsertEditorialSection(input);
  }
}
