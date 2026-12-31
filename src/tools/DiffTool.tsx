import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { diffLines, formatDiffText } from '../lib/diff'

const EXAMPLE_OLD = `今天天气很好
我们去公园散步
记得带上水杯
晚上早点回家`

const EXAMPLE_NEW = `今天天气不错
我们去公园散步
记得带上水杯和帽子
晚上早点回家
回来后记得关门`

export function DiffTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false)
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [layout, setLayout] = useState<'split' | 'stack'>('split')

  const result = useMemo(
    () => diffLines(left, right, { ignoreWhitespace, ignoreCase }),
    [left, right, ignoreWhitespace, ignoreCase],
  )
  const diffText = useMemo(() => formatDiffText(result), [result])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="文本 Diff 对比"
        summary="把修改前和修改后的两段文字放在一起，按行标出哪里新增、哪里删掉、哪里没变。全部在浏览器里完成。"
        example="左边是旧通知，右边改了天气、加了帽子和关门提醒，对比后会用颜色标出这些变化。"
        onFillExample={() => {
          setLeft(EXAMPLE_OLD)
          setRight(EXAMPLE_NEW)
        }}
      />

      <div className="toolbar">
        <label className="check-chip">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
          />
          忽略空白
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
          忽略大小写
        </label>
        <button type="button" className="btn" onClick={() => setLayout((prev) => (prev === 'split' ? 'stack' : 'split'))}>
          {layout === 'split' ? '改为上下排列' : '改为左右排列'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setLeft(right)
            setRight(left)
          }}
        >
          互换文本
        </button>
        <CopyButton text={diffText} label="复制差异" />
        <button
          type="button"
          className="btn"
          onClick={() => {
            setLeft('')
            setRight('')
          }}
        >
          清空
        </button>
      </div>

      <div className={layout === 'split' ? 'split' : 'stack-split'}>
        <label className="field">
          原文本
          <textarea value={left} onChange={(e) => setLeft(e.target.value)} placeholder="粘贴修改前的内容" spellCheck={false} />
        </label>
        <label className="field">
          新文本
          <textarea value={right} onChange={(e) => setRight(e.target.value)} placeholder="粘贴修改后的内容" spellCheck={false} />
        </label>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span>新增行</span>
          <strong>{result.added}</strong>
        </div>
        <div className="stat-card">
          <span>删除行</span>
          <strong>{result.removed}</strong>
        </div>
        <div className="stat-card">
          <span>未变行</span>
          <strong>{result.unchanged}</strong>
        </div>
      </div>

      <div className="diff-board">
        {result.rows.length === 0 && <p className="muted">输入两段文本后，这里会显示逐行对比结果。</p>}
        {result.rows.map((row, index) => (
          <div key={`${row.kind}-${index}`} className={`diff-row diff-${row.kind}`}>
            <span className="diff-no">{row.leftNo ?? ''}</span>
            <span className="diff-no">{row.rightNo ?? ''}</span>
            <span className="diff-sign">{row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : ' '}</span>
            <code>
              {row.inline.map((piece, pieceIndex) => (
                <span key={pieceIndex} className={`diff-inline diff-inline-${piece.kind}`}>
                  {piece.text || ' '}
                </span>
              ))}
            </code>
          </div>
        ))}
      </div>
    </section>
  )
}
