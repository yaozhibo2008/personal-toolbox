import { useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from '../lib/codec'

type Mode = 'url' | 'base64'

const EXAMPLES: Record<Mode, string> = {
  url: 'https://example.com/搜索?q=个人工具箱&lang=zh',
  base64: '你好，个人工具箱！Hello 123',
}

export function CodecTool() {
  const [mode, setMode] = useState<Mode>('url')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const convert = (direction: 'encode' | 'decode') => {
    try {
      const next =
        mode === 'url'
          ? direction === 'encode'
            ? encodeUrl(input)
            : decodeUrl(input)
          : direction === 'encode'
            ? encodeBase64(input)
            : decodeBase64(input)
      setOutput(next)
      setError('')
    } catch (err) {
      setOutput('')
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="URL 与 Base64 编解码"
        summary="网址里的中文和特殊符号需要编码后才能安全传输；Base64 则常用来把文本变成一串看起来像乱码的字符。这里都能本地完成，并且正确支持中文。"
        example="把“个人工具箱”做 URL 编码会得到 %E4%B8%AA...；做 Base64 编码会得到另一串字符，再解码就能还原。"
        onFillExample={() => {
          setInput(EXAMPLES[mode])
          setOutput('')
          setError('')
        }}
      />

      <div className="chip-row">
        <button type="button" className={mode === 'url' ? 'chip is-active' : 'chip'} onClick={() => setMode('url')}>
          URL 编解码
        </button>
        <button
          type="button"
          className={mode === 'base64' ? 'chip is-active' : 'chip'}
          onClick={() => setMode('base64')}
        >
          Base64 编解码
        </button>
      </div>

      <div className="toolbar">
        <button type="button" className="btn btn-primary" onClick={() => convert('encode')}>
          编码
        </button>
        <button type="button" className="btn" onClick={() => convert('decode')}>
          解码
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setInput(output)
            setOutput(input)
            setError('')
          }}
        >
          互换输入输出
        </button>
        <CopyButton text={output} />
        <button
          type="button"
          className="btn"
          onClick={() => {
            setInput('')
            setOutput('')
            setError('')
          }}
        >
          清空
        </button>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      <div className="split">
        <label className="field">
          输入
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="在这里输入原文或已编码内容" />
        </label>
        <label className="field">
          输出
          <textarea value={output} readOnly placeholder="转换结果会出现在这里" />
        </label>
      </div>
    </section>
  )
}
