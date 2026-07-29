import type { CountrySnapshot } from '../../domain/country.types';

export interface CountrySourceResult {
  countries: CountrySnapshot[];
  attemptCount: number;
}

export abstract class CountrySourceGateway {
  abstract fetchAll(): Promise<CountrySourceResult>;
  abstract readonly requestAttempts: number;
}
