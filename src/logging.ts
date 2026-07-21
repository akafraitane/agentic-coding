import type { Writable } from 'node:stream';

import type { FastifyServerOptions } from 'fastify';

export type LoggerConfiguration = Exclude<NonNullable<FastifyServerOptions['logger']>, boolean>;

export function createLoggerOptions(stream?: Writable): LoggerConfiguration {
  return {
    level: process.env['LOG_LEVEL'] ?? 'info',
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'preferences'],
      censor: '[REDACTED]',
    },
    serializers: {
      req(request) {
        return {
          method: request.method,
          url: request.url,
          remoteAddress: request.ip,
        };
      },
      res(reply) {
        return { statusCode: reply.statusCode };
      },
      err(error) {
        return {
          type: error.name,
          message: error.message,
          stack: error.stack ?? '',
        };
      },
    },
    ...(stream === undefined ? {} : { stream }),
  };
}
