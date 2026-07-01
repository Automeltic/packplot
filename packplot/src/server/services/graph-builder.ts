import type { GraphData, PackageInfo, DependencyInfo, ResolvedPackage, VulnerabilityInfo } from './types.js';

export class GraphBuilder {
  private nodeMap: Map<string, PackageInfo>;
  private edgeMap: Map<string, DependencyInfo>;
  private packageVersions: Map<string, Set<string>>;

  constructor() {
    this.nodeMap = new Map();
    this.edgeMap = new Map();
    this.packageVersions = new Map();
  }

  buildFromResolved(resolved: ResolvedPackage, vulnerabilities: Map<string, VulnerabilityInfo[]>): GraphData {
    this.nodeMap.clear();
    this.edgeMap.clear();
    this.packageVersions.clear();

    this.processPackage(resolved, undefined, false);

    this.detectDuplicates();
    this.detectUnusedPackages(resolved);

    return this.buildGraphData(vulnerabilities);
  }

  private processPackage(
    pkg: ResolvedPackage,
    parentId: string | undefined,
    isDev: boolean
  ): void {
    const nodeId = this.getNodeId(pkg.name, pkg.version);

    if (!this.nodeMap.has(nodeId)) {
      this.nodeMap.set(nodeId, {
        id: nodeId,
        name: pkg.name,
        version: pkg.version,
        description: pkg.description,
        license: pkg.license,
        isDirect: pkg.isDirect,
        vulnerabilities: [],
        isDuplicate: false,
        isUnused: false,
        hasCircular: false,
      });
    }

    if (!this.packageVersions.has(pkg.name)) {
      this.packageVersions.set(pkg.name, new Set());
    }
    this.packageVersions.get(pkg.name)!.add(pkg.version);

    if (parentId) {
      const edgeId = `${parentId}->${nodeId}`;
      if (!this.edgeMap.has(edgeId)) {
        this.edgeMap.set(edgeId, {
          source: parentId,
          target: nodeId,
          versionRange: pkg.version,
          isDev,
        });
      }
    }

    for (const dep of pkg.dependencies) {
      this.processPackage(dep, nodeId, false);
    }

    for (const dep of pkg.devDependencies) {
      this.processPackage(dep, nodeId, true);
    }
  }

  private detectDuplicates(): void {
    for (const [name, versions] of this.packageVersions) {
      if (versions.size > 1) {
        for (const version of versions) {
          const nodeId = this.getNodeId(name, version);
          const node = this.nodeMap.get(nodeId);
          if (node) {
            node.isDuplicate = true;
          }
        }
      }
    }
  }

  private detectUnusedPackages(root: ResolvedPackage): void {
    const dependentsCount = new Map<string, number>();

    for (const node of this.nodeMap.values()) {
      dependentsCount.set(node.id, 0);
    }

    for (const edge of this.edgeMap.values()) {
      const count = dependentsCount.get(edge.target) || 0;
      dependentsCount.set(edge.target, count + 1);
    }

    const rootId = this.getNodeId(root.name, root.version);
    for (const [nodeId, count] of dependentsCount) {
      if (count === 0 && nodeId !== rootId) {
        const node = this.nodeMap.get(nodeId);
        if (node) {
          node.isUnused = true;
        }
      }
    }
  }

  private buildGraphData(vulnerabilities: Map<string, VulnerabilityInfo[]>): GraphData {
    const nodes = Array.from(this.nodeMap.values());
    const edges = Array.from(this.edgeMap.values());

    let vulnerableCount = 0;
    let duplicateCount = 0;
    let unusedCount = 0;

    for (const node of nodes) {
      if (node.isDuplicate) duplicateCount++;
      if (node.isUnused) unusedCount++;
      if (node.vulnerabilities.length > 0) vulnerableCount++;
    }

    return {
      nodes,
      edges,
      metadata: {
        totalNodes: nodes.length,
        totalEdges: edges.length,
        vulnerableCount,
        duplicateCount,
        unusedCount,
      },
    };
  }

  private getNodeId(name: string, version: string): string {
    return `${name}@${version}`.replace(/\s+/g, '_');
  }
}

export const defaultGraphBuilder = new GraphBuilder();
