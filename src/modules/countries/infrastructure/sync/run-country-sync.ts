import { ConfigService } from '@nestjs/config';
import { loadEnvFile } from 'node:process';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service';
import { RestCountriesGateway } from '../rest-countries/rest-countries.gateway';
import { CountrySyncWorker } from './country-sync.worker';

async function main() {
  try {
    loadEnvFile('.env');
  } catch {
    // Production and CI may provide variables without an .env file.
  }
  const config = new ConfigService();
  const prisma = new PrismaService();

  try {
    await prisma.$connect();
    const source = new RestCountriesGateway(
      config.get<string>('REST_COUNTRIES_API_URL', 'https://api.restcountries.com/countries/v5'),
      config.get<string>('REST_COUNTRIES_API_KEY', ''),
      config.get<number>('REST_COUNTRIES_REQUEST_TIMEOUT_MS', 15_000),
    );
    const run = await new CountrySyncWorker(prisma, source).execute();
    if (!run) {
      process.stdout.write(`${JSON.stringify({ event: 'countries.sync.skipped.concurrent' })}\n`);
      return;
    }
    process.stdout.write(
      `${JSON.stringify({
        event: 'countries.sync.succeeded',
        runId: run.id,
        fetchedCount: run.fetchedCount,
        createdCount: run.createdCount,
        updatedCount: run.updatedCount,
      })}\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${JSON.stringify({
      event: 'countries.sync.failed',
      message: error instanceof Error ? error.message : 'Unknown synchronization error',
    })}\n`,
  );
  process.exitCode = 1;
});
