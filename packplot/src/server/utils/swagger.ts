import { FastifyPluginAsync } from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

export const swaggerConfig: FastifyPluginAsync = async (fastify) => {
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: 'PackPlot API',
        description: 'API for analyzing npm package dependency trees',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:3001',
          description: 'Development server',
        },
      ],
      tags: [
        { name: 'analyze', description: 'Analysis endpoints' },
        { name: 'analyses', description: 'Analysis results endpoints' },
        { name: 'auth', description: 'Authentication endpoints' },
        { name: 'users', description: 'User endpoints' },
      ],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/api/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });
};
