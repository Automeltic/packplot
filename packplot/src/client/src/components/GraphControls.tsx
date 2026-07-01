import { useGraphStore } from '../store/graphStore';

export function GraphControls() {
  const { graphData, filters, setFilters } = useGraphStore();

  const handleZoomIn = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const event = new WheelEvent('wheel', { deltaY: -100, bubbles: true });
      canvas.dispatchEvent(event);
    }
  };

  const handleZoomOut = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const event = new WheelEvent('wheel', { deltaY: 100, bubbles: true });
      canvas.dispatchEvent(event);
    }
  };

  const handleReset = () => {
    setFilters({
      severity: ['critical', 'high', 'medium', 'low', 'none'],
      searchQuery: '',
      showDuplicates: true,
      showUnused: true,
      clusterBySeverity: false,
    });
  };

  return (
    <div
      className="graph-controls"
      style={{
        position: 'absolute',
        top: '1rem',
        left: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        zIndex: 10,
      }}
    >
      <button
        className="btn btn-secondary btn-sm"
        onClick={handleZoomIn}
        title="Zoom In"
        style={{
          width: '32px',
          height: '32px',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="11" y1="8" x2="11" y2="14" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </button>
      <button
        className="btn btn-secondary btn-sm"
        onClick={handleZoomOut}
        title="Zoom Out"
        style={{
          width: '32px',
          height: '32px',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </button>
      <button
        className="btn btn-secondary btn-sm"
        onClick={handleReset}
        title="Reset Filters"
        style={{
          width: '32px',
          height: '32px',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
    </div>
  );
}
