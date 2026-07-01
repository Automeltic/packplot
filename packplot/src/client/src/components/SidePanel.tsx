import { useGraphStore } from '../store/graphStore';

const severityColors = {
  critical: 'var(--color-critical)',
  high: 'var(--color-high)',
  medium: 'var(--color-medium)',
  low: 'var(--color-low)',
  none: 'var(--color-none)',
};

export function SidePanel() {
  const { graphData, selectedNodeId, selectNode } = useGraphStore();

  if (!selectedNodeId || !graphData) {
    return (
      <div
        className="side-panel"
        style={{
          width: '320px',
          borderLeft: '1px solid var(--color-border)',
          background: 'var(--color-bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
        }}
      >
        <p className="text-muted text-center text-sm">
          Click on a node to see package details
        </p>
      </div>
    );
  }

  const node = graphData.nodes.find((n) => n.id === selectedNodeId);

  if (!node) {
    return null;
  }

  const incomingEdges = graphData.edges.filter((e) => {
    const targetId = typeof e.target === 'string' ? e.target : e.target.id;
    return targetId === selectedNodeId;
  });

  const outgoingEdges = graphData.edges.filter((e) => {
    const sourceId = typeof e.source === 'string' ? e.source : e.source.id;
    return sourceId === selectedNodeId;
  });

  const parentPackages = incomingEdges.map((e) => {
    const sourceId = typeof e.source === 'string' ? e.source : e.source.id;
    return graphData.nodes.find((n) => n.id === sourceId);
  }).filter(Boolean);

  const childPackages = outgoingEdges.map((e) => {
    const targetId = typeof e.target === 'string' ? e.target : e.target.id;
    return graphData.nodes.find((n) => n.id === targetId);
  }).filter(Boolean);

  return (
    <div
      className="side-panel"
      style={{
        width: '360px',
        borderLeft: '1px solid var(--color-border)',
        background: 'var(--color-bg-secondary)',
        overflow: 'auto',
      }}
    >
      <div style={{ padding: '1rem' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">Package Details</h3>
          <button
            onClick={() => selectNode(null)}
            className="btn btn-sm btn-secondary"
            aria-label="Close panel"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <h4 className="font-semibold" style={{ fontSize: '1.125rem' }}>{node.name}</h4>
          <p className="text-sm text-muted">v{node.version}</p>
        </div>

        {node.description && (
          <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>
            {node.description}
          </p>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          {node.isDirect && (
            <span className="badge" style={{ background: 'var(--color-primary)', color: 'white' }}>
              Direct
            </span>
          )}
          {node.isDuplicate && (
            <span className="badge badge-duplicate">
              Duplicate
            </span>
          )}
          {node.isUnused && (
            <span className="badge badge-unused">
              Unused
            </span>
          )}
          {node.hasCircular && (
            <span className="badge" style={{ background: 'var(--color-warning)', color: 'white' }}>
              Circular
            </span>
          )}
          {node.license && (
            <span className="badge" style={{ background: 'var(--color-bg-tertiary)', color: 'var(--color-text-secondary)' }}>
              {node.license}
            </span>
          )}
        </div>

        {node.vulnerabilities.length > 0 && (
          <div className="mb-4">
            <h5 className="font-semibold text-sm mb-2">Vulnerabilities ({node.vulnerabilities.length})</h5>
            <div style={{ maxHeight: '200px', overflow: 'auto' }}>
              {node.vulnerabilities.map((vuln, idx) => (
                <div
                  key={idx}
                  className="card"
                  style={{
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    borderLeft: `3px solid ${severityColors[vuln.severity]}`,
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="badge"
                      style={{
                        background: severityColors[vuln.severity],
                        color: 'white',
                        fontSize: '0.625rem',
                      }}
                    >
                      {vuln.severity.toUpperCase()}
                    </span>
                    <span className="text-xs font-mono">{vuln.cveId || vuln.id}</span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {vuln.summary}
                  </p>
                  {vuln.fixedVersion && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-success)' }}>
                      Fixed in: {vuln.fixedVersion}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {parentPackages.length > 0 && (
          <div className="mb-4">
            <h5 className="font-semibold text-sm mb-2">Dependents ({parentPackages.length})</h5>
            <div className="flex flex-wrap gap-1">
              {parentPackages.slice(0, 10).map((pkg) => (
                <span
                  key={pkg!.id}
                  className="badge"
                  style={{
                    background: 'var(--color-bg-tertiary)',
                    color: 'var(--color-text-secondary)',
                    fontSize: '0.75rem',
                  }}
                >
                  {pkg!.name}
                </span>
              ))}
              {parentPackages.length > 10 && (
                <span className="text-xs text-muted">+{parentPackages.length - 10} more</span>
              )}
            </div>
          </div>
        )}

        {childPackages.length > 0 && (
          <div className="mb-4">
            <h5 className="font-semibold text-sm mb-2">Dependencies ({childPackages.length})</h5>
            <div className="flex flex-wrap gap-1">
              {childPackages.slice(0, 10).map((pkg) => (
                <span
                  key={pkg!.id}
                  className="badge"
                  style={{
                    background: 'var(--color-bg-tertiary)',
                    color: 'var(--color-text-secondary)',
                    fontSize: '0.75rem',
                  }}
                >
                  {pkg!.name}
                </span>
              ))}
              {childPackages.length > 10 && (
                <span className="text-xs text-muted">+{childPackages.length - 10} more</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
