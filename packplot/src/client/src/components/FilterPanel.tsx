import { useGraphStore } from '../store/graphStore';

export function FilterPanel() {
  const { filters, setFilters, graphData } = useGraphStore();

  if (!graphData) return null;

  const severityOptions: Array<{ value: typeof filters.severity[number]; label: string }> = [
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ];

  const handleSeverityToggle = (severity: typeof filters.severity[number]) => {
    const newSeverity = filters.severity.includes(severity)
      ? filters.severity.filter((s) => s !== severity)
      : [...filters.severity, severity];
    setFilters({ severity: newSeverity });
  };

  return (
    <div className="filter-panel" style={{
      padding: '1rem',
      background: 'var(--color-bg-secondary)',
      borderBottom: '1px solid var(--color-border)',
    }}>
      <div className="flex flex-col gap-3">
        <div>
          <label className="label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Filter by package name..."
            value={filters.searchQuery}
            onChange={(e) => setFilters({ searchQuery: e.target.value })}
          />
        </div>

        <div>
          <label className="label">Severity Filter</label>
          <div className="flex gap-2 flex-wrap">
            {severityOptions.map(({ value, label }) => (
              <button
                key={value}
                className={`btn btn-sm ${filters.severity.includes(value) ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleSeverityToggle(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Display Options</label>
          <div className="flex gap-2 flex-wrap">
            <button
              className={`btn btn-sm ${filters.showDuplicates ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilters({ showDuplicates: !filters.showDuplicates })}
            >
              Duplicates
            </button>
            <button
              className={`btn btn-sm ${filters.showUnused ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilters({ showUnused: !filters.showUnused })}
            >
              Unused
            </button>
            <button
              className={`btn btn-sm ${filters.clusterBySeverity ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilters({ clusterBySeverity: !filters.clusterBySeverity })}
            >
              Cluster by Severity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
