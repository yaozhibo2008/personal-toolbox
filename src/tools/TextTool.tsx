import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import {
  analyzeText,
  removeEmptyLines,
  reverseLines,
  sortLines,
  trimLines,
  uniqueLines,
} from '../lib/textStats'

const EXAMPLE = `苹果
香蕉
苹果

橙子
香蕉
葡萄
`

export function TextTool() {
  const [text, setText] = useState(EXAMPLE)
  const stats = useMemo(() => analyzeText(text), [text])

  const items = [
    { label: '总字符数', value: stats.chars },
    { label: '不含空格', value: stats.charsNoSpace },
    { label: '中文字数', value: stats.chinese },
    { label: '英文词数', value: stats.englishWords },
    { label: '行数', value: stats.lines },
    { label: '段落数', value: stats.paragraphs },
  ]

  return (
    <section className="tool-panel">
      <ToolIntro
        title="文本字数统计与去重排序"
        summary="写文章、整理名单时，常常要知道有多少字，或者把重复的行删掉、按顺序排好。这些操作都在本地完成。"
        example="一份水果名单里“苹果”出现了两次，点“按行去重”后只会留下第一次。"
        onFillExample={() => setText(EXAMPLE)}
      />

      <div className="stat-grid">
        {items.map((item) => (
          <div key={item.label} className="stat-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <button type="button" className="btn" onClick={() => setText(uniqueLines(text))}>
          按行去重
        </button>
        <button type="button" className="btn" onClick={() => setText(removeEmptyLines(text))}>
          去除空行
        </button>
        <button type="button" className="btn" onClick={() => setText(trimLines(text))}>
          去除首尾空格
        </button>
        <button type="button" className="btn" onClick={() => setText(sortLines(text, 'asc'))}>
          升序
        </button>
        <button type="button" className="btn" onClick={() => setText(sortLines(text, 'desc'))}>
          降序
        </button>
        <button type="button" className="btn" onClick={() => setText(sortLines(text, 'length'))}>
          按长度排序
        </button>
        <button type="button" className="btn" onClick={() => setText(reverseLines(text))}>
          倒序
        </button>
        <CopyButton text={text} />
        <button type="button" className="btn" onClick={() => setText('')}>
          清空
        </button>
      </div>

      <label className="field">
        文本内容
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="在这里粘贴或输入文本" />
      </label>
    </section>
  )
}
