import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/client'
import type { TodoList, TodoItem, Priority, Status, SubTask } from '../types'
import { ArrowLeft, Plus, Trash2, Check, ChevronDown, ChevronUp, Tag as TagIcon, Calendar, Flag } from 'lucide-react'
import { format, isPast, parseISO } from 'date-fns'

const PRIORITY_COLORS: Record<Priority, string> = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
  urgent: '#7c3aed',
}

const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent'
}

const STATUS_LABELS: Record<Status, string> = {
  todo: 'To Do', in_progress: 'In Progress', on_hold: 'On Hold', done: 'Done'
}

const STATUS_COLORS: Record<Status, string> = {
  todo: '#94a3b8', in_progress: '#3b82f6', on_hold: '#f59e0b', done: '#22c55e'
}

function SubTaskItem({ sub, onToggle, onDelete }: { sub: SubTask; onToggle: () => void; onDelete: () => void }) {
  return (
    <div className={`subtask ${sub.completed ? 'completed' : ''}`}>
      <button className="check-btn small" onClick={onToggle}>
        {sub.completed && <Check size={10} />}
      </button>
      <span>{sub.title}</span>
      <button className="btn-icon danger small" onClick={onDelete}><Trash2 size={12} /></button>
    </div>
  )
}

function TaskCard({ item, onUpdate, onDelete }: {
  item: TodoItem
  onUpdate: (updated: TodoItem) => void
  onDelete: (id: number) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [newSub, setNewSub] = useState('')
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(item.title)
  const [editDesc, setEditDesc] = useState(item.description)
  const [editPriority, setEditPriority] = useState<Priority>(item.priority)
  const [editStatus, setEditStatus] = useState<Status>(item.status)
  const [editDue, setEditDue] = useState(item.due_date ? item.due_date.slice(0, 10) : '')

  const toggle = async () => {
    const res = await api.post(`/items/${item.id}/toggle/`)
    onUpdate(res.data)
  }

  const saveEdit = async () => {
    const res = await api.patch(`/items/${item.id}/`, {
      title: editTitle,
      description: editDesc,
      priority: editPriority,
      status: editStatus,
      due_date: editDue ? editDue + 'T00:00:00Z' : null,
    })
    onUpdate(res.data)
    setEditing(false)
  }

  const addSubtask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSub.trim()) return
    const res = await api.post(`/items/${item.id}/subtasks/`, { title: newSub })
    onUpdate({ ...item, subtasks: [...(item.subtasks || []), res.data], subtasks_count: item.subtasks_count + 1 })
    setNewSub('')
  }

  const toggleSub = async (subId: number) => {
    const res = await api.post(`/items/${item.id}/subtasks/${subId}/toggle/`)
    const subs = item.subtasks.map(s => s.id === subId ? res.data : s)
    const done = subs.filter(s => s.completed).length
    onUpdate({ ...item, subtasks: subs, subtasks_done: done })
  }

  const deleteSub = async (subId: number) => {
    await api.delete(`/items/${item.id}/subtasks/${subId}/`)
    const subs = item.subtasks.filter(s => s.id !== subId)
    onUpdate({ ...item, subtasks: subs, subtasks_count: item.subtasks_count - 1, subtasks_done: subs.filter(s => s.completed).length })
  }

  const isOverdue = item.due_date && !item.completed && isPast(parseISO(item.due_date))

  return (
    <div className={`task-card ${item.completed ? 'done' : ''} ${isOverdue ? 'overdue' : ''}`}>
      <div className="task-main">
        <button className="check-btn" onClick={toggle}>
          {item.completed && <Check size={14} />}
        </button>
        <div className="task-body" onClick={() => { setExpanded(!expanded); setEditing(false) }}>
          {editing ? (
            <input className="edit-title-input" value={editTitle} onChange={e => setEditTitle(e.target.value)} onClick={e => e.stopPropagation()} />
          ) : (
            <span className="task-title">{item.title}</span>
          )}
          <div className="task-meta">
            <span className="badge priority" style={{ background: PRIORITY_COLORS[item.priority] + '22', color: PRIORITY_COLORS[item.priority] }}>
              <Flag size={10} /> {PRIORITY_LABELS[item.priority]}
            </span>
            <span className="badge status" style={{ background: STATUS_COLORS[item.status] + '22', color: STATUS_COLORS[item.status] }}>
              {STATUS_LABELS[item.status]}
            </span>
            {item.due_date && (
              <span className={`badge due ${isOverdue ? 'overdue' : ''}`}>
                <Calendar size={10} /> {format(parseISO(item.due_date), 'MMM d')}
              </span>
            )}
            {item.subtasks_count > 0 && (
              <span className="badge subtasks">{item.subtasks_done}/{item.subtasks_count}</span>
            )}
          </div>
        </div>
        <div className="task-actions">
          <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditing(!editing); setExpanded(true) }}>✏️</button>
          <button className="btn-icon danger" onClick={() => onDelete(item.id)}><Trash2 size={14} /></button>
          <button className="btn-icon" onClick={() => setExpanded(!expanded)}>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="task-detail">
          {editing ? (
            <div className="edit-form" onClick={e => e.stopPropagation()}>
              <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} placeholder="Description..." rows={2} />
              <div className="edit-row">
                <select value={editPriority} onChange={e => setEditPriority(e.target.value as Priority)}>
                  {(['low','medium','high','urgent'] as Priority[]).map(p => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                </select>
                <select value={editStatus} onChange={e => setEditStatus(e.target.value as Status)}>
                  {(['todo','in_progress','on_hold','done'] as Status[]).map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
                <input type="date" value={editDue} onChange={e => setEditDue(e.target.value)} />
              </div>
              <div className="edit-actions">
                <button className="btn-primary small" onClick={saveEdit}>Save</button>
                <button className="btn-secondary small" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            item.description && <p className="task-desc">{item.description}</p>
          )}

          <div className="subtasks-section">
            <div className="subtasks-header"><TagIcon size={12} /> Subtasks</div>
            {(item.subtasks || []).map(sub => (
              <SubTaskItem key={sub.id} sub={sub} onToggle={() => toggleSub(sub.id)} onDelete={() => deleteSub(sub.id)} />
            ))}
            <form className="add-subtask" onSubmit={addSubtask}>
              <input value={newSub} onChange={e => setNewSub(e.target.value)} placeholder="Add subtask..." />
              <button type="submit"><Plus size={12} /></button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ListPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [list, setList] = useState<TodoList | null>(null)
  const [items, setItems] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [newTask, setNewTask] = useState('')
  const [newPriority, setNewPriority] = useState<Priority>('medium')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [showDone, setShowDone] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get(`/lists/${id}/`),
      api.get(`/lists/${id}/items/`),
    ]).then(([listRes, itemsRes]) => {
      setList(listRes.data)
      setItems(itemsRes.data)
    }).finally(() => setLoading(false))
  }, [id])

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.trim()) return
    const res = await api.post('/items/', { title: newTask, todo_list: Number(id), priority: newPriority })
    setItems(prev => [res.data, ...prev])
    setNewTask('')
  }

  const updateItem = (updated: TodoItem) => setItems(prev => prev.map(i => i.id === updated.id ? updated : i))

  const deleteItem = async (itemId: number) => {
    if (!confirm('Delete task?')) return
    await api.delete(`/items/${itemId}/`)
    setItems(prev => prev.filter(i => i.id !== itemId))
  }

  const filtered = items.filter(i => {
    if (!showDone && i.completed) return false
    if (filterStatus && i.status !== filterStatus) return false
    if (filterPriority && i.priority !== filterPriority) return false
    return true
  })

  const doneCount = items.filter(i => i.completed).length

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="list-page">
      <header className="list-header">
        <button className="btn-icon" onClick={() => navigate('/')}><ArrowLeft size={20} /></button>
        <h2>{list?.title}</h2>
        <span className="list-progress">{doneCount}/{items.length}</span>
      </header>

      <div className="list-toolbar">
        <form className="create-task-form" onSubmit={createTask}>
          <input value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="New task..." />
          <select value={newPriority} onChange={e => setNewPriority(e.target.value as Priority)}>
            <option value="low">🟢 Low</option>
            <option value="medium">🟡 Medium</option>
            <option value="high">🔴 High</option>
            <option value="urgent">🟣 Urgent</option>
          </select>
          <button type="submit" className="btn-primary"><Plus size={16} /> Add</button>
        </form>

        <div className="filters">
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="done">Done</option>
          </select>
          <label className="toggle-label">
            <input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} />
            Show done
          </label>
        </div>
      </div>

      <div className="tasks-list">
        {filtered.length === 0 ? (
          <div className="empty-state"><p>No tasks match the filter</p></div>
        ) : (
          filtered.map(item => (
            <TaskCard key={item.id} item={item} onUpdate={updateItem} onDelete={deleteItem} />
          ))
        )}
      </div>
    </div>
  )
}
