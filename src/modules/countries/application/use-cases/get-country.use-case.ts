import { ResourceNotFoundError } from '../../../../shared/domain/errors';
import { CountryRepository } from '../ports/country.repository';

export class GetCountryUseCase {
  constructor(private readonly countries: CountryRepository) {}

  async execute(slug: string, locale: string) {
    const country = await this.countries.findBySlug(slug, locale);
    if (!country) throw new ResourceNotFoundError();
    return country;
  }
}
