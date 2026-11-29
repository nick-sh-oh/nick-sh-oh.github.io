import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { SunIcon, MoonIcon } from './icons.jsx';

function getInitialTheme() {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  }
  return 'light';
}

// The page is prerendered at build time, when the visitor's theme is unknown,
// so the markup must not depend on it: both icons are always rendered and CSS
// shows the right one from <html data-theme> (set before first paint by the
// inline script in index.html). `theme` stays null until mounted so hydration
// matches the prerendered HTML; the label then updates to the real theme.
function ThemeToggle() {
  const [theme, setTheme] = useState(null);

  useEffect(() => {
    setTheme(getInitialTheme());
  }, []);

  useEffect(() => {
    if (!theme) return;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {}
  }, [theme]);

  const toggle = () => setTheme((t) => ((t ?? getInitialTheme()) === 'dark' ? 'light' : 'dark'));
  const label = theme ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode` : 'Toggle colour theme';

  return (
    <button className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <SunIcon className="icon-sun" />
      <MoonIcon className="icon-moon" />
    </button>
  );
}

// Hide the header when scrolling down, reveal on scroll up (socius.org pattern).
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > lastY && y > 100);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return hidden;
}

export default function Layout({ children }) {
  const headerHidden = useHideOnScroll();

  return (
    <div className="site">
      <header className={`site-header${headerHidden ? ' header-hidden' : ''}`}>
        <nav className="nav">
          <div className="nav-brand">
            <NavLink to="/">Nick (Seungheon) Oh</NavLink>
          </div>
          <div className="nav-links">
            <NavLink to="/" end>
              About
            </NavLink>
            <NavLink to="/publications">Publications</NavLink>
            <NavLink to="/teaching">Teaching</NavLink>
            <NavLink to="/projects">Projects</NavLink>
            <NavLink to="/cv">CV</NavLink>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main className="content">{children}</main>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Nick (Seungheon) Oh</span>
        <span className="footer-sep">·</span>
        <span>
          Built with <a href="https://react.dev/">React</a> &amp;{' '}
          <a href="https://vitejs.dev/">Vite</a>, hosted on{' '}
          <a href="https://pages.github.com/">GitHub Pages</a>
        </span>
      </footer>
    </div>
  );
}
