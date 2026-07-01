import { FastifyPluginAsync } from 'fastify';
import postgres from 'postgres';

declare module 'fastify' {
  interface FastifyInstance {
    db: ReturnType<typeof postgres>;
  }
}

export const databasePlugin: FastifyPluginAsync = async (fastify) => {
  const connectionString = process.env.DATABASE_URL ||
    `postgresql://${process.env.POSTGRES_USER || 'user'}:${process.env.POSTGRES_PASSWORD || 'password'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'packplot'}`;

  const sql = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  await sql`SELECT 1`;

  fastify.decorate('db', sql);

  fastify.addHook('onClose', async () => {
    await sql.end();
  });
};

export { sql } from 'postgres';
