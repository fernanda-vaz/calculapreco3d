import { z } from 'zod';
import { migrateSavedState, savedStateSchema, STORAGE_VERSION, type SavedState } from './schema';

const backupEnvelope = z.object({
  version: z.number().int(),
  state: z.unknown(),
});

export function exportBackup({ params, channels, pieces }: SavedState): string {
  return JSON.stringify({ version: STORAGE_VERSION, state: { params, channels, pieces } }, null, 2);
}

export function importBackup(text: string): SavedState {
  const { state, version } = backupEnvelope.parse(JSON.parse(text));
  return version === STORAGE_VERSION ? savedStateSchema.parse(state) : migrateSavedState(state, version);
}
