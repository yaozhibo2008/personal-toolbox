/**
 * Base64 编解码（UTF-8）。
 * 浏览器自带的 btoa / atob 只能处理 Latin-1，中文会报错。
 * 所以先用 TextEncoder 把字符串变成 UTF-8 字节，再转成 Base64。
 */

function bytesToBinary(bytes: Uint8Array): string {
  let binary = ''
  // 分块拼接，避免一次传入过多数组导致调用栈溢出
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return binary
}

export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return btoa(bytesToBinary(bytes))
}

export function decodeBase64(b64: string): string {
  const cleaned = b64.replace(/\s+/g, '')
  if (!cleaned) return ''
  let binary: string
  try {
    binary = atob(cleaned)
  } catch {
    throw new Error('这不是合法的 Base64 内容，请检查是否复制完整、有没有多余字符。')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('解码成功了，但结果不是有效的 UTF-8 文本。如果这是图片或文件，请不要按文本解码。')
  }
}

export function encodeUrl(text: string): string {
  return encodeURIComponent(text)
}

export function decodeUrl(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch {
    throw new Error('网址解码失败：内容里可能有不完整的 % 转义，例如只写了 % 却没写后面两位。')
  }
}
