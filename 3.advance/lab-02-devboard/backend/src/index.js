const express = require('express');
const cors    = require('cors');
const db      = require('./db');
const cache   = require('./cache');
const tasks   = require('./routes/tasks');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ── Timing middleware ──────────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  const _end = res.end.bind(res);
  res.end = function (...args) {
    res.setHeader('X-Response-Time', `${Date.now() - start}ms`);
    return _end(...args);
  };
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use('/tasks', tasks);

// Health — checks DB + Redis
app.get('/health', async (req, res) => {
  const checks = { api: true, db: false, cache: false };
  try { checks.db    = await db.healthCheck();    } catch (_) { /* */ }
  try { checks.cache = await cache.healthCheck(); } catch (_) { /* */ }
  const healthy = checks.db && checks.cache;
  res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'degraded', checks });
});

// Cache stats — great teaching moment
app.get('/stats', (req, res) => {
  res.json({ cache: cache.getStats() });
});

// ── Start ──────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[api] TaskFlow backend listening on :${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('[api] SIGTERM — shutting down');
  process.exit(0);
});
