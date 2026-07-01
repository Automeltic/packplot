export interface PackageInfo {
  id: string;
  name: string;
  version: string;
  description?: string;
  license?: string;
  isDirect: boolean;
  vulnerabilities: VulnerabilityInfo[];
  isDuplicate: boolean;
  isUnused: boolean;
  hasCircular: boolean;
}

export interface DependencyInfo {
  source: string;
  target: string;
  versionRange: string;
  isDev: boolean;
}

export interface VulnerabilityInfo {
  id: string;
  source: string;
  cveId: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'none';
  summary: string;
  fixedVersion?: string;
  publishedAt?: string;
}

export interface GraphData {
  nodes: PackageInfo[];
  edges: DependencyInfo[];
  metadata: {
    totalNodes: number;
    totalEdges: number;
    vulnerableCount: number;
    duplicateCount: number;
    unusedCount: number;
  };
}

export interface ResolvedPackage {
  name: string;
  version: string;
  description?: string;
  license?: string;
  dependencies: ResolvedPackage[];
  devDependencies: ResolvedPackage[];
  isDirect: boolean;
}

export interface DependencyTree {
  name: string;
  version: string;
  children: DependencyTree[];
  parent?: DependencyTree;
  depth: number;
}

export interface Analysis {
  id: string;
  userId?: string;
  inputType: 'file' | 'url';
  inputValue: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface AnalysisResult {
  graph: GraphData;
  vulnerabilities: VulnerabilityInfo[];
}

export interface User {
  id: string;
  email: string;
  createdAt: Date;
}
