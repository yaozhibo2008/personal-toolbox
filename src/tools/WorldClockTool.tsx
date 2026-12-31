import { useEffect, useMemo, useState } from 'react'
import { ToolIntro } from '../components/ToolIntro'
import { readJson, writeJson } from '../lib/storage'
import { ALL_CITIES, DEFAULT_CITIES, formatCityTime, formatOffset, offsetHours, type CityClock } from '../lib/worldClock'

const STORE_KEY = 'toolbox-world-clock'

export function WorldClockTool() {
  const [ids, setIds] = useState<string[]>(() => readJson(STORE_KEY, DEFAULT_CITIES.map((city) => city.id)))
  const [hour12, setHour12] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [pending, setPending] = useState(ALL_CITIES.find((city) => !ids.includes(city.id))?.id ?? '')

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const cities = useMemo(
    () => ids.map((id) => ALL_CITIES.find((city) => city.id === id)).filter((city): city is CityClock => Boolean(city)),
    [ids],
  )

  const persist = (next: string[]) => {
    setIds(next)
    writeJson(STORE_KEY, next)
  }

  const available = ALL_CITIES.filter((city) => !ids.includes(city.id))

  return (
    <section className="tool-panel">
      <ToolIntro
        title="世界时钟"
        summary="同时查看多个城市现在几点，并显示和你本地时间差几个小时。时间来自浏览器时区数据，不会联网对时。"
        example="北京晚上 8 点时，伦敦可能是中午，纽约可能是早上。"
        onFillExample={() => {
          persist(DEFAULT_CITIES.map((city) => city.id))
          setHour12(false)
        }}
      />

      <div className="toolbar">
        <label className="check-chip">
          <input type="checkbox" checked={hour12} onChange={(e) => setHour12(e.target.checked)} />
          12 小时制
        </label>
        <label className="inline-field">
          添加城市
          <select value={pending} onChange={(e) => setPending(e.target.value)}>
            {available.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn"
          disabled={!pending}
          onClick={() => {
            if (!pending) return
            persist([...ids, pending])
            setPending(available.find((city) => city.id !== pending)?.id ?? '')
          }}
        >
          添加
        </button>
      </div>

      <div className="card-grid">
        {cities.map((city) => (
          <div key={city.id} className="mini-card">
            <div className="toolbar">
              <strong>{city.name}</strong>
              <button type="button" className="btn" onClick={() => persist(ids.filter((id) => id !== city.id))}>
                移除
              </button>
            </div>
            <p className="big clock-time">{formatCityTime(city.timeZone, hour12, now)}</p>
            <p className="muted">{formatOffset(offsetHours(city.timeZone, now))}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
