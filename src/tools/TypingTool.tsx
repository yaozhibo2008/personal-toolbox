import { useEffect, useMemo, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import {
  calcAccuracy,
  calcSpeed,
  readBestScores,
  TYPING_PASSAGES,
  writeBestScore,
  type TypingScore,
} from '../lib/typing'

export function TypingTool() {
  const [passageId, setPassageId] = useState(TYPING_PASSAGES[0].id)
  const passage = TYPING_PASSAGES.find((item) => item.id === passageId) ?? TYPING_PASSAGES[0]
  const [typed, setTyped] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [finished, setFinished] = useState(false)
  const [best, setBest] = useState(() => readBestScores())
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!startedAt || finished) return
    const timer = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(timer)
  }, [startedAt, finished])

  const elapsed = startedAt ? Math.max(0.2, ((finished ? now : Date.now()) - startedAt) / 1000) : 0
  // 进行中用 now 驱动刷新；结束后锁定最后一次 now
  const liveSeconds = startedAt ? Math.max(0, (now - startedAt) / 1000) : 0

  const stats = useMemo(() => {
    const chars = [...passage.text]
    const input = [...typed]
    let correct = 0
    const compareLen = Math.min(chars.length, input.length)
    for (let i = 0; i < compareLen; i += 1) {
      if (input[i] === chars[i]) correct += 1
    }
    const seconds = finished ? elapsed : liveSeconds
    return {
      correct,
      typedCount: input.length,
      speed: calcSpeed(correct, Math.max(seconds, 0.2), passage.lang),
      accuracy: calcAccuracy(correct, input.length),
      seconds,
    }
  }, [elapsed, finished, liveSeconds, passage.lang, passage.text, typed])

  const reset = (nextId = passageId) => {
    setPassageId(nextId)
    setTyped('')
    setStartedAt(null)
    setFinished(false)
    setNow(Date.now())
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const onChange = (value: string) => {
    if (finished) return
    if (!startedAt && value.length > 0) {
      const t = Date.now()
      setStartedAt(t)
      setNow(t)
    }
    setTyped(value)
    if (value.length >= passage.text.length) {
      const end = Date.now()
      setNow(end)
      setFinished(true)
      const chars = [...passage.text]
      const input = [...value]
      let correct = 0
      for (let i = 0; i < chars.length; i += 1) {
        if (input[i] === chars[i]) correct += 1
      }
      const seconds = startedAt ? Math.max(0.2, (end - startedAt) / 1000) : 0.2
      const score: TypingScore = {
        speed: calcSpeed(correct, seconds, passage.lang),
        accuracy: calcAccuracy(correct, input.length),
        seconds,
        lang: passage.lang,
      }
      setBest(writeBestScore(score))
    }
  }

  const unit = passage.lang === 'zh' ? '字/分' : 'WPM'
  const bestScore = best[passage.lang]

  return (
    <section className="tool-panel">
      <ToolIntro
        title="打字速度测试"
        summary="选一段中文或英文，开始输入后自动计时。正确的字变绿，打错的变红，个人最佳成绩会记在本机。"
        example="选“清晨的工具箱”，按原文打完，就能看到字/分、准确率和用时。"
        onFillExample={() => reset(TYPING_PASSAGES[0].id)}
      />

      <div className="chip-row">
        {TYPING_PASSAGES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === passage.id ? 'chip is-active' : 'chip'}
            onClick={() => reset(item.id)}
          >
            {item.lang === 'zh' ? '中文' : '英文'} · {item.title}
          </button>
        ))}
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span>速度</span>
          <strong>
            {startedAt ? stats.speed : 0} {unit}
          </strong>
        </div>
        <div className="stat-card">
          <span>准确率</span>
          <strong>{stats.accuracy}%</strong>
        </div>
        <div className="stat-card">
          <span>已用时间</span>
          <strong>{stats.seconds.toFixed(1)} 秒</strong>
        </div>
        <div className="stat-card">
          <span>个人最佳</span>
          <strong className="stat-small">{bestScore ? `${bestScore.speed} ${unit}` : '暂无'}</strong>
        </div>
      </div>

      <div className="typing-board" aria-live="polite">
        {[...passage.text].map((ch, index) => {
          const state =
            index < typed.length ? (typed[index] === ch ? 'ok' : 'bad') : index === typed.length ? 'cur' : 'todo'
          return (
            <span key={`${ch}-${index}`} className={`typing-ch is-${state}`}>
              {ch === ' ' ? '·' : ch}
            </span>
          )
        })}
      </div>

      <label className="field">
        在这里输入
        <textarea
          ref={inputRef}
          value={typed}
          onChange={(e) => onChange(e.target.value)}
          placeholder="开始打字后会自动计时"
          spellCheck={false}
        />
      </label>

      <div className="toolbar">
        <button type="button" className="btn btn-primary" onClick={() => reset()}>
          重新开始
        </button>
      </div>

      {finished && (
        <StatusMessage tone="ok">{`完成！速度 ${stats.speed} ${unit}，准确率 ${stats.accuracy}%，用时 ${stats.seconds.toFixed(1)} 秒。`}</StatusMessage>
      )}
    </section>
  )
}
