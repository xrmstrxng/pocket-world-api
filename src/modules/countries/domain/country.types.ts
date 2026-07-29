export interface CountryTranslationData {
  locale: 'pt-BR' | 'en';
  commonName: string;
  officialName: string;
}

export enum CountryLocale {
  PT_BR = 'pt-BR',
  EN = 'en',
}

export interface CountrySnapshot {
  alpha2: string;
  alpha3: string;
  numericCode?: string;
  slug: string;
  translations: CountryTranslationData[];
  region: string;
  subregion?: string;
  capital?: { name: string; latitude?: number; longitude?: number };
  areaKm2?: number;
  population?: bigint;
  densityPerKm2?: number;
  coordinates?: { latitude: number; longitude: number };
  flag: { emoji?: string; svgUrl?: string; pngUrl?: string; description?: string };
  aliases: string[];
  borders: string[];
  callingCodes: string[];
  currencies: Array<{ code: string; name: string; symbol?: string }>;
  languages: Array<{ code?: string; name: string }>;
  timezones: string[];
  tlds: string[];
}
