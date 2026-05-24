const express = require('express');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const VERSION = process.env.APP_VERSION || '1.0';

let requestCount = 0;

// Deterministic color from hostname (so each container has a unique color)
function hostnameColor(hostname) {
  let hash = 0;
  for (let i = 0; i < hostname.length; i++) {
    hash = hostname.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 45%)`;
}

const HOSTNAME = os.hostname();
const COLOR    = hostnameColor(HOSTNAME);

app.get('/', (req, res) => {
  requestCount++;
  res.setHeader('X-Served-By', HOSTNAME);
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Docker LB Demo</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: #0d0d1a;
      color: #fff;
      font-family: 'Courier New', monospace;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: #1a1a2e;
      border: 2px solid ${COLOR};
      border-radius: 12px;
      padding: 40px 50px;
      text-align: center;
      box-shadow: 0 0 40px ${COLOR}55;
      min-width: 400px;
    }
    .dot {
      width: 60px; height: 60px;
      border-radius: 50%;
      background: ${COLOR};
      margin: 0 auto 20px;
      box-shadow: 0 0 20px ${COLOR};
    }
    h1 { font-size: 1.1rem; color: #aaa; margin-bottom: 8px; letter-spacing: 3px; text-transform: uppercase; }
    .hostname { font-size: 1.8rem; color: ${COLOR}; margin-bottom: 24px; word-break: break-all; }
    .meta { display: grid; gap: 8px; }
    .row { display: flex; justify-content: space-between; gap: 20px; padding: 8px 12px; background: #0d0d1a; border-radius: 6px; }
    .label { color: #888; }
    .value { color: #e0e0ff; font-weight: bold; }
    .hint { margin-top: 20px; font-size: 0.75rem; color: #555; }
  </style>
</head>
<body>
  <div class="card">
    <div class="dot"></div>
    <h1>Served By</h1>
    <div class="hostname">${HOSTNAME}</div>
    <div class="meta">
      <div class="row"><span class="label">Requests (this container)</span><span class="value">${requestCount}</span></div>
      <div class="row"><span class="label">Version</span><span class="value">${VERSION}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${new Date().toISOString()}</span></div>
    </div>
    <p class="hint">Refresh to see round-robin switching between containers</p>
  </div>
</body>
</html>`);
});

app.get('/api/info', (req, res) => {
  requestCount++;
  res.setHeader('X-Served-By', HOSTNAME);
  res.json({ hostname: HOSTNAME, requestCount, version: VERSION, ts: Date.now() });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', hostname: HOSTNAME });
});

app.listen(PORT, () => {
  console.log(`[${HOSTNAME}] App v${VERSION} listening on :${PORT}`);
});
