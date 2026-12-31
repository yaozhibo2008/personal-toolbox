import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadText } from '../lib/clipboard'
import { CSV_EXAMPLE, parseCsv, rowsToObjects, type CsvDelimiter } from '../lib/csv'

export function CsvToJsonTool() {
  const [input, setInput] = useState(CSV_EXAMPLE)
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',')
  const [header, setHeader] = useState(true)
  const [pretty, setPretty] = useState(true)

  const parsed = useMemo(() => parseCsv(input, delimiter), [input, delimiter])
  const output = useMemo(() => {
    if (!parsed.ok) return ''
    const data = rowsToObjects(parsed.rows, header)
    return JSON.stringify(data, null, pretty ? 2 : undefined)
  }, [parsed, header, pretty])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="CSV 转 JSON"
        summary="CSV 是表格软件常用的逗号分隔文本。这个工具能在本地把它变成 JSON 数组，带引号的逗号和换行也能正确拆开。"
        example='姓名,城市 下一行 小明,上海 会变成 [{"姓名":"小明","城市":"上海"}]。'
        onFillExample={() => {
          setInput(CSV_EXAMPLE)
          setDelimiter(',')
          setHeader(true)
          setPretty(true)
        }}
      />

      <div className="toolbar wrap">
        <label className="inline-field">
          分隔符
          <select value={delimiter} onChange={(e) => setDelimiter(e.target.value as CsvDelimiter)}>
            <option value=",">逗号 ,</option>
            <option value=";">分号 ;</option>
            <option value={'\t'}>制表符 Tab</option>
          </select>
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />
          首行作为表头
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={pretty} onChange={(e) => setPretty(e.target.checked)} />
          格式化 JSON
        </label>
        <CopyButton text={output} />
        <button
          type="button"
          className="btn"
          disabled={!output}
          onClick={() => downloadText(output, '转换结果.json', 'application/json')}
        >
          下载 .json
        </button>
      </div>

      {!parsed.ok && <StatusMessage tone="error">{parsed.message}</StatusMessage>}
      {parsed.ok && <StatusMessage tone="info">{`解析到 ${parsed.rows.length} 行。`}</StatusMessage>}

      <div className="split">
        <label className="field">
          输入 CSV
          <textarea value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </label>
        <label className="field">
          输出 JSON
          <textarea value={output} readOnly spellCheck={false} />
        </label>
      </div>
    </section>
  )
}
