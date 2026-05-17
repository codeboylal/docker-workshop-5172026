import { useState, useEffect } from 'react'
import './App.css'

const COLUMNS = [
  { id: 'went-well', label: 'Went Well',         emoji: '✅', color: '#22c55e' },
  { id: 'improve',   label: 'Needs Improvement', emoji: '⚠️', color: '#f59e0b' },
  { id: 'action',    label: 'Action Items',       emoji: '🎯', color: '#3b82f6' },
]

export default function App() {
  const [cards, setCards]   = useState([])
  const [drafts, setDrafts] = useState({ 'went-well': '', improve: '', action: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)

  useEffect(() => {
    fetch('/api/cards')
      .then(r => { if (!r.ok) throw new Error('Failed to load cards'); return r.json() })
      .then(data => { setCards(data); setLoading(false) })
      .catch(err => { setError(err.message); setLoading(false) })
  }, [])

  const addCard = async (category) => {
    const content = drafts[category].trim()
    if (!content) return
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, category }),
      })
      if (!res.ok) throw new Error('Failed to add card')
      const card = await res.json()
      setCards(prev => [card, ...prev])
      setDrafts(prev => ({ ...prev, [category]: '' }))
    } catch (err) {
      alert(err.message)
    }
  }

  const deleteCard = async (id) => {
    try {
      await fetch(`/api/cards/${id}`, { method: 'DELETE' })
      setCards(prev => prev.filter(c => c._id !== id))
    } catch {
      alert('Failed to delete card')
    }
  }

  if (loading) return <div className="state-screen">Loading board...</div>
  if (error)   return <div className="state-screen error">Error: {error}</div>

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>🔄 Retro Board</h1>
          <span className="date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div className="header-stats">
          {COLUMNS.map(col => (
            <div key={col.id} className="stat" style={{ borderColor: col.color }}>
              <span className="stat-num">{cards.filter(c => c.category === col.id).length}</span>
              <span className="stat-label">{col.emoji}</span>
            </div>
          ))}
        </div>
      </header>

      <main className="board">
        {COLUMNS.map(col => (
          <section key={col.id} className="column">
            <h2 className="col-title" style={{ '--col-color': col.color }}>
              {col.emoji} {col.label}
              <span className="count">{cards.filter(c => c.category === col.id).length}</span>
            </h2>

            <div className="input-area">
              <textarea
                className="draft-input"
                placeholder={`Add to "${col.label}"... (Enter to submit)`}
                value={drafts[col.id]}
                onChange={e => setDrafts(p => ({ ...p, [col.id]: e.target.value }))}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    addCard(col.id)
                  }
                }}
                rows={2}
              />
              <button
                className="add-btn"
                style={{ background: col.color }}
                onClick={() => addCard(col.id)}
              >
                Add
              </button>
            </div>

            <div className="cards-list">
              {cards
                .filter(c => c.category === col.id)
                .map(card => (
                  <div key={card._id} className="card" style={{ '--col-color': col.color }}>
                    <p className="card-content">{card.content}</p>
                    <button
                      className="delete-btn"
                      onClick={() => deleteCard(card._id)}
                      title="Delete card"
                    >
                      ×
                    </button>
                  </div>
                ))}
              {cards.filter(c => c.category === col.id).length === 0 && (
                <p className="empty-hint">No cards yet. Add one above.</p>
              )}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
