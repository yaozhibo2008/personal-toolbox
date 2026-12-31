const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/'
const AMBIGUOUS = new Set(['0', 'O', 'o', 'l', '1', 'I', '|'])

export interface PasswordOptions {
  length: number
  upper: boolean
  lower: boolean
  digits: boolean
  symbols: boolean
  excludeAmbiguous: boolean
}

/** 从字符池里安全地随机取一个字符（使用浏览器加密随机数） */
function randomChar(pool: string): string {
  const max = pool.length
  // 拒绝采样：丢掉落在不均匀区间的随机数，避免某些字符更容易出现
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  let value = 0
  do {
    crypto.getRandomValues(buf)
    value = buf[0]
  } while (value >= limit)
  return pool[value % max]
}

function shuffle(chars: string[]): string[] {
  // Fisher–Yates 洗牌，同样使用加密随机数
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    const j = buf[0] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars
}

function filterPool(pool: string, excludeAmbiguous: boolean): string {
  if (!excludeAmbiguous) return pool
  return [...pool].filter((ch) => !AMBIGUOUS.has(ch)).join('')
}

export function buildPools(options: PasswordOptions): string[] {
  const pools: string[] = []
  if (options.upper) pools.push(filterPool(UPPER, options.excludeAmbiguous))
  if (options.lower) pools.push(filterPool(LOWER, options.excludeAmbiguous))
  if (options.digits) pools.push(filterPool(DIGITS, options.excludeAmbiguous))
  if (options.symbols) pools.push(filterPool(SYMBOLS, options.excludeAmbiguous))
  return pools.filter((pool) => pool.length > 0)
}

/**
 * 生成一个密码：
 * 1. 先保证每种勾选的字符至少出现一次
 * 2. 再用全部字符池填满剩余长度
 * 3. 最后打乱顺序
 */
export function generatePassword(options: PasswordOptions): string {
  const pools = buildPools(options)
  if (pools.length === 0) {
    throw new Error('请至少选择一种字符类型。')
  }
  const length = Math.max(options.length, pools.length)
  const all = pools.join('')
  const chars: string[] = pools.map((pool) => randomChar(pool))
  while (chars.length < length) {
    chars.push(randomChar(all))
  }
  return shuffle(chars).join('')
}

export function generateMany(options: PasswordOptions, count: number): string[] {
  return Array.from({ length: count }, () => generatePassword(options))
}

export interface StrengthResult {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  hint: string
}

/** 很粗略但够用的强度评估：看长度和字符种类 */
export function evaluateStrength(password: string, options: PasswordOptions): StrengthResult {
  const pools = buildPools(options).length
  let score: 0 | 1 | 2 | 3 | 4 = 0
  if (password.length >= 8) score = 1
  if (password.length >= 12 && pools >= 2) score = 2
  if (password.length >= 14 && pools >= 3) score = 3
  if (password.length >= 16 && pools >= 3) score = 4

  const labels = ['很弱', '较弱', '一般', '较强', '很强'] as const
  const hints = [
    '太短或种类太少，不建议使用。',
    '勉强能用，建议再加长并打开更多字符类型。',
    '日常账号够用，重要账号建议再加强。',
    '比较安全，适合大多数网站。',
    '很长且字符丰富，适合重要账号。',
  ]
  return { score, label: labels[score], hint: hints[score] }
}
