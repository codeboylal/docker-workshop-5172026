import { useState, useEffect, useCallback } from 'react'

const API = '/api/tasks'

const COLUMNS = [
  { id: 'todo',        label: 'To Do',       icon: '📋', next: 'in-progress' },
  { id: 'in-progress', label: 'In Progress',  icon: '⚡', next: 'done'       },
  { id: 'done',        label: 'Done',         icon: '✅', next: null          },
]

const PRIORITY_META = {
  high:   { label: 'HIGH',   cls: 'p-high'   },
  medium: { label: 'MED',    cls: 'p-medium' },
  low:    { label: 'LOW',    cls: 'p-low'    },
}

export default function App() {
  const [tasks,      setTasks]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)
  const [cacheInfo,  setCacheInfo]  = useState({ status: '—', rateLimit: '—' })
  const [showForm,   setShowForm]   = useState(false)
  const [form,       setForm]       = useState({ title: '', description: '', priority: 'medium' })
  const [submitting, setSubmitting] = useState(false)
  const [stats,      setStats]      = useState(null)

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(API)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const cacheStatus = res.headers.get('X-Cache') || '?'
      const rateLimit   = res.headers.get('RateLimit-Remaining') ||
                          res.headers.get('X-RateLimit-Remaining-Minute') || '?'
      setCacheInfo({ status: cacheStatus, rateLimit })

      const data = await res.json()
      setTasks(data)
      setLoading(false)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats')
      if (res.ok) setStats(await res.json())
    } catch (_) { /* ignore */ }
  }, [])

  useEffect(() => {
    fetchTasks()
    fetchStats()
  }, [fetchTasks, fetchStats])

  const moveTask = async (id, newStatus) => {
    try {
      const res = await fetch(`${API}/${id}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error('Update failed')
      await fetchTasks()
      await fetchStats()
    } catch (err) { alert(err.message) }
  }

  const deleteTask = async (id) => {
    if (!confirm('Delete this task?')) return
    try {
      await fetch(`${API}/${id}`, { method: 'DELETE' })
      await fetchTasks()
      await fetchStats()
    } catch (err) { alert(err.message) }
  }

  const createTask = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch(API, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Create failed')
      setForm({ title: '', description: '', priority: 'medium' })
      setShowForm(false)
      await fetchTasks()
      await fetchStats()
    } catch (err) { alert(err.message) }
    finally { setSubmitting(false) }
  }

  if (loading) return <div className="splash">Loading TaskFlow...</div>
  if (error)   return <div className="splash error">Error: {error}</div>

  return (
    <div className="app">

      {/* ── Header ── */}
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">🗂️</span>
          <span className="brand-name">TaskFlow</span>
          <span className="brand-sub">DevBoard</span>
        </div>
        <div className="meta-pills">
          <div className={`pill ${cacheInfo.status === 'HIT' ? 'pill-hit' : 'pill-miss'}`}>
            <span className="pill-dot" />
            Redis {cacheInfo.status}
          </div>
          <div className="pill pill-kong">
            <span className="pill-dot" />
            Kong RL: {cacheInfo.rateLimit} left
          </div>
          {stats && (
            <div className="pill pill-stats">
              Hit rate: {stats.cache?.hit_rate || '—'}
            </div>
          )}
        </div>
        <button className="btn-new" onClick={() => setShowForm(v => !v)}>
          {showForm ? '✕ Cancel' : '+ New Task'}
        </button>
      </header>

      {/* ── New task form ── */}
      {showForm && (
        <form className="task-form" onSubmit={createTask}>
          <input
            className="input"
            placeholder="Task title *"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            required
          />
          <input
            className="input"
            placeholder="Description (optional)"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
          <div className="form-row">
            <select className="input select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
              <option value="high">🔴 High priority</option>
              <option value="medium">🟡 Medium priority</option>
              <option value="low">🟢 Low priority</option>
            </select>
            <button className="btn-submit" type="submit" disabled={submitting}>
              {submitting ? 'Creating…' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      {/* ── Kanban board ── */}
      <main className="board">
        {COLUMNS.map(col => {
          const colTasks = tasks.filter(t => t.status === col.id)
          return (
            <section key={col.id} className={`column col-${col.id}`}>
              <div className="col-header">
                <span className="col-icon">{col.icon}</span>
                <span className="col-title">{col.label}</span>
                <span className="col-count">{colTasks.length}</span>
              </div>

              <div className="cards">
                {colTasks.length === 0 && (
                  <div className="empty">No tasks here</div>
                )}
                {colTasks.map(task => (
                  <div key={task.id} className="card">
                    <div className="card-top">
                      <span className={`priority-badge ${PRIORITY_META[task.priority]?.cls}`}>
                        {PRIORITY_META[task.priority]?.label}
                      </span>
                      <button className="btn-del" onClick={() => deleteTask(task.id)} title="Delete">×</button>
                    </div>
                    <p className="card-title">{task.title}</p>
                    {task.description && <p className="card-desc">{task.description}</p>}
                    <div className="card-footer">
                      <span className="card-date">
                        {new Date(task.created_at).toLocaleDateString()}
                      </span>
                      {col.next && (
                        <button
                          className="btn-move"
                          onClick={() => moveTask(task.id, col.next)}
                        >
                          Move →
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </main>

      {/* ── Footer ── */}
      <footer className="footer">
        <span>Stack: React · Express · PostgreSQL · Redis · Kong · Dozzle</span>
        <a href="http://localhost:8888" target="_blank" rel="noopener noreferrer" className="footer-link">
          📊 Live Logs (Dozzle) →
        </a>
        <a href="http://localhost:8001" target="_blank" rel="noopener noreferrer" className="footer-link">
          🔁 Kong Admin →
        </a>
      </footer>
    </div>
  )
}
