import type { UserPreferences } from '../domain/preferences.js';

export interface PreferenceRepository {
  findByUserId(userId: string): UserPreferences | undefined;
  upsert(preferences: UserPreferences): UserPreferences;
  close(): void;
}
