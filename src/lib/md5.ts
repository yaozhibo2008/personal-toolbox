/**
 * 纯 JavaScript 实现的 MD5。
 * 浏览器的 crypto.subtle 不提供 MD5，所以这里自己算。
 * 算法来自 RFC 1321，只在本地对字节做运算，不会联网。
 */

function toUtf8Bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function leftRotate(value: number, bits: number): number {
  return (value << bits) | (value >>> (32 - bits))
}

function addUnsigned(a: number, b: number): number {
  return (a + b) >>> 0
}

/** 把 32 位整数写成 8 位小端十六进制 */
function wordToHex(value: number): string {
  let hex = ''
  for (let i = 0; i < 4; i += 1) {
    hex += ((value >>> (i * 8)) & 0xff).toString(16).padStart(2, '0')
  }
  return hex
}

const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4,
  11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]

const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)

/** 计算任意字节的 MD5，返回小写十六进制 */
export function md5Bytes(bytes: Uint8Array): string {
  const originalLength = bytes.length
  const bitLength = originalLength * 8
  // 填充：先补 0x80，再补 0，直到长度模 64 等于 56，最后 8 字节写原始比特长度
  const paddedLength = (((originalLength + 8) >> 6) + 1) << 6
  const padded = new Uint8Array(paddedLength)
  padded.set(bytes)
  padded[originalLength] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLength - 8, bitLength >>> 0, true)
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000), true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let offset = 0; offset < paddedLength; offset += 64) {
    const m = new Uint32Array(16)
    for (let i = 0; i < 16; i += 1) {
      m[i] = view.getUint32(offset + i * 4, true)
    }

    let a = a0
    let b = b0
    let c = c0
    let d = d0

    for (let i = 0; i < 64; i += 1) {
      let f = 0
      let g = 0
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }
      f = addUnsigned(f, addUnsigned(a, addUnsigned(K[i], m[g])))
      a = d
      d = c
      c = b
      b = addUnsigned(b, leftRotate(f, S[i]))
    }

    a0 = addUnsigned(a0, a)
    b0 = addUnsigned(b0, b)
    c0 = addUnsigned(c0, c)
    d0 = addUnsigned(d0, d)
  }

  return wordToHex(a0) + wordToHex(b0) + wordToHex(c0) + wordToHex(d0)
}

/** 计算文本的 MD5（按 UTF-8 编码） */
export function md5Text(text: string): string {
  return md5Bytes(toUtf8Bytes(text))
}
