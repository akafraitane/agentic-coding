import { DatabaseSync, type StatementSync } from 'node:sqlite';

import type { UserPreferences } from '../domain/preferences.js';
import type { PreferenceRepository } from './preference-repository.js';

interface PreferenceRow {
  user_id: string;
  theme: UserPreferences['theme'];
  language: UserPreferences['language'];
  notifications: number;
  updated_at: string;
}

export class SqlitePreferenceRepository implements PreferenceRepository {
  readonly #database: DatabaseSync;
  readonly #findStatement: StatementSync;
  readonly #upsertStatement: StatementSync;

  constructor(databasePath: string = ':memory:') {
    this.#database = new DatabaseSync(databasePath, {
      enableForeignKeyConstraints: true,
      timeout: 5_000,
    });

    this.#database.exec(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id TEXT PRIMARY KEY CHECK(length(user_id) BETWEEN 1 AND 64),
        theme TEXT NOT NULL CHECK(theme IN ('light', 'dark', 'system')),
        language TEXT NOT NULL CHECK(language IN ('en', 'fr', 'es')),
        notifications INTEGER NOT NULL CHECK(notifications IN (0, 1)),
        updated_at TEXT NOT NULL
      ) STRICT
    `);

    this.#findStatement = this.#database.prepare(`
      SELECT user_id, theme, language, notifications, updated_at
      FROM user_preferences
      WHERE user_id = ?
    `);

    this.#upsertStatement = this.#database.prepare(`
      INSERT INTO user_preferences (user_id, theme, language, notifications, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        theme = excluded.theme,
        language = excluded.language,
        notifications = excluded.notifications,
        updated_at = excluded.updated_at
    `);
  }

  findByUserId(userId: string): UserPreferences | undefined {
    const row = this.#findStatement.get(userId) as PreferenceRow | undefined;
    return row === undefined ? undefined : mapRow(row);
  }

  upsert(preferences: UserPreferences): UserPreferences {
    this.#upsertStatement.run(
      preferences.userId,
      preferences.theme,
      preferences.language,
      preferences.notifications ? 1 : 0,
      preferences.updatedAt,
    );

    const stored = this.findByUserId(preferences.userId);
    if (stored === undefined) {
      throw new Error('The preferences upsert completed without a readable row.');
    }

    return stored;
  }

  close(): void {
    if (this.#database.isOpen) {
      this.#database.close();
    }
  }
}

function mapRow(row: PreferenceRow): UserPreferences {
  return {
    userId: row.user_id,
    theme: row.theme,
    language: row.language,
    notifications: row.notifications === 1,
    updatedAt: row.updated_at,
  };
}
