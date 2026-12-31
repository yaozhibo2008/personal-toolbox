/**
 * 纯本地 GIF 编解码。
 * 解码：把 GIF 拆成完整画面帧（处理调色板、隔行扫描和处置方式）。
 * 编码：把若干 RGBA 画面打成一段简单的动画 GIF，方便“生成示例”按钮直接体验。
 * 全程不访问网络，也不依赖第三方库。
 */

export interface GifFrame {
  /** 这一帧停留的毫秒数 */
  delayMs: number
  /** 已经合成好的完整画面，长度 = width * height * 4 */
  rgba: Uint8ClampedArray
}

export interface GifDecoded {
  width: number
  height: number
  frames: GifFrame[]
  loopCount: number
}

interface ColorTable {
  colors: Uint8Array
  size: number
}

interface GraphicControl {
  delayCs: number
  transparentIndex: number | null
  disposal: number
}

class ByteReader {
  private offset = 0
  private readonly data: Uint8Array

  constructor(data: Uint8Array) {
    this.data = data
  }

  get remaining(): number {
    return this.data.length - this.offset
  }

  u8(): number {
    if (this.offset >= this.data.length) throw new Error('GIF 数据不完整')
    const value = this.data[this.offset]
    this.offset += 1
    return value
  }

  u16(): number {
    const lo = this.u8()
    const hi = this.u8()
    return lo | (hi << 8)
  }

  bytes(length: number): Uint8Array {
    if (this.offset + length > this.data.length) throw new Error('GIF 数据不完整')
    const slice = this.data.subarray(this.offset, this.offset + length)
    this.offset += length
    return slice
  }

  skip(length: number): void {
    this.bytes(length)
  }

  /** 读取 GIF 子块序列，直到长度为 0 的结束块 */
  subBlocks(): Uint8Array {
    const chunks: Uint8Array[] = []
    let total = 0
    while (true) {
      const size = this.u8()
      if (size === 0) break
      const chunk = this.bytes(size)
      chunks.push(chunk)
      total += chunk.length
    }
    const out = new Uint8Array(total)
    let cursor = 0
    for (const chunk of chunks) {
      out.set(chunk, cursor)
      cursor += chunk.length
    }
    return out
  }
}

function readColorTable(reader: ByteReader, packed: number): ColorTable | null {
  if ((packed & 0x80) === 0) return null
  const size = 1 << ((packed & 0x07) + 1)
  return { colors: reader.bytes(size * 3), size }
}

function colorAt(table: ColorTable, index: number): [number, number, number] {
  const i = index * 3
  return [table.colors[i] ?? 0, table.colors[i + 1] ?? 0, table.colors[i + 2] ?? 0]
}

/** GIF 使用的 LZW 解压。码字按最低位优先从字节流里取出。 */
function lzwDecode(minCodeSize: number, data: Uint8Array, expected: number): Uint8Array {
  const clearCode = 1 << minCodeSize
  const endCode = clearCode + 1
  let codeSize = minCodeSize + 1
  let nextCode = endCode + 1
  const prefix = new Int32Array(4096)
  const suffix = new Uint8Array(4096)
  const pixelStack = new Uint8Array(4097)

  const resetDict = () => {
    codeSize = minCodeSize + 1
    nextCode = endCode + 1
    for (let i = 0; i < clearCode; i += 1) {
      prefix[i] = -1
      suffix[i] = i
    }
  }
  resetDict()

  const output = new Uint8Array(expected)
  let outPos = 0
  let bitBuf = 0
  let bitCount = 0
  let dataPos = 0
  let prevCode = -1

  const readCode = (): number => {
    while (bitCount < codeSize) {
      if (dataPos >= data.length) return endCode
      bitBuf |= data[dataPos] << bitCount
      dataPos += 1
      bitCount += 8
    }
    const code = bitBuf & ((1 << codeSize) - 1)
    bitBuf >>= codeSize
    bitCount -= codeSize
    return code
  }

  const writePixel = (value: number) => {
    if (outPos < output.length) {
      output[outPos] = value
      outPos += 1
    }
  }

  while (outPos < expected) {
    const code = readCode()
    if (code === endCode) break
    if (code === clearCode) {
      resetDict()
      prevCode = -1
      continue
    }

    let current = code
    let stackSize = 0

    if (current >= nextCode) {
      if (prevCode < 0) throw new Error('GIF 压缩数据损坏')
      current = prevCode
      // 特殊情况：当前码等于下一个可用码，先把上一串的首像素压栈
      let walk = prevCode
      while (prefix[walk] >= 0) walk = prefix[walk]
      pixelStack[stackSize] = suffix[walk]
      stackSize += 1
    }

    while (current >= clearCode && current !== -1) {
      pixelStack[stackSize] = suffix[current]
      stackSize += 1
      current = prefix[current]
      if (stackSize > 4096) throw new Error('GIF 压缩数据损坏')
    }
    pixelStack[stackSize] = suffix[current] ?? current
    stackSize += 1

    const first = pixelStack[stackSize - 1]
    for (let i = stackSize - 1; i >= 0; i -= 1) writePixel(pixelStack[i])

    if (prevCode >= 0 && nextCode < 4096) {
      prefix[nextCode] = prevCode
      suffix[nextCode] = first
      nextCode += 1
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize += 1
    }
    prevCode = code
  }

  return output
}

