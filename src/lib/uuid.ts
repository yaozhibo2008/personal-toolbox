/** 把 16 字节格式化成标准 UUID 字符串 */
function formatUuid(bytes: Uint8Array): string {
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

/**
 * UUID v4：完全随机。
 * 优先用浏览器自带的 crypto.randomUUID，没有时再用 getRandomValues 自己拼。
 */
export function uuidV4(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = randomBytes(16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuid(bytes)
}

/**
 * UUID v7：前 48 位是毫秒时间戳，后面是随机数。
 * 按时间大致递增，适合当数据库主键。
 */
export function uuidV7(now = Date.now()): string {
  const bytes = randomBytes(16)
  const ts = BigInt(now)
  bytes[0] = Number((ts >> 40n) & 0xffn)
  bytes[1] = Number((ts >> 32n) & 0xffn)
  bytes[2] = Number((ts >> 24n) & 0xffn)
  bytes[3] = Number((ts >> 16n) & 0xffn)
  bytes[4] = Number((ts >> 8n) & 0xffn)
  bytes[5] = Number(ts & 0xffn)
  bytes[6] = (bytes[6] & 0x0f) | 0x70
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuid(bytes)
}

export function formatUuidDisplay(id: string, upper: boolean, stripHyphen: boolean): string {
  const next = stripHyphen ? id.replace(/-/g, '') : id
  return upper ? next.toUpperCase() : next.toLowerCase()
}

export function generateUuids(version: 'v4' | 'v7', count: number): string[] {
  const size = Math.min(50, Math.max(1, count))
  return Array.from({ length: size }, () => (version === 'v7' ? uuidV7() : uuidV4()))
}
