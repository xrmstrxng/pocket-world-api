import type { CountrySnapshot } from '../src/modules/countries/domain/country.types';
import { RestCountriesGateway } from '../src/modules/countries/infrastructure/rest-countries/rest-countries.gateway';
import { mapRestCountry } from '../src/modules/countries/infrastructure/rest-countries/rest-countries.mapper';
import type { RestCountry } from '../src/modules/countries/infrastructure/rest-countries/rest-countries.schema';
import { assertConsistentSnapshot } from '../src/modules/countries/infrastructure/sync/country-sync.worker';

const afghanistan: RestCountry = {
  names: {
    common: 'Afghanistan',
    official: 'Islamic Republic of Afghanistan',
    alternates: ['AF'],
    translations: {
      por: {
        common: 'Afeganistão',
        official: 'República Islâmica do Afeganistão',
      },
    },
  },
  codes: { alpha_2: 'AF', alpha_3: 'AFG', ccn3: '004' },
  flag: { emoji: '🇦🇫', svg: 'https://example.com/af.svg' },
  capitals: [{ name: 'Kabul', coordinates: { lat: 34.52, lng: 69.18 } }],
  region: 'Asia',
  subregion: 'Southern Asia',
  area: { kilometers: 652230 },
  population: 43844000,
  borders: ['IRN', 'PAK'],
  calling_codes: ['93'],
  currencies: [{ code: 'AFN', name: 'Afghan afghani', symbol: '؋' }],
  languages: [
    { iso_639_1: 'fa', iso_639_2: 'fas', name: 'Dari' },
    { iso_639_1: 'ps', iso_639_2: 'pus', name: 'Pashto' },
  ],
  timezones: ['UTC+04:30'],
  tlds: ['.af'],
  coordinates: { lat: 33, lng: 65 },
};

describe('countries integration mapping', () => {
  it('mapeia o Afeganistão para o modelo interno localizado', () => {
    const country = mapRestCountry(afghanistan);

    expect(country.slug).toBe('afghanistan');
    expect(country.translations[0]?.commonName).toBe('Afeganistão');
    expect(country.callingCodes).toEqual(['+93']);
    expect(country.languages).toHaveLength(2);
  });

  it('repete uma falha transitória e preserva o número de tentativas', async () => {
    const page = {
      data: {
        objects: [afghanistan],
        meta: { total: 1, count: 1, limit: 100, offset: 0, more: false },
      },
    };
    const fetcher = jest
      .fn<Promise<Response>, Parameters<typeof fetch>>()
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(page), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    const gateway = new RestCountriesGateway(
      'https://api.restcountries.com/countries/v5',
      'test-key',
      1_000,
      fetcher,
    );

    const result = await gateway.fetchAll();

    expect(result.attemptCount).toBe(2);
    expect(result.countries).toHaveLength(1);
    expect(result.countries[0]?.alpha2).toBe('AF');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('rejeita snapshot parcial antes de persistir', () => {
    expect(() => assertConsistentSnapshot([mapRestCountry(afghanistan)])).toThrow(
      'incomplete snapshot',
    );
  });

  it('aceita um conjunto completo e consistente', () => {
    expect(() => assertConsistentSnapshot(completeSnapshot())).not.toThrow();
  });
});

function completeSnapshot(): CountrySnapshot[] {
  return Array.from({ length: 200 }, (_, index) => {
    const first = String.fromCharCode(65 + Math.floor(index / 26));
    const second = String.fromCharCode(65 + (index % 26));
    const alpha2 = `${first}${second}`;
    return {
      alpha2,
      alpha3: `X${alpha2}`,
      slug: `country-${index}`,
      translations: [
        { locale: 'pt-BR', commonName: `País ${index}`, officialName: `País ${index}` },
        { locale: 'en', commonName: `Country ${index}`, officialName: `Country ${index}` },
      ],
      region: 'Test',
      flag: {},
      aliases: [],
      borders: [],
      callingCodes: [],
      currencies: [],
      languages: [],
      timezones: [],
      tlds: [],
    };
  });
}
