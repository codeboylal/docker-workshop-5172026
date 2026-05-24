const express = require('express');
const os      = require('os');
const fs      = require('fs');

const app     = express();
const PORT    = process.env.PORT    || 3000;
const VERSION = process.env.APP_VERSION || '1.0';
const COLOR   = process.env.APP_COLOR  || '#7c6fff';

// Docker Swarm injects secrets as files at /run/secrets/<name>
function readSecret(name) {
  try {
    return fs.readFileSync(`/run/secrets/${name}`, 'utf8').trim();
  } catch {
    return process.env[name.toUpperCase()] || '(not set)';
  }
}

let requestCount = 0;

app.get('/', (req, res) => {
  requestCount++;
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Swarm Demo</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { background:#0b0b18; color:#e2e2f0; font-family:monospace;
           display:flex; align-items:center; justify-content:center; min-height:100vh; }
    .card { border:2px solid ${COLOR}; border-radius:14px; padding:40px 50px;
            text-align:center; box-shadow:0 0 40px ${COLOR}44; min-width:380px;
            background:#13132a; }
    .version-badge { display:inline-block; background:${COLOR}22; color:${COLOR};
                     border:1px solid ${COLOR}55; padding:4px 12px; border-radius:20px;
                     font-size:.8rem; margin-bottom:20px; }
    h2 { font-size:1.8rem; color:${COLOR}; margin-bottom:24px; word-break:break-all; }
    .grid { display:grid; gap:8px; }
    .row { display:flex; justify-content:space-between; gap:16px;
           background:#0b0b18; padding:8px 12px; border-radius:6px; }
    .lbl { color:#888; }
    .val { color:#e2e2f0; font-weight:600; }
    .secret-row { background:#1c1c0a; border:1px solid #443300; }
    .secret-row .lbl { color:#a88000; }
    .secret-row .val { color:#ffd32a; }
  </style>
</head>
<body>
  <div class="card">
    <div class="version-badge">v${VERSION}</div>
    <h2>${os.hostname()}</h2>
    <div class="grid">
      <div class="row"><span class="lbl">Container</span><span class="val">${os.hostname()}</span></div>
      <div class="row"><span class="lbl">Version</span><span class="val">${VERSION}</span></div>
      <div class="row"><span class="lbl">Requests (this replica)</span><span class="val">${requestCount}</span></div>
      <div class="row"><span class="lbl">Uptime</span><span class="val">${Math.floor(process.uptime())}s</span></div>
      <div class="row"><span class="lbl">Time</span><span class="val">${new Date().toISOString()}</span></div>
      <div class="row secret-row">
        <span class="lbl">🔐 Secret (api_key)</span>
        <span class="val">${readSecret('api_key').slice(0, 6)}••••</span>
      </div>
    </div>
  </div>
</body>
</html>`);
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: VERSION, hostname: os.hostname() });
});

app.get('/api/info', (req, res) => {
  requestCount++;
  res.json({
    hostname:     os.hostname(),
    version:      VERSION,
    requestCount,
    uptime:       Math.floor(process.uptime()),
    timestamp:    new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`[${os.hostname()}] App v${VERSION} on :${PORT}`);
});

process.on('SIGTERM', () => {
  console.log(`[${os.hostname()}] SIGTERM — graceful shutdown`);
  process.exit(0);
});
