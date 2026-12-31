import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { downloadText } from '../lib/clipboard'
import { renderMarkdown } from '../lib/markdown'

const EXAMPLE = `# 周末计划

这是一段 **Markdown** 示例，适合写笔记或 README。

## 待办

- 买菜
- 整理照片
- 学习前端

## 对照表

| 工具 | 用途 |
| --- | --- |
| JSON | 整理数据 |
| 二维码 | 分享链接 |

> 所有内容只在你的浏览器里处理。

\`\`\`js
console.log('你好，工具箱')
\`\`\`

更多说明见 [示例链接](https://example.com)。
`

export function MarkdownTool() {
  const [source, setSource] = useState(EXAMPLE)
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit')
  const html = useMemo(() => renderMarkdown(source), [source])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="Markdown 实时预览"
        summary="Markdown 是一种用简单符号写标题、列表、表格的方式。你在这边输入，另一边马上看到排版后的样子。"
        example="# 标题、**加粗**、- 列表、表格和代码块都可以即时预览。"
        onFillExample={() => setSource(EXAMPLE)}
      />

      <div className="toolbar">
        <CopyButton text={html} label="复制 HTML" />
        <button type="button" className="btn" onClick={() => downloadText(source, '笔记.md', 'text/markdown')}>
          下载 .md
        </button>
        <div className="mobile-tabs">
          <button
            type="button"
            className={mobileTab === 'edit' ? 'btn btn-primary' : 'btn'}
            onClick={() => setMobileTab('edit')}
          >
            编辑
          </button>
          <button
            type="button"
            className={mobileTab === 'preview' ? 'btn btn-primary' : 'btn'}
            onClick={() => setMobileTab('preview')}
          >
            预览
          </button>
        </div>
      </div>

      <div className={`md-split show-${mobileTab}`}>
        <label className="field md-edit">
          Markdown 原文
          <textarea value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} />
        </label>
        <div className="md-preview">
          <p className="field-label">预览</p>
          {/* 这里的 HTML 已经过 DOMPurify 消毒 */}
          <article className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </section>
  )
}