function deinterlace(indices: Uint8Array, width: number, height: number): Uint8Array {
  const out = new Uint8Array(indices.length)
  const starts = [0, 4, 2, 1]
  const steps = [8, 8, 4, 2]
  let src = 0
  for (let pass = 0; pass < 4; pass += 1) {
    for (let y = starts[pass]; y < height; y += steps[pass]) {
      out.set(indices.subarray(src, src + width), y * width)
      src += width
    }
  }
  return out
}

function copyRgba(src: Uint8ClampedArray): Uint8ClampedArray {
  const next = new Uint8ClampedArray(src.length)
  next.set(src)
  return next
}

function fillBackground(buf: Uint8ClampedArray, table: ColorTable | null, bgIndex: number): void {
  let r = 0
  let g = 0
  let b = 0
  if (table && bgIndex < table.size) {
    ;[r, g, b] = colorAt(table, bgIndex)
  }
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = r
    buf[i + 1] = g
    buf[i + 2] = b
    buf[i + 3] = 255
  }
}

/**
 * 解析 GIF 二进制。每一帧都会合成到完整画布上，方便预览和导出 PNG。
 */
export function decodeGif(buffer: ArrayBuffer): GifDecoded {
  const reader = new ByteReader(new Uint8Array(buffer))
  const header = String.fromCharCode(reader.u8(), reader.u8(), reader.u8(), reader.u8(), reader.u8(), reader.u8())
  if (header !== 'GIF87a' && header !== 'GIF89a') {
    throw new Error('这不是有效的 GIF 文件。')
  }

  const width = reader.u16()
  const height = reader.u16()
  if (width <= 0 || height <= 0 || width > 4096 || height > 4096) {
    throw new Error('GIF 尺寸异常，请换一个文件试试。')
  }
  const packed = reader.u8()
  const bgIndex = reader.u8()
  reader.u8() // 像素宽高比，预览用不到
  const globalTable = readColorTable(reader, packed)

  const canvas = new Uint8ClampedArray(width * height * 4)
  fillBackground(canvas, globalTable, bgIndex)

  const frames: GifFrame[] = []
  let gce: GraphicControl = { delayCs: 10, transparentIndex: null, disposal: 0 }
  let loopCount = 0
  let previous: Uint8ClampedArray | null = null

  while (reader.remaining > 0) {
    const block = reader.u8()
    if (block === 0x3b) break

    if (block === 0x21) {
      const label = reader.u8()
      if (label === 0xf9) {
        reader.u8() // 块大小，固定 4
        const gPacked = reader.u8()
        const delayCs = reader.u16()
        const trans = reader.u8()
        reader.u8() // 块结束 0
        gce = {
          delayCs,
          transparentIndex: (gPacked & 0x01) !== 0 ? trans : null,
          disposal: (gPacked >> 2) & 0x07,
        }
      } else if (label === 0xff) {
        const appSize = reader.u8()
        const app = reader.bytes(appSize)
        const appName = String.fromCharCode(...app)
        const data = reader.subBlocks()
        if (appName.startsWith('NETSCAPE') && data.length >= 3 && data[0] === 1) {
          loopCount = data[1] | (data[2] << 8)
        }
      } else {
        reader.subBlocks()
      }
      continue
    }

    if (block !== 0x2c) {
      throw new Error('GIF 里出现了无法识别的数据块。')
    }

    const left = reader.u16()
    const top = reader.u16()
    const frameW = reader.u16()
    const frameH = reader.u16()
    const imgPacked = reader.u8()
    const localTable = readColorTable(reader, imgPacked)
    const table = localTable ?? globalTable
    if (!table) throw new Error('GIF 缺少调色板，无法还原颜色。')

    const minCodeSize = reader.u8()
    const compressed = reader.subBlocks()
    let indices = lzwDecode(minCodeSize, compressed, frameW * frameH)
    if ((imgPacked & 0x40) !== 0) {
      indices = deinterlace(indices, frameW, frameH)
    }

    if (gce.disposal === 3) previous = copyRgba(canvas)

    for (let y = 0; y < frameH; y += 1) {
      const destY = top + y
      if (destY < 0 || destY >= height) continue
      for (let x = 0; x < frameW; x += 1) {
        const destX = left + x
        if (destX < 0 || destX >= width) continue
        const index = indices[y * frameW + x]
        if (gce.transparentIndex !== null && index === gce.transparentIndex) continue
        const [r, g, b] = colorAt(table, index)
        const p = (destY * width + destX) * 4
        canvas[p] = r
        canvas[p + 1] = g
        canvas[p + 2] = b
        canvas[p + 3] = 255
      }
    }

    const delayMs = Math.max(20, (gce.delayCs || 10) * 10)
    frames.push({ delayMs, rgba: copyRgba(canvas) })

    if (gce.disposal === 2) {
      // 恢复成背景色：把这一帧覆盖过的矩形清掉
      for (let y = 0; y < frameH; y += 1) {
        const destY = top + y
        if (destY < 0 || destY >= height) continue
        for (let x = 0; x < frameW; x += 1) {
          const destX = left + x
          if (destX < 0 || destX >= width) continue
          const p = (destY * width + destX) * 4
          if (globalTable && bgIndex < globalTable.size) {
            const [r, g, b] = colorAt(globalTable, bgIndex)
            canvas[p] = r
            canvas[p + 1] = g
            canvas[p + 2] = b
            canvas[p + 3] = 255
          } else {
            canvas[p] = 0
            canvas[p + 1] = 0
            canvas[p + 2] = 0
            canvas[p + 3] = 0
          }
        }
      }
    } else if (gce.disposal === 3 && previous) {
      canvas.set(previous)
    }

    gce = { delayCs: 10, transparentIndex: null, disposal: 0 }
  }

  if (frames.length === 0) throw new Error('这个 GIF 里没有可用的画面帧。')
  return { width, height, frames, loopCount }
}

