import { useEffect, useMemo, useState } from 'react'
import { ToolIntro } from '../components/ToolIntro'
import { playBeep } from '../lib/audio'

type Mode = 'duration' | 'target'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function formatHms(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

function formatRemain(ms: number): string {
  const safe = Math.max(0, ms)
  const days = Math.floor(safe / 86400000)
  const hours = Math.floor((safe % 86400000) / 3600000)
  const minutes = Math.floor((safe % 3600000) / 60000)
  const seconds = Math.floor((safe % 60000) / 1000)
  return `${days} 天 ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export function CountdownTool() {
  const [mode, setMode] = useState<Mode>('duration')
  const [hours, setHours] = useState(0)
  const [minutes, setMinutes] = useState(5)
  const [seconds, setSeconds] = useState(0)
  const [left, setLeft] = useState(5 * 60)
  const [running, setRunning] = useState(false)
  const [target, setTarget] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [message, setMessage] = useState('')

  const durationTotal = hours * 3600 + minutes * 60 + seconds

  useEffect(() => {
    if (mode !== 'duration' || !running) return
    const timer = window.setInterval(() => setLeft((prev) => Math.max(0, prev - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [mode, running])

  useEffect(() => {
    if (mode !== 'target') return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [mode])

  useEffect(() => {
    if (mode === 'duration' && running && left === 0) {
      setRunning(false)
      setMessage('时间到！')
      void playBeep({ frequency: 740, duration: 0.4 })
    }
  }, [left, mode, running])

  const targetMs = useMemo(() => (target ? new Date(target).getTime() : NaN), [target])
  const remain = Number.isFinite(targetMs) ? targetMs - now : 0

  useEffect(() => {
    if (mode === 'target' && Number.isFinite(targetMs) && remain <= 0 && target) {
      setMessage('目标时间到了！')
    }
  }, [mode, remain, target, targetMs])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="倒计时"
        summary="既可以设一个 5 分钟、10 分钟的短倒计时，也可以盯着某个考试日或节日，看到还剩多久。"
        example="快捷选择 5 分钟开始倒数；或把目标日期设成元旦，查看还剩几天几小时。"
        onFillExample={() => {
          setMode('duration')
          setHours(0)
          setMinutes(5)
          setSeconds(0)
          setLeft(300)
          setRunning(false)
          setMessage('')
        }}
      />

      <div className="chip-row">
        <button type="button" className={mode === 'duration' ? 'chip is-active' : 'chip'} onClick={() => setMode('duration')}>
          快捷时长
        </button>
        <button type="button" className={mode === 'target' ? 'chip is-active' : 'chip'} onClick={() => setMode('target')}>
          目标日期
        </button>
      </div>

      {mode === 'duration' ? (
        <>
          <div className="chip-row">
            {[1, 5, 10, 15, 25].map((min) => (
              <button
                key={min}
                type="button"
                className="chip"
                onClick={() => {
                  setHours(0)
                  setMinutes(min)
                  setSeconds(0)
                  setLeft(min * 60)
                  setRunning(false)
                  setMessage('')
                }}
              >
                {min} 分钟
              </button>
            ))}
          </div>
          <div className="toolbar">
            <label className="inline-field">
              时
              <input type="number" min={0} value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)} />
            </label>
            <label className="inline-field">
              分
              <input type="number" min={0} max={59} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 0)} />
            </label>
            <label className="inline-field">
              秒
              <input type="number" min={0} max={59} value={seconds} onChange={(e) => setSeconds(Number(e.target.value) || 0)} />
            </label>
          </div>
          <p className="big countdown-face">{formatHms(left)}</p>
          <div className="toolbar">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!running && left === 0) setLeft(durationTotal)
                setRunning((v) => !v)
                setMessage('')
              }}
            >
              {running ? '暂停' : '开始'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setRunning(false)
                setLeft(durationTotal)
                setMessage('')
              }}
            >
              重置
            </button>
          </div>
        </>
      ) : (
        <>
          <label className="field">
            目标日期时间
            <input type="datetime-local" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <p className="big countdown-face">{target ? formatRemain(remain) : '请先选择目标时间'}</p>
        </>
      )}

      {message && <p className="status status-ok">{message}</p>}
    </section>
  )
}
