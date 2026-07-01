import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGraphStore } from '../store/graphStore';
import { GraphVisualization } from '../components/GraphVisualization';
import { FilterPanel } from '../components/FilterPanel';

export function HomePage() {
  const navigate = useNavigate();
  const { setAnalysisId, setGraphData, setLoading, setError, loading, error, graphData } = useGraphStore();
  const [inputType, setInputType] = useState<'url' | 'file'>('url');
  const [urlInput, setUrlInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setInputType('file');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && droppedFile.name.endsWith('.json')) {
      setFile(droppedFile);
      setInputType('file');
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (inputType === 'url' && !urlInput.trim()) {
      setError('Please enter a package URL or name');
      return;
    }

    if (inputType === 'file' && !file) {
      setError('Please select a package.json file');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let response: Response;

      if (inputType === 'url') {
        response = await fetch('/api/v1/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inputType: 'url',
            inputValue: urlInput.trim(),
          }),
        });
      } else {
        const formData = new FormData();
        formData.append('file', file!);
        response = await fetch('/api/v1/analyze/upload', {
          method: 'POST',
          body: formData,
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const result = await response.json();

      const graphResponse = await fetch(`/api/v1/analyses/${result.id}/graph`);
      if (!graphResponse.ok) {
        throw new Error('Failed to fetch graph data');
      }

      const graphResult = await graphResponse.json();
      setAnalysisId(result.id);
      setGraphData(graphResult);
      navigate(`/analysis/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [inputType, urlInput, file, setLoading, setError, setAnalysisId, setGraphData, navigate]);

  const loadExample = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputType: 'url',
          inputValue: 'express',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze Express');
      }

      const result = await response.json();
      const graphResponse = await fetch(`/api/v1/analyses/${result.id}/graph`);
      const graphResult = await graphResponse.json();

      setAnalysisId(result.id);
      setGraphData(graphResult);
      navigate(`/analysis/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load example');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setAnalysisId, setGraphData, navigate]);

  return (
    <div className="home-page" style={{ padding: '2rem 1rem' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
            Visualize npm Dependencies
          </h1>
          <p className="text-lg text-secondary" style={{ maxWidth: '600px', margin: '0 auto' }}>
            Upload a package.json or enter a registry URL to generate an interactive graph
            of all dependencies with vulnerability highlighting.
          </p>
        </div>

        {!graphData && !loading && (
          <>
            <div className="card" style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
              <div className="flex gap-2 mb-4">
                <button
                  className={`btn ${inputType === 'url' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setInputType('url')}
                >
                  Registry URL
                </button>
                <button
                  className={`btn ${inputType === 'file' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setInputType('file')}
                >
                  Upload File
                </button>
              </div>

              {inputType === 'url' ? (
                <div>
                  <label className="label" htmlFor="package-url">Package Name or URL</label>
                  <input
                    id="package-url"
                    type="text"
                    className="input"
                    placeholder="e.g., express, lodash, https://registry.npmjs.org/react"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                  />
                </div>
              ) : (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  style={{
                    border: `2px dashed ${isDragging ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-lg)',
                    padding: '2rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s',
                  }}
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <input
                    id="file-input"
                    type="file"
                    accept=".json"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                  {file ? (
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted mt-2">Click to change file</p>
                    </div>
                  ) : (
                    <div>
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" style={{ margin: '0 auto 1rem' }}>
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/>
                        <line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <p className="font-medium">Drop package.json here</p>
                      <p className="text-sm text-muted mt-2">or click to browse</p>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div style={{
                  marginTop: '1rem',
                  padding: '0.75rem',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid var(--color-error)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--color-error)',
                  fontSize: '0.875rem',
                }}>
                  {error}
                </div>
              )}

              <button
                className="btn btn-primary btn-lg w-full mt-4"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="loading-spinner" style={{ width: '16px', height: '16px' }} />
                    Analyzing...
                  </>
                ) : (
                  'Analyze Dependencies'
                )}
              </button>
            </div>

            <div style={{ textAlign: 'center' }}>
              <button
                className="btn btn-secondary"
                onClick={loadExample}
                disabled={loading}
              >
                Try with Express as example
              </button>
            </div>
          </>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div className="loading-spinner" style={{ width: '3rem', height: '3rem', margin: '0 auto 1rem' }} />
            <p className="text-secondary">Analyzing dependencies...</p>
          </div>
        )}
      </div>
    </div>
  );
}
