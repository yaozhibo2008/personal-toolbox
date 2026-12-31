import { useEffect, useRef, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'

function getRecognitionCtor(): SpeechRecognitionConstructor | null {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

export function SttTool() {
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const [supported] = useState(() => Boolean(getRecognitionCtor()))
  const [lang, setLang] = useState('zh-CN')
  const [continuous, setContinuous] = useState(true)
  const [listening, setListening] = useState(false)
  const [finalText, setFinalText] = useState('')
  const [interim, setInterim] = useState('')
  const [status, setStatus] = useState(
    supported ? '点击开始后，请允许浏览器使用麦克风。识别由浏览器完成。' : '当前浏览器不支持语音识别。',
  )

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
    }
  }, [])

  const start = () => {
    const Ctor = getRecognitionCtor()
    if (!Ctor) {
      setStatus('当前浏览器不支持 SpeechRecognition。Chrome / Edge 通常可用，无头浏览器或某些环境可能没有这个接口。')
      return
    }
    try {
      const recognition = new Ctor()
      recognition.lang = lang
      recognition.continuous = continuous
      recognition.interimResults = true
      recognition.onresult = (event) => {
        let nextFinal = ''
        let nextInterim = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript ?? ''
          if (event.results[i].isFinal) nextFinal += piece
          else nextInterim += piece
        }
        if (nextFinal) setFinalText((prev) => `${prev}${nextFinal}`)
        setInterim(nextInterim)
      }
      recognition.onerror = (event) => {
        setStatus(`识别出错：${event.error}。如果是权限问题，请在浏览器里允许麦克风。`)
        setListening(false)
      }
      recognition.onend = () => {
        setListening(false)
        setInterim('')
      }
      recognitionRef.current = recognition
      recognition.start()
      setListening(true)
      setStatus('正在听…请开始说话。')
    } catch (err) {
      setListening(false)
      setStatus(err instanceof Error ? `无法启动识别：${err.message}` : '无法启动识别。')
    }
  }

  const stop = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="语音转文字"
        summary="用浏览器自带的语音识别，把说话内容变成文字。如果当前环境没有这个接口，页面会给出说明，不会崩溃。"
        example="选择简体中文，点开始识别，说“今天天气不错”，文字会出现在下方。"
        onFillExample={() => {
          setLang('zh-CN')
          setFinalText('今天天气不错，我们出去走走。')
          setInterim('')
          setStatus('这是示例文本。真正识别需要浏览器支持麦克风和语音接口。')
        }}
      />

      {!supported && (
        <StatusMessage tone="error">
          当前浏览器不支持语音识别（SpeechRecognition / webkitSpeechRecognition）。请换用较新的 Chrome 或 Edge，并在普通窗口中打开。
        </StatusMessage>
      )}

      <div className="toolbar">
        <label className="inline-field">
          识别语言
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="zh-CN">简体中文</option>
            <option value="zh-TW">繁体中文</option>
            <option value="en-US">英语（美国）</option>
            <option value="en-GB">英语（英国）</option>
            <option value="ja-JP">日语</option>
          </select>
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
          连续识别
        </label>
        <button type="button" className="btn btn-primary" onClick={start} disabled={!supported || listening}>
          开始识别
        </button>
        <button type="button" className="btn" onClick={stop} disabled={!listening}>
          停止
        </button>
        <CopyButton text={`${finalText}${interim}`} label="复制文字" />
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFinalText('')
            setInterim('')
          }}
        >
          清空
        </button>
      </div>

      <StatusMessage tone="info">{status}</StatusMessage>

      <label className="field">
        识别结果
        <textarea value={`${finalText}${interim ? ` ${interim}` : ''}`} readOnly placeholder="识别出的文字会出现在这里" />
      </label>
    </section>
  )
}
