import { Type } from '@sinclair/typebox';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

import { createUserPreferences, languages, themes, type Clock } from '../domain/preferences.js';
import type { PreferenceRepository } from '../persistence/preference-repository.js';

const UserParamsSchema = Type.Object(
  {
    userId: Type.String({
      minLength: 1,
      maxLength: 64,
      pattern: '^[A-Za-z0-9][A-Za-z0-9_-]*$',
    }),
  },
  { additionalProperties: false },
);

const PreferenceValuesSchema = Type.Object(
  {
    theme: Type.Union([Type.Literal(themes[0]), Type.Literal(themes[1]), Type.Literal(themes[2])]),
    language: Type.Union([
      Type.Literal(languages[0]),
      Type.Literal(languages[1]),
      Type.Literal(languages[2]),
    ]),
    notifications: Type.Boolean(),
  },
  { additionalProperties: false },
);

const UserPreferencesSchema = Type.Intersect([
  UserParamsSchema,
  PreferenceValuesSchema,
  Type.Object({ updatedAt: Type.String({ format: 'date-time' }) }),
]);

export const ErrorResponseSchema = Type.Object(
  {
    code: Type.String(),
    message: Type.String(),
  },
  { additionalProperties: false },
);

export interface PreferenceRouteDependencies {
  repository: PreferenceRepository;
  clock: Clock;
}

export function createPreferenceRoutes(
  dependencies: PreferenceRouteDependencies,
): FastifyPluginAsyncTypebox {
  return function preferenceRoutes(app): Promise<void> {
    app.put(
      '/users/:userId/preferences',
      {
        schema: {
          params: UserParamsSchema,
          body: PreferenceValuesSchema,
          response: {
            200: UserPreferencesSchema,
            400: ErrorResponseSchema,
          },
        },
      },
      (request) => {
        const { userId } = request.params;
        const values = request.body;
        const preferences = createUserPreferences(userId, values, dependencies.clock);
        const stored = dependencies.repository.upsert(preferences);

        request.log.info({ userId, preferences: values }, 'User preferences updated');
        return stored;
      },
    );

    app.get(
      '/users/:userId/preferences',
      {
        schema: {
          params: UserParamsSchema,
          response: {
            200: UserPreferencesSchema,
            400: ErrorResponseSchema,
            404: ErrorResponseSchema,
          },
        },
      },
      (request, reply) => {
        const { userId } = request.params;
        const preferences = dependencies.repository.findByUserId(userId);

        if (preferences === undefined) {
          reply.status(404).send({
            code: 'PREFERENCES_NOT_FOUND',
            message: `No preferences exist for user '${userId}'.`,
          });
          return;
        }

        return preferences;
      },
    );

    return Promise.resolve();
  };
}
