import { md5Bytes, md5Text } from './md5'

export type HashAlgo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'

export const HASH_ALGOS: HashAlgo[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

function bytesToHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** 对文本计算指定算法的哈希，结果为小写十六进制 */
export async function hashText(text: string, algo: HashAlgo): Promise<string> {
  if (algo === 'MD5') return md5Text(text)
  const data = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest(algo, data)
  return bytesToHex(digest)
}

/** 对本地文件字节计算哈希，文件不会离开浏览器 */
export async function hashBytes(bytes: Uint8Array, algo: HashAlgo): Promise<string> {
  if (algo === 'MD5') return md5Bytes(bytes)
  // 复制到独立 ArrayBuffer，避免 TypeScript 把 SharedArrayBuffer 也算进来
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const digest = await crypto.subtle.digest(algo, copy)
  return bytesToHex(digest)
}

/** 统一大小写，方便比对两段哈希 */
export function normalizeHash(value: string, upper: boolean): string {
  const cleaned = value.trim().replace(/\s+/g, '')
  return upper ? cleaned.toUpperCase() : cleaned.toLowerCase()
}
