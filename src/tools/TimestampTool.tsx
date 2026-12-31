import { useEffect, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { detectTimestamp, formatLocal, formatUtc, localInputToDate, toLocalInputValue } from '../lib/time'

export function TimestampTool() {
  const [now, setNow] = useState(() => Date.now())
  const [paused, setPaused] = useState(false)
  const [stamp, setStamp] = useState('')
  const [dateValue, setDateValue] = useState(() => toLocalInputValue(new Date()))

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [paused])

  const detected = stamp.trim() ? detectTimestamp(stamp) : null
  const stampDate = detected ? new Date(detected.ms) : null
  const fromDate = localInputToDate(dateValue)

  return (
    <section className="tool-panel">
      <ToolIntro
        title="时间戳与日期互转"
        summary="时间戳是从 1970 年 1 月 1 日开始算起的秒数或毫秒数。程序里常见，人看起来却不直观，所以需要来回转换。"
        example="1710000000 大约是 2024-03-09 的某个时刻；也可以选一个日期，立刻得到对应的秒和毫秒。"
        onFillExample={() => {
          setStamp('1710000000')
          setDateValue('2024-03-10T00:00:00')
        }}
      />

      <div className="card-grid">
        <article className="mini-card">
          <h2>当前时间戳</h2>
          <p className="mono big">{Math.floor(now / 1000)}</p>
          <p className="muted">秒</p>
          <div className="toolbar">
            <CopyButton text={String(Math.floor(now / 1000))} label="复制秒" />
            <button type="button" className="btn" onClick={() => setPaused((v) => !v)}>
              {paused ? '继续' : '暂停'}
            </button>
          </div>
          <p className="mono">{now}</p>
          <p className="muted">毫秒</p>
          <CopyButton text={String(now)} label="复制毫秒" />
        </article>

        <article className="mini-card">
          <h2>时间戳 → 日期</h2>
          <label className="field">
            输入时间戳（自动识别秒或毫秒）
            <input
              value={stamp}
              onChange={(e) => setStamp(e.target.value)}
              placeholder="例如 1710000000 或 1710000000000"
              inputMode="numeric"
            />
          </label>
          {stamp.trim() && !detected && <StatusMessage tone="error">请输入纯数字时间戳。</StatusMessage>}
          {detected && stampDate && !Number.isNaN(stampDate.getTime()) && (
            <div className="result-list">
              <p>
                识别为：<strong>{detected.unit}</strong>
              </p>
              <p>
                本地时间：<span className="mono">{formatLocal(stampDate)}</span>
              </p>
              <p>
                UTC 时间：<span className="mono">{formatUtc(stampDate)}</span>
              </p>
            </div>
          )}
        </article>

        <article className="mini-card">
          <h2>日期 → 时间戳</h2>
          <label className="field">
            选择本地日期时间
            <input type="datetime-local" step={1} value={dateValue} onChange={(e) => setDateValue(e.target.value)} />
          </label>
          {fromDate ? (
            <div className="result-list">
              <p>
                秒：<span className="mono">{Math.floor(fromDate.getTime() / 1000)}</span>
                <CopyButton text={String(Math.floor(fromDate.getTime() / 1000))} />
              </p>
              <p>
                毫秒：<span className="mono">{fromDate.getTime()}</span>
                <CopyButton text={String(fromDate.getTime())} />
              </p>
              <p className="muted">UTC：{formatUtc(fromDate)}</p>
            </div>
          ) : (
            <StatusMessage tone="error">请选择有效的日期时间。</StatusMessage>
          )}
        </article>
      </div>
    </section>
  )
}
