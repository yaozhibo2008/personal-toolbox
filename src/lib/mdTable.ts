export type Align = 'left' | 'center' | 'right'

export interface TableModel {
  headers: string[]
  rows: string[][]
  aligns: Align[]
}

/** 生成一张空白表，方便刚打开就能编辑 */
export function createEmptyTable(cols = 3, rows = 3): TableModel {
  return {
    headers: Array.from({ length: cols }, (_, i) => `列${i + 1}`),
    rows: Array.from({ length: rows }, () => Array.from({ length: cols }, () => '')),
    aligns: Array.from({ length: cols }, () => 'left' as Align),
  }
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function alignMark(align: Align): string {
  if (align === 'center') return ':---:'
  if (align === 'right') return '---:'
  return ':---'
}

/** 把表格模型转成标准 Markdown 表格 */
export function toMarkdownTable(table: TableModel): string {
  const header = `| ${table.headers.map(escapeCell).join(' | ')} |`
  const divider = `| ${table.aligns.map(alignMark).join(' | ')} |`
  const body = table.rows.map((row) => `| ${row.map(escapeCell).join(' | ')} |`).join('\n')
  return [header, divider, body].filter(Boolean).join('\n')
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        quoted = !quoted
      }
    } else if (ch === delimiter && !quoted) {
      cells.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current)
  return cells.map((cell) => cell.trim())
}

/** 从 CSV 或 TSV 文本导入表格，第一行当作表头 */
export function parseDelimitedTable(text: string): TableModel {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  if (!normalized) throw new Error('请先粘贴 CSV 或 TSV 内容。')
  const lines = normalized.split('\n').filter((line) => line.trim())
  const delimiter = lines[0].includes('\t') ? '\t' : ','
  const matrix = lines.map((line) => splitCsvLine(line, delimiter))
  const cols = Math.max(...matrix.map((row) => row.length), 1)
  const pad = (row: string[]) => Array.from({ length: cols }, (_, i) => row[i] ?? '')
  const headers = pad(matrix[0])
  const rows = matrix.slice(1).map(pad)
  return {
    headers,
    rows: rows.length ? rows : [Array.from({ length: cols }, () => '')],
    aligns: Array.from({ length: cols }, () => 'left' as Align),
  }
}
