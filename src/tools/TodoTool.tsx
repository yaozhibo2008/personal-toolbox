import { useMemo, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadText } from '../lib/clipboard'
import { createId, readJson, writeJson } from '../lib/storage'

type Priority = '高' | '中' | '低'

interface TodoItem {
  id: string
  title: string
  done: boolean
  priority: Priority
  category: string
}

const STORE_KEY = 'toolbox-todos'

const EXAMPLE: TodoItem[] = [
  { id: '1', title: '整理本周待办', done: false, priority: '高', category: '工作' },
  { id: '2', title: '买牛奶和水果', done: false, priority: '中', category: '生活' },
  { id: '3', title: '给绿萝浇水', done: true, priority: '低', category: '生活' },
]

export function TodoTool() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<TodoItem[]>(() => readJson(STORE_KEY, []))
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('中')
  const [category, setCategory] = useState('默认')
  const [filter, setFilter] = useState<'全部' | '未完成' | '已完成'>('全部')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const persist = (next: TodoItem[]) => {
    setItems(next)
    writeJson(STORE_KEY, next)
  }

  const categories = useMemo(() => ['全部', ...new Set(items.map((item) => item.category))], [items])
  const [categoryFilter, setCategoryFilter] = useState('全部')

  const visible = items.filter((item) => {
    const matchDone = filter === '全部' || (filter === '已完成' ? item.done : !item.done)
    const matchCategory = categoryFilter === '全部' || item.category === categoryFilter
    const matchQuery = !query.trim() || item.title.includes(query.trim())
    return matchDone && matchCategory && matchQuery
  })

  return (
    <section className="tool-panel">
      <ToolIntro
        title="待办清单"
        summary="把要做的事记下来，可按优先级和分类筛选。数据只存在你自己的浏览器里，也可以导出 JSON 备份。"
        example="添加“整理本周待办”，标成高优先级和工作分类，完成后勾选即可。"
        onFillExample={() => persist(EXAMPLE)}
      />

      <div className="toolbar">
        <label className="inline-field grow-field">
          新待办
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：回复邮件" />
        </label>
        <label className="inline-field">
          优先级
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            <option>高</option>
            <option>中</option>
            <option>低</option>
          </select>
        </label>
        <label className="inline-field">
          分类
          <input value={category} onChange={(e) => setCategory(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            if (!title.trim()) return
            persist([{ id: createId(), title: title.trim(), done: false, priority, category: category.trim() || '默认' }, ...items])
            setTitle('')
          }}
        >
          添加
        </button>
      </div>

      <div className="toolbar">
        <label className="inline-field">
          搜索
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="关键词" />
        </label>
        <label className="inline-field">
          状态
          <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option>全部</option>
            <option>未完成</option>
            <option>已完成</option>
          </select>
        </label>
        <label className="inline-field">
          分类筛选
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => persist(items.filter((item) => !item.done))}>
          清理已完成
        </button>
        <button type="button" className="btn" onClick={() => downloadText(JSON.stringify(items, null, 2), '待办备份.json', 'application/json')}>
          导出 JSON
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          导入 JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            try {
              const parsed = JSON.parse(await file.text()) as TodoItem[]
              if (!Array.isArray(parsed)) throw new Error('文件内容不是待办列表')
              persist(parsed)
              setMessage('已导入备份。')
            } catch {
              setMessage('导入失败，请确认是本工具导出的 JSON。')
            }
          }}
        />
      </div>

      {message && <StatusMessage tone={message.includes('失败') ? 'error' : 'ok'}>{message}</StatusMessage>}

      <ul className="todo-list">
        {visible.map((item) => (
          <li key={item.id} className={item.done ? 'todo-item is-done' : 'todo-item'}>
            <label className="check-chip">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => persist(items.map((row) => (row.id === item.id ? { ...row, done: !row.done } : row)))}
              />
            </label>
            {editing === item.id ? (
              <input
                value={item.title}
                onChange={(e) => persist(items.map((row) => (row.id === item.id ? { ...row, title: e.target.value } : row)))}
                onBlur={() => setEditing(null)}
              />
            ) : (
              <button type="button" className="todo-title" onClick={() => setEditing(item.id)}>
                {item.title}
              </button>
            )}
            <small>
              {item.priority} · {item.category}
            </small>
            <button type="button" className="btn" onClick={() => persist(items.filter((row) => row.id !== item.id))}>
              删除
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="muted">当前没有符合条件的待办。</p>}
    </section>
  )
}
