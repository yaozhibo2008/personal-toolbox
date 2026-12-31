import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import {
  contrastHint,
  hslaToCss,
  parseColor,
  rgbaToHex,
  rgbaToHsla,
  rgbaToRgbString,
  rgbaToRgbaString,
  type Rgba,
} from '../lib/color'

const EXAMPLE = '#0F6E6B'

export function ColorTool() {
  const [text, setText] = useState(EXAMPLE)
  const parsed = useMemo(() => parseColor(text), [text])

  const apply = (color: Rgba) => {
    setText(rgbaToHex(color, color.a < 1))
  }

  const formats = parsed
    ? [
        { label: 'HEX', value: rgbaToHex(parsed, parsed.a < 1) },
        { label: 'RGB', value: rgbaToRgbString(parsed) },
        { label: 'RGBA', value: rgbaToRgbaString(parsed) },
        { label: 'HSL', value: hslaToCss({ ...rgbaToHsla(parsed), a: 1 }) },
        { label: 'HSLA', value: hslaToCss(rgbaToHsla(parsed)) },
      ]
    : []

  const hint = parsed ? contrastHint(parsed) : null
  const preview = parsed ? rgbaToRgbaString(parsed) : 'transparent'
  const pickerValue = parsed ? rgbaToHex(parsed) : '#0f6e6b'

  return (
    <section className="tool-panel">
      <ToolIntro
        title="颜色格式转换与取色"
        summary="网页里同一种颜色可以写成 #0F6E6B、rgb(...) 或 hsl(...)。这个工具帮你取色、互转，并提醒文字是否容易看清。"
        example="选中青绿色 #0F6E6B，就能看到对应的 RGB、HSL，以及这块背景更适合白字还是黑字。"
        onFillExample={() => setText(EXAMPLE)}
      />

      <div className="color-layout">
        <div
          className="color-preview"
          style={{ background: preview, color: hint && hint.whiteText.includes('清晰') ? '#fff' : '#111' }}
        >
          <span>预览色块</span>
          <strong>{parsed ? rgbaToHex(parsed, parsed.a < 1) : '无效颜色'}</strong>
        </div>

        <div className="stack">
          <label className="field">
            原生取色器
            <input
              type="color"
              value={pickerValue}
              onChange={(e) => {
                const next = parseColor(e.target.value)
                if (next) apply(next)
              }}
            />
          </label>
          <label className="field">
            输入任意格式
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="#0F6E6B 或 rgb(15, 110, 107) 或 hsl(178, 76%, 25%)"
            />
          </label>
          {!parsed && text.trim() && <StatusMessage tone="error">无法识别这个颜色，请检查格式。</StatusMessage>}
        </div>
      </div>

      {parsed && hint && (
        <>
          <div className="format-list">
            {formats.map((item) => (
              <div key={item.label} className="format-row">
                <span>{item.label}</span>
                <code>{item.value}</code>
                <CopyButton text={item.value} />
              </div>
            ))}
          </div>
          <div className="hint-box">
            <p>
              对比度参考：较高一侧约为 <strong>{hint.ratio.toFixed(2)}</strong> : 1
            </p>
            <p>{hint.whiteText}</p>
            <p>{hint.blackText}</p>
            <p>{hint.suggestion}</p>
          </div>
        </>
      )}
    </section>
  )
}
