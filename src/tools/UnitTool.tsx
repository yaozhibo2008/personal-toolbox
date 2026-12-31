import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { convertAll, formatUnitValue, UNIT_CATEGORIES, UNITS, type UnitCategory } from '../lib/units'

export function UnitTool() {
  const [category, setCategory] = useState<UnitCategory>('长度')
  const [fromId, setFromId] = useState('m')
  const [value, setValue] = useState('1')

  const units = UNITS[category]
  const numeric = Number(value)
  const results = useMemo(() => {
    if (!Number.isFinite(numeric)) return []
    return convertAll(category, fromId, numeric)
  }, [category, fromId, numeric])

  const changeCategory = (next: UnitCategory) => {
    setCategory(next)
    setFromId(UNITS[next][0].id)
  }

  const swapTarget = results.find((item) => item.id !== fromId)

  return (
    <section className="tool-panel">
      <ToolIntro
        title="单位换算"
        summary="长度、重量、温度、面积这些日常单位，选好分类和原始单位后，会立刻列出其他常用单位的结果。"
        example="1 米等于 100 厘米、约 3.2808 英尺；温度里 0°C 等于 32°F。"
        onFillExample={() => {
          setCategory('长度')
          setFromId('m')
          setValue('1.75')
        }}
      />

      <div className="chip-row">
        {UNIT_CATEGORIES.map((item) => (
          <button key={item} type="button" className={category === item ? 'chip is-active' : 'chip'} onClick={() => changeCategory(item)}>
            {item}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="inline-field">
          数值
          <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" />
        </label>
        <label className="inline-field">
          源单位
          <select value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn"
          disabled={!swapTarget}
          onClick={() => {
            if (!swapTarget) return
            setValue(formatUnitValue(swapTarget.value))
            setFromId(swapTarget.id)
          }}
        >
          互换到下一项
        </button>
      </div>

      {!Number.isFinite(numeric) && value.trim() !== '' && <p className="status status-error">请输入有效数字。</p>}

      <div className="format-list">
        {results.map((item) => (
          <div key={item.id} className="format-row">
            <div>
              <strong>{item.name}</strong>
              <div>
                <code>{formatUnitValue(item.value)}</code>
              </div>
            </div>
            <CopyButton text={formatUnitValue(item.value)} />
          </div>
        ))}
      </div>
    </section>
  )
}
