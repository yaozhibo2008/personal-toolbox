import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { createEmptyTable, parseDelimitedTable, toMarkdownTable, type Align, type TableModel } from '../lib/mdTable'

const EXAMPLE: TableModel = {
  headers: ['姓名', '城市', '爱好'],
  rows: [
    ['小明', '上海', '骑车'],
    ['小红', '杭州', '画画'],
    ['小刚', '成都', '做饭'],
  ],
  aligns: ['left', 'center', 'right'],
}

export function MdTableTool() {
  const [table, setTable] = useState<TableModel>(() => createEmptyTable())
  const [csv, setCsv] = useState('')
  const [error, setError] = useState('')
  const markdown = useMemo(() => toMarkdownTable(table), [table])

  const updateHeader = (index: number, value: string) => {
    setTable((prev) => ({ ...prev, headers: prev.headers.map((item, i) => (i === index ? value : item)) }))
  }

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    setTable((prev) => ({
      ...prev,
      rows: prev.rows.map((row, i) => (i === rowIndex ? row.map((cell, j) => (j === colIndex ? value : cell)) : row)),
    }))
  }

  const addCol = () => {
    setTable((prev) => ({
      headers: [...prev.headers, `列${prev.headers.length + 1}`],
      rows: prev.rows.map((row) => [...row, '']),
      aligns: [...prev.aligns, 'left'],
    }))
  }

  const addRow = () => {
    setTable((prev) => ({ ...prev, rows: [...prev.rows, prev.headers.map(() => '')] }))
  }

  const removeCol = (index: number) => {
    setTable((prev) => {
      if (prev.headers.length <= 1) return prev
      return {
        headers: prev.headers.filter((_, i) => i !== index),
        rows: prev.rows.map((row) => row.filter((_, i) => i !== index)),
        aligns: prev.aligns.filter((_, i) => i !== index),
      }
    })
  }

  const removeRow = (index: number) => {
    setTable((prev) => ({ ...prev, rows: prev.rows.length <= 1 ? prev.rows : prev.rows.filter((_, i) => i !== index) }))
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="Markdown 表格生成"
        summary="不想手写竖线和横线时，直接在格子里填内容。工具会实时生成标准 Markdown 表格，也能从 Excel 复制出来的 CSV/TSV 导入。"
        example="做一个三列通讯录：姓名左对齐、城市居中、爱好右对齐。"
        onFillExample={() => {
          setTable(EXAMPLE)
          setCsv('姓名,城市,爱好\n小明,上海,骑车\n小红,杭州,画画')
          setError('')
        }}
      />

      <div className="toolbar">
        <button type="button" className="btn btn-primary" onClick={addRow}>
          增加一行
        </button>
        <button type="button" className="btn" onClick={addCol}>
          增加一列
        </button>
        <CopyButton text={markdown} label="复制 Markdown" />
        <button type="button" className="btn" onClick={() => setTable(createEmptyTable())}>
          重置表格
        </button>
      </div>

      <div className="table-wrap editor-table">
        <table>
          <thead>
            <tr>
              {table.headers.map((header, index) => (
                <th key={`h-${index}`}>
                  <input value={header} onChange={(e) => updateHeader(index, e.target.value)} />
                  <select
                    value={table.aligns[index]}
                    onChange={(e) =>
                      setTable((prev) => ({
                        ...prev,
                        aligns: prev.aligns.map((align, i) => (i === index ? (e.target.value as Align) : align)),
                      }))
                    }
                  >
                    <option value="left">左对齐</option>
                    <option value="center">居中</option>
                    <option value="right">右对齐</option>
                  </select>
                  <button type="button" className="btn" onClick={() => removeCol(index)}>
                    删列
                  </button>
                </th>
              ))}
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={`r-${rowIndex}`}>
                {row.map((cell, colIndex) => (
                  <td key={`c-${rowIndex}-${colIndex}`}>
                    <input value={cell} onChange={(e) => updateCell(rowIndex, colIndex, e.target.value)} />
                  </td>
                ))}
                <td>
                  <button type="button" className="btn" onClick={() => removeRow(rowIndex)}>
                    删行
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <label className="field">
        从 CSV / TSV 导入（第一行当表头）
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={'姓名,城市\n小明,上海'}
          spellCheck={false}
        />
      </label>
      <div className="toolbar">
        <button
          type="button"
          className="btn"
          onClick={() => {
            try {
              setTable(parseDelimitedTable(csv))
              setError('')
            } catch (err) {
              setError(err instanceof Error ? err.message : '导入失败')
            }
          }}
        >
          导入 CSV/TSV
        </button>
      </div>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      <div className="split">
        <label className="field">
          Markdown 代码
          <textarea value={markdown} readOnly spellCheck={false} />
        </label>
        <div className="mini-card">
          <strong>预览</strong>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {table.headers.map((header, index) => (
                    <th key={header + index} style={{ textAlign: table.aligns[index] }}>
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, colIndex) => (
                      <td key={colIndex} style={{ textAlign: table.aligns[colIndex] }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
