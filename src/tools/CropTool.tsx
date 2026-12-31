import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadBlob } from '../lib/clipboard'

type RatioKey = 'free' | '1:1' | '4:3' | '16:9' | '9:16'
type OutputType = 'image/png' | 'image/jpeg' | 'image/webp'

interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

const RATIOS: { key: RatioKey; label: string; value: number | null }[] = [
  { key: 'free', label: '自由', value: null },
  { key: '1:1', label: '1:1', value: 1 },
  { key: '4:3', label: '4:3', value: 4 / 3 },
  { key: '16:9', label: '16:9', value: 16 / 9 },
  { key: '9:16', label: '9:16', value: 9 / 16 },
]

function createSampleBlob(): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('当前浏览器不支持画布'))
  const gradient = ctx.createLinearGradient(0, 0, 960, 640)
  gradient.addColorStop(0, '#0f6e6b')
  gradient.addColorStop(1, '#c45c26')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 960, 640)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = 'bold 52px sans-serif'
  ctx.fillText('裁剪示例图', 80, 280)
  ctx.font = '28px sans-serif'
  ctx.fillText('拖动白框就能选出要保留的区域', 80, 340)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('生成示例图失败'))), 'image/png')
  })
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片读取失败，请换一张试试'))
    img.src = url
  })
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 按当前旋转和翻转，把原图画到一张工作画布上 */
async function renderWorkingCanvas(url: string, rotation: number, flip: boolean): Promise<HTMLCanvasElement> {
  const img = await loadImage(url)
  const swapped = rotation % 180 !== 0
  const canvas = document.createElement('canvas')
  canvas.width = swapped ? img.naturalHeight : img.naturalWidth
  canvas.height = swapped ? img.naturalWidth : img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持画布')
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.scale(flip ? -1 : 1, 1)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  return canvas
}

