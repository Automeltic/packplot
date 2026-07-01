import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import { analyzeRoutes } from './routes/analyze.js';
import { analysesRoutes } from './routes/analyses.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { swaggerConfig } from './utils/swagger.js';
import { databasePlugin } from './db/database.js';
import { redisPlugin } from './db/redis.js';

export async function buildServer() {
  const fastify = Fastify({
    logger: {
      level: 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
        },
      },
    },
  });

  await fastify.register(cors, {
    origin: true,
    credentials: true,
  });

  await fastify.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
    },
  });

  await fastify.register(rateLimit, {
    max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    timeWindow: process.env.RATE_LIMIT_TIME_WINDOW || '60000',
  });

  await fastify.register(jwt, {
    secret: process.env.JWT_SECRET || 'development-secret-change-in-production',
  });

  await fastify.register(swaggerConfig);

  await fastify.register(databasePlugin);
  await fastify.register(redisPlugin);

  await fastify.register(analyzeRoutes, { prefix: '/api/v1/analyze' });
  await fastify.register(analysesRoutes, { prefix: '/api/v1/analyses' });
  await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
  await fastify.register(userRoutes, { prefix: '/api/v1/users' });

  fastify.get('/api/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  return fastify;
}

export async function startServer() {
  const server = await buildServer();
  const port = parseInt(process.env.PORT || '3001');

  try {
    await server.listen({ port, host: '0.0.0.0' });
    server.log.info(`PackPlot API running on port ${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

if (process.argv[1] && process.argv[1].endsWith('index.ts')) {
  startServer();
}
