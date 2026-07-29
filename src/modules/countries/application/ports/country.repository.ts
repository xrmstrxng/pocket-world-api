import type { EditorialSectionType } from '@prisma/client';

export interface UpsertEditorialSectionInput {
  alpha2: string;
  locale: string;
  type: EditorialSectionType;
  title: string;
  summary?: string;
  paragraphs: string[];
  structuredContent?: Record<string, unknown>;
  position: number;
  sources: Array<{
    label: string;
    publisher: string;
    url: string;
    accessedAt: Date;
  }>;
}

export abstract class CountryRepository {
  abstract list(locale: string): Promise<object[]>;
  abstract findBySlug(slug: string, locale: string): Promise<object | null>;
  abstract upsertEditorialSection(input: UpsertEditorialSectionInput): Promise<object>;
}
