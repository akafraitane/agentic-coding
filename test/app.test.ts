import { Writable } from 'node:stream';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildApp } from '../src/app.js';
import type { UserPreferences } from '../src/domain/preferences.js';
import { createLoggerOptions } from '../src/logging.js';
import { InMemoryPreferenceRepository } from '../src/persistence/in-memory-preference-repository.js';
import type { PreferenceRepository } from '../src/persistence/preference-repository.js';

const fixedDate = new Date('2026-07-21T12:00:00.000Z');
const requestBody = {
  theme: 'dark',
  language: 'en',
  notifications: true,
} as const;

const openApps: Array<ReturnType<typeof buildApp>> = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map(async (app) => app.close()));
});

function createApp(repository: PreferenceRepository = new InMemoryPreferenceRepository()) {
  const app = buildApp({ repository, clock: () => fixedDate, logger: false });
  openApps.push(app);
  return app;
}

describe('preferences API', () => {
  it('upserts and reads user preferences', async () => {
    const app = createApp();

    const putResponse = await app.inject({
      method: 'PUT',
      url: '/users/user-123/preferences',
      payload: requestBody,
    });

    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.json()).toEqual({
      userId: 'user-123',
      ...requestBody,
      updatedAt: fixedDate.toISOString(),
    });

    const getResponse = await app.inject({
      method: 'GET',
      url: '/users/user-123/preferences',
    });

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.json()).toEqual(putResponse.json());
  });

  it('replaces existing preferences idempotently', async () => {
    const app = createApp();

    await app.inject({
      method: 'PUT',
      url: '/users/user-123/preferences',
      payload: requestBody,
    });

    const response = await app.inject({
      method: 'PUT',
      url: '/users/user-123/preferences',
      payload: { ...requestBody, theme: 'light', notifications: false },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      userId: 'user-123',
      theme: 'light',
      notifications: false,
    });
  });

  it('returns a stable not-found error', async () => {
    const app = createApp();

    const response = await app.inject({
      method: 'GET',
      url: '/users/missing-user/preferences',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      code: 'PREFERENCES_NOT_FOUND',
      message: "No preferences exist for user 'missing-user'.",
    });
  });

  it.each([
    ['/users/invalid.user/preferences', requestBody],
    ['/users/user-123/preferences', { ...requestBody, theme: 'sepia' }],
    ['/users/user-123/preferences', { theme: 'dark' }],
  ])('returns a stable validation error for %s', async (url, payload) => {
    const app = createApp();

    const response = await app.inject({ method: 'PUT', url, payload });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      code: 'INVALID_REQUEST',
      message: 'Request validation failed.',
    });
  });

  it('closes the repository when the application closes', async () => {
    const close = vi.fn();
    const repository: PreferenceRepository = {
      findByUserId: () => undefined,
      upsert: (preferences: UserPreferences) => preferences,
      close,
    };
    const app = createApp(repository);

    await app.close();
    openApps.splice(openApps.indexOf(app), 1);

    expect(close).toHaveBeenCalledOnce();
  });

  it('returns a stable internal error when the repository fails', async () => {
    const repository: PreferenceRepository = {
      findByUserId: () => {
        throw new Error('simulated database failure');
      },
      upsert: (preferences: UserPreferences) => preferences,
      close: () => {},
    };
    const app = createApp(repository);

    const response = await app.inject({
      method: 'GET',
      url: '/users/user-123/preferences',
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    });
  });

  it('uses the default logger and system clock when overrides are omitted', async () => {
    vi.stubEnv('LOG_LEVEL', 'silent');
    const app = buildApp({ repository: new InMemoryPreferenceRepository() });
    openApps.push(app);

    const response = await app.inject({
      method: 'PUT',
      url: '/users/user-123/preferences',
      payload: requestBody,
    });

    const body = response.json<UserPreferences>();
    expect(response.statusCode).toBe(200);
    expect(Number.isNaN(Date.parse(body.updatedAt))).toBe(false);

    vi.unstubAllEnvs();
  });
});

describe('application logging', () => {
  it('redacts preference values and does not serialize authorization headers', async () => {
    const lines: string[] = [];
    const stream = new Writable({
      write(chunk: unknown, _encoding, callback) {
        if (typeof chunk === 'string') {
          lines.push(chunk);
        } else if (Buffer.isBuffer(chunk)) {
          lines.push(chunk.toString('utf8'));
        } else {
          callback(new TypeError('Expected the logger to write a string or Buffer.'));
          return;
        }
        callback();
      },
    });
    const app = buildApp({
      repository: new InMemoryPreferenceRepository(),
      clock: () => fixedDate,
      logger: createLoggerOptions(stream),
    });
    openApps.push(app);

    const response = await app.inject({
      method: 'PUT',
      url: '/users/user-123/preferences',
      headers: { authorization: 'Bearer demo-secret-token' },
      payload: requestBody,
    });
    await app.close();
    openApps.splice(openApps.indexOf(app), 1);

    const output = lines.join('');
    expect(response.statusCode).toBe(200);
    expect(output).toContain('[REDACTED]');
    expect(output).not.toContain('demo-secret-token');
    expect(output).not.toContain('"theme":"dark"');
  });

  it('uses LOG_LEVEL when no stream is provided', () => {
    vi.stubEnv('LOG_LEVEL', 'debug');

    expect(createLoggerOptions()).toMatchObject({ level: 'debug' });

    vi.unstubAllEnvs();
  });
});
