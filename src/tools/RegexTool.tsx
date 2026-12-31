import { useMemo, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { runRegex, splitByMatches } from '../lib/regex'

const EXAMPLES = [
  { name: '手机号', pattern: '1[3-9]\\d{9}', flags: 'g', text: '联系我：13812345678 或 15900001111，座机 010-88886666 不算。' },
  { name: '邮箱', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', flags: 'g', text: '请写信到 hello@example.com 或 support@toolbox.local' },
  { name: '网址', pattern: 'https?://[^\\s]+', flags: 'g', text: '文档在 https://example.com/docs ，备用 http://localhost:5173' },
  { name: '中文', pattern: '[\\u4e00-\\u9fff]+', flags: 'g', text: 'Hello 世界，这是一段 mixed 文本。' },
]

const FLAG_OPTIONS = [
  { id: 'g', label: 'g 全局' },
  { id: 'i', label: 'i 忽略大小写' },
  { id: 'm', label: 'm 多行' },
  { id: 's', label: 's 点号匹配换行' },
  { id: 'u', label: 'u Unicode' },
] as const

export function RegexTool() {
  const [pattern, setPattern] = useState(EXAMPLES[0].pattern)
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState(EXAMPLES[0].text)

  const result = useMemo(() => runRegex(pattern, flags, text), [pattern, flags, text])
  const parts = result.ok ? splitByMatches(text, result.matches) : [{ text, hit: false }]

  const toggleFlag = (flag: string) => {
    setFlags((prev) => (prev.includes(flag) ? prev.replace(flag, '') : `${prev}${flag}`))
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="正则表达式测试"
        summary="正则像一套“找文字的规则”。写好规则后，这个工具会在测试文本里把所有命中的片段标出来，并列出位置和分组。"
        example="用 1[3-9]\\d{9} 可以找出文本里的中国大陆手机号。"
        onFillExample={() => {
          setPattern(EXAMPLES[0].pattern)
          setFlags(EXAMPLES[0].flags)
          setText(EXAMPLES[0].text)
        }}
      />

      <div className="chip-row">
        {EXAMPLES.map((item) => (
          <button
            key={item.name}
            type="button"
            className="chip"
            onClick={() => {
              setPattern(item.pattern)
              setFlags(item.flags)
              setText(item.text)
            }}
          >
            {item.name}
          </button>
        ))}
      </div>

      <label className="field">
        正则表达式
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} />
      </label>

      <div className="chip-row">
        {FLAG_OPTIONS.map((item) => (
          <label key={item.id} className="check-chip">
            <input type="checkbox" checked={flags.includes(item.id)} onChange={() => toggleFlag(item.id)} />
            {item.label}
          </label>
        ))}
      </div>

      <label className="field">
        测试文本
        <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </label>

      {!result.ok && <StatusMessage tone="error">{result.message}</StatusMessage>}
      {result.ok && (
        <StatusMessage tone="info">{`共找到 ${result.matches.length} 处匹配。`}</StatusMessage>
      )}

      <div className="highlight-box" aria-live="polite">
        {parts.map((part, index) =>
          part.hit ? (
            <mark key={`${part.text}-${index}`}>{part.text}</mark>
          ) : (
            <span key={`${part.text}-${index}`}>{part.text}</span>
          ),
        )}
      </div>

      {result.ok && result.matches.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>索引</th>
                <th>匹配内容</th>
                <th>捕获组</th>
              </tr>
            </thead>
            <tbody>
              {result.matches.map((item, index) => (
                <tr key={`${item.index}-${index}`}>
                  <td>{index + 1}</td>
                  <td>{item.index}</td>
                  <td className="mono">{item.text || '（空匹配）'}</td>
                  <td className="mono">
                    {item.groups.length === 0
                      ? '无'
                      : item.groups.map((group, i) => `$${i + 1}=${group || '（空）'}`).join('； ')}
                    {Object.keys(item.named).length > 0 &&
                      ` ｜ 命名组：${Object.entries(item.named)
                        .map(([k, v]) => `${k}=${v}`)
                        .join('，')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
