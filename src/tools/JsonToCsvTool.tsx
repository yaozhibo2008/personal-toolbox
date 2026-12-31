import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadText } from '../lib/clipboard'
import { flattenObject, JSON_CSV_EXAMPLE, objectsToCsv, type CsvDelimiter } from '../lib/csv'
import { parseJson } from '../lib/json'

export function JsonToCsvTool() {
  const [input, setInput] = useState(JSON_CSV_EXAMPLE)
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',')
  const [bom, setBom] = useState(true)

  const converted = useMemo(() => {
    const parsed = parseJson(input)
    if (!parsed.ok) return { ok: false as const, message: parsed.message, rows: [] as Record<string, string>[], csv: '' }
    const value = parsed.value
    const list = Array.isArray(value) ? value : [value]
    if (list.some((item) => item === null || typeof item !== 'object')) {
      return { ok: false as const, message: '请提供 JSON 对象，或由对象组成的数组。', rows: [], csv: '' }
    }
    const rows = list.map((item) => flattenObject(item))
    return { ok: true as const, message: '', rows, csv: objectsToCsv(rows, delimiter, bom) }
  }, [input, delimiter, bom])

  const headers = converted.rows[0] ? Object.keys(converted.rows.reduce((acc, row) => ({ ...acc, ...row }), {})) : []

  return (
    <section className="tool-panel">
      <ToolIntro
        title="JSON 转 CSV"
        summary="把 JSON 对象数组摊成表格文本。嵌套字段会自动变成 address.city 这种列名，并可选加上 BOM，方便 Excel 打开中文。"
        example='[{"name":"小明","address":{"city":"上海"}}] 会得到 name,address.city 两列。'
        onFillExample={() => {
          setInput(JSON_CSV_EXAMPLE)
          setDelimiter(',')
          setBom(true)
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
          <input type="checkbox" checked={bom} onChange={(e) => setBom(e.target.checked)} />
          加上 UTF-8 BOM（Excel 友好）
        </label>
        <CopyButton text={converted.csv} />
        <button
          type="button"
          className="btn"
          disabled={!converted.csv}
          onClick={() => downloadText(converted.csv, '转换结果.csv', 'text/csv')}
        >
          下载 .csv
        </button>
      </div>

      {!converted.ok && <StatusMessage tone="error">{converted.message}</StatusMessage>}
      {converted.ok && <StatusMessage tone="info">{`共 ${converted.rows.length} 行，${headers.length} 列。`}</StatusMessage>}

      <label className="field">
        输入 JSON
        <textarea value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
      </label>

      {converted.ok && converted.rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {headers.map((key) => (
                  <th key={key}>{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {converted.rows.map((row, index) => (
                <tr key={`row-${index}`}>
                  {headers.map((key) => (
                    <td key={key}>{row[key] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <label className="field">
        输出 CSV
        <textarea value={converted.csv.replace(/^\uFEFF/, '')} readOnly spellCheck={false} />
      </label>
    </section>
  )
}
