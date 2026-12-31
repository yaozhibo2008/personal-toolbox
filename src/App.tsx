import { useMemo, useState } from 'react'
import { CATEGORIES, TOOLS } from './data/tools'
import { useHashRoute } from './hooks/useHashRoute'
import { useTheme } from './hooks/useTheme'
import type { ToolCategory, ToolId } from './types'
import { CodecTool } from './tools/CodecTool'
import { ColorTool } from './tools/ColorTool'
import { ImageTool } from './tools/ImageTool'
import { JsonTool } from './tools/JsonTool'
import { MarkdownTool } from './tools/MarkdownTool'
import { PasswordTool } from './tools/PasswordTool'
import { QrTool } from './tools/QrTool'
import { RegexTool } from './tools/RegexTool'
import { TextTool } from './tools/TextTool'
import { TimestampTool } from './tools/TimestampTool'

/** 根据当前路由渲染对应工具 */
function renderTool(id: ToolId) {
  switch (id) {
    case 'json':
      return <JsonTool />
    case 'timestamp':
      return <TimestampTool />
    case 'color':
      return <ColorTool />
    case 'regex':
      return <RegexTool />
    case 'markdown':
      return <MarkdownTool />
    case 'text':
      return <TextTool />
    case 'password':
      return <PasswordTool />
    case 'image':
      return <ImageTool />
    case 'qrcode':
      return <QrTool />
    case 'codec':
      return <CodecTool />
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { route, go } = useHashRoute()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('全部')
  const [menuOpen, setMenuOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TOOLS.filter((tool) => {
      const matchCategory = category === '全部' || tool.category === category
      const matchQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.summary.toLowerCase().includes(q) ||
        tool.keywords.some((word) => word.toLowerCase().includes(q))
      return matchCategory && matchQuery
    })
  }, [query, category])

  const current = TOOLS.find((tool) => tool.id === route)

  const openTool = (id: ToolId | 'home') => {
    go(id)
    setMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => openTool('home')}>
          <span className="brand-mark">箱</span>
          <span>
            <strong>个人工具箱</strong>
            <small>日常小工具，打开就能用</small>
          </span>
        </button>
        <div className="topbar-actions">
          <span className="privacy-pill">纯本地运行，数据不上传</span>
          <button type="button" className="btn" onClick={toggleTheme}>
            {theme === 'dark' ? '浅色模式' : '深色模式'}
          </button>
          <button type="button" className="btn menu-btn" onClick={() => setMenuOpen((v) => !v)}>
            {menuOpen ? '关闭菜单' : '工具菜单'}
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
          <label className="field">
            搜索工具
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="例如：json、密码、二维码"
            />
          </label>
          <nav>
            <button
              type="button"
              className={route === 'home' ? 'nav-item is-active' : 'nav-item'}
              onClick={() => openTool('home')}
            >
              全部工具
            </button>
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className={route === tool.id ? 'nav-item is-active' : 'nav-item'}
                onClick={() => openTool(tool.id)}
              >
                <span>{tool.name}</span>
                <small>{tool.category}</small>
              </button>
            ))}
          </nav>
        </aside>

        <main className="main">
          {route === 'home' ? (
            <section className="home">
              <div className="hero">
                <p className="eyebrow">浏览器里的随身工具</p>
                <h1>需要时打开，用完即走</h1>
                <p>
                  这里收集了 10 个日常常用的小工具。所有计算都在你的浏览器本地完成，不会把输入内容发到服务器。
                </p>
              </div>

              <div className="chip-row">
                {CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={category === item ? 'chip is-active' : 'chip'}
                    onClick={() => setCategory(item as ToolCategory | '全部')}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="tool-grid">
                {filtered.map((tool) => (
                  <button key={tool.id} type="button" className="tool-card" onClick={() => openTool(tool.id)}>
                    <small>{tool.category}</small>
                    <strong>{tool.name}</strong>
                    <span>{tool.summary}</span>
                  </button>
                ))}
                {filtered.length === 0 && <p className="muted">没有找到匹配的工具，换个关键词试试。</p>}
              </div>
            </section>
          ) : (
            <>
              <button type="button" className="back-link" onClick={() => openTool('home')}>
                ← 返回全部工具
              </button>
              {current && renderTool(current.id)}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
