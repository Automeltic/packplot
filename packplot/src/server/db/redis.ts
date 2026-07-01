import { FastifyPluginAsync } from 'fastify';
import Redis from 'ioredis';

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis;
  }
}

export const redisPlugin: FastifyPluginAsync = async (fastify) => {
  const redisUrl = process.env.REDIS_URL ||
    `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`;

  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    retryDelayOnFailover: 100,
    lazyConnect: true,
  });

  try {
    await redis.connect();
  } catch (err) {
    fastify.log.warn('Redis connection failed, caching disabled:', err);
  }

  fastify.decorate('redis', redis);

  fastify.addHook('onClose', async () => {
    await redis.quit();
  });
};

export const CACHE_TTL = {
  GRAPH_DATA: 3600,
  VULNERABILITIES: 3600,
  VULN_LOOKUP: 86400,
};

export async function getCached<T>(redis: Redis, key: string): Promise<T | null> {
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export async function setCache(redis: Redis, key: string, value: unknown, ttl: number): Promise<void> {
  try {
    await redis.setex(key, ttl, JSON.stringify(value));
  } catch (err) {
    console.error('Cache set error:', err);
  }
}

export async function deleteCache(redis: Redis, key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (err) {
    console.error('Cache delete error:', err);
  }
}
