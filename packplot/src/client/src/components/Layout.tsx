import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useGraphStore } from '../store/graphStore';

export function Layout() {
  const navigate = useNavigate();
  const { theme, setTheme } = useGraphStore();

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        background: 'var(--color-bg-secondary)',
        borderBottom: '1px solid var(--color-border)',
        padding: '0.75rem 1rem',
      }}>
        <div className="container flex items-center justify-between">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="var(--color-primary)" strokeWidth="2" fill="none"/>
              <circle cx="10" cy="12" r="3" fill="var(--color-primary)"/>
              <circle cx="22" cy="12" r="3" fill="var(--color-critical)"/>
              <circle cx="16" cy="22" r="3" fill="var(--color-success)"/>
              <line x1="10" y1="12" x2="22" y2="12" stroke="var(--color-border)" strokeWidth="1"/>
              <line x1="10" y1="12" x2="16" y2="22" stroke="var(--color-border)" strokeWidth="1"/>
              <line x1="22" y1="12" x2="16" y2="22" stroke="var(--color-border)" strokeWidth="1"/>
            </svg>
            <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--color-text-primary)' }}>PackPlot</span>
          </Link>

          <nav className="flex items-center gap-4">
            <Link to="/" className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Home</Link>
            <Link to="/saved" className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Saved</Link>
            <button
              onClick={toggleTheme}
              className="btn btn-secondary btn-sm"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/>
                  <line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/>
                  <line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer style={{
        background: 'var(--color-bg-secondary)',
        borderTop: '1px solid var(--color-border)',
        padding: '1rem',
        textAlign: 'center',
      }}>
        <p className="text-sm text-muted">PackPlot - Interactive Dependency Graph Visualizer</p>
      </footer>
    </div>
  );
}
