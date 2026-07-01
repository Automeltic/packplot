import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface SavedAnalysis {
  id: string;
  inputType: 'file' | 'url';
  inputValue: string;
  status: string;
  createdAt: string;
  completedAt?: string;
}

export function SavedAnalysesPage() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token');
    setToken(storedToken);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    fetchAnalyses();
  }, [token]);

  const fetchAnalyses = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/users/me/analyses', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('auth_token');
          setToken(null);
          throw new Error('Please login to view saved analyses');
        }
        throw new Error('Failed to fetch analyses');
      }

      const data = await response.json();
      setAnalyses(data.analyses || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <h2 className="text-xl font-semibold mb-4">Login Required</h2>
          <p className="text-secondary mb-4">Please login to view your saved analyses.</p>
          <div className="flex gap-2 justify-center">
            <Link to="/login" className="btn btn-primary">Login</Link>
            <Link to="/register" className="btn btn-secondary">Register</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem 0' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <p style={{ color: 'var(--color-error)' }}>{error}</p>
          <button className="btn btn-primary mt-4" onClick={fetchAnalyses}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem 1rem' }}>
      <div className="container">
        <h1 className="text-2xl font-bold mb-6">Saved Analyses</h1>

        {analyses.length === 0 ? (
          <div className="card" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" style={{ margin: '0 auto 1rem' }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <line x1="9" y1="15" x2="15" y2="15"/>
            </svg>
            <h2 className="text-lg font-semibold mb-2">No Saved Analyses</h2>
            <p className="text-secondary mb-4">Analyze a package and save it to see it here.</p>
            <Link to="/" className="btn btn-primary">Analyze Package</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1rem', maxWidth: '800px', margin: '0 auto' }}>
            {analyses.map((analysis) => (
              <div
                key={analysis.id}
                className="card flex items-center justify-between"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/analysis/${analysis.id}`)}
              >
                <div>
                  <p className="font-medium">{analysis.inputValue || 'package.json upload'}</p>
                  <p className="text-sm text-muted">
                    {new Date(analysis.createdAt).toLocaleDateString()} at{' '}
                    {new Date(analysis.createdAt).toLocaleTimeString()}
                  </p>
                </div>
                <span className={`badge ${analysis.status === 'completed' ? 'badge-none' : 'badge-medium'}`}>
                  {analysis.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
