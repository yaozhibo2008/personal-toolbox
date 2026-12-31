import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { ToolIntro } from '../components/ToolIntro'
import { formatUuidDisplay, generateUuids } from '../lib/uuid'

export function UuidTool() {
  const [version, setVersion] = useState<'v4' | 'v7'>('v4')
  const [count, setCount] = useState(5)
  const [upper, setUpper] = useState(false)
  const [stripHyphen, setStripHyphen] = useState(false)
  const [items, setItems] = useState<string[]>([])

  const displayed = useMemo(
    () => items.map((item) => formatUuidDisplay(item, upper, stripHyphen)),
    [items, upper, stripHyphen],
  )

  const run = (nextCount = count) => {
    setItems(generateUuids(version, nextCount))
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="UUID 生成"
        summary="UUID 是几乎不会重复的编号。v4 完全随机，v7 会把当前时间放进前面，方便按生成顺序排列。随机数来自浏览器，不会联网。"
        example="一次生成 5 个 UUID v4，再切换成去掉连字符的大写形式，方便贴进配置文件。"
        onFillExample={() => {
          setVersion('v4')
          setCount(5)
          setUpper(false)
          setStripHyphen(false)
          setItems(generateUuids('v4', 5))
        }}
      />

      <div className="toolbar">
        <label className="inline-field">
          版本
          <select value={version} onChange={(e) => setVersion(e.target.value as 'v4' | 'v7')}>
            <option value="v4">UUID v4（随机）</option>
            <option value="v7">UUID v7（按时间）</option>
          </select>
        </label>
        <label className="inline-field">
          数量
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
          />
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          大写
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={stripHyphen} onChange={(e) => setStripHyphen(e.target.checked)} />
          去掉连字符
        </label>
        <button type="button" className="btn btn-primary" onClick={() => run()}>
          生成
        </button>
        <CopyButton text={displayed.join('\n')} label="复制全部" />
      </div>

      <ul className="password-list">
        {displayed.map((item) => (
          <li key={item}>
            <code>{item}</code>
            <CopyButton text={item} />
          </li>
        ))}
      </ul>
    </section>
  )
}
