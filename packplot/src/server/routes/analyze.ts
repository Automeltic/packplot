import { FastifyPluginAsync } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { parsePackageJson, fetchPackagePackument } from '../utils/npm-registry.js';
import { DependencyResolver } from '../services/dependency-resolver.js';
import { VulnerabilityScanner } from '../services/vulnerability-scanner.js';
import { GraphBuilder } from '../services/graph-builder.js';
import { getCached, setCache, CACHE_TTL } from '../db/redis.js';
import type { GraphData, ResolvedPackage, VulnerabilityInfo } from '../services/types.js';

interface AnalyzeBody {
  inputType: 'file' | 'url';
  inputValue?: string;
}

interface AnalyzeFile {
  type: string;
  file: Buffer;
  filename: string;
}

export const analyzeRoutes: FastifyPluginAsync = async (fastify) => {
  const resolver = new DependencyResolver();
  const scanner = new VulnerabilityScanner(fastify.redis);
  const builder = new GraphBuilder();

  fastify.post<{
    Body: AnalyzeBody;
  }>('/', async (request, reply) => {
    const { inputType, inputValue } = request.body;

    if (inputType === 'url' && !inputValue) {
      return reply.status(400).send({ error: 'URL is required when inputType is url' });
    }

    const analysisId = uuidv4();

    try {
      let resolved: ResolvedPackage;

      if (inputType === 'file') {
        const file = request.body.file as unknown as AnalyzeFile;
        if (!file || !file.file) {
          return reply.status(400).send({ error: 'No file uploaded' });
        }
        const content = file.file.toString('utf-8');
        const packageJson = parsePackageJson(content);
        resolved = await resolver.resolveFromPackageJson(packageJson, analysisId);
      } else {
        resolved = await resolver.resolveFromUrl(inputValue!);
      }

      const packages = this.extractPackages(resolved);
      const vulnerabilityResults = await scanner.scanBatch(packages);

      const vulnMap = new Map<string, VulnerabilityInfo[]>();
      for (const [key, vulns] of vulnerabilityResults) {
        const [name, version] = key.split('@');
        vulnMap.set(`${name}@${version}`, vulns);
      }

      const graphData = builder.buildFromResolved(resolved, vulnMap);

      for (const node of graphData.nodes) {
        const key = `${node.name}@${node.version}`;
        const vulns = vulnMap.get(key) || [];
        node.vulnerabilities = vulns;
      }

      graphData.metadata.vulnerableCount = graphData.nodes.filter(n => n.vulnerabilities.length > 0).length;

      if (fastify.redis) {
        await setCache(fastify.redis, `analysis:${analysisId}:graph`, graphData, CACHE_TTL.GRAPH_DATA);
        await setCache(fastify.redis, `analysis:${analysisId}:resolved`, resolved, CACHE_TTL.GRAPH_DATA);
      }

      await fastify.db`
        INSERT INTO analyses (id, input_type, input_value, status, completed_at)
        VALUES (
          ${analysisId},
          ${inputType},
          ${inputType === 'file' ? 'uploaded-package-json' : inputValue},
          'completed',
          NOW()
        )
      `;

      return reply.status(202).send({
        id: analysisId,
        status: 'completed',
        createdAt: new Date().toISOString(),
        links: {
          self: `/api/v1/analyses/${analysisId}`,
          graph: `/api/v1/analyses/${analysisId}/graph`,
          vulnerabilities: `/api/v1/analyses/${analysisId}/vulnerabilities`,
        },
      });
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Analysis failed', details: String(err) });
    }
  });

  fastify.post('/upload', async (request, reply) => {
    try {
      const file = await request.file();

      if (!file) {
        return reply.status(400).send({ error: 'No file uploaded' });
      }

      const content = await file.toBuffer();
      const packageJson = parsePackageJson(content.toString('utf-8'));

      const analysisId = uuidv4();
      const resolved = await resolver.resolveFromPackageJson(packageJson, analysisId);
      const packages = this.extractPackages(resolved);
      const vulnerabilityResults = await scanner.scanBatch(packages);

      const vulnMap = new Map<string, VulnerabilityInfo[]>();
      for (const [key, vulns] of vulnerabilityResults) {
        const [name, version] = key.split('@');
        vulnMap.set(`${name}@${version}`, vulns);
      }

      const graphData = builder.buildFromResolved(resolved, vulnMap);

      for (const node of graphData.nodes) {
        const key = `${node.name}@${node.version}`;
        const vulns = vulnMap.get(key) || [];
        node.vulnerabilities = vulns;
      }

      if (fastify.redis) {
        await setCache(fastify.redis, `analysis:${analysisId}:graph`, graphData, CACHE_TTL.GRAPH_DATA);
      }

      return reply.status(202).send({
        id: analysisId,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Upload processing failed', details: String(err) });
    }
  });
};

function extractPackages(resolved: ResolvedPackage): Array<{ name: string; version: string }> {
  const packages: Array<{ name: string; version: string }> = [];

  const traverse = (pkg: ResolvedPackage) => {
    packages.push({ name: pkg.name, version: pkg.version });
    for (const dep of pkg.dependencies) {
      traverse(dep);
    }
    for (const dep of pkg.devDependencies) {
      traverse(dep);
    }
  };

  traverse(resolved);
  return packages;
}
