export type WatermarkPosition = 'tl' | 'tr' | 'bl' | 'br' | 'center' | 'tile'

export interface WatermarkOptions {
  text: string
  fontSize: number
  color: string
  opacity: number
  rotate: number
  position: WatermarkPosition
}

function hexToRgb(color: string): { r: number; g: number; b: number } {
  const raw = color.trim()
  const hex = raw.startsWith('#') ? raw.slice(1) : raw
  if (hex.length === 3) {
    return {
      r: Number.parseInt(hex[0] + hex[0], 16),
      g: Number.parseInt(hex[1] + hex[1], 16),
      b: Number.parseInt(hex[2] + hex[2], 16),
    }
  }
  if (hex.length >= 6) {
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
    }
  }
  return { r: 255, g: 255, b: 255 }
}

function drawOne(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  rotate: number,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((rotate * Math.PI) / 180)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

/**
 * 在已经画好原图的画布上叠加文字水印。
 * 单点模式按四角或居中放置；平铺模式按旋转后的文字宽高铺满整张图。
 */
export function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: WatermarkOptions,
): void {
  const text = options.text.trim() || '水印'
  const fontSize = Math.max(10, options.fontSize)
  const { r, g, b } = hexToRgb(options.color)
  ctx.save()
  ctx.font = `bold ${fontSize}px "Source Han Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, options.opacity))})`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'

  if (options.position === 'tile') {
    const metrics = ctx.measureText(text)
    const stepX = Math.max(fontSize * 2, metrics.width + fontSize * 1.6)
    const stepY = fontSize * 3.2
    for (let y = -height; y < height * 2; y += stepY) {
      for (let x = -width; x < width * 2; x += stepX) {
        drawOne(ctx, text, x, y, options.rotate)
      }
    }
  } else {
    const pad = Math.max(16, fontSize)
    const spots: Record<Exclude<WatermarkPosition, 'tile'>, { x: number; y: number }> = {
      tl: { x: pad + ctx.measureText(text).width / 2, y: pad + fontSize / 2 },
      tr: { x: width - pad - ctx.measureText(text).width / 2, y: pad + fontSize / 2 },
      bl: { x: pad + ctx.measureText(text).width / 2, y: height - pad - fontSize / 2 },
      br: { x: width - pad - ctx.measureText(text).width / 2, y: height - pad - fontSize / 2 },
      center: { x: width / 2, y: height / 2 },
    }
    const spot = spots[options.position]
    drawOne(ctx, text, spot.x, spot.y, options.rotate)
  }

  ctx.restore()
}

/** 生成一张带渐变的示例图，没有本地图片时也能马上加水印 */
export function createSampleImageBlob(): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('当前浏览器不支持画布'))
  const gradient = ctx.createLinearGradient(0, 0, 960, 540)
  gradient.addColorStop(0, '#0f6e6b')
  gradient.addColorStop(1, '#c45c26')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 960, 540)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = 'bold 52px sans-serif'
  ctx.fillText('水印示例图', 80, 250)
  ctx.font = '28px sans-serif'
  ctx.fillText('这张图是浏览器本地画出来的', 80, 310)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('生成示例图失败'))), 'image/png')
  })
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片读取失败，请换一张试试'))
    img.src = url
  })
}
