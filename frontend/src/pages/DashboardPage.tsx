import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import type { TodoList } from '../types'
import { useAuth } from '../context/AuthContext'
import { Plus, Trash2, ChevronRight, CheckSquare, LogOut } from 'lucide-react'

export default function DashboardPage() {
  const [lists, setLists] = useState<TodoList[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/lists/').then(r => setLists(r.data)).finally(() => setLoading(false))
  }, [])

  const createList = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    const res = await api.post('/lists/', { title: newTitle })
    setLists(prev => [res.data, ...prev])
    setNewTitle('')
  }

  const deleteList = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Delete this list?')) return
    await api.delete(`/lists/${id}/`)
    setLists(prev => prev.filter(l => l.id !== id))
  }

  const totalTasks = lists.reduce((s, l) => s + l.items_count, 0)
  const doneTasks = lists.reduce((s, l) => s + l.done_count, 0)

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div className="dash-brand">
          <CheckSquare size={24} />
          <span>TodoApp</span>
        </div>
        <div className="dash-user">
          <span>Hello, <strong>{user?.username}</strong></span>
          <button className="btn-icon" onClick={logout} title="Logout"><LogOut size={16} /></button>
        </div>
      </header>

      <main className="dash-main">
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-value">{lists.length}</div>
            <div className="stat-label">Lists</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalTasks}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{doneTasks}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%</div>
            <div className="stat-label">Progress</div>
          </div>
        </div>

        <form className="create-form" onSubmit={createList}>
          <input
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="New list name..."
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} /> Create List
          </button>
        </form>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : lists.length === 0 ? (
          <div className="empty-state">
            <CheckSquare size={48} />
            <p>No lists yet. Create your first one!</p>
          </div>
        ) : (
          <div className="lists-grid">
            {lists.map(list => {
              const pct = list.items_count > 0 ? Math.round((list.done_count / list.items_count) * 100) : 0
              return (
                <div key={list.id} className="list-card" onClick={() => navigate(`/list/${list.id}`)}>
                  <div className="list-card-top">
                    <h3>{list.title}</h3>
                    <button className="btn-icon danger" onClick={e => deleteList(list.id, e)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="list-card-stats">
                    <span>{list.done_count}/{list.items_count} done</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="list-card-footer">
                    <span>Open list</span>
                    <ChevronRight size={14} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
