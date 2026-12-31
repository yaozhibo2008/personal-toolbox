import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { createId } from '../lib/storage'
import { layersToCss, layersToRule, SHADOW_PRESETS, type ShadowLayer } from '../lib/shadow'

function makeLayer(partial?: Partial<ShadowLayer>): ShadowLayer {
  return {
    id: createId(),
    x: 0,
    y: 10,
    blur: 24,
    spread: 0,
    color: '#1c2430',
    opacity: 0.18,
    inset: false,
    ...partial,
  }
}

const EXAMPLE_LAYERS = SHADOW_PRESETS[1].layers.map((item) => makeLayer(item))

export function ShadowTool() {
  const [layers, setLayers] = useState<ShadowLayer[]>(EXAMPLE_LAYERS)
  const [activeId, setActiveId] = useState(EXAMPLE_LAYERS[0]?.id ?? '')

  const active = layers.find((item) => item.id === activeId) ?? layers[0]
  const cssValue = useMemo(() => layers.map((layer) => layersToCss([layer])).join(', '), [layers])
  const cssRule = useMemo(() => layersToRule(layers), [layers])

  const updateActive = (patch: Partial<ShadowLayer>) => {
    if (!active) return
    setLayers((prev) => prev.map((item) => (item.id === active.id ? { ...item, ...patch } : item)))
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="CSS 阴影生成器"
        summary="用滑块叠多层 box-shadow，实时看到卡片浮起来的效果，并复制生成好的 CSS。"
        example="选“悬浮立体”，就能得到两层阴影：近处一层淡、远处一层更散。"
        onFillExample={() => {
          const next = SHADOW_PRESETS[1].layers.map((item) => makeLayer(item))
          setLayers(next)
          setActiveId(next[0].id)
        }}
      />

      <div className="chip-row">
        {SHADOW_PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            className="chip"
            onClick={() => {
              const next = preset.layers.map((item) => makeLayer(item))
              setLayers(next)
              setActiveId(next[0].id)
            }}
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="shadow-stage">
        <div className="shadow-card" style={{ boxShadow: cssValue || 'none' }}>
          预览卡片
        </div>
      </div>

      <div className="chip-row">
        {layers.map((layer, index) => (
          <button
            key={layer.id}
            type="button"
            className={layer.id === active?.id ? 'chip is-active' : 'chip'}
            onClick={() => setActiveId(layer.id)}
          >
            第 {index + 1} 层{layer.inset ? ' · 内阴影' : ''}
          </button>
        ))}
        <button
          type="button"
          className="btn"
          onClick={() => {
            const next = makeLayer()
            setLayers((prev) => [...prev, next])
            setActiveId(next.id)
          }}
        >
          新增一层
        </button>
        <button
          type="button"
          className="btn"
          disabled={layers.length <= 1}
          onClick={() => {
            if (!active) return
            const next = layers.filter((item) => item.id !== active.id)
            setLayers(next)
            setActiveId(next[0]?.id ?? '')
          }}
        >
          删除当前层
        </button>
      </div>

      {active && (
        <div className="toolbar wrap">
          <label className="inline-field">
            X 偏移 {active.x}px
            <input type="range" min={-60} max={60} value={active.x} onChange={(e) => updateActive({ x: Number(e.target.value) })} />
          </label>
          <label className="inline-field">
            Y 偏移 {active.y}px
            <input type="range" min={-60} max={60} value={active.y} onChange={(e) => updateActive({ y: Number(e.target.value) })} />
          </label>
          <label className="inline-field">
            模糊 {active.blur}px
            <input type="range" min={0} max={80} value={active.blur} onChange={(e) => updateActive({ blur: Number(e.target.value) })} />
          </label>
          <label className="inline-field">
            扩散 {active.spread}px
            <input
              type="range"
              min={-40}
              max={40}
              value={active.spread}
              onChange={(e) => updateActive({ spread: Number(e.target.value) })}
            />
          </label>
          <label className="inline-field">
            颜色
            <input type="color" value={active.color} onChange={(e) => updateActive({ color: e.target.value })} />
          </label>
          <label className="inline-field">
            透明度 {Math.round(active.opacity * 100)}%
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={active.opacity}
              onChange={(e) => updateActive({ opacity: Number(e.target.value) })}
            />
          </label>
          <label className="check-chip">
            <input type="checkbox" checked={active.inset} onChange={(e) => updateActive({ inset: e.target.checked })} />
            内阴影 inset
          </label>
        </div>
      )}

      <label className="field">
        生成的 CSS
        <textarea value={cssRule} readOnly spellCheck={false} />
      </label>
      <div className="toolbar">
        <CopyButton text={cssRule} label="复制 CSS" />
      </div>
    </section>
  )
}
