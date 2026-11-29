// Build-time prerender entry. scripts/generate-seo.mjs loads this through Vite
// and writes the returned markup into each route's static index.html, so
// crawlers that don't run JavaScript still get the page content. The browser
// then hydrates the same tree (see main.jsx).
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App.jsx';

export function render(url) {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>
  );
}
