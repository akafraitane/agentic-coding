import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';

import { systemClock, type Clock } from './domain/preferences.js';
import { createLoggerOptions } from './logging.js';
import type { PreferenceRepository } from './persistence/preference-repository.js';
import { createPreferenceRoutes } from './routes/preferences.js';

export interface BuildAppOptions {
  repository: PreferenceRepository;
  clock?: Clock;
  logger?: NonNullable<FastifyServerOptions['logger']>;
}

export function buildApp(options: BuildAppOptions) {
  const app = Fastify({
    logger: options.logger ?? createLoggerOptions(),
    ajv: {
      customOptions: {
        removeAdditional: false,
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation !== undefined) {
      return reply.status(400).send({
        code: 'INVALID_REQUEST',
        message: 'Request validation failed.',
      });
    }

    request.log.error({ err: error }, 'Unhandled request error');
    return reply.status(500).send({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    });
  });

  app.register(
    createPreferenceRoutes({
      repository: options.repository,
      clock: options.clock ?? systemClock,
    }),
  );

  app.addHook('onClose', () => {
    options.repository.close();
  });

  return app;
}
