const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'

export interface RadixParseOk {
  ok: true
  value: bigint
}

export interface RadixParseError {
  ok: false
  message: string
}

/** 检查某个进制下允许出现的字符 */
export function allowedChars(base: number): string {
  return DIGITS.slice(0, base)
}

/** 把任意 2~36 进制文本解析成 BigInt，兼容超大整数 */
export function parseRadix(input: string, base: number): RadixParseOk | RadixParseError {
  if (!Number.isInteger(base) || base < 2 || base > 36) {
    return { ok: false, message: '进制必须是 2 到 36 之间的整数。' }
  }
  const raw = input.trim().toLowerCase().replace(/_/g, '')
  if (!raw) return { ok: false, message: '请先输入要转换的数字。' }
  const negative = raw.startsWith('-')
  const body = negative ? raw.slice(1) : raw
  if (!body) return { ok: false, message: '负号后面还需要数字。' }

  const alphabet = allowedChars(base)
  for (const ch of body) {
    if (!alphabet.includes(ch)) {
      return {
        ok: false,
        message: `字符“${ch}”不能出现在 ${base} 进制里。${base} 进制只允许：${alphabet}`,
      }
    }
  }

  let value = 0n
  const bigBase = BigInt(base)
  for (const ch of body) {
    value = value * bigBase + BigInt(alphabet.indexOf(ch))
  }
  return { ok: true, value: negative ? -value : value }
}

/** 把 BigInt 格式化成指定进制 */
export function formatRadix(value: bigint, base: number): string {
  if (base < 2 || base > 36) throw new Error('进制必须是 2 到 36')
  if (value === 0n) return '0'
  const negative = value < 0n
  let n = negative ? -value : value
  const bigBase = BigInt(base)
  let out = ''
  while (n > 0n) {
    const digit = Number(n % bigBase)
    out = DIGITS[digit] + out
    n /= bigBase
  }
  return negative ? `-${out}` : out
}
