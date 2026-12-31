export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

export interface Hsla {
  h: number
  s: number
  l: number
  a: number
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function round(n: number, digits = 0): number {
  const p = 10 ** digits
  return Math.round(n * p) / p
}

/** 把 0-255 的整数转成两位十六进制 */
function toHexByte(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
}

export function rgbaToHex({ r, g, b, a }: Rgba, withAlpha = false): string {
  const base = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`
  if (!withAlpha) return base.toUpperCase()
  return `${base}${toHexByte(a * 255)}`.toUpperCase()
}

export function rgbaToRgbString({ r, g, b }: Rgba): string {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
}

export function rgbaToRgbaString({ r, g, b, a }: Rgba): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${round(a, 2)})`
}

export function hslaToCss({ h, s, l, a }: Hsla): string {
  if (a >= 1) return `hsl(${round(h, 1)}, ${round(s, 1)}%, ${round(l, 1)}%)`
  return `hsla(${round(h, 1)}, ${round(s, 1)}%, ${round(l, 1)}%, ${round(a, 2)})`
}

/** RGB → HSL，公式来自常见色彩空间转换 */
export function rgbaToHsla({ r, g, b, a }: Rgba): Hsla {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  const l = (max + min) / 2
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))

  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6
    else if (max === gn) h = (bn - rn) / delta + 2
    else h = (rn - gn) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }

  return { h, s: s * 100, l: l * 100, a }
}

/** HSL → RGB */
export function hslaToRgba({ h, s, l, a }: Hsla): Rgba {
  const sn = s / 100
  const ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const hp = ((h % 360) + 360) % 360 / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (hp >= 0 && hp < 1) [r1, g1, b1] = [c, x, 0]
  else if (hp < 2) [r1, g1, b1] = [x, c, 0]
  else if (hp < 3) [r1, g1, b1] = [0, c, x]
  else if (hp < 4) [r1, g1, b1] = [0, x, c]
  else if (hp < 5) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]
  const m = ln - c / 2
  return {
    r: (r1 + m) * 255,
    g: (g1 + m) * 255,
    b: (b1 + m) * 255,
    a,
  }
}

function parseHex(input: string): Rgba | null {
  const hex = input.replace('#', '').trim()
  if (![3, 4, 6, 8].includes(hex.length) || /[^0-9a-f]/i.test(hex)) return null
  const full =
    hex.length <= 4
      ? hex
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : hex
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1
  return { r, g, b, a }
}

function parseRgbLike(input: string): Rgba | null {
  const match = input
    .trim()
    .match(
      /^rgba?\(\s*([+-]?\d*\.?\d+)\s*[, ]\s*([+-]?\d*\.?\d+)\s*[, ]\s*([+-]?\d*\.?\d+)(?:\s*[,/]\s*([+-]?\d*\.?\d+%?))?\s*\)$/i,
    )
  if (!match) return null
  const r = clamp(Number(match[1]), 0, 255)
  const g = clamp(Number(match[2]), 0, 255)
  const b = clamp(Number(match[3]), 0, 255)
  let a = 1
  if (match[4] !== undefined) {
    a = match[4].endsWith('%') ? Number(match[4].slice(0, -1)) / 100 : Number(match[4])
    a = clamp(a, 0, 1)
  }
  return { r, g, b, a }
}

function parseHslLike(input: string): Rgba | null {
  const match = input
    .trim()
    .match(
      /^hsla?\(\s*([+-]?\d*\.?\d+)\s*[, ]\s*([+-]?\d*\.?\d+)%\s*[, ]\s*([+-]?\d*\.?\d+)%(?:\s*[,/]\s*([+-]?\d*\.?\d+%?))?\s*\)$/i,
    )
  if (!match) return null
  let a = 1
  if (match[4] !== undefined) {
    a = match[4].endsWith('%') ? Number(match[4].slice(0, -1)) / 100 : Number(match[4])
    a = clamp(a, 0, 1)
  }
  return hslaToRgba({
    h: Number(match[1]),
    s: clamp(Number(match[2]), 0, 100),
    l: clamp(Number(match[3]), 0, 100),
    a,
  })
}

/** 自动识别 HEX / RGB / RGBA / HSL / HSLA */
export function parseColor(input: string): Rgba | null {
  const text = input.trim()
  if (!text) return null
  if (text.startsWith('#') || /^[0-9a-f]{3,8}$/i.test(text)) return parseHex(text)
  if (/^rgba?\(/i.test(text)) return parseRgbLike(text)
  if (/^hsla?\(/i.test(text)) return parseHslLike(text)
  return parseHex(text)
}

/** sRGB 相对亮度，用于对比度计算（WCAG） */
function relativeLuminance({ r, g, b }: Rgba): number {
  const toLinear = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const l1 = relativeLuminance(a)
  const l2 = relativeLuminance(b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export interface ContrastHint {
  ratio: number
  whiteText: string
  blackText: string
  suggestion: string
}

/** 根据背景色，提示白字/黑字是否容易看清 */
export function contrastHint(bg: Rgba): ContrastHint {
  const white = contrastRatio(bg, { r: 255, g: 255, b: 255, a: 1 })
  const black = contrastRatio(bg, { r: 0, g: 0, b: 0, a: 1 })
  const ratio = Math.max(white, black)
  const whiteText = white >= 4.5 ? '白字清晰可读' : white >= 3 ? '白字勉强可读（适合大号字）' : '白字对比不足'
  const blackText = black >= 4.5 ? '黑字清晰可读' : black >= 3 ? '黑字勉强可读（适合大号字）' : '黑字对比不足'
  const suggestion =
    white >= black
      ? '这块背景更深，建议配白色或浅色文字。'
      : '这块背景更浅，建议配黑色或深色文字。'
  return { ratio, whiteText, blackText, suggestion }
}
