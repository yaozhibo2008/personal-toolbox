const WEAK_PASSWORDS = new Set([
  '123456',
  '123456789',
  'password',
  'password1',
  'qwerty',
  'abc123',
  '111111',
  '123123',
  'admin',
  'letmein',
  'welcome',
  'iloveyou',
  '000000',
  '666666',
  '888888',
  'qwerty123',
  '1q2w3e4r',
  'woaini',
  'xiaoming',
])

export interface PasswordCheckResult {
  entropy: number
  score: 0 | 1 | 2 | 3 | 4
  label: string
  charsetSize: number
  coverage: string[]
  warnings: string[]
  suggestions: string[]
  crackTime: string
}

function charsetSize(password: string): { size: number; coverage: string[] } {
  const coverage: string[] = []
  let size = 0
  if (/[a-z]/.test(password)) {
    size += 26
    coverage.push('小写字母')
  }
  if (/[A-Z]/.test(password)) {
    size += 26
    coverage.push('大写字母')
  }
  if (/\d/.test(password)) {
    size += 10
    coverage.push('数字')
  }
  if (/[^A-Za-z0-9]/.test(password)) {
    size += 32
    coverage.push('符号')
  }
  if (/[\u4e00-\u9fff]/.test(password)) {
    size += 200
    coverage.push('中文')
  }
  return { size: Math.max(size, 1), coverage }
}

function hasSequence(password: string): boolean {
  const lower = password.toLowerCase()
  const sequences = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  for (const seq of sequences) {
    for (let i = 0; i < seq.length - 2; i += 1) {
      const piece = seq.slice(i, i + 3)
      if (lower.includes(piece) || lower.includes([...piece].reverse().join(''))) return true
    }
  }
  return false
}

function hasRepeat(password: string): boolean {
  return /(.)\1{2,}/.test(password)
}

function formatCrackTime(entropy: number): string {
  // 假设每秒尝试 100 亿次，只是粗略估算，帮助建立直觉
  const guesses = 2 ** Math.min(entropy, 80)
  const seconds = guesses / 1e10 / 2
  if (seconds < 1) return '不到 1 秒'
  if (seconds < 60) return `大约 ${Math.round(seconds)} 秒`
  if (seconds < 3600) return `大约 ${Math.round(seconds / 60)} 分钟`
  if (seconds < 86400) return `大约 ${Math.round(seconds / 3600)} 小时`
  if (seconds < 86400 * 365) return `大约 ${Math.round(seconds / 86400)} 天`
  if (seconds < 86400 * 365 * 1000) return `大约 ${Math.round(seconds / (86400 * 365))} 年`
  return '按常见速度估算需要非常久'
}

/** 100% 本地评估密码强度，不会记录或上传输入内容 */
export function checkPassword(password: string): PasswordCheckResult {
  const { size, coverage } = charsetSize(password)
  const entropy = password ? password.length * Math.log2(size) : 0
  const warnings: string[] = []
  const suggestions: string[] = []

  if (!password) {
    return {
      entropy: 0,
      score: 0,
      label: '未输入',
      charsetSize: 0,
      coverage: [],
      warnings: [],
      suggestions: ['先输入一个密码，检测只在你的浏览器里进行。'],
      crackTime: '—',
    }
  }

  if (WEAK_PASSWORDS.has(password.toLowerCase())) warnings.push('这是非常常见的弱密码，很容易被猜到。')
  if (password.length < 8) warnings.push('长度少于 8 位，偏短。')
  if (hasSequence(password)) warnings.push('包含连续字符或键盘序列，例如 abc、123、qwerty。')
  if (hasRepeat(password)) warnings.push('包含连续重复字符，例如 aaa、111。')
  if (coverage.length <= 1) warnings.push('字符种类太少。')
  if (/^\d+$/.test(password)) warnings.push('纯数字密码很容易被穷举。')

  if (password.length < 12) suggestions.push('把长度加到 12 位以上，安全性会明显提升。')
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) suggestions.push('同时使用大写和小写字母。')
  if (!/\d/.test(password)) suggestions.push('加入数字。')
  if (!/[^A-Za-z0-9]/.test(password)) suggestions.push('加入符号，例如 !@#。')
  if (warnings.length === 0 && suggestions.length === 0) suggestions.push('这个密码看起来不错，请不要在多个网站重复使用。')

  let score: 0 | 1 | 2 | 3 | 4 = 0
  if (entropy >= 28) score = 1
  if (entropy >= 40) score = 2
  if (entropy >= 60) score = 3
  if (entropy >= 80) score = 4
  if (WEAK_PASSWORDS.has(password.toLowerCase()) || password.length < 6) score = 0

  const labels = ['很弱', '较弱', '一般', '较强', '很强'] as const
  return {
    entropy,
    score,
    label: labels[score],
    charsetSize: size,
    coverage,
    warnings,
    suggestions,
    crackTime: formatCrackTime(entropy),
  }
}
