export type CsvDelimiter = ',' | ';' | '\t'

export interface CsvParseOk {
  ok: true
  rows: string[][]
}

export interface CsvParseErr {
  ok: false
  message: string
}

/**
 * 按 RFC 4180 风格解析 CSV。
 * 支持：自定义分隔符、双引号包裹、字段内换行、以及 "" 表示一个真正的引号。
 */
export function parseCsv(text: string, delimiter: CsvDelimiter = ','): CsvParseOk | CsvParseErr {
  const source = text.replace(/^\uFEFF/, '')
  if (!source.trim()) return { ok: false, message: '请先粘贴 CSV 内容。' }

  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      quoted = true
    } else if (ch === delimiter) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (ch === '\r') {
      // 兼容 Windows 的 \r\n，单独的 \r 也当成换行
      if (source[i + 1] === '\n') continue
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }

  if (quoted) return { ok: false, message: '有一个双引号没有配对结束，请检查 CSV 内容。' }

  row.push(cell)
  // 文件末尾多一个空行时，不要多出一行空数据
  if (!(row.length === 1 && row[0] === '' && rows.length > 0 && source.endsWith('\n'))) {
    rows.push(row)
  }

  if (rows.length === 0) return { ok: false, message: '没有解析到任何行。' }
  return { ok: true, rows }
}

/** 把二维表格转成对象数组；没有表头时用 列1、列2… */
export function rowsToObjects(rows: string[][], header: boolean): Record<string, string>[] {
  if (rows.length === 0) return []
  const headers = header
    ? rows[0].map((name, i) => name.trim() || `列${i + 1}`)
    : rows[0].map((_, i) => `列${i + 1}`)
  const body = header ? rows.slice(1) : rows
  return body.map((row) => {
    const item: Record<string, string> = {}
    headers.forEach((key, i) => {
      item[key] = row[i] ?? ''
    })
    return item
  })
}

function csvEscape(value: string, delimiter: CsvDelimiter): string {
  const needsQuote = value.includes(delimiter) || value.includes('"') || value.includes('\n') || value.includes('\r')
  if (!needsQuote) return value
  return `"${value.replace(/"/g, '""')}"`
}

/** 把对象数组写成 CSV。嵌套对象会先被扁平化后再调用本函数。 */
export function objectsToCsv(rows: Record<string, string>[], delimiter: CsvDelimiter, bom: boolean): string {
  const keys: string[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key)
        keys.push(key)
      }
    }
  }
  const lines = [keys.map((key) => csvEscape(key, delimiter)).join(delimiter)]
  for (const row of rows) {
    lines.push(keys.map((key) => csvEscape(row[key] ?? '', delimiter)).join(delimiter))
  }
  const body = lines.join('\n')
  return bom ? `\uFEFF${body}` : body
}

function flattenValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

/**
 * 把嵌套对象摊平成一层，键名用点号连接，例如 user.name。
 * 数组会保留成 JSON 字符串，避免把一行拆成多列失控。
 */
export function flattenObject(input: unknown, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    out[prefix || 'value'] = flattenValue(input)
    return out
  }
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const next = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flattenObject(value, next))
    } else {
      out[next] = flattenValue(value)
    }
  }
  return out
}

export const CSV_EXAMPLE = `姓名,城市,备注
小明,上海,"喜欢, 周末散步"
小红,北京,"他说: ""你好"""
阿强,广州,"第一行
第二行备注"`

export const JSON_CSV_EXAMPLE = `[
  { "name": "小明", "age": 18, "address": { "city": "上海", "district": "徐汇" } },
  { "name": "小红", "age": 20, "address": { "city": "北京", "district": "海淀" }, "tags": ["同学", "摄影"] }
]`
