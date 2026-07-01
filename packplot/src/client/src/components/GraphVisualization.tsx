import { useRef, useEffect, useCallback } from 'react';
import * as d3 from 'd3';
import { useGraphStore, Node, Edge } from '../store/graphStore';

const severityColors = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#ca8a04',
  low: '#65a30d',
  none: '#22c55e',
};

const themeColors = {
  light: {
    background: '#ffffff',
    node: '#3b82f6',
    edge: '#94a3b8',
    text: '#1e293b',
    unused: '#cbd5e1',
    duplicate: '#8b5cf6',
  },
  dark: {
    background: '#0f172a',
    node: '#60a5fa',
    edge: '#475569',
    text: '#f1f5f9',
    unused: '#475569',
    duplicate: '#a78bfa',
  },
};

interface SimulationNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  version: string;
  isDirect: boolean;
  vulnerabilities: Array<{ severity: string }>;
  isDuplicate: boolean;
  isUnused: boolean;
  hasCircular: boolean;
}

interface SimulationEdge extends d3.SimulationLinkDatum<SimulationNode> {
  versionRange: string;
  isDev: boolean;
}

export function GraphVisualization() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<SimulationNode, SimulationEdge> | null>(null);
  const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);

  const {
    graphData,
    filters,
    selectedNodeId,
    selectNode,
    theme,
  } = useGraphStore();

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !graphData) return;

    const colors = themeColors[theme];
    const width = canvas.width;
    const height = canvas.height;

    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    ctx.translate(transformRef.current.x, transformRef.current.y);
    ctx.scale(transformRef.current.k, transformRef.current.k);

    const filteredNodes = graphData.nodes.filter((node) => {
      if (!filters.showDuplicates && node.isDuplicate) return false;
      if (!filters.showUnused && node.isUnused) return false;
      if (node.vulnerabilities.length > 0) {
        const maxSev = node.vulnerabilities.reduce((max, v) => {
          const order = ['critical', 'high', 'medium', 'low', 'none'];
          return order.indexOf(v.severity) > order.indexOf(max) ? v.severity : max;
        }, 'none');
        if (!filters.severity.includes(maxSev as typeof filters.severity[number])) {
          return false;
        }
      }
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        if (!node.name.toLowerCase().includes(query)) return false;
      }
      return true;
    });

    const filteredNodeIds = new Set(filteredNodes.map((n) => n.id));

    const filteredEdges = graphData.edges.filter(
      (edge) => {
        const sourceId = typeof edge.source === 'string' ? edge.source : edge.source.id;
        const targetId = typeof edge.target === 'string' ? edge.target : edge.target.id;
        return filteredNodeIds.has(sourceId) && filteredNodeIds.has(targetId);
      }
    );

    const nodes: SimulationNode[] = filteredNodes.map((n) => ({
      id: n.id,
      name: n.name,
      version: n.version,
      isDirect: n.isDirect,
      vulnerabilities: n.vulnerabilities,
      isDuplicate: n.isDuplicate,
      isUnused: n.isUnused,
      hasCircular: n.hasCircular,
      x: n.x,
      y: n.y,
    }));

    const edges: SimulationEdge[] = filteredEdges.map((e) => ({
      source: typeof e.source === 'string' ? e.source : e.source.id,
      target: typeof e.target === 'string' ? e.target : e.target.id,
      versionRange: e.versionRange,
      isDev: e.isDev,
    }));

    for (const edge of edges) {
      const sourceNode = nodes.find((n) => n.id === edge.source);
      const targetNode = nodes.find((n) => n.id === edge.target);
      if (sourceNode && targetNode) {
        ctx.beginPath();
        ctx.strokeStyle = edge.isDev ? `${colors.edge}60` : colors.edge;
        ctx.lineWidth = 1;
        ctx.moveTo(sourceNode.x!, sourceNode.y!);
        ctx.lineTo(targetNode.x!, targetNode.y!);
        ctx.stroke();
      }
    }

    const nodeRadius = 8;
    for (const node of nodes) {
      if (node.x === undefined || node.y === undefined) continue;

      let fillColor = colors.node;
      if (node.isUnused) fillColor = colors.unused;
      else if (node.isDuplicate) fillColor = colors.duplicate;
      else if (node.vulnerabilities.length > 0) {
        const maxSev = node.vulnerabilities.reduce((max, v) => {
          const order = ['critical', 'high', 'medium', 'low', 'none'];
          return order.indexOf(v.severity) > order.indexOf(max) ? v.severity : max;
        }, 'none');
        fillColor = severityColors[maxSev as keyof typeof severityColors] || colors.node;
      }

      const isSelected = node.id === selectedNodeId;

      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, 2 * Math.PI);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#ffffff' : fillColor;
      ctx.lineWidth = isSelected ? 3 : 2;
      if (node.isUnused) {
        ctx.setLineDash([3, 3]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (node.vulnerabilities.length > 0) {
        ctx.beginPath();
        ctx.arc(node.x + 6, node.y - 6, 4, 0, 2 * Math.PI);
        ctx.fillStyle = severityColors.critical;
        ctx.fill();
        ctx.strokeStyle = colors.background;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (node.isDirect) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, nodeRadius + 3, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [graphData, filters, selectedNodeId, theme]);

  useEffect(() => {
    if (!graphData) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const colors = themeColors[theme];

    const nodes: SimulationNode[] = graphData.nodes.map((n) => ({
      id: n.id,
      name: n.name,
      version: n.version,
      isDirect: n.isDirect,
      vulnerabilities: n.vulnerabilities,
      isDuplicate: n.isDuplicate,
      isUnused: n.isUnused,
      hasCircular: n.hasCircular,
    }));

    const edges: SimulationEdge[] = graphData.edges.map((e) => ({
      source: typeof e.source === 'string' ? e.source : e.source.id,
      target: typeof e.target === 'string' ? e.target : e.target.id,
      versionRange: e.versionRange,
      isDev: e.isDev,
    }));

    const simulation = d3
      .forceSimulation<SimulationNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimulationNode, SimulationEdge>(edges)
          .id((d) => d.id)
          .distance(80)
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(canvas.width / 2, canvas.height / 2))
      .force('collision', d3.forceCollide().radius(20));

    simulation.on('tick', () => {
      draw();
    });

    simulationRef.current = simulation;

    const zoom = d3
      .zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        transformRef.current = event.transform;
        draw();
      });

    d3.select(canvas).call(zoom);

    const handleClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const transformedX = (x - transformRef.current.x) / transformRef.current.k;
      const transformedY = (y - transformRef.current.y) / transformRef.current.k;

      let clickedNode: string | null = null;
      for (const node of nodes) {
        if (node.x === undefined || node.y === undefined) continue;
        const dx = transformedX - node.x;
        const dy = transformedY - node.y;
        if (Math.sqrt(dx * dx + dy * dy) < 15) {
          clickedNode = node.id;
          break;
        }
      }

      selectNode(clickedNode);
    };

    canvas.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver(() => {
      const newRect = container.getBoundingClientRect();
      canvas.width = newRect.width;
      canvas.height = newRect.height;
      simulation.force('center', d3.forceCenter(newRect.width / 2, newRect.height / 2));
      simulation.alpha(0.3).restart();
    });

    resizeObserver.observe(container);

    return () => {
      simulation.stop();
      resizeObserver.disconnect();
      canvas.removeEventListener('click', handleClick);
    };
  }, [graphData, theme, draw, selectNode]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          cursor: 'grab',
        }}
      />
    </div>
  );
}
