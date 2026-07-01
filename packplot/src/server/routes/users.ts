import { FastifyPluginAsync } from 'fastify';

export const userRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  fastify.get('/me', async (request, reply) => {
    const { userId } = request.user as { userId: string };

    const [user] = await fastify.db`
      SELECT id, email, created_at
      FROM users
      WHERE id = ${userId}
    `;

    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
    };
  });

  fastify.get('/me/analyses', async (request, reply) => {
    const { userId } = request.user as { userId: string };

    const analyses = await fastify.db`
      SELECT id, input_type, input_value, status, created_at, completed_at
      FROM analyses
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
    `;

    return {
      analyses: analyses.map((a) => ({
        id: a.id,
        inputType: a.input_type,
        inputValue: a.input_value,
        status: a.status,
        createdAt: a.created_at,
        completedAt: a.completed_at,
      })),
    };
  });
};
