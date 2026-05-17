// This script simulates a build step (like webpack, vite, gatsby, jekyll, etc.)
// It reads config.json and generates a production-ready index.html in dist/
const fs = require('fs');
const path = require('path');

const config = require('./config.json');

const topicsHtml = config.topics
  .map(t => `<li><span class="dot"></span>${t}</li>`)
  .join('\n      ');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      color: #e2e8f0;
      display: flex; align-items: center; justify-content: center; min-height: 100vh;
    }
    .card {
      background: #1e293b;
      border-radius: 20px; padding: 3rem;
      max-width: 600px; width: 90%; text-align: center;
      border: 1px solid #334155;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
    }
    .stage-badge {
      display: inline-flex; align-items: center; gap: 0.4rem;
      background: #7c3aed; color: white;
      border-radius: 999px; padding: 0.3rem 1rem;
      font-size: 0.75rem; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.05em;
      margin-bottom: 1.5rem;
    }
    h1 { font-size: 2.2rem; font-weight: 800; margin-bottom: 0.5rem; }
    .by { color: #94a3b8; margin-bottom: 2rem; }
    .topics {
      list-style: none; text-align: left;
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 0.6rem; margin-bottom: 2rem;
    }
    .topics li {
      background: #0f172a; border: 1px solid #334155;
      border-radius: 8px; padding: 0.6rem 0.8rem;
      display: flex; align-items: center; gap: 0.6rem;
      font-size: 0.875rem;
    }
    .dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #7c3aed; flex-shrink: 0;
    }
    .meta {
      background: #0f172a; border-radius: 10px;
      padding: 1rem; font-size: 0.75rem;
      color: #64748b; line-height: 1.8; text-align: left;
    }
    .meta span { color: #94a3b8; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="stage-badge">⚡ Multi-Stage Build</div>
    <h1>${config.title}</h1>
    <p class="by">by ${config.instructor}</p>
    <ul class="topics">
      ${topicsHtml}
    </ul>
    <div class="meta">
      <div><span>Built at:</span> ${new Date().toISOString()}</div>
      <div><span>Served by:</span> nginx:alpine (Stage 2)</div>
      <div><span>Builder:</span> node:20-alpine (Stage 1 — discarded)</div>
      <div><span>Final image size:</span> ~45MB (vs ~180MB without multi-stage)</div>
    </div>
  </div>
</body>
</html>`;

const distDir = path.join(__dirname, 'dist');
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'index.html'), html);
console.log('Build complete → dist/index.html');
