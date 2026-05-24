const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'cache',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  retryStrategy: (times) => Math.min(times * 100, 3000),
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

redis.on('connect', () => console.log('[cache] Redis connected'));
redis.on('error',   (err) => console.error('[cache] Redis error:', err.message));

// Stats tracked in memory for the /stats endpoint
const stats = { hits: 0, misses: 0 };

const TASK_LIST_KEY = 'tasks:all';
const TTL_SECONDS   = 30;

async function getCachedTasks() {
  const data = await redis.get(TASK_LIST_KEY);
  if (data) {
    stats.hits++;
    return { data: JSON.parse(data), source: 'cache' };
  }
  stats.misses++;
  return { data: null, source: 'db' };
}

async function setTasksCache(tasks) {
  await redis.setex(TASK_LIST_KEY, TTL_SECONDS, JSON.stringify(tasks));
}

async function invalidateTasksCache() {
  await redis.del(TASK_LIST_KEY);
}

async function healthCheck() {
  await redis.ping();
  return true;
}

function getStats() {
  const total = stats.hits + stats.misses;
  return {
    hits:      stats.hits,
    misses:    stats.misses,
    total,
    hit_rate:  total > 0 ? ((stats.hits / total) * 100).toFixed(1) + '%' : 'N/A',
    ttl_seconds: TTL_SECONDS,
  };
}

module.exports = { getCachedTasks, setTasksCache, invalidateTasksCache, healthCheck, getStats };
