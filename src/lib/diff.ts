export type DiffKind = 'equal' | 'add' | 'del'

export interface InlinePiece {
  kind: DiffKind
  text: string
}

export interface DiffRow {
  kind: DiffKind
  leftNo: number | null
  rightNo: number | null
  leftText: string
  rightText: string
  inline: InlinePiece[]
}

export interface DiffOptions {
  ignoreWhitespace: boolean
  ignoreCase: boolean
}

export interface DiffResult {
  rows: DiffRow[]
  added: number
  removed: number
  unchanged: number
}

function normalizeLine(line: string, options: DiffOptions): string {
  let next = line
  if (options.ignoreWhitespace) next = next.replace(/\s+/g, ' ').trim()
  if (options.ignoreCase) next = next.toLowerCase()
  return next
}

/** 用最长公共子序列找出两段文本里哪些行相同 */
function lcsTable(a: string[], b: string[]): number[][] {
  const table = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  return table
}

/** 对一行里的字符做差异高亮 */
export function diffChars(left: string, right: string): InlinePiece[] {
  const a = [...left]
  const b = [...right]
  const table = lcsTable(a, b)
  const pieces: InlinePiece[] = []
  const push = (kind: DiffKind, text: string) => {
    if (!text) return
    const last = pieces[pieces.length - 1]
    if (last && last.kind === kind) last.text += text
    else pieces.push({ kind, text })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('equal', a[i])
      i += 1
      j += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      push('del', a[i])
      i += 1
    } else {
      push('add', b[j])
      j += 1
    }
  }
  while (i < a.length) {
    push('del', a[i])
    i += 1
  }
  while (j < b.length) {
    push('add', b[j])
    j += 1
  }
  return pieces
}

function splitLines(text: string): string[] {
  if (text === '') return []
  return text.replace(/\r\n/g, '\n').split('\n')
}

/** 按行对比两段文本，并统计新增 / 删除 / 未变行数 */
export function diffLines(oldText: string, newText: string, options: DiffOptions): DiffResult {
  const left = splitLines(oldText)
  const right = splitLines(newText)
  const leftKey = left.map((line) => normalizeLine(line, options))
  const rightKey = right.map((line) => normalizeLine(line, options))
  const table = lcsTable(leftKey, rightKey)
  const rows: DiffRow[] = []
  let i = 0
  let j = 0
  let added = 0
  let removed = 0
  let unchanged = 0

  while (i < left.length && j < right.length) {
    if (leftKey[i] === rightKey[j]) {
      rows.push({
        kind: 'equal',
        leftNo: i + 1,
        rightNo: j + 1,
        leftText: left[i],
        rightText: right[j],
        inline: [{ kind: 'equal', text: right[j] }],
      })
      unchanged += 1
      i += 1
      j += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({
        kind: 'del',
        leftNo: i + 1,
        rightNo: null,
        leftText: left[i],
        rightText: '',
        inline: [{ kind: 'del', text: left[i] }],
      })
      removed += 1
      i += 1
    } else {
      rows.push({
        kind: 'add',
        leftNo: null,
        rightNo: j + 1,
        leftText: '',
        rightText: right[j],
        inline: [{ kind: 'add', text: right[j] }],
      })
      added += 1
      j += 1
    }
  }
  while (i < left.length) {
    rows.push({
      kind: 'del',
      leftNo: i + 1,
      rightNo: null,
      leftText: left[i],
      rightText: '',
      inline: [{ kind: 'del', text: left[i] }],
    })
    removed += 1
    i += 1
  }
  while (j < right.length) {
    rows.push({
      kind: 'add',
      leftNo: null,
      rightNo: j + 1,
      leftText: '',
      rightText: right[j],
      inline: [{ kind: 'add', text: right[j] }],
    })
    added += 1
    j += 1
  }

  // 相邻的“删一行 + 增一行”再做行内对比，方便看出改了哪几个字
  for (let k = 0; k < rows.length - 1; k += 1) {
    const current = rows[k]
    const next = rows[k + 1]
    if (current.kind === 'del' && next.kind === 'add') {
      const inline = diffChars(current.leftText, next.rightText)
      current.inline = inline
      next.inline = inline
    }
  }

  return { rows, added, removed, unchanged }
}

/** 把对比结果整理成可复制的纯文本 */
export function formatDiffText(result: DiffResult): string {
  return result.rows
    .map((row) => {
      if (row.kind === 'equal') return `  ${row.rightText}`
      if (row.kind === 'add') return `+ ${row.rightText}`
      return `- ${row.leftText}`
    })
    .join('\n')
}
