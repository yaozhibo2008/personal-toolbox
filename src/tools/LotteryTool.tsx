import { useEffect, useMemo, useRef, useState } from 'react'
import { ToolIntro } from '../components/ToolIntro'
import { readJson, writeJson } from '../lib/storage'

const PRESETS = {
  今天吃什么: '火锅\n面条\n饺子\n沙拉\n盖浇饭\n烧烤',
  谁去拿外卖: '小明\n小红\n小刚\n小丽',
}

const COLORS = ['#0f6e6b', '#c45c26', '#3d7ea6', '#b08900', '#7a4ea3', '#2f9e6b', '#c23b5a', '#4c6ef5']
const HISTORY_KEY = 'toolbox-lottery-history'

interface HistoryItem {
  time: string
  result: string
}

function parseOptions(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function LotteryTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const angleRef = useRef(0)
  const spinningRef = useRef(false)
  const [text, setText] = useState(PRESETS['今天吃什么'])
  const [result, setResult] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>(() => readJson(HISTORY_KEY, []))
  const options = useMemo(() => parseOptions(text), [text])

  const draw = (angle: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const size = canvas.width
    const cx = size / 2
    const cy = size / 2
    const radius = size / 2 - 8
    ctx.clearRect(0, 0, size, size)
    if (options.length === 0) {
      ctx.fillStyle = '#888'
      ctx.font = '20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('请先填写选项', cx, cy)
      return
    }
    const slice = (Math.PI * 2) / options.length
    options.forEach((option, index) => {
      const start = angle + index * slice
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, radius, start, start + slice)
      ctx.closePath()
      ctx.fillStyle = COLORS[index % COLORS.length]
      ctx.fill()
      ctx.save()
      ctx.translate(cx, cy)
      const mid = start + slice / 2
      ctx.rotate(mid)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 16px sans-serif'
      // 转到左半圈时把文字翻过来，避免看起来是倒的
      const normalized = ((mid % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
      if (normalized > Math.PI / 2 && normalized < (Math.PI * 3) / 2) {
        ctx.rotate(Math.PI)
        ctx.textAlign = 'left'
        ctx.fillText(option.slice(0, 8), -(radius - 16), 6)
      } else {
        ctx.textAlign = 'right'
        ctx.fillText(option.slice(0, 8), radius - 16, 6)
      }
      ctx.restore()
    })
    ctx.beginPath()
    ctx.moveTo(cx + radius + 2, cy)
    ctx.lineTo(cx + radius - 18, cy - 10)
    ctx.lineTo(cx + radius - 18, cy + 10)
    ctx.closePath()
    ctx.fillStyle = '#1c2430'
    ctx.fill()
  }

  useEffect(() => {
    draw(angleRef.current)
  }, [options])

  const spin = () => {
    if (spinningRef.current || options.length < 2) return
    spinningRef.current = true
    setResult('')
    const winner = Math.floor(Math.random() * options.length)
    const slice = (Math.PI * 2) / options.length
    // 指针在右侧，所以要转到对应扇区中心
    const target = Math.PI * 2 * 6 + (Math.PI * 2 - (winner * slice + slice / 2))
    const start = angleRef.current
    const delta = target - (start % (Math.PI * 2))
    const duration = 3600
    const started = performance.now()

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / duration)
      const eased = 1 - (1 - t) ** 3
      const angle = start + delta * eased
      angleRef.current = angle
      draw(angle)
      if (t < 1) {
        requestAnimationFrame(tick)
        return
      }
      spinningRef.current = false
      const picked = options[winner]
      setResult(picked)
      setHistory((prev) => {
        const next = [{ time: new Date().toLocaleString('zh-CN', { hour12: false }), result: picked }, ...prev].slice(0, 20)
        writeJson(HISTORY_KEY, next)
        return next
      })
    }
    requestAnimationFrame(tick)
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="随机抽奖转盘"
        summary="把候选选项写成列表，转盘会在本地随机停在其中一项。适合决定今天吃什么、谁去拿外卖。"
        example="填入火锅、面条、饺子、沙拉，点开始后转盘减速停下，并弹出结果。"
        onFillExample={() => {
          setText(PRESETS['今天吃什么'])
          setResult('')
        }}
      />

      <div className="chip-row">
        {Object.entries(PRESETS).map(([label, value]) => (
          <button key={label} type="button" className="chip" onClick={() => setText(value)}>
            {label}
          </button>
        ))}
      </div>

      <div className="split">
        <label className="field">
          选项（每行一项，至少两项）
          <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </label>
        <div className="lottery-box">
          <canvas ref={canvasRef} width={320} height={320} className="lottery-canvas" />
          <button type="button" className="btn btn-primary" onClick={spin} disabled={options.length < 2}>
            开始抽奖
          </button>
        </div>
      </div>

      {result && (
        <div className="modal-mask" role="dialog" aria-modal="true">
          <div className="modal-card">
            <p>本次结果</p>
            <h2>{result}</h2>
            <button type="button" className="btn btn-primary" onClick={() => setResult('')}>
              知道了
            </button>
          </div>
        </div>
      )}

      <div className="hint-box">
        <p>最近抽奖记录（只保存在本机）：</p>
        {history.length === 0 ? (
          <p className="muted">还没有记录。</p>
        ) : (
          <ul className="plain-list">
            {history.map((item) => (
              <li key={`${item.time}-${item.result}`}>
                {item.time} → {item.result}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
