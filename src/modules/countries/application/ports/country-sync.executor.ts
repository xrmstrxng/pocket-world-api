export interface CountrySyncResult {
  runId: string;
  fetchedCount: number;
  createdCount: number;
  updatedCount: number;
  unchangedCount: number;
  attemptCount: number;
  finishedAt: Date;
}

export abstract class CountrySyncExecutor {
  abstract execute(): Promise<CountrySyncResult | null>;
}
