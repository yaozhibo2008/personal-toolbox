export interface TextStats {
  chars: number
  charsNoSpace: number
  chinese: number
  englishWords: number
  lines: number
  paragraphs: number
}

/** 实时统计一段文本的常见指标 */
export function analyzeText(text: string): TextStats {
  const chars = [...text].length
  const charsNoSpace = [...text.replace(/\s/g, '')].length
  const chinese = (text.match(/[\u4e00-\u9fff]/g) ?? []).length
  const englishWords = (text.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? []).length
  const lines = text === '' ? 0 : text.split('\n').length
  const paragraphs =
    text.trim() === ''
      ? 0
      : text
          .split(/\n\s*\n/)
          .map((block) => block.trim())
          .filter(Boolean).length

  return { chars, charsNoSpace, chinese, englishWords, lines, paragraphs }
}

export function uniqueLines(text: string): string {
  const seen = new Set<string>()
  return text
    .split('\n')
    .filter((line) => {
      if (seen.has(line)) return false
      seen.add(line)
      return true
    })
    .join('\n')
}

export function removeEmptyLines(text: string): string {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .join('\n')
}

export function trimLines(text: string): string {
  return text
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
}

export function sortLines(text: string, mode: 'asc' | 'desc' | 'length'): string {
  const lines = text.split('\n')
  const sorted = [...lines]
  if (mode === 'asc') sorted.sort((a, b) => a.localeCompare(b, 'zh-CN'))
  if (mode === 'desc') sorted.sort((a, b) => b.localeCompare(a, 'zh-CN'))
  if (mode === 'length') sorted.sort((a, b) => a.length - b.length || a.localeCompare(b, 'zh-CN'))
  return sorted.join('\n')
}

export function reverseLines(text: string): string {
  return text.split('\n').reverse().join('\n')
}
