import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { parseJson, stringifyJson } from '../lib/json'

const EXAMPLE = `{
  "name": "个人工具箱",
  "localOnly": true,
  "tools": ["JSON", "时间戳", "二维码"],
  "author": { "role": "初学者", "city": "上海" }
}`

export function JsonTool() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState<2 | 4>(2)
  const [output, setOutput] = useState('')
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const parsed = useMemo(() => (input.trim() ? parseJson(input) : null), [input])

  const apply = (nextIndent: number, okText: string) => {
    const result = parseJson(input)
    if (!result.ok) {
      setOutput('')
      setMessage({ tone: 'error', text: result.message })
      return
    }
    setOutput(stringifyJson(result.value, nextIndent))
    setMessage({ tone: 'ok', text: okText })
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="JSON 格式化与校验"
        summary="JSON 是程序之间交换数据的常用格式。这个工具能帮你把挤成一团的 JSON 排整齐，也能检查括号、逗号有没有写错。"
        example='把 {"name":"小明","age":18} 美化成多行，或检查少了一个括号时会提示大概在第几行。'
        onFillExample={() => {
          setInput(EXAMPLE)
          setOutput('')
          setMessage(null)
        }}
      />

      <div className="toolbar">
        <label className="inline-field">
          缩进
          <select value={indent} onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)}>
            <option value={2}>2 个空格</option>
            <option value={4}>4 个空格</option>
          </select>
        </label>
        <button type="button" className="btn btn-primary" onClick={() => apply(indent, '已按所选缩进美化。')}>
          美化
        </button>
        <button type="button" className="btn" onClick={() => apply(0, '已压缩成一行。')}>
          压缩
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const result = parseJson(input)
            setMessage(
              result.ok
                ? { tone: 'ok', text: '语法正确，这是一段合法的 JSON。' }
                : { tone: 'error', text: result.message },
            )
          }}
        >
          校验
        </button>
        <CopyButton text={output || input} />
        <button
          type="button"
          className="btn"
          onClick={() => {
            setInput('')
            setOutput('')
            setMessage(null)
          }}
        >
          清空
        </button>
      </div>

      {parsed && !parsed.ok && <StatusMessage tone="error">{parsed.message}</StatusMessage>}
      {message && <StatusMessage tone={message.tone}>{message.text}</StatusMessage>}

      <div className="split">
        <label className="field">
          输入 JSON
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='例如：{"hello":"世界"}'
            spellCheck={false}
          />
        </label>
        <label className="field">
          输出结果
          <textarea value={output} readOnly placeholder="美化或压缩后的结果会出现在这里" spellCheck={false} />
        </label>
      </div>
    </section>
  )
}
