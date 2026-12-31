import { useMemo, useState } from 'react'
import { CATEGORIES, TOOLS } from './data/tools'
import { useHashRoute } from './hooks/useHashRoute'
import { useTheme } from './hooks/useTheme'
import type { ToolCategory, ToolId } from './types'
import { CodecTool } from './tools/CodecTool'
import { ColorTool } from './tools/ColorTool'
import { AudioCutTool } from './tools/AudioCutTool'
import { BmiTool } from './tools/BmiTool'
import { CountdownTool } from './tools/CountdownTool'
import { CronTool } from './tools/CronTool'
import { CropTool } from './tools/CropTool'
import { CsvToJsonTool } from './tools/CsvToJsonTool'
import { DiffTool } from './tools/DiffTool'
import { FlexPlayTool } from './tools/FlexPlayTool'
import { GifFramesTool } from './tools/GifFramesTool'
import { HashTool } from './tools/HashTool'
import { ImageTool } from './tools/ImageTool'
import { JsonTool } from './tools/JsonTool'
import { JsonToCsvTool } from './tools/JsonToCsvTool'
import { JwtTool } from './tools/JwtTool'
import { LedgerTool } from './tools/LedgerTool'
import { LotteryTool } from './tools/LotteryTool'
import { MarkdownTool } from './tools/MarkdownTool'
import { MdTableTool } from './tools/MdTableTool'
import { MorseTool } from './tools/MorseTool'
import { PasswordTool } from './tools/PasswordTool'
import { PomodoroTool } from './tools/PomodoroTool'
import { PwdCheckTool } from './tools/PwdCheckTool'
import { QrTool } from './tools/QrTool'
import { RadixTool } from './tools/RadixTool'
import { RegexTool } from './tools/RegexTool'
import { RegexVizTool } from './tools/RegexVizTool'
import { ShadowTool } from './tools/ShadowTool'
import { SttTool } from './tools/SttTool'
import { SubnetTool } from './tools/SubnetTool'
import { TextTool } from './tools/TextTool'
import { TimestampTool } from './tools/TimestampTool'
import { TodoTool } from './tools/TodoTool'
import { TypingTool } from './tools/TypingTool'
import { TtsTool } from './tools/TtsTool'
import { UnitTool } from './tools/UnitTool'
import { UuidTool } from './tools/UuidTool'
import { WatermarkTool } from './tools/WatermarkTool'
import { WorldClockTool } from './tools/WorldClockTool'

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
    case 'diff':
      return <DiffTool />
    case 'cron':
      return <CronTool />
    case 'jwt':
      return <JwtTool />
    case 'hash':
      return <HashTool />
    case 'uuid':
      return <UuidTool />
    case 'mdtable':
      return <MdTableTool />
    case 'crop':
      return <CropTool />
    case 'units':
      return <UnitTool />
    case 'radix':
      return <RadixTool />
    case 'morse':
      return <MorseTool />
    case 'lottery':
      return <LotteryTool />
    case 'pomodoro':
      return <PomodoroTool />
    case 'todo':
      return <TodoTool />
    case 'ledger':
      return <LedgerTool />
    case 'pwdcheck':
      return <PwdCheckTool />
    case 'subnet':
      return <SubnetTool />
    case 'worldclock':
      return <WorldClockTool />
    case 'countdown':
      return <CountdownTool />
    case 'tts':
      return <TtsTool />
    case 'stt':
      return <SttTool />
    case 'watermark':
      return <WatermarkTool />
    case 'gifframes':
      return <GifFramesTool />
    case 'audiocut':
      return <AudioCutTool />
    case 'csv2json':
      return <CsvToJsonTool />
    case 'json2csv':
      return <JsonToCsvTool />
    case 'regexviz':
      return <RegexVizTool />
    case 'shadow':
      return <ShadowTool />
    case 'flexplay':
      return <FlexPlayTool />
    case 'typing':
      return <TypingTool />
    case 'bmi':
      return <BmiTool />
  }
}

function matchTool(tool: (typeof TOOLS)[number], query: string, category: (typeof CATEGORIES)[number]) {
  const q = query.trim().toLowerCase()
  const matchCategory = category === '全部' || tool.category === category
  const matchQuery =
    !q ||
    tool.name.toLowerCase().includes(q) ||
    tool.summary.toLowerCase().includes(q) ||
    tool.category.toLowerCase().includes(q) ||
    tool.keywords.some((word) => word.toLowerCase().includes(q))
  return matchCategory && matchQuery
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { route, go } = useHashRoute()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('全部')
  const [menuOpen, setMenuOpen] = useState(false)

  const filtered = useMemo(() => TOOLS.filter((tool) => matchTool(tool, query, category)), [query, category])

  const grouped = useMemo(() => {
    return CATEGORIES.filter((item) => item !== '全部').map((item) => ({
      category: item,
      tools: filtered.filter((tool) => tool.category === item),
    }))
  }, [filtered])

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
              placeholder="例如：json、哈希、对比"
            />
          </label>
          <div className="chip-row sidebar-chips">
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
          <nav>
            <button
              type="button"
              className={route === 'home' ? 'nav-item is-active' : 'nav-item'}
              onClick={() => openTool('home')}
            >
              全部工具
            </button>
            {grouped.map((group) =>
              group.tools.length === 0 ? null : (
                <div key={group.category} className="nav-group">
                  <p className="nav-group-title">{group.category}</p>
                  {group.tools.map((tool) => (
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
                </div>
              ),
            )}
            {filtered.length === 0 && <p className="muted">没有找到匹配的工具。</p>}
          </nav>
        </aside>

        <main className="main">
          {route === 'home' ? (
            <section className="home">
              <div className="hero">
                <p className="eyebrow">浏览器里的随身工具</p>
                <h1>需要时打开，用完即走</h1>
                <p>
                  这里收集了 {TOOLS.length} 个日常常用的小工具。所有计算都在你的浏览器本地完成，不会把输入内容发到服务器。
                </p>
              </div>

              <label className="field home-search">
                快速查找
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="输入工具名或关键词，例如：哈希、UUID、对比"
                />
              </label>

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

              {grouped.map((group) =>
                group.tools.length === 0 ? null : (
                  <section key={group.category} className="home-group">
                    <h2>
                      {group.category}
                      <small>{group.tools.length} 个</small>
                    </h2>
                    <div className="tool-grid">
                      {group.tools.map((tool) => (
                        <button key={tool.id} type="button" className="tool-card" onClick={() => openTool(tool.id)}>
                          <small>{tool.category}</small>
                          <strong>{tool.name}</strong>
                          <span>{tool.summary}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ),
              )}
              {filtered.length === 0 && <p className="muted">没有找到匹配的工具，换个关键词试试。</p>}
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
