import { create } from 'zustand';

export interface Vulnerability {
  id: string;
  source: string;
  cveId: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'none';
  summary: string;
  fixedVersion?: string;
  publishedAt?: string;
}

export interface Node {
  id: string;
  name: string;
  version: string;
  description?: string;
  license?: string;
  isDirect: boolean;
  vulnerabilities: Vulnerability[];
  isDuplicate: boolean;
  isUnused: boolean;
  hasCircular: boolean;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface Edge {
  source: string | Node;
  target: string | Node;
  versionRange: string;
  isDev: boolean;
}

export interface GraphData {
  nodes: Node[];
  edges: Edge[];
  metadata: {
    totalNodes: number;
    totalEdges: number;
    vulnerableCount: number;
    duplicateCount: number;
    unusedCount: number;
  };
}

export interface Filters {
  severity: ('critical' | 'high' | 'medium' | 'low' | 'none')[];
  searchQuery: string;
  clusterBySeverity: boolean;
  showDuplicates: boolean;
  showUnused: boolean;
}

interface GraphState {
  analysisId: string | null;
  graphData: GraphData | null;
  selectedNodeId: string | null;
  filters: Filters;
  loading: boolean;
  error: string | null;
  theme: 'light' | 'dark';

  setAnalysisId: (id: string | null) => void;
  setGraphData: (data: GraphData | null) => void;
  selectNode: (id: string | null) => void;
  setFilters: (filters: Partial<Filters>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  reset: () => void;
}

const initialFilters: Filters = {
  severity: ['critical', 'high', 'medium', 'low', 'none'],
  searchQuery: '',
  clusterBySeverity: false,
  showDuplicates: true,
  showUnused: true,
};

export const useGraphStore = create<GraphState>((set) => ({
  analysisId: null,
  graphData: null,
  selectedNodeId: null,
  filters: initialFilters,
  loading: false,
  error: null,
  theme: 'light',

  setAnalysisId: (id) => set({ analysisId: id }),
  setGraphData: (data) => set({ graphData: data }),
  selectNode: (id) => set({ selectedNodeId: id }),
  setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setTheme: (theme) => set({ theme }),
  reset: () => set({
    analysisId: null,
    graphData: null,
    selectedNodeId: null,
    filters: initialFilters,
    loading: false,
    error: null,
  }),
}));
