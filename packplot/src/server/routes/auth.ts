import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { email: string; password: string };
  }>('/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { email, password } = parsed.data;
    const passwordHash = hashPassword(password);

    try {
      const [existing] = await fastify.db`
        SELECT id FROM users WHERE email = ${email}
      `;

      if (existing) {
        return reply.status(409).send({ error: 'Email already registered' });
      }

      const [user] = await fastify.db`
        INSERT INTO users (id, email, password_hash)
        VALUES (${uuidv4()}, ${email}, ${passwordHash})
        RETURNING id, email, created_at
      `;

      const token = fastify.jwt.sign({ userId: user.id, email: user.email });

      return reply.status(201).send({
        user: {
          id: user.id,
          email: user.email,
          createdAt: user.created_at,
        },
        token,
      });
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Registration failed' });
    }
  });

  fastify.post<{
    Body: { email: string; password: string };
  }>('/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { email, password } = parsed.data;
    const passwordHash = hashPassword(password);

    const [user] = await fastify.db`
      SELECT id, email, password_hash, created_at
      FROM users
      WHERE email = ${email}
    `;

    if (!user || user.password_hash !== passwordHash) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    const token = fastify.jwt.sign({ userId: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at,
      },
      token,
    };
  });
};