export function CropTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLCanvasElement>(null)
  const sourceUrlRef = useRef('')
  const previewUrlRef = useRef('')
  const workingRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<{ mode: 'move' | 'resize'; startX: number; startY: number; origin: CropRect } | null>(null)

  const [sourceUrl, setSourceUrl] = useState('')
  const [imageSize, setImageSize] = useState({ w: 0, h: 0 })
  const [rotation, setRotation] = useState(0)
  const [flip, setFlip] = useState(false)
  const [ratio, setRatio] = useState<RatioKey>('free')
  const [crop, setCrop] = useState<CropRect>({ x: 40, y: 40, w: 200, h: 140 })
  const [stageSize, setStageSize] = useState({ w: 320, h: 220 })
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [type, setType] = useState<OutputType>('image/png')
  const [error, setError] = useState('')
  const [draggingFile, setDraggingFile] = useState(false)

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const update = () => setStageSize({ w: stage.clientWidth, h: stage.clientHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [sourceUrl])

  const applyRatio = (next: CropRect, key: RatioKey, maxW: number, maxH: number): CropRect => {
    const preset = RATIOS.find((item) => item.key === key)?.value
    let { x, y, w, h } = next
    w = clamp(w, 16, maxW)
    h = clamp(h, 16, maxH)
    if (preset) {
      h = w / preset
      if (h > maxH) {
        h = maxH
        w = h * preset
      }
      if (w > maxW) {
        w = maxW
        h = w / preset
      }
    }
    x = clamp(x, 0, Math.max(0, maxW - w))
    y = clamp(y, 0, Math.max(0, maxH - h))
    return { x, y, w, h }
  }

  const resetCrop = (width: number, height: number, key: RatioKey) => {
    setCrop(applyRatio({ x: width * 0.15, y: height * 0.15, w: width * 0.7, h: height * 0.7 }, key, width, height))
  }

  // 旋转或翻转后，重新生成工作画布并画到预览区
  useEffect(() => {
    if (!sourceUrl) return
    let cancelled = false
    void renderWorkingCanvas(sourceUrl, rotation, flip)
      .then((canvas) => {
        if (cancelled) return
        workingRef.current = canvas
        setImageSize({ w: canvas.width, h: canvas.height })
        const view = viewRef.current
        if (view) {
          view.width = canvas.width
          view.height = canvas.height
          view.getContext('2d')?.drawImage(canvas, 0, 0)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '图片处理失败')
      })
    return () => {
      cancelled = true
    }
  }, [sourceUrl, rotation, flip])

  const fit = (() => {
    if (!imageSize.w || !imageSize.h || !stageSize.w) return { scale: 1, ox: 0, oy: 0 }
    const scale = Math.min(stageSize.w / imageSize.w, stageSize.h / imageSize.h)
    const dw = imageSize.w * scale
    const dh = imageSize.h * scale
    return { scale, ox: (stageSize.w - dw) / 2, oy: (stageSize.h - dh) / 2 }
  })()

  const acceptFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件。')
      return
    }
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImage(url)
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = url
      setSourceUrl(url)
      setRotation(0)
      setFlip(false)
      resetCrop(img.naturalWidth, img.naturalHeight, ratio)
      setPreviewUrl('')
      setPreviewBlob(null)
      setError('')
    } catch (err) {
      URL.revokeObjectURL(url)
      setError(err instanceof Error ? err.message : '读取失败')
    }
  }

  const exportCrop = async () => {
    const working = workingRef.current
    if (!working) return
    try {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(crop.w))
      canvas.height = Math.max(1, Math.round(crop.h))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持画布')
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(working, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((next) => (next ? resolve(next) : reject(new Error('导出失败'))), type, 0.92)
      })
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        const next = URL.createObjectURL(blob)
        previewUrlRef.current = next
        return next
      })
      setPreviewBlob(blob)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '裁剪失败')
    }
  }

  const onPointerDown = (mode: 'move' | 'resize', event: PointerEvent<HTMLDivElement | HTMLSpanElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, origin: crop }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || !fit.scale) return
    const dx = (event.clientX - drag.startX) / fit.scale
    const dy = (event.clientY - drag.startY) / fit.scale
    if (drag.mode === 'move') {
      setCrop(applyRatio({ ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy }, ratio, imageSize.w, imageSize.h))
    } else {
      setCrop(applyRatio({ ...drag.origin, w: drag.origin.w + dx, h: drag.origin.h + dy }, ratio, imageSize.w, imageSize.h))
    }
  }

  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'

  return (
    <section className="tool-panel">
      <ToolIntro
        title="图片裁剪"
        summary="在本地选出图片里要保留的区域，可按常见比例裁剪，也能旋转和水平翻转。图片不会上传。"
        example="生成一张示例图，选 1:1 正方形，拖动裁剪框后导出 PNG。"
        onFillExample={async () => {
          const blob = await createSampleBlob()
          await acceptFile(new File([blob], '裁剪示例.png', { type: 'image/png' }))
        }}
      />

      <div
        className={`dropzone ${draggingFile ? 'is-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDraggingFile(true)
        }}
        onDragLeave={() => setDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDraggingFile(false)
          const file = e.dataTransfer.files[0]
          if (file) void acceptFile(file)
        }}
      >
        <p>把图片拖到这里，或点击选择本地文件</p>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            选择图片
          </button>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const blob = await createSampleBlob()
              await acceptFile(new File([blob], '裁剪示例.png', { type: 'image/png' }))
            }}
          >
            生成示例图片
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void acceptFile(file)
          }}
        />
      </div>

      <div className="chip-row">
        {RATIOS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={ratio === item.key ? 'chip is-active' : 'chip'}
            onClick={() => {
              setRatio(item.key)
              if (imageSize.w && imageSize.h) setCrop((prev) => applyRatio(prev, item.key, imageSize.w, imageSize.h))
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <button
          type="button"
          className="btn"
          disabled={!sourceUrl}
          onClick={() => {
            const next = (rotation + 90) % 360
            setRotation(next)
            const swapped = next % 180 !== 0
            // 旋转后宽高对调，这里用当前工作画布尺寸推回去
            const nextW = swapped ? imageSize.h : imageSize.w
            const nextH = swapped ? imageSize.w : imageSize.h
            resetCrop(nextW || 100, nextH || 100, ratio)
          }}
        >
          旋转 90°
        </button>
        <button type="button" className="btn" disabled={!sourceUrl} onClick={() => setFlip((v) => !v)}>
          水平翻转
        </button>
        <label className="inline-field">
          导出格式
          <select value={type} onChange={(e) => setType(e.target.value as OutputType)}>
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        <button type="button" className="btn btn-primary" disabled={!sourceUrl} onClick={() => void exportCrop()}>
          预览并导出
        </button>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {sourceUrl && (
        <div
          ref={stageRef}
          className="crop-stage"
          onPointerMove={onPointerMove}
          onPointerUp={() => {
            dragRef.current = null
          }}
          onPointerCancel={() => {
            dragRef.current = null
          }}
        >
          <canvas
            ref={viewRef}
            className="crop-image"
            style={{
              width: imageSize.w * fit.scale,
              height: imageSize.h * fit.scale,
            }}
          />
          <div
            className="crop-box"
            style={{
              left: fit.ox + crop.x * fit.scale,
              top: fit.oy + crop.y * fit.scale,
              width: crop.w * fit.scale,
              height: crop.h * fit.scale,
            }}
            onPointerDown={(e) => onPointerDown('move', e)}
          >
            <span
              className="crop-handle"
              onPointerDown={(e) => {
                e.stopPropagation()
                onPointerDown('resize', e)
              }}
            />
          </div>
        </div>
      )}

      {previewUrl && previewBlob && (
        <figure className="mini-card">
          <img src={previewUrl} alt="裁剪预览" />
          <figcaption>
            裁剪结果 {Math.round(crop.w)}×{Math.round(crop.h)}
          </figcaption>
          <button type="button" className="btn btn-primary" onClick={() => downloadBlob(previewBlob, `裁剪结果.${ext}`)}>
            下载结果
          </button>
        </figure>
      )}
    </section>
  )
}
