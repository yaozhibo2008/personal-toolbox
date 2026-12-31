import { useEffect, useMemo, useRef, useState } from 'react'
import { ToolIntro } from '../components/ToolIntro'
import { playBeep } from '../lib/audio'
import { readJson, todayKey, writeJson } from '../lib/storage'

type Mode = 'focus' | 'short' | 'long'

const STORE_KEY = 'toolbox-pomodoro'

interface Store {
  date: string
  done: number
}

function formatTime(total: number): string {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function PomodoroTool() {
  const [focusMin, setFocusMin] = useState(25)
  const [shortMin, setShortMin] = useState(5)
  const [longMin, setLongMin] = useState(15)
  const [mode, setMode] = useState<Mode>('focus')
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [muted, setMuted] = useState(false)
  const [done, setDone] = useState(() => {
    const saved = readJson<Store>(STORE_KEY, { date: todayKey(), done: 0 })
    return saved.date === todayKey() ? saved.done : 0
  })
  const cycleRef = useRef(0)
  const finishedRef = useRef(false)

  const total = useMemo(() => {
    if (mode === 'focus') return focusMin * 60
    if (mode === 'short') return shortMin * 60
    return longMin * 60
  }, [mode, focusMin, shortMin, longMin])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (left > 0) {
      finishedRef.current = false
      return
    }
    if (finishedRef.current) return
    finishedRef.current = true
    setRunning(false)
    if (!muted) void playBeep({ frequency: mode === 'focus' ? 880 : 660, duration: 0.35 })
    if (mode === 'focus') {
      const nextDone = done + 1
      setDone(nextDone)
      writeJson(STORE_KEY, { date: todayKey(), done: nextDone })
      cycleRef.current += 1
      const nextMode: Mode = cycleRef.current % 4 === 0 ? 'long' : 'short'
      setMode(nextMode)
      setLeft((nextMode === 'long' ? longMin : shortMin) * 60)
    } else {
      setMode('focus')
      setLeft(focusMin * 60)
    }
  }, [left, mode, muted, done, focusMin, shortMin, longMin])

  const switchMode = (next: Mode) => {
    setRunning(false)
    finishedRef.current = false
    setMode(next)
    setLeft((next === 'focus' ? focusMin : next === 'short' ? shortMin : longMin) * 60)
  }

  const progress = total === 0 ? 0 : 1 - left / total
  const label = mode === 'focus' ? '专注' : mode === 'short' ? '短休息' : '长休息'

  return (
    <section className="tool-panel">
      <ToolIntro
        title="番茄钟"
        summary="用 25 分钟专注、5 分钟休息的节奏做事。时间到了会在本地响一声，今日完成数会记在浏览器里。"
        example="默认专注 25 分钟，点开始后圆环慢慢走完；完成后自动进入短休息。"
        onFillExample={() => {
          setFocusMin(25)
          setShortMin(5)
          setLongMin(15)
          switchMode('focus')
        }}
      />

      <div className="toolbar">
        <label className="inline-field">
          专注（分钟）
          <input type="number" min={1} max={90} value={focusMin} onChange={(e) => setFocusMin(Number(e.target.value) || 1)} />
        </label>
        <label className="inline-field">
          短休息
          <input type="number" min={1} max={30} value={shortMin} onChange={(e) => setShortMin(Number(e.target.value) || 1)} />
        </label>
        <label className="inline-field">
          长休息
          <input type="number" min={1} max={45} value={longMin} onChange={(e) => setLongMin(Number(e.target.value) || 1)} />
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />
          静音
        </label>
      </div>

      <div className="chip-row">
        <button type="button" className={mode === 'focus' ? 'chip is-active' : 'chip'} onClick={() => switchMode('focus')}>
          专注
        </button>
        <button type="button" className={mode === 'short' ? 'chip is-active' : 'chip'} onClick={() => switchMode('short')}>
          短休息
        </button>
        <button type="button" className={mode === 'long' ? 'chip is-active' : 'chip'} onClick={() => switchMode('long')}>
          长休息
        </button>
      </div>

      <div className="pomo-wrap">
        <div className="pomo-ring" style={{ ['--pomo' as string]: `${progress * 360}deg` }}>
          <div>
            <p className="muted">{label}</p>
            <p className="big">{formatTime(Math.max(0, left))}</p>
          </div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={() => setRunning((v) => !v)}>
            {running ? '暂停' : '开始'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setRunning(false)
              finishedRef.current = false
              setLeft(total)
            }}
          >
            重置
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setLeft(0)
            }}
          >
            跳过
          </button>
        </div>
        <p>今日已完成番茄：{done}</p>
      </div>
    </section>
  )
}
