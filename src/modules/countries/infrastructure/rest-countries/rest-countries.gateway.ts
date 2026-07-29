import { CountrySourceGateway } from '../../application/ports/country-source.gateway';
import { mapRestCountry } from './rest-countries.mapper';
import { restCountriesPageSchema, type RestCountry } from './rest-countries.schema';

const RESPONSE_FIELDS = [
  'names.common',
  'names.official',
  'names.alternates',
  'names.translations',
  'codes.alpha_2',
  'codes.alpha_3',
  'codes.ccn3',
  'flag',
  'capitals',
  'region',
  'subregion',
  'area.kilometers',
  'population',
  'borders',
  'calling_codes',
  'currencies',
  'languages',
  'timezones',
  'tlds',
  'coordinates',
].join(',');

export type FetchLike = typeof fetch;

export class RestCountriesGateway extends CountrySourceGateway {
  private attempts = 0;

  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly timeoutMs = 15_000,
    private readonly fetcher: FetchLike = fetch,
  ) {
    super();
  }

  async fetchAll() {
    if (!this.apiKey) throw new Error('REST_COUNTRIES_API_KEY is required');
    this.attempts = 0;
    const countries: RestCountry[] = [];
    let offset = 0;
    let more = true;
    let attemptCount = 0;

    while (more) {
      const url = new URL(this.baseUrl);
      url.searchParams.set('limit', '100');
      url.searchParams.set('offset', String(offset));
      url.searchParams.set('response_fields', RESPONSE_FIELDS);

      const page = await this.withRetry(async () => {
        attemptCount += 1;
        this.attempts += 1;
        const response = await this.fetcher(url, {
          headers: { Authorization: `Bearer ${this.apiKey}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error(`REST Countries returned HTTP ${response.status}`);
        return restCountriesPageSchema.parse(payload);
      });

      countries.push(...page.data.objects);
      more = page.data.meta.more;
      if (more && page.data.meta.count === 0) throw new Error('REST Countries pagination stalled');
      offset += page.data.meta.count;
    }

    return { countries: countries.map(mapRestCountry), attemptCount };
  }

  get requestAttempts() {
    return this.attempts;
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        if (attempt < 3) await delay(250 * 2 ** (attempt - 1));
      }
    }
    throw lastError;
  }
}

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}
