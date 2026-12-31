export interface RegexMatchItem {
  index: number
  text: string
  groups: string[]
  named: Record<string, string>
}

export interface RegexOk {
  ok: true
  matches: RegexMatchItem[]
}

export interface RegexErr {
  ok: false
  message: string
}

const FLAG_ALLOW = new Set(['g', 'i', 'm', 's', 'u'])

/** 只保留合法标志位，并去掉重复 */
export function normalizeFlags(flags: string): string {
  const seen = new Set<string>()
  let result = ''
  for (const ch of flags) {
    if (FLAG_ALLOW.has(ch) && !seen.has(ch)) {
      seen.add(ch)
      result += ch
    }
  }
  return result
}

/**
 * 在测试文本中找出全部匹配。
 * 为避免空匹配造成死循环，遇到空字符串时会手动把 lastIndex 往前推一格。
 */
export function runRegex(pattern: string, flags: string, text: string): RegexOk | RegexErr {
  if (!pattern) {
    return { ok: false, message: '请先输入正则表达式。' }
  }

  const safeFlags = normalizeFlags(flags.includes('g') ? flags : `${flags}g`)
  let regex: RegExp
  try {
    regex = new RegExp(pattern, safeFlags)
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error)
    return { ok: false, message: `正则表达式写错了：${raw}` }
  }

  const matches: RegexMatchItem[] = []
  const maxMatches = 2000
  let guard = 0

  while (guard < maxMatches) {
    guard += 1
    const found = regex.exec(text)
    if (!found) break

    matches.push({
      index: found.index,
      text: found[0],
      groups: found.slice(1).map((item) => item ?? ''),
      named: found.groups ? { ...found.groups } : {},
    })

    if (found[0] === '') {
      regex.lastIndex += 1
    }
  }

  return { ok: true, matches }
}

export interface HighlightPart {
  text: string
  hit: boolean
}

/** 把原文切成“普通片段 / 匹配片段”，方便页面高亮 */
export function splitByMatches(text: string, matches: RegexMatchItem[]): HighlightPart[] {
  if (matches.length === 0) return [{ text, hit: false }]
  const parts: HighlightPart[] = []
  let cursor = 0
  for (const match of matches) {
    if (match.index > cursor) {
      parts.push({ text: text.slice(cursor, match.index), hit: false })
    }
    parts.push({ text: match.text || '∅', hit: true })
    cursor = match.index + match.text.length
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), hit: false })
  }
  return parts
}
