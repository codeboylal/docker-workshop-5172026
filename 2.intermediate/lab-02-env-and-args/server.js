// Simple Express server that reads configuration from environment variables.
// This is the "12-factor app" pattern: store config in the environment.
const express = require('express');

const app = express();

// Read environment variables — with defaults for local development
const PORT       = process.env.PORT       || 3000;
const APP_NAME   = process.env.APP_NAME   || 'My App';
const NODE_ENV   = process.env.NODE_ENV   || 'development';
const THEME      = process.env.THEME      || '#2563eb';
const VERSION    = process.env.VERSION    || '0.0.1';

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_NAME}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', sans-serif; background: #0f172a;
      color: #e2e8f0; display: flex; align-items: center;
      justify-content: center; min-height: 100vh;
    }
    .card {
      background: #1e293b; border-radius: 20px; padding: 3rem;
      max-width: 560px; width: 90%; text-align: center;
      border: 1px solid #334155;
    }
    .header {
      background: ${THEME}; border-radius: 12px;
      padding: 2rem; margin-bottom: 2rem;
    }
    h1 { font-size: 2rem; font-weight: 800; }
    .env-grid {
      display: grid; grid-template-columns: auto 1fr;
      gap: 0.5rem 1rem; text-align: left; margin-bottom: 1.5rem;
    }
    .key { color: #94a3b8; font-size: 0.8rem; font-weight: 600; font-family: monospace; }
    .val { color: #e2e8f0; font-size: 0.875rem; font-family: monospace; }
    .env-badge {
      display: inline-block; padding: 0.25rem 0.75rem;
      border-radius: 999px; font-size: 0.7rem; font-weight: 700;
      background: ${NODE_ENV === 'production' ? '#16a34a' : '#d97706'};
      color: white; text-transform: uppercase;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>${APP_NAME}</h1>
      <p style="color:rgba(255,255,255,0.8);margin-top:0.5rem">v${VERSION}</p>
    </div>
    <div class="env-grid">
      <span class="key">NODE_ENV</span>  <span class="val"><span class="env-badge">${NODE_ENV}</span></span>
      <span class="key">PORT</span>      <span class="val">${PORT}</span>
      <span class="key">APP_NAME</span>  <span class="val">${APP_NAME}</span>
      <span class="key">VERSION</span>   <span class="val">${VERSION}</span>
      <span class="key">THEME</span>     <span class="val">${THEME}</span>
    </div>
    <p style="color:#64748b;font-size:0.75rem">Change these with -e, --env-file, or ENV in Dockerfile</p>
  </div>
</body>
</html>`);
});

app.get('/api/env', (req, res) => {
  res.json({ APP_NAME, NODE_ENV, PORT, VERSION, THEME });
});

app.listen(PORT, () => {
  console.log(`[${NODE_ENV.toUpperCase()}] ${APP_NAME} v${VERSION} running on port ${PORT}`);
});
