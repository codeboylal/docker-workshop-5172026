const express = require('express');
const db      = require('../db');
const cache   = require('../cache');

const router = express.Router();

// GET /tasks — list all tasks (Redis cached)
router.get('/', async (req, res) => {
  try {
    const { data: cached, source } = await cache.getCachedTasks();

    if (cached) {
      return res
        .set('X-Cache', 'HIT')
        .set('X-Cache-TTL', '30s')
        .json(cached);
    }

    const result = await db.query(
      'SELECT * FROM tasks ORDER BY created_at DESC'
    );

    await cache.setTasksCache(result.rows);

    res
      .set('X-Cache', 'MISS')
      .set('X-Cache-TTL', '30s')
      .json(result.rows);
  } catch (err) {
    console.error('[tasks] GET / error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /tasks — create task (invalidates cache)
router.post('/', async (req, res) => {
  const { title, description = '', priority = 'medium' } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'title is required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO tasks (title, description, priority)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title.trim(), description.trim(), priority]
    );
    await cache.invalidateTasksCache();
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[tasks] POST / error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /tasks/:id — update status or priority (invalidates cache)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { status, priority, title, description } = req.body;

  const allowed_statuses  = ['todo', 'in-progress', 'done'];
  const allowed_priorities = ['low', 'medium', 'high'];

  if (status  && !allowed_statuses.includes(status))   return res.status(400).json({ error: 'invalid status'   });
  if (priority && !allowed_priorities.includes(priority)) return res.status(400).json({ error: 'invalid priority' });

  try {
    const result = await db.query(
      `UPDATE tasks
       SET status      = COALESCE($1, status),
           priority    = COALESCE($2, priority),
           title       = COALESCE($3, title),
           description = COALESCE($4, description),
           updated_at  = NOW()
       WHERE id = $5
       RETURNING *`,
      [status || null, priority || null, title || null, description || null, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'task not found' });

    await cache.invalidateTasksCache();
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[tasks] PUT /:id error:', err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /tasks/:id — delete task (invalidates cache)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'task not found' });
    await cache.invalidateTasksCache();
    res.json({ deleted: true, id: result.rows[0].id });
  } catch (err) {
    console.error('[tasks] DELETE /:id error:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
