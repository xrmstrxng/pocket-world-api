CREATE TYPE "EditorialSectionType" AS ENUM (
    'INTRODUCTION',
    'TERRITORY',
    'GEOGRAPHY',
    'HISTORY',
    'CULTURE',
    'CUSTOMS',
    'CUISINE',
    'RELIGION',
    'FLAG',
    'SPORTS',
    'CURIOSITIES'
);

CREATE TYPE "CountrySyncStatus" AS ENUM ('RUNNING', 'SUCCEEDED', 'FAILED');

CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "alpha2" CHAR(2) NOT NULL,
    "alpha3" CHAR(3) NOT NULL,
    "numericCode" CHAR(3),
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "country_external_data" (
    "countryId" TEXT NOT NULL,
    "dataHash" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "subregion" TEXT,
    "capitalName" TEXT,
    "capitalLatitude" DOUBLE PRECISION,
    "capitalLongitude" DOUBLE PRECISION,
    "areaKm2" DOUBLE PRECISION,
    "population" BIGINT,
    "densityPerKm2" DOUBLE PRECISION,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "flagEmoji" TEXT,
    "flagSvgUrl" TEXT,
    "flagPngUrl" TEXT,
    "flagDescription" TEXT,
    "aliases" JSONB NOT NULL,
    "borders" JSONB NOT NULL,
    "callingCodes" JSONB NOT NULL,
    "currencies" JSONB NOT NULL,
    "languages" JSONB NOT NULL,
    "timezones" JSONB NOT NULL,
    "tlds" JSONB NOT NULL,
    "rawData" JSONB,
    "sourceUpdatedAt" TIMESTAMP(3),
    "lastSuccessfulSync" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "country_external_data_pkey" PRIMARY KEY ("countryId")
);

CREATE TABLE "country_translations" (
    "id" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "commonName" TEXT NOT NULL,
    "officialName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "country_translations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "country_editorial_sections" (
    "id" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "type" "EditorialSectionType" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "paragraphs" JSONB NOT NULL,
    "structuredContent" JSONB,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "country_editorial_sections_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "country_editorial_sources" (
    "id" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "accessedAt" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "country_editorial_sources_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "country_sync_runs" (
    "id" TEXT NOT NULL,
    "status" "CountrySyncStatus" NOT NULL DEFAULT 'RUNNING',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "fetchedCount" INTEGER NOT NULL DEFAULT 0,
    "createdCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "unchangedCount" INTEGER NOT NULL DEFAULT 0,
    "rejectedCount" INTEGER NOT NULL DEFAULT 0,
    "errorSummary" TEXT,
    CONSTRAINT "country_sync_runs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "countries_alpha2_key" ON "countries"("alpha2");
CREATE UNIQUE INDEX "countries_alpha3_key" ON "countries"("alpha3");
CREATE UNIQUE INDEX "countries_numericCode_key" ON "countries"("numericCode");
CREATE UNIQUE INDEX "countries_slug_key" ON "countries"("slug");
CREATE INDEX "country_external_data_region_idx" ON "country_external_data"("region");
CREATE INDEX "country_external_data_subregion_idx" ON "country_external_data"("subregion");
CREATE UNIQUE INDEX "country_translations_countryId_locale_key" ON "country_translations"("countryId", "locale");
CREATE INDEX "country_translations_locale_commonName_idx" ON "country_translations"("locale", "commonName");
CREATE UNIQUE INDEX "country_editorial_sections_countryId_locale_type_key" ON "country_editorial_sections"("countryId", "locale", "type");
CREATE INDEX "country_editorial_sections_countryId_locale_position_idx" ON "country_editorial_sections"("countryId", "locale", "position");
CREATE INDEX "country_editorial_sources_sectionId_idx" ON "country_editorial_sources"("sectionId");
CREATE INDEX "country_sync_runs_startedAt_idx" ON "country_sync_runs"("startedAt");
CREATE INDEX "country_sync_runs_status_idx" ON "country_sync_runs"("status");

ALTER TABLE "country_external_data" ADD CONSTRAINT "country_external_data_countryId_fkey"
FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "country_translations" ADD CONSTRAINT "country_translations_countryId_fkey"
FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "country_editorial_sections" ADD CONSTRAINT "country_editorial_sections_countryId_fkey"
FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "country_editorial_sources" ADD CONSTRAINT "country_editorial_sources_sectionId_fkey"
FOREIGN KEY ("sectionId") REFERENCES "country_editorial_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
