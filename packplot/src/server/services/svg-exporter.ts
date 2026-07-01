import type { GraphData, PackageInfo } from './types.js';

interface SVGExportOptions {
  width?: number;
  height?: number;
  showLabels?: boolean;
  theme?: 'light' | 'dark';
}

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

export class SVGExporter {
  export(graphData: GraphData, options: SVGExportOptions = {}): string {
    const {
      width = 1200,
      height = 800,
      showLabels = true,
      theme = 'light',
    } = options;

    const colors = themeColors[theme];
    const nodePositions = this.calculateNodePositions(graphData.nodes, width, height);

    const svgParts: string[] = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      `<style>`,
      `  .node { stroke-width: 2px; }`,
      `  .edge { stroke-opacity: 0.6; fill: none; }`,
      `  .label { font-family: system-ui, sans-serif; font-size: 10px; }`,
      `  .title { font-family: system-ui, sans-serif; font-size: 14px; font-weight: bold; }`,
      `  .metadata { font-family: system-ui, sans-serif; font-size: 11px; }`,
      `</style>`,
      `<rect width="100%" height="100%" fill="${colors.background}"/>`,
    ];

    svgParts.push(`<text x="20" y="30" class="title" fill="${colors.text}">PackPlot Dependency Graph</text>`);
    svgParts.push(`<text x="20" y="50" class="metadata" fill="${colors.text}">Nodes: ${graphData.metadata.totalNodes} | Edges: ${graphData.metadata.totalEdges} | Vulnerable: ${graphData.metadata.vulnerableCount} | Duplicates: ${graphData.metadata.duplicateCount} | Unused: ${graphData.metadata.unusedCount}</text>`);

    svgParts.push(`<g id="edges">`);
    for (const edge of graphData.edges) {
      const sourcePos = nodePositions.get(edge.source);
      const targetPos = nodePositions.get(edge.target);
      if (sourcePos && targetPos) {
        const strokeColor = edge.isDev ? `${colors.edge}80` : colors.edge;
        svgParts.push(
          `<line x1="${sourcePos.x}" y1="${sourcePos.y}" x2="${targetPos.x}" y2="${targetPos.y}" stroke="${strokeColor}" stroke-width="1" class="edge"/>`
        );
      }
    }
    svgParts.push(`</g>`);

    svgParts.push(`<g id="nodes">`);
    for (const node of graphData.nodes) {
      const pos = nodePositions.get(node.id);
      if (!pos) continue;

      const fillColor = this.getNodeColor(node, colors);
      const strokeColor = node.isDuplicate ? colors.duplicate : fillColor;
      const strokeDash = node.isUnused ? '5,5' : 'none';

      svgParts.push(
        `<circle cx="${pos.x}" cy="${pos.y}" r="8" fill="${fillColor}" stroke="${strokeColor}" stroke-dasharray="${strokeDash}" class="node"/>`
      );

      if (node.vulnerabilities.length > 0) {
        const maxSeverity = this.getMaxSeverity(node.vulnerabilities);
        const severityColor = severityColors[maxSeverity];
        svgParts.push(
          `<circle cx="${pos.x + 6}" cy="${pos.y - 6}" r="4" fill="${severityColor}" stroke="${colors.background}" stroke-width="1"/>`
        );
      }

      if (showLabels) {
        svgParts.push(
          `<text x="${pos.x}" y="${pos.y + 20}" text-anchor="middle" class="label" fill="${colors.text}">${node.name}</text>`
        );
        svgParts.push(
          `<text x="${pos.x}" y="${pos.y + 32}" text-anchor="middle" class="label" fill="${colors.text}" opacity="0.7">${node.version}</text>`
        );
      }
    }
    svgParts.push(`</g>`);

    svgParts.push(`<g id="legend" transform="translate(${width - 150}, 20)">`);
    svgParts.push(`<text x="0" y="0" class="title" fill="${colors.text}">Legend</text>`);
    const legendItems = [
      { color: severityColors.critical, label: 'Critical' },
      { color: severityColors.high, label: 'High' },
      { color: severityColors.medium, label: 'Medium' },
      { color: severityColors.low, label: 'Low' },
      { color: colors.node, label: 'Safe' },
      { color: colors.duplicate, label: 'Duplicate' },
      { color: colors.unused, label: 'Unused' },
    ];
    legendItems.forEach((item, i) => {
      svgParts.push(`<circle cx="10" cy="${20 + i * 18}" r="5" fill="${item.color}"/>`);
      svgParts.push(`<text x="25" y="${24 + i * 18}" class="label" fill="${colors.text}">${item.label}</text>`);
    });
    svgParts.push(`</g>`);

    svgParts.push(`</svg>`);
    return svgParts.join('\n');
  }

  private calculateNodePositions(
    nodes: PackageInfo[],
    width: number,
    height: number
  ): Map<string, { x: number; y: number }> {
    const positions = new Map<string, { x: number; y: number }>();

    if (nodes.length === 0) return positions;

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 3;

    nodes.forEach((node, index) => {
      if (index === 0) {
        positions.set(node.id, { x: centerX, y: centerY });
      } else {
        const angle = (2 * Math.PI * index) / nodes.length;
        const r = radius * (0.5 + Math.random() * 0.5);
        positions.set(node.id, {
          x: centerX + r * Math.cos(angle),
          y: centerY + r * Math.sin(angle),
        });
      }
    });

    return positions;
  }

  private getNodeColor(node: PackageInfo, colors: { node: string; unused: string; duplicate: string }): string {
    if (node.isUnused) return colors.unused;
    if (node.isDuplicate) return colors.duplicate;

    if (node.vulnerabilities.length > 0) {
      const maxSeverity = this.getMaxSeverity(node.vulnerabilities);
      return severityColors[maxSeverity];
    }

    return colors.node;
  }

  private getMaxSeverity(vulnerabilities: { severity: string }[]): string {
    const severityOrder = ['critical', 'high', 'medium', 'low', 'none'];
    let max = 'none';
    for (const vuln of vulnerabilities) {
      const idx = severityOrder.indexOf(vuln.severity);
      if (idx > severityOrder.indexOf(max)) {
        max = vuln.severity;
      }
    }
    return max;
  }
}

export const defaultSVGExporter = new SVGExporter();
