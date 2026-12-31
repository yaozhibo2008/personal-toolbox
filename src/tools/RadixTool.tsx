import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { formatRadix, parseRadix } from '../lib/radix'

const EXAMPLE = '255'

export function RadixTool() {
  const [input, setInput] = useState('')
  const [fromBase, setFromBase] = useState(10)
  const [customBase, setCustomBase] = useState(36)

  const parsed = useMemo(() => (input.trim() ? parseRadix(input, fromBase) : null), [input, fromBase])

  const outputs = useMemo(() => {
    if (!parsed?.ok) return []
    const bases = [
      { label: '二进制', base: 2 },
      { label: '八进制', base: 8 },
      { label: '十进制', base: 10 },
      { label: '十六进制', base: 16 },
      { label: `${customBase} 进制`, base: customBase },
    ]
    const seen = new Set<number>()
    return bases
      .filter((item) => {
        if (seen.has(item.base)) return false
        seen.add(item.base)
        return true
      })
      .map((item) => ({ ...item, value: formatRadix(parsed.value, item.base) }))
  }, [parsed, customBase])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="进制转换"
        summary="在二进制、八进制、十进制、十六进制之间互相转换，也支持 2 到 36 的自定义进制。内部用 BigInt，很大的整数也不会丢精度。"
        example="十进制 255 等于二进制 11111111，也等于十六进制 ff。"
        onFillExample={() => {
          setInput(EXAMPLE)
          setFromBase(10)
          setCustomBase(36)
        }}
      />

      <div className="toolbar">
        <label className="inline-field">
          输入进制
          <input
            type="number"
            min={2}
            max={36}
            value={fromBase}
            onChange={(e) => setFromBase(Math.min(36, Math.max(2, Number(e.target.value) || 2)))}
          />
        </label>
        <label className="inline-field">
          自定义输出进制
          <input
            type="number"
            min={2}
            max={36}
            value={customBase}
            onChange={(e) => setCustomBase(Math.min(36, Math.max(2, Number(e.target.value) || 2)))}
          />
        </label>
      </div>

      <label className="field">
        输入数字
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="例如：255、ff、11111111，可用负号"
          spellCheck={false}
        />
      </label>

      {parsed && !parsed.ok && <StatusMessage tone="error">{parsed.message}</StatusMessage>}
      {parsed?.ok && <StatusMessage tone="ok">{`已识别为十进制 ${parsed.value.toString()}。`}</StatusMessage>}

      <div className="format-list">
        {outputs.map((item) => (
          <div key={item.label} className="format-row">
            <div>
              <strong>{item.label}</strong>
              <div>
                <code>{item.value}</code>
              </div>
            </div>
            <CopyButton text={item.value} />
          </div>
        ))}
      </div>
    </section>
  )
}
