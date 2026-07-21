import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { buildApp } from './app.js';
import { SqlitePreferenceRepository } from './persistence/sqlite-preference-repository.js';

const databasePath = process.env['DB_PATH'] ?? './data/preferences.sqlite';
if (databasePath !== ':memory:') {
  mkdirSync(dirname(resolve(databasePath)), { recursive: true });
}

const repository = new SqlitePreferenceRepository(databasePath);
const app = buildApp({ repository });
const port = Number.parseInt(process.env['PORT'] ?? '3000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

async function stop(): Promise<void> {
  await app.close();
}

process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());

await app.listen({ host: '127.0.0.1', port });
