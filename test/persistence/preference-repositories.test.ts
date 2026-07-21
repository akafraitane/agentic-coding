import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { UserPreferences } from '../../src/domain/preferences.js';
import { InMemoryPreferenceRepository } from '../../src/persistence/in-memory-preference-repository.js';
import type { PreferenceRepository } from '../../src/persistence/preference-repository.js';
import { SqlitePreferenceRepository } from '../../src/persistence/sqlite-preference-repository.js';

const initialPreferences: UserPreferences = {
  userId: 'user-123',
  theme: 'dark',
  language: 'en',
  notifications: true,
  updatedAt: '2026-07-21T12:00:00.000Z',
};

describe.each([
  ['in-memory', () => new InMemoryPreferenceRepository()],
  ['SQLite', () => new SqlitePreferenceRepository()],
] satisfies ReadonlyArray<readonly [string, () => PreferenceRepository]>)(
  '%s repository',
  (_, createRepository) => {
    it('stores and retrieves preferences', () => {
      const repository = createRepository();

      expect(repository.upsert(initialPreferences)).toEqual(initialPreferences);
      expect(repository.findByUserId(initialPreferences.userId)).toEqual(initialPreferences);

      repository.close();
    });

    it('replaces the values for an existing user', () => {
      const repository = createRepository();
      repository.upsert(initialPreferences);

      const updated: UserPreferences = {
        ...initialPreferences,
        theme: 'light',
        notifications: false,
        updatedAt: '2026-07-21T13:00:00.000Z',
      };

      expect(repository.upsert(updated)).toEqual(updated);
      expect(repository.findByUserId(initialPreferences.userId)).toEqual(updated);

      repository.close();
    });

    it('returns undefined for an unknown user', () => {
      const repository = createRepository();

      expect(repository.findByUserId('missing-user')).toBeUndefined();

      repository.close();
    });
  },
);

describe('SQLite repository boundaries', () => {
  const temporaryDirectories: string[] = [];

  afterEach(async () => {
    await Promise.all(
      temporaryDirectories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    );
  });

  it('uses parameters for user-controlled values', () => {
    const repository = new SqlitePreferenceRepository();
    const injectionLikeId = "user'); DROP TABLE user_preferences; --";

    repository.upsert({ ...initialPreferences, userId: injectionLikeId });
    repository.upsert(initialPreferences);

    expect(repository.findByUserId(injectionLikeId)?.userId).toBe(injectionLikeId);
    expect(repository.findByUserId(initialPreferences.userId)).toEqual(initialPreferences);

    repository.close();
  });

  it('persists preferences across repository instances', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'agentic-coding-'));
    temporaryDirectories.push(directory);
    const databasePath = join(directory, 'preferences.sqlite');

    const writer = new SqlitePreferenceRepository(databasePath);
    writer.upsert(initialPreferences);
    writer.close();

    const reader = new SqlitePreferenceRepository(databasePath);
    expect(reader.findByUserId(initialPreferences.userId)).toEqual(initialPreferences);
    reader.close();
  });

  it('can be closed more than once', () => {
    const repository = new SqlitePreferenceRepository();

    repository.close();

    expect(() => repository.close()).not.toThrow();
  });
});

describe('in-memory repository boundaries', () => {
  it('clones seeded and returned values', () => {
    const repository = new InMemoryPreferenceRepository([initialPreferences]);
    const stored = repository.findByUserId(initialPreferences.userId);

    expect(stored).toEqual(initialPreferences);
    if (stored !== undefined) {
      stored.theme = 'light';
    }
    expect(repository.findByUserId(initialPreferences.userId)).toEqual(initialPreferences);
  });
});
