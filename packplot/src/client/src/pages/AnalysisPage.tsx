import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGraphStore } from '../store/graphStore';
import { GraphVisualization } from '../components/GraphVisualization';
import { FilterPanel } from '../components/FilterPanel';
import { SidePanel } from '../components/SidePanel';

export function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    graphData,
    setAnalysisId,
    setGraphData,
    loading,
    setLoading,
    error,
    setError,
    theme,
  } = useGraphStore();

  useEffect(() => {
    if (id) {
      setAnalysisId(id);
      fetchGraphData(id);
    }
    return () => {
      setAnalysisId(null);
      setGraphData(null);
    };
  }, [id]);

  const fetchGraphData = async (analysisId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/v1/analyses/${analysisId}/graph`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Analysis not found');
        }
        throw new Error('Failed to fetch graph data');
      }

      const data = await response.json();
      setGraphData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analysis');
    } finally {
      setLoading(false);
    }
  };

  const handleExportSVG = async () => {
    if (!id) return;

    try {
      const response = await fetch(`/api/v1/analyses/${id}/export?theme=${theme}`);
      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `packplot-${id}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export SVG');
    }
  };

  const handleShare = async () => {
    if (!id) return;

    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    } catch {
      prompt('Copy this link:', url);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 120px)' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="loading-spinner" style={{ width: '3rem', height: '3rem', margin: '0 auto 1rem' }} />
          <p className="text-secondary">Loading graph...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <h2 className="text-xl font-semibold mb-4" style={{ color: 'var(--color-error)' }}>Error</h2>
          <p className="text-secondary mb-4">{error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!graphData) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <h2 className="text-xl font-semibold mb-4">No Data</h2>
          <p className="text-secondary mb-4">No graph data available for this analysis.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between p-3 bg-secondary border-bottom">
          <div>
            <h2 className="font-semibold">Dependency Graph</h2>
            <p className="text-sm text-muted">
              {graphData.metadata.totalNodes} nodes, {graphData.metadata.totalEdges} edges
              {graphData.metadata.vulnerableCount > 0 && (
                <span style={{ color: 'var(--color-error)', marginLeft: '0.5rem' }}>
                  • {graphData.metadata.vulnerableCount} vulnerable
                </span>
              )}
              {graphData.metadata.duplicateCount > 0 && (
                <span style={{ color: 'var(--color-duplicate)', marginLeft: '0.5rem' }}>
                  • {graphData.metadata.duplicateCount} duplicates
                </span>
              )}
              {graphData.metadata.unusedCount > 0 && (
                <span style={{ color: 'var(--color-unused)', marginLeft: '0.5rem' }}>
                  • {graphData.metadata.unusedCount} unused
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" onClick={handleShare}>
              Share
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleExportSVG}>
              Export SVG
            </button>
          </div>
        </div>

        <div style={{ flex: 1, position: 'relative', background: theme === 'dark' ? '#0f172a' : '#ffffff' }}>
          <GraphVisualization />
        </div>
      </div>

      <SidePanel />
    </div>
  );
}
