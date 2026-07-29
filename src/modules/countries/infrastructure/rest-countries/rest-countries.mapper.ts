import type { CountrySnapshot } from '../../domain/country.types';
import type { RestCountry } from './rest-countries.schema';

export function mapRestCountry(country: RestCountry): CountrySnapshot {
  const portuguese = country.names.translations.por ??
    country.names.translations.pt ?? {
      common: country.names.common,
      official: country.names.official,
    };
  const areaKm2 = country.area?.kilometers;
  const population = country.population === undefined ? undefined : BigInt(country.population);

  return {
    alpha2: country.codes.alpha_2.toUpperCase(),
    alpha3: country.codes.alpha_3.toUpperCase(),
    numericCode: country.codes.ccn3,
    slug: createSlug(country.names.common),
    translations: [
      {
        locale: 'pt-BR',
        commonName: portuguese.common,
        officialName: portuguese.official,
      },
      {
        locale: 'en',
        commonName: country.names.common,
        officialName: country.names.official,
      },
    ],
    region: country.region,
    subregion: country.subregion,
    capital: country.capitals[0]
      ? {
          name: country.capitals[0].name,
          latitude: country.capitals[0].coordinates?.lat,
          longitude: country.capitals[0].coordinates?.lng,
        }
      : undefined,
    areaKm2,
    population,
    densityPerKm2: population !== undefined && areaKm2 ? Number(population) / areaKm2 : undefined,
    coordinates: country.coordinates
      ? { latitude: country.coordinates.lat, longitude: country.coordinates.lng }
      : undefined,
    flag: {
      emoji: country.flag.emoji,
      svgUrl: country.flag.svg,
      pngUrl:
        country.flag.png ??
        `https://flags.restcountries.com/v5/w320/${country.codes.alpha_2.toLowerCase()}.png`,
      description: country.flag.description,
    },
    aliases: country.names.alternates,
    borders: country.borders.map((code) => code.toUpperCase()),
    callingCodes: country.calling_codes.map(String).map((code) => `+${code.replace(/^\+/, '')}`),
    currencies: country.currencies,
    languages: country.languages.map((language) => ({
      code: language.iso_639_1 ?? language.iso_639_2,
      name: language.name,
    })),
    timezones: country.timezones,
    tlds: country.tlds,
  };
}

function createSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
