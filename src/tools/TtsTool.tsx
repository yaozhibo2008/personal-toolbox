import { useEffect, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'

const EXAMPLE = '你好，这是个人工具箱的文字转语音示例。Hello, this is a local speech demo.'

export function TtsTool() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [text, setText] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceName, setVoiceName] = useState('')
  const [rate, setRate] = useState(1)
  const [pitch, setPitch] = useState(1)
  const [volume, setVolume] = useState(1)
  const [status, setStatus] = useState(supported ? '可以开始朗读。' : '当前浏览器没有语音合成引擎。')

  useEffect(() => {
    if (!supported) return
    const load = () => {
      const list = window.speechSynthesis.getVoices()
      setVoices(list)
      setVoiceName((current) => current || list[0]?.name || '')
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  const speak = () => {
    if (!supported) return
    if (!text.trim()) {
      setStatus('请先输入要朗读的文字。')
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    const voice = voices.find((item) => item.name === voiceName)
    if (voice) utter.voice = voice
    utter.rate = rate
    utter.pitch = pitch
    utter.volume = volume
    utter.onend = () => setStatus('朗读结束。')
    utter.onerror = () => setStatus('朗读失败，请换一个语音再试。')
    window.speechSynthesis.speak(utter)
    setStatus('正在朗读…')
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="文字转语音"
        summary="调用浏览器自带的朗读引擎，把中文或英文读出来。语音在本地合成，不会把文字发到我们的服务器。"
        example="输入一段中英混合的句子，选一个中文语音，把语速调到 1.0 后点朗读。"
        onFillExample={() => setText(EXAMPLE)}
      />

      {!supported && <StatusMessage tone="error">当前浏览器不支持 speechSynthesis，无法朗读。</StatusMessage>}
      {supported && voices.length === 0 && (
        <StatusMessage tone="info">还没有检测到可用语音。有的系统要等一会儿才会列出语音，或需要先安装系统语音包。</StatusMessage>
      )}

      <label className="field">
        要朗读的文字
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="输入中文或英文" />
      </label>

      <div className="toolbar">
        <label className="inline-field grow-field">
          语音
          <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)}>
            {voices.map((voice) => (
              <option key={voice.name} value={voice.name}>
                {voice.name}（{voice.lang}）
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          语速 {rate.toFixed(1)}
          <input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </label>
        <label className="inline-field">
          音调 {pitch.toFixed(1)}
          <input type="range" min={0} max={2} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} />
        </label>
        <label className="inline-field">
          音量 {volume.toFixed(1)}
          <input type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
        </label>
      </div>

      <div className="toolbar">
        <button type="button" className="btn btn-primary" onClick={speak} disabled={!supported}>
          朗读
        </button>
        <button type="button" className="btn" onClick={() => window.speechSynthesis.pause()} disabled={!supported}>
          暂停
        </button>
        <button type="button" className="btn" onClick={() => window.speechSynthesis.resume()} disabled={!supported}>
          继续
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            window.speechSynthesis.cancel()
            setStatus('已停止。')
          }}
          disabled={!supported}
        >
          停止
        </button>
      </div>

      <StatusMessage tone="info">{status}</StatusMessage>
    </section>
  )
}
