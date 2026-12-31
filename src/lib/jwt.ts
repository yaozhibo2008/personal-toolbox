export interface JwtParts {
  header: unknown
  payload: unknown
  signature: string
  headerRaw: string
  payloadRaw: string
}

export interface JwtTimeInfo {
  iat?: Date
  nbf?: Date
  exp?: Date
  expired: boolean | null
  notYetValid: boolean
  remainingText: string
}

/** Base64URL 解码成 UTF-8 文本 */
export function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

/** Base64URL 编码，用来在本地生成示例 JWT（不签名校验） */
export function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function parseJsonPart(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw) as unknown
  } catch {
    throw new Error(`${label} 不是合法的 JSON，请检查这段 JWT 是否复制完整。`)
  }
}

/** 拆开 JWT 的三段，并解码 Header / Payload。这里只解码，不验证签名。 */
export function decodeJwt(token: string): JwtParts {
  const cleaned = token.trim().replace(/^Bearer\s+/i, '')
  const parts = cleaned.split('.')
  if (parts.length < 2 || parts.length > 3) {
    throw new Error('JWT 一般是用点号分开的 3 段：Header.Payload.Signature。')
  }
  let headerRaw = ''
  let payloadRaw = ''
  try {
    headerRaw = decodeBase64Url(parts[0])
    payloadRaw = decodeBase64Url(parts[1])
  } catch {
    throw new Error('Header 或 Payload 无法按 Base64URL 解码，请确认粘贴的是完整 JWT。')
  }
  return {
    header: parseJsonPart(headerRaw, 'Header'),
    payload: parseJsonPart(payloadRaw, 'Payload'),
    signature: parts[2] ?? '',
    headerRaw,
    payloadRaw,
  }
}

function readUnixSeconds(payload: unknown, key: string): Date | undefined {
  if (!payload || typeof payload !== 'object') return undefined
  const value = (payload as Record<string, unknown>)[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  // JWT 时间戳一般是秒；如果数字特别大，按毫秒处理
  const ms = value > 1e12 ? value : value * 1000
  return new Date(ms)
}

function formatDuration(ms: number): string {
  const abs = Math.abs(ms)
  const sec = Math.floor(abs / 1000)
  const days = Math.floor(sec / 86400)
  const hours = Math.floor((sec % 86400) / 3600)
  const minutes = Math.floor((sec % 3600) / 60)
  const seconds = sec % 60
  const parts: string[] = []
  if (days) parts.push(`${days} 天`)
  if (hours) parts.push(`${hours} 小时`)
  if (minutes) parts.push(`${minutes} 分钟`)
  if (!days && seconds) parts.push(`${seconds} 秒`)
  return parts.join(' ') || '不到 1 秒'
}

/** 根据 iat / nbf / exp 判断是否过期，并给出剩余时间说明 */
export function inspectJwtTimes(payload: unknown, now = Date.now()): JwtTimeInfo {
  const iat = readUnixSeconds(payload, 'iat')
  const nbf = readUnixSeconds(payload, 'nbf')
  const exp = readUnixSeconds(payload, 'exp')
  const notYetValid = Boolean(nbf && nbf.getTime() > now)
  let expired: boolean | null = null
  let remainingText = '这段 JWT 没有写过期时间（exp）。'
  if (exp) {
    expired = exp.getTime() <= now
    remainingText = expired
      ? `已经过期 ${formatDuration(now - exp.getTime())}。`
      : `还没过期，剩余 ${formatDuration(exp.getTime() - now)}。`
  }
  if (notYetValid && nbf) {
    remainingText = `尚未生效，还要等 ${formatDuration(nbf.getTime() - now)}。${exp ? remainingText : ''}`
  }
  return { iat, nbf, exp, expired, notYetValid, remainingText }
}

/** 生成一条带未来过期时间的示例 JWT，方便直接点“填入示例”体验 */
export function createSampleJwt(now = Date.now()): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = encodeBase64Url(
    JSON.stringify({
      sub: '10086',
      name: '小明',
      role: '体验用户',
      iat: Math.floor(now / 1000),
      nbf: Math.floor(now / 1000),
      exp: Math.floor(now / 1000) + 3600,
    }),
  )
  return `${header}.${payload}.local-demo-signature`
}

export function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}