class ByteWriter {
  private chunks: number[] = []

  u8(value: number): void {
    this.chunks.push(value & 0xff)
  }

  u16(value: number): void {
    this.u8(value)
    this.u8(value >> 8)
  }

  bytes(data: ArrayLike<number>): void {
    for (let i = 0; i < data.length; i += 1) this.u8(data[i] ?? 0)
  }

  ascii(text: string): void {
    for (let i = 0; i < text.length; i += 1) this.u8(text.charCodeAt(i))
  }

  toUint8Array(): Uint8Array {
    return Uint8Array.from(this.chunks)
  }
}

/** 把索引图压成 GIF LZW 字节流 */
function lzwEncode(minCodeSize: number, indices: Uint8Array): Uint8Array {
  const clearCode = 1 << minCodeSize
  const endCode = clearCode + 1
  let codeSize = minCodeSize + 1
  let nextCode = endCode + 1
  const dict = new Map<string, number>()

  const resetDict = () => {
    dict.clear()
    codeSize = minCodeSize + 1
    nextCode = endCode + 1
  }

  const out: number[] = []
  let bitBuf = 0
  let bitCount = 0
  const writeCode = (code: number) => {
    bitBuf |= code << bitCount
    bitCount += codeSize
    while (bitCount >= 8) {
      out.push(bitBuf & 0xff)
      bitBuf >>= 8
      bitCount -= 8
    }
  }

  resetDict()
  writeCode(clearCode)

  if (indices.length === 0) {
    writeCode(endCode)
    if (bitCount > 0) out.push(bitBuf & 0xff)
    return Uint8Array.from(out)
  }

  // 经典 LZW：能延长当前串就继续吃像素，否则输出当前码并登记新串
  let current = String(indices[0])
  for (let i = 1; i < indices.length; i += 1) {
    const next = `${current},${indices[i]}`
    if (dict.has(next)) {
      current = next
      continue
    }
    writeCode(dict.get(current) ?? Number(current))
    if (nextCode < 4096) {
      dict.set(next, nextCode)
      nextCode += 1
      if (nextCode === (1 << codeSize) + 1 && codeSize < 12) codeSize += 1
    } else {
      writeCode(clearCode)
      resetDict()
    }
    current = String(indices[i])
  }
  writeCode(dict.get(current) ?? Number(current))
  writeCode(endCode)
  if (bitCount > 0) out.push(bitBuf & 0xff)
  return Uint8Array.from(out)
}

function writeSubBlocks(writer: ByteWriter, data: Uint8Array): void {
  let offset = 0
  while (offset < data.length) {
    const size = Math.min(255, data.length - offset)
    writer.u8(size)
    writer.bytes(data.subarray(offset, offset + size))
    offset += size
  }
  writer.u8(0)
}

