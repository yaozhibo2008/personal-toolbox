import DOMPurify from 'dompurify'
import { marked } from 'marked'

// 打开 GitHub 风格的换行和表格等常用能力
marked.setOptions({
  gfm: true,
  breaks: true,
})

/**
 * 把 Markdown 转成安全的 HTML。
 * 先渲染，再用 DOMPurify 去掉脚本、事件属性等危险内容，防止 XSS。
 */
export function renderMarkdown(source: string): string {
  const raw = marked.parse(source, { async: false }) as string
  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true },
  })
}
