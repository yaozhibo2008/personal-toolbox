import { useMemo, useState, type CSSProperties } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { createId } from '../lib/storage'

type Direction = 'row' | 'row-reverse' | 'column' | 'column-reverse'
type Justify = 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'
type Align = 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline'
type Wrap = 'nowrap' | 'wrap' | 'wrap-reverse'
type AlignSelf = 'auto' | Align

interface FlexItem {
  id: string
  label: string
  grow: number
  order: number
  alignSelf: AlignSelf
}

const DIRECTIONS: Direction[] = ['row', 'row-reverse', 'column', 'column-reverse']
const JUSTIFIES: Justify[] = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly']
const ALIGNS: Align[] = ['stretch', 'flex-start', 'center', 'flex-end', 'baseline']
const WRAPS: Wrap[] = ['nowrap', 'wrap', 'wrap-reverse']

function sampleItems(): FlexItem[] {
  return [
    { id: createId(), label: '卡片 A', grow: 0, order: 0, alignSelf: 'auto' },
    { id: createId(), label: '卡片 B', grow: 1, order: 0, alignSelf: 'auto' },
    { id: createId(), label: '卡片 C', grow: 0, order: 0, alignSelf: 'auto' },
  ]
}

export function FlexPlayTool() {
  const [direction, setDirection] = useState<Direction>('row')
  const [justify, setJustify] = useState<Justify>('flex-start')
  const [align, setAlign] = useState<Align>('stretch')
  const [wrap, setWrap] = useState<Wrap>('wrap')
  const [gap, setGap] = useState(12)
  const [items, setItems] = useState<FlexItem[]>(() => sampleItems())
  const [activeId, setActiveId] = useState('')

  const active = items.find((item) => item.id === activeId) ?? items[0]

  const css = useMemo(() => {
    const itemRules = items
      .map(
        (item, index) =>
          `.item-${index + 1} { flex-grow: ${item.grow}; order: ${item.order}; align-self: ${item.alignSelf}; }`,
      )
      .join('\n')
    return `.container {
  display: flex;
  flex-direction: ${direction};
  justify-content: ${justify};
  align-items: ${align};
  flex-wrap: ${wrap};
  gap: ${gap}px;
}
${itemRules}`
  }, [align, direction, gap, items, justify, wrap])

  const containerStyle: CSSProperties = {
    display: 'flex',
    flexDirection: direction,
    justifyContent: justify,
    alignItems: align,
    flexWrap: wrap,
    gap,
  }

  const fillExample = () => {
    setDirection('row')
    setJustify('space-between')
    setAlign('center')
    setWrap('wrap')
    setGap(12)
    const next = sampleItems()
    next[1].grow = 1
    setItems(next)
    setActiveId(next[1].id)
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="Flex 布局 playground"
        summary="像搭积木一样调整 Flex 容器和子卡片，马上看到排列变化，并复制对应的 CSS。"
        example="把 justify-content 设成 space-between，三张卡片会分别贴到两端和中间空隙。"
        onFillExample={fillExample}
      />

      <div className="toolbar wrap">
        <label className="inline-field">
          flex-direction
          <select value={direction} onChange={(e) => setDirection(e.target.value as Direction)}>
            {DIRECTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          justify-content
          <select value={justify} onChange={(e) => setJustify(e.target.value as Justify)}>
            {JUSTIFIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          align-items
          <select value={align} onChange={(e) => setAlign(e.target.value as Align)}>
            {ALIGNS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          flex-wrap
          <select value={wrap} onChange={(e) => setWrap(e.target.value as Wrap)}>
            {WRAPS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          gap {gap}px
          <input type="range" min={0} max={40} value={gap} onChange={(e) => setGap(Number(e.target.value))} />
        </label>
      </div>

      <div className="flex-stage" style={containerStyle}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === active?.id ? 'flex-card is-active' : 'flex-card'}
            style={{ flexGrow: item.grow, order: item.order, alignSelf: item.alignSelf }}
            onClick={() => setActiveId(item.id)}
          >
            {item.label}
            <small>
              grow {item.grow} · order {item.order}
            </small>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <button
          type="button"
          className="btn"
          onClick={() => {
            const next: FlexItem = {
              id: createId(),
              label: `卡片 ${String.fromCharCode(65 + items.length)}`,
              grow: 0,
              order: 0,
              alignSelf: 'auto',
            }
            setItems((prev) => [...prev, next])
            setActiveId(next.id)
          }}
        >
          增加子元素
        </button>
        <button
          type="button"
          className="btn"
          disabled={items.length <= 1}
          onClick={() => {
            if (!active) return
            const next = items.filter((item) => item.id !== active.id)
            setItems(next)
            setActiveId(next[0]?.id ?? '')
          }}
        >
          删除选中项
        </button>
      </div>

      {active && (
        <div className="toolbar wrap">
          <label className="inline-field">
            选中项 flex-grow {active.grow}
            <input
              type="range"
              min={0}
              max={5}
              value={active.grow}
              onChange={(e) =>
                setItems((prev) => prev.map((item) => (item.id === active.id ? { ...item, grow: Number(e.target.value) } : item)))
              }
            />
          </label>
          <label className="inline-field">
            order {active.order}
            <input
              type="range"
              min={-2}
              max={6}
              value={active.order}
              onChange={(e) =>
                setItems((prev) => prev.map((item) => (item.id === active.id ? { ...item, order: Number(e.target.value) } : item)))
              }
            />
          </label>
          <label className="inline-field">
            align-self
            <select
              value={active.alignSelf}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((item) => (item.id === active.id ? { ...item, alignSelf: e.target.value as AlignSelf } : item)),
                )
              }
            >
              <option value="auto">auto</option>
              {ALIGNS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <label className="field">
        生成的 CSS
        <textarea value={css} readOnly spellCheck={false} />
      </label>
      <div className="toolbar">
        <CopyButton text={css} label="复制 CSS" />
      </div>
    </section>
  )
}
