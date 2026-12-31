import { useMemo, useRef, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { decodeMorse, encodeMorse, MORSE_HINTS } from '../lib/morse'

const EXAMPLE = 'SOS HELP'

export function MorseTool() {
  const [plain, setPlain] = useState('')
  const [morse, setMorse] = useState('')
  const [wpm, setWpm] = useState(12)
  const [message, setMessage] = useState('')
  const audioRef = useRef<AudioContext | null>(null)
  const playingRef = useRef(false)

  const encoded = useMemo(() => encodeMorse(plain), [plain])

  const play = async () => {
    const code = morse || encoded.output
    if (!code) {
      setMessage('请先输入文字或摩斯电码。')
      return
    }
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setMessage('当前浏览器不支持 Web Audio，无法播放滴答声。')
      return
    }
    if (!audioRef.current) audioRef.current = new AudioCtx()
    const ctx = audioRef.current
    if (ctx.state === 'suspended') await ctx.resume()
    playingRef.current = true
    const unit = 1.2 / wpm
    let t = ctx.currentTime + 0.05
    const beep = (duration: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 700
      gain.gain.value = 0.08
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + duration)
      t += duration + unit
    }
    for (const ch of code) {
      if (!playingRef.current) break
      if (ch === '.') beep(unit)
      else if (ch === '-') beep(unit * 3)
      else if (ch === ' ') t += unit * 2
      else if (ch === '/') t += unit * 4
    }
    setMessage('正在用本地音频播放摩斯电码。')
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="摩斯电码"
        summary="把英文、数字和常用标点翻译成嘀嗒电码，也可以反过来解码。播放声音用的是浏览器本地音频，不会下载任何文件。"
        example="SOS 会变成 ... --- ... ，这是最有名的求救信号。"
        onFillExample={() => {
          setPlain(EXAMPLE)
          setMorse(encodeMorse(EXAMPLE).output)
          setMessage('')
        }}
      />

      <div className="split">
        <label className="field">
          明文
          <textarea
            value={plain}
            onChange={(e) => {
              setPlain(e.target.value)
              setMorse(encodeMorse(e.target.value).output)
            }}
            placeholder="例如：HELLO WORLD"
            spellCheck={false}
          />
        </label>
        <label className="field">
          摩斯电码
          <textarea
            value={morse}
            onChange={(e) => {
              setMorse(e.target.value)
              setPlain(decodeMorse(e.target.value).output)
            }}
            placeholder="例如：.... . .-.. .-.. --- / .-- --- .-. .-.. -.."
            spellCheck={false}
          />
        </label>
      </div>

      {encoded.skipped.length > 0 && (
        <StatusMessage tone="info">{`这些字符暂不支持，已跳过：${encoded.skipped.join(' ')}`}</StatusMessage>
      )}
      {message && <StatusMessage tone="info">{message}</StatusMessage>}

      <div className="toolbar">
        <label className="inline-field">
          语速 {wpm} WPM
          <input type="range" min={5} max={30} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} />
        </label>
        <button type="button" className="btn btn-primary" onClick={() => void play()}>
          播放滴答声
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            playingRef.current = false
            setMessage('已停止继续排队播放。已经发出的短音会很快结束。')
          }}
        >
          停止
        </button>
        <CopyButton text={morse || encoded.output} label="复制电码" />
        <CopyButton text={plain} label="复制明文" />
      </div>

      <div className="hint-box">
        <p>常用对照（字母和数字）：</p>
        <p className="morse-hints">{MORSE_HINTS.join('　')}</p>
      </div>
    </section>
  )
}
