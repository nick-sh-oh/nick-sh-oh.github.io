import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// Production pages ship prerendered markup for their own route (see
// scripts/generate-seo.mjs), so hydrate it. Render from scratch instead when
// there is none (dev server) or when the 404.html fallback restored a different
// URL than the one this HTML was prerendered for (flag set in index.html).
if (container.hasChildNodes() && !window.__spaRedirected) {
  ReactDOM.hydrateRoot(container, app);
} else {
  ReactDOM.createRoot(container).render(app);
}
