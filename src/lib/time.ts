/** 把 Date 格式化成本地可读时间 */
export function formatLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** 把 Date 格式化成 UTC 时间 */
export function formatUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`
}

/**
 * 自动识别秒 / 毫秒时间戳。
 * 经验规则：大于 1e12 的通常是毫秒（对应 2001 年以后的毫秒时间）。
 */
export function detectTimestamp(raw: string): { ms: number; unit: '秒' | '毫秒' } | null {
  const text = raw.trim()
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null
  const value = Number(text)
  if (!Number.isFinite(value)) return null
  if (Math.abs(value) >= 1e12) {
    return { ms: value, unit: '毫秒' }
  }
  return { ms: value * 1000, unit: '秒' }
}

/** 把 datetime-local 输入值转成时间戳 */
export function localInputToDate(value: string): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** 生成 datetime-local 控件需要的字符串 */
export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