function nearestIndex(palette: Uint8Array, r: number, g: number, b: number): number {
  let best = 0
  let bestDist = Infinity
  const count = palette.length / 3
  for (let i = 0; i < count; i += 1) {
    const dr = r - palette[i * 3]
    const dg = g - palette[i * 3 + 1]
    const db = b - palette[i * 3 + 2]
    const dist = dr * dr + dg * dg + db * db
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

export interface GifEncodeFrame {
  rgba: Uint8ClampedArray
  delayMs: number
}

/**
 * 把若干同样尺寸的 RGBA 画面编码成动画 GIF。
 * 调色板最多 256 色，示例动画用固定小调色板就够用。
 */
export function encodeGif(width: number, height: number, frames: GifEncodeFrame[], palette: Uint8Array): Uint8Array {
  if (frames.length === 0) throw new Error('至少需要一帧画面')
  const colorCount = palette.length / 3
  let tableBits = 1
  while (1 << tableBits < colorCount) tableBits += 1
  const tableSize = 1 << tableBits
  const table = new Uint8Array(tableSize * 3)
  table.set(palette.subarray(0, Math.min(palette.length, table.length)))

  const writer = new ByteWriter()
  writer.ascii('GIF89a')
  writer.u16(width)
  writer.u16(height)
  writer.u8(0x80 | ((tableBits - 1) & 0x07))
  writer.u8(0)
  writer.u8(0)
  writer.bytes(table)

  // Netscape 循环扩展：0 表示无限循环
  writer.u8(0x21)
  writer.u8(0xff)
  writer.u8(11)
  writer.ascii('NETSCAPE2.0')
  writer.u8(3)
  writer.u8(1)
  writer.u16(0)
  writer.u8(0)

  const minCodeSize = Math.max(2, tableBits)
  for (const frame of frames) {
    const indices = new Uint8Array(width * height)
    for (let i = 0, p = 0; i < indices.length; i += 1, p += 4) {
      indices[i] = nearestIndex(table, frame.rgba[p] ?? 0, frame.rgba[p + 1] ?? 0, frame.rgba[p + 2] ?? 0)
    }
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10))
    writer.u8(0x21)
    writer.u8(0xf9)
    writer.u8(4)
    writer.u8(0x04) // 处置方式：不处置
    writer.u16(delayCs)
    writer.u8(0)
    writer.u8(0)

    writer.u8(0x2c)
    writer.u16(0)
    writer.u16(0)
    writer.u16(width)
    writer.u16(height)
    writer.u8(0)
    writer.u8(minCodeSize)
    writeSubBlocks(writer, lzwEncode(minCodeSize, indices))
  }

  writer.u8(0x3b)
  return writer.toUint8Array()
}

/** 示例 GIF 用的固定调色板：背景、小球、文字色 */
export const SAMPLE_GIF_PALETTE = Uint8Array.from([
  15, 110, 107, // 青绿背景
  196, 92, 38, // 橙色
  255, 253, 248, // 浅色
  28, 36, 48, // 深色文字
  255, 224, 138, // 高亮黄
  61, 190, 184, // 浅青
  18, 22, 28, // 近黑
  232, 237, 242, // 近白
])

/**
 * 在本地画出 4 帧小球左右弹跳的画面，再编码成 GIF。
 * 用户不用准备文件也能立刻试用拆帧工具。
 */
export function createSampleGif(): Uint8Array {
  const width = 240
  const height = 140
  const frames: GifEncodeFrame[] = []
  const positions = [36, 96, 156, 196]

  for (let i = 0; i < positions.length; i += 1) {
    const rgba = new Uint8ClampedArray(width * height * 4)
    for (let p = 0; p < rgba.length; p += 4) {
      rgba[p] = 15
      rgba[p + 1] = 110
      rgba[p + 2] = 107
      rgba[p + 3] = 255
    }
    const cx = positions[i]
    const cy = 78
    const radius = 22
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const dx = x - cx
        const dy = y - cy
        if (dx * dx + dy * dy <= radius * radius) {
          const p = (y * width + x) * 4
          rgba[p] = 255
          rgba[p + 1] = 224
          rgba[p + 2] = 138
        }
      }
    }
    // 顶部画一条简单的进度条，方便看出帧在变化
    const barW = Math.round(((i + 1) / positions.length) * (width - 24))
    for (let y = 16; y < 28; y += 1) {
      for (let x = 12; x < 12 + barW; x += 1) {
        const p = (y * width + x) * 4
        rgba[p] = 255
        rgba[p + 1] = 253
        rgba[p + 2] = 248
      }
    }
    frames.push({ rgba, delayMs: 180 })
  }

  return encodeGif(width, height, frames, SAMPLE_GIF_PALETTE)
}

/** 把一帧 RGBA 画到 canvas 上，供预览和导出 PNG */
export function paintFrame(canvas: HTMLCanvasElement, width: number, height: number, rgba: Uint8ClampedArray): void {
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持画布')
  const image = new ImageData(new Uint8ClampedArray(rgba), width, height)
  ctx.putImageData(image, 0, 0)
}
