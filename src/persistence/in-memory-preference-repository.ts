import type { UserPreferences } from '../domain/preferences.js';
import type { PreferenceRepository } from './preference-repository.js';

export class InMemoryPreferenceRepository implements PreferenceRepository {
  readonly #preferences = new Map<string, UserPreferences>();

  constructor(seed: readonly UserPreferences[] = []) {
    for (const preferences of seed) {
      this.#preferences.set(preferences.userId, structuredClone(preferences));
    }
  }

  findByUserId(userId: string): UserPreferences | undefined {
    const preferences = this.#preferences.get(userId);
    return preferences === undefined ? undefined : structuredClone(preferences);
  }

  upsert(preferences: UserPreferences): UserPreferences {
    const stored = structuredClone(preferences);
    this.#preferences.set(stored.userId, stored);
    return structuredClone(stored);
  }

  close(): void {}
}
