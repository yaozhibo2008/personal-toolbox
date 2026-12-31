import { useMemo, useState } from 'react'
import { ToolIntro } from '../components/ToolIntro'
import { downloadText } from '../lib/clipboard'
import { createId, readJson, todayKey, writeJson } from '../lib/storage'

type Kind = '支出' | '收入'

interface LedgerItem {
  id: string
  kind: Kind
  amount: number
  category: string
  date: string
  note: string
}

const STORE_KEY = 'toolbox-ledger'
const EXPENSE_CATS = ['餐饮', '交通', '住房', '购物', '娱乐', '其他']
const INCOME_CATS = ['工资', '兼职', '理财', '其他']

const EXAMPLE: LedgerItem[] = [
  { id: 'a', kind: '收入', amount: 8000, category: '工资', date: todayKey(), note: '本月工资' },
  { id: 'b', kind: '支出', amount: 32, category: '餐饮', date: todayKey(), note: '午饭' },
  { id: 'c', kind: '支出', amount: 6, category: '交通', date: todayKey(), note: '地铁' },
  { id: 'd', kind: '支出', amount: 128, category: '购物', date: todayKey(), note: '日用品' },
]

export function LedgerTool() {
  const [items, setItems] = useState<LedgerItem[]>(() => readJson(STORE_KEY, []))
  const [kind, setKind] = useState<Kind>('支出')
  const [amount, setAmount] = useState('20')
  const [category, setCategory] = useState('餐饮')
  const [date, setDate] = useState(todayKey())
  const [note, setNote] = useState('')
  const [filter, setFilter] = useState<'全部' | Kind>('全部')

  const persist = (next: LedgerItem[]) => {
    setItems(next)
    writeJson(STORE_KEY, next)
  }

  const monthPrefix = todayKey().slice(0, 7)
  const stats = useMemo(() => {
    const sum = (list: LedgerItem[], target: Kind) =>
      list.filter((item) => item.kind === target).reduce((acc, item) => acc + item.amount, 0)
    const monthItems = items.filter((item) => item.date.startsWith(monthPrefix))
    return {
      monthIncome: sum(monthItems, '收入'),
      monthExpense: sum(monthItems, '支出'),
      allIncome: sum(items, '收入'),
      allExpense: sum(items, '支出'),
    }
  }, [items, monthPrefix])

  const expenseByCat = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of items.filter((row) => row.kind === '支出')) {
      map.set(item.category, (map.get(item.category) ?? 0) + item.amount)
    }
    const total = [...map.values()].reduce((a, b) => a + b, 0) || 1
    return [...map.entries()]
      .map(([name, value]) => ({ name, value, ratio: value / total }))
      .sort((a, b) => b.value - a.value)
  }, [items])

  const visible = items.filter((item) => filter === '全部' || item.kind === filter)
  const cats = kind === '支出' ? EXPENSE_CATS : INCOME_CATS

  const exportCsv = () => {
    const header = '类型,金额,分类,日期,备注'
    const lines = items.map((item) => [item.kind, item.amount, item.category, item.date, item.note.replace(/,/g, '，')].join(','))
    downloadText([header, ...lines].join('\n'), '记账本.csv', 'text/csv')
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="记账本"
        summary="记下每一笔收入和支出，马上看到本月结余和分类占比。账本只存在当前浏览器，可导出 CSV。"
        example="收入 8000 元工资，再记午饭 32 元、地铁 6 元，就能看到本月花了多少。"
        onFillExample={() => persist(EXAMPLE)}
      />

      <div className="toolbar">
        <label className="inline-field">
          类型
          <select
            value={kind}
            onChange={(e) => {
              const next = e.target.value as Kind
              setKind(next)
              setCategory(next === '支出' ? '餐饮' : '工资')
            }}
          >
            <option>支出</option>
            <option>收入</option>
          </select>
        </label>
        <label className="inline-field">
          金额
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
        </label>
        <label className="inline-field">
          分类
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          日期
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="inline-field grow-field">
          备注
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const value = Number(amount)
            if (!Number.isFinite(value) || value <= 0) return
            persist([{ id: createId(), kind, amount: value, category, date, note }, ...items])
            setNote('')
          }}
        >
          记一笔
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span>本月收入</span>
          <strong>{stats.monthIncome.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>本月支出</span>
          <strong>{stats.monthExpense.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>本月结余</span>
          <strong>{(stats.monthIncome - stats.monthExpense).toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>全部结余</span>
          <strong>{(stats.allIncome - stats.allExpense).toFixed(2)}</strong>
        </div>
      </div>

      <div className="hint-box">
        <p>各分类支出占比</p>
        {expenseByCat.length === 0 && <p className="muted">还没有支出记录。</p>}
        {expenseByCat.map((item) => (
          <div key={item.name} className="bar-row">
            <span>
              {item.name} {item.value.toFixed(2)}
            </span>
            <div className="bar-track">
              <span style={{ width: `${Math.max(6, item.ratio * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <label className="inline-field">
          筛选
          <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option>全部</option>
            <option>收入</option>
            <option>支出</option>
          </select>
        </label>
        <button type="button" className="btn" onClick={exportCsv}>
          导出 CSV
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>日期</th>
              <th>类型</th>
              <th>分类</th>
              <th>金额</th>
              <th>备注</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.id}>
                <td>{item.date}</td>
                <td>{item.kind}</td>
                <td>{item.category}</td>
                <td>{item.amount.toFixed(2)}</td>
                <td>{item.note}</td>
                <td>
                  <button type="button" className="btn" onClick={() => persist(items.filter((row) => row.id !== item.id))}>
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
