import { FastifyPluginAsync } from 'fastify';
import { getCached } from '../db/redis.js';
import { defaultSVGExporter } from '../services/svg-exporter.js';
import type { GraphData, VulnerabilityInfo } from '../services/types.js';

export const analysesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;

    const [analysis] = await fastify.db`
      SELECT id, input_type, input_value, status, created_at, completed_at
      FROM analyses
      WHERE id = ${id}
    `;

    if (!analysis) {
      return reply.status(404).send({ error: 'Analysis not found' });
    }

    return {
      id: analysis.id,
      inputType: analysis.input_type,
      inputValue: analysis.input_value,
      status: analysis.status,
      createdAt: analysis.created_at,
      completedAt: analysis.completed_at,
    };
  });

  fastify.get<{ Params: { id: string } }>('/:id/graph', async (request, reply) => {
    const { id } = request.params;

    if (fastify.redis) {
      const cached = await getCached<GraphData>(fastify.redis, `analysis:${id}:graph`);
      if (cached) {
        return cached;
      }
    }

    const packages = await fastify.db`
      SELECT p.id, p.name, p.version, p.description, p.license, p.is_direct
      FROM packages p
      WHERE p.analysis_id = ${id}
    `;

    if (packages.length === 0) {
      return reply.status(404).send({ error: 'Graph data not found' });
    }

    const dependencies = await fastify.db`
      SELECT d.parent_package_id, d.child_package_id, d.version_range, d.is_dev
      FROM dependencies d
      WHERE d.analysis_id = ${id}
    `;

    const vulnerabilities = await fastify.db`
      SELECT v.package_id, v.source, v.cve_id, v.severity, v.summary, v.fixed_version
      FROM vulnerabilities v
      JOIN packages p ON v.package_id = p.id
      WHERE p.analysis_id = ${id}
    `;

    const vulnMap = new Map<string, VulnerabilityInfo[]>();
    for (const v of vulnerabilities) {
      const existing = vulnMap.get(v.package_id) || [];
      existing.push({
        id: v.cve_id,
        source: v.source,
        cveId: v.cve_id,
        severity: v.severity,
        summary: v.summary || '',
        fixedVersion: v.fixed_version,
      });
      vulnMap.set(v.package_id, existing);
    }

    const packageIdToNodeId = new Map<string, string>();
    const nodes = packages.map((p) => {
      const nodeId = `${p.name}@${p.version}`.replace(/\s+/g, '_');
      packageIdToNodeId.set(p.id, nodeId);
      return {
        id: nodeId,
        name: p.name,
        version: p.version,
        description: p.description,
        license: p.license,
        isDirect: p.is_direct,
        vulnerabilities: vulnMap.get(p.id) || [],
        isDuplicate: false,
        isUnused: false,
        hasCircular: false,
      };
    });

    const edges = dependencies.map((d) => ({
      source: packageIdToNodeId.get(d.parent_package_id) || d.parent_package_id,
      target: packageIdToNodeId.get(d.child_package_id) || d.child_package_id,
      versionRange: d.version_range,
      isDev: d.is_dev,
    }));

    const graphData: GraphData = {
      nodes,
      edges,
      metadata: {
        totalNodes: nodes.length,
        totalEdges: edges.length,
        vulnerableCount: nodes.filter((n) => n.vulnerabilities.length > 0).length,
        duplicateCount: 0,
        unusedCount: 0,
      },
    };

    if (fastify.redis) {
      await fastify.redis.setex(`analysis:${id}:graph`, 3600, JSON.stringify(graphData));
    }

    return graphData;
  });

  fastify.get<{ Params: { id: string } }>('/:id/vulnerabilities', async (request, reply) => {
    const { id } = request.params;

    if (fastify.redis) {
      const cached = await getCached<VulnerabilityInfo[]>(fastify.redis, `analysis:${id}:vulns`);
      if (cached) {
        return { vulnerabilities: cached };
      }
    }

    const vulnerabilities = await fastify.db`
      SELECT v.*, p.name as package_name, p.version as package_version
      FROM vulnerabilities v
      JOIN packages p ON v.package_id = p.id
      WHERE p.analysis_id = ${id}
    `;

    const result = vulnerabilities.map((v) => ({
      id: v.id,
      packageName: v.package_name,
      packageVersion: v.package_version,
      source: v.source,
      cveId: v.cve_id,
      severity: v.severity,
      summary: v.summary,
      fixedVersion: v.fixed_version,
      publishedAt: v.published_at,
    }));

    if (fastify.redis) {
      await fastify.redis.setex(`analysis:${id}:vulns`, 3600, JSON.stringify(result));
    }

    return { vulnerabilities: result };
  });

  fastify.get<{ Params: { id: string }; Querystring: { theme?: string; width?: string; height?: string } }>(
   ('/:id/export'),
    async (request, reply) => {
      const { id } = request.params;
      const { theme = 'light', width = '1200', height = '800' } = request.query;

      let graphData: GraphData;

      if (fastify.redis) {
        const cached = await getCached<GraphData>(fastify.redis, `analysis:${id}:graph`);
        if (cached) {
          graphData = cached;
        }
      }

      if (!graphData) {
        const packages = await fastify.db`
          SELECT p.id, p.name, p.version, p.description, p.license, p.is_direct
          FROM packages p
          WHERE p.analysis_id = ${id}
        `;

        if (packages.length === 0) {
          return reply.status(404).send({ error: 'Analysis not found' });
        }

        const vulnerabilities = await fastify.db`
          SELECT v.package_id, v.source, v.cve_id, v.severity, v.summary, v.fixed_version
          FROM vulnerabilities v
          JOIN packages p ON v.package_id = p.id
          WHERE p.analysis_id = ${id}
        `;

        const vulnMap = new Map<string, VulnerabilityInfo[]>();
        for (const v of vulnerabilities) {
          const existing = vulnMap.get(v.package_id) || [];
          existing.push({
            id: v.cve_id,
            source: v.source,
            cveId: v.cve_id,
            severity: v.severity,
            summary: v.summary || '',
            fixedVersion: v.fixed_version,
          });
          vulnMap.set(v.package_id, existing);
        }

        const packageIdToNodeId = new Map<string, string>();
        const nodes = packages.map((p) => {
          const nodeId = `${p.name}@${p.version}`.replace(/\s+/g, '_');
          packageIdToNodeId.set(p.id, nodeId);
          return {
            id: nodeId,
            name: p.name,
            version: p.version,
            description: p.description,
            license: p.license,
            isDirect: p.is_direct,
            vulnerabilities: vulnMap.get(p.id) || [],
            isDuplicate: false,
            isUnused: false,
            hasCircular: false,
          };
        });

        const dependencies = await fastify.db`
          SELECT d.parent_package_id, d.child_package_id, d.version_range, d.is_dev
          FROM dependencies d
          WHERE d.analysis_id = ${id}
        `;

        const edges = dependencies.map((d) => ({
          source: packageIdToNodeId.get(d.parent_package_id) || d.parent_package_id,
          target: packageIdToNodeId.get(d.child_package_id) || d.child_package_id,
          versionRange: d.version_range,
          isDev: d.is_dev,
        }));

        graphData = {
          nodes,
          edges,
          metadata: {
            totalNodes: nodes.length,
            totalEdges: edges.length,
            vulnerableCount: nodes.filter((n) => n.vulnerabilities.length > 0).length,
            duplicateCount: 0,
            unusedCount: 0,
          },
        };
      }

      const svg = defaultSVGExporter.export(graphData, {
        width: parseInt(width),
        height: parseInt(height),
        theme: theme as 'light' | 'dark',
      });

      reply.header('Content-Type', 'image/svg+xml');
      reply.header('Content-Disposition', `attachment; filename="packplot-${id}.svg"`);
      return reply.send(svg);
    }
  );
};
