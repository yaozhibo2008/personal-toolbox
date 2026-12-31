export interface JsonOk {
  ok: true
  value: unknown
}

export interface JsonErr {
  ok: false
  message: string
}

/**
 * 根据字符下标，算出它在第几行、第几列（都从 1 开始）。
 * 报错时告诉用户“大概在哪”，比只丢一句英文异常更友好。
 */
export function indexToLineCol(text: string, index: number): { line: number; col: number } {
  const safeIndex = Math.max(0, Math.min(index, text.length))
  let line = 1
  let col = 1
  for (let i = 0; i < safeIndex; i += 1) {
    if (text[i] === '\n') {
      line += 1
      col = 1
    } else {
      col += 1
    }
  }
  return { line, col }
}

/** 从 JSON.parse 的英文报错里尽量抠出位置数字 */
function extractPosition(raw: string): number | null {
  const posMatch = raw.match(/position\s+(\d+)/i)
  if (posMatch) return Number(posMatch[1])
  const atMatch = raw.match(/at\s+(\d+)/i)
  if (atMatch) return Number(atMatch[1])
  return null
}

/** 把常见 JSON 语法错误翻译成简体中文 */
function translateJsonError(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('unexpected end')) return '内容不完整，可能少了括号、引号或逗号'
  if (lower.includes('unexpected token')) return '出现了意外的字符，请检查逗号、引号或括号是否配对'
  if (lower.includes('unexpected string')) return '字符串位置不对，可能少了逗号或冒号'
  if (lower.includes('unexpected number')) return '数字位置不对，可能少了逗号或冒号'
  if (lower.includes('expected property name')) return '对象里缺少属性名，属性名必须用双引号包起来'
  if (lower.includes("expected ':'") || lower.includes('expected colon')) return '属性名后面缺少冒号 :'
  if (lower.includes('unterminated string')) return '字符串没有结束，请检查是否少了右边的双引号'
  if (lower.includes('bad control character')) return '字符串里有不能直接出现的控制字符，例如真正的换行'
  if (lower.includes('bad escaped')) return '转义写法不正确，例如 \\ 后面跟了非法字符'
  if (lower.includes('exponent')) return '数字的科学计数法写得不完整'
  if (raw.trim() === '') return '内容为空，请先粘贴一段 JSON'
  return 'JSON 语法有误'
}

/**
 * 解析 JSON。成功返回对象；失败返回中文原因，并尽量带上行号列号。
 */
export function parseJson(text: string): JsonOk | JsonErr {
  const source = text.trim()
  if (!source) {
    return { ok: false, message: '请先输入 JSON 内容。' }
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown }
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error)
    const position = extractPosition(raw)
    const reason = translateJsonError(raw)

    if (position !== null) {
      const { line, col } = indexToLineCol(text, position)
      return {
        ok: false,
        message: `${reason}。大约在第 ${line} 行、第 ${col} 列（字符位置 ${position}）。`,
      }
    }

    // 有的浏览器会直接给出 line / column
    const lineMatch = raw.match(/line\s+(\d+)/i)
    const colMatch = raw.match(/column\s+(\d+)/i)
    if (lineMatch && colMatch) {
      return {
        ok: false,
        message: `${reason}。大约在第 ${lineMatch[1]} 行、第 ${colMatch[1]} 列。`,
      }
    }

    return { ok: false, message: `${reason}。原始信息：${raw}` }
  }
}

/** indent = 0 表示压缩成一行；2 或 4 表示美化缩进 */
export function stringifyJson(value: unknown, indent: number): string {
  return JSON.stringify(value, null, indent === 0 ? undefined : indent)
}
