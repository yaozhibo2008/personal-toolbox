import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { CRON_TEMPLATES, nextCronRuns, parseCron } from '../lib/cron'

const EXAMPLE = '0 9 * * 1-5'

function formatLocal(date: Date): string {
  return date.toLocaleString('zh-CN', { hour12: false })
}

export function CronTool() {
  const [expr, setExpr] = useState('')
  const [count, setCount] = useState(8)

  const parsed = useMemo(() => (expr.trim() ? parseCron(expr) : null), [expr])
  const runs = useMemo(() => (parsed?.ok ? nextCronRuns(expr, count) : []), [parsed, expr, count])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="Cron 表达式解析"
        summary="Cron 是服务器定时任务常用的时间写法。这个工具把它翻译成中文，并按你电脑的本地时区列出接下来几次执行时间。"
        example="0 9 * * 1-5 表示每个工作日早上 9 点执行。"
        onFillExample={() => setExpr(EXAMPLE)}
      />

      <div className="chip-row">
        {CRON_TEMPLATES.map((item) => (
          <button key={item.value} type="button" className="chip" onClick={() => setExpr(item.value)}>
            {item.label}
          </button>
        ))}
      </div>

      <label className="field">
        Cron 表达式
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          placeholder="例如：0 8 * * *  或  0 0 9 * * 1-5"
          spellCheck={false}
        />
      </label>

      <div className="toolbar">
        <label className="inline-field">
          列出次数
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            <option value={5}>5 次</option>
            <option value={8}>8 次</option>
            <option value={10}>10 次</option>
          </select>
        </label>
        <CopyButton text={expr} label="复制表达式" />
      </div>

      {parsed && !parsed.ok && <StatusMessage tone="error">{parsed.message}</StatusMessage>}
      {parsed?.ok && <StatusMessage tone="ok">{parsed.description}</StatusMessage>}

      {parsed?.ok && (
        <div className="hint-box">
          <p>接下来 {runs.length} 次预计执行时间（本地时区）：</p>
          {runs.length === 0 ? (
            <p className="muted">在可预见的时间范围内没有找到下一次执行，请检查日期或星期是否写得太苛刻。</p>
          ) : (
            <ol className="plain-list">
              {runs.map((date) => (
                <li key={date.toISOString()}>
                  <code>{formatLocal(date)}</code>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  )
}
