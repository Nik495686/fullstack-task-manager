export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type Status = 'todo' | 'in_progress' | 'on_hold' | 'done'

export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
}

export interface Tag {
  id: number
  name: string
  color: string
}

export interface SubTask {
  id: number
  title: string
  completed: boolean
  position: number
  created_at: string
}

export interface TodoItem {
  id: number
  title: string
  description: string
  created_at: string
  updated_at: string
  due_date: string | null
  priority: Priority
  status: Status
  completed: boolean
  completed_at: string | null
  position: number
  todo_list: number
  tags: Tag[]
  subtasks: SubTask[]
  subtasks_count: number
  subtasks_done: number
}

export interface TodoList {
  id: number
  title: string
  created_at: string
  updated_at: string
  items_count: number
  done_count: number
  items?: TodoItem[]
}
