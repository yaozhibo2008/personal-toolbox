import { useEffect, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadBlob, formatBytes } from '../lib/clipboard'

type OutputType = 'image/jpeg' | 'image/png' | 'image/webp'

interface ImageState {
  name: string
  originalUrl: string
  originalSize: number
  width: number
  height: number
}

/** 在本地画一张示例图，方便没有现成图片时也能试用 */
function createSampleBlob(): Promise<Blob> {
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
  ctx.font = 'bold 56px sans-serif'
  ctx.fillText('个人工具箱示例图', 80, 250)
  ctx.font = '28px sans-serif'
  ctx.fillText('这张图是浏览器本地画出来的', 80, 310)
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

export function ImageTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const imageUrlRef = useRef('')
  const resultUrlRef = useRef('')
  const [image, setImage] = useState<ImageState | null>(null)
  const [quality, setQuality] = useState(0.8)
  const [maxWidth, setMaxWidth] = useState(1280)
  const [maxHeight, setMaxHeight] = useState(1280)
  const [type, setType] = useState<OutputType>('image/jpeg')
  const [resultUrl, setResultUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  // 只在组件卸载时释放临时地址，避免预览图还在显示就被回收
  useEffect(() => {
    return () => {
      if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    }
  }, [])

  const acceptFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件。')
      return
    }
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImage(url)
      setImage((prev) => {
        if (prev?.originalUrl) URL.revokeObjectURL(prev.originalUrl)
        imageUrlRef.current = url
        return {
          name: file.name,
          originalUrl: url,
          originalSize: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
        }
      })
      setError('')
    } catch (err) {
      URL.revokeObjectURL(url)
      setError(err instanceof Error ? err.message : '读取失败')
    }
  }

  const compress = async () => {
    if (!image) return
    try {
      const img = await loadImage(image.originalUrl)
      const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight)
      const width = Math.max(1, Math.round(img.naturalWidth * scale))
      const height = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持画布')
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
      }
      ctx.drawImage(img, 0, 0, width, height)
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (next) => (next ? resolve(next) : reject(new Error('导出失败，当前浏览器可能不支持该格式'))),
          type,
          quality,
        )
      })
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        const next = URL.createObjectURL(blob)
        resultUrlRef.current = next
        return next
      })
      setResultBlob(blob)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '压缩失败')
    }
  }

  const ratio =
    image && resultBlob ? Math.max(0, (1 - resultBlob.size / image.originalSize) * 100) : null

  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'

  return (
    <section className="tool-panel">
      <ToolIntro
        title="图片压缩与格式转换"
        summary="用浏览器自带的画布把图片缩小、换格式。文件不会离开你的电脑。"
        example="把一张照片压成质量 80% 的 JPEG，或限制最长边不超过 1280 像素。"
        onFillExample={async () => {
          const blob = await createSampleBlob()
          await acceptFile(new File([blob], '示例图.png', { type: 'image/png' }))
        }}
      />

      <div
        className={`dropzone ${dragging ? 'is-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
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
              await acceptFile(new File([blob], '示例图.png', { type: 'image/png' }))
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

      <div className="toolbar wrap">
        <label className="inline-field">
          输出格式
          <select value={type} onChange={(e) => setType(e.target.value as OutputType)}>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        <label className="inline-field">
          质量 {Math.round(quality * 100)}%
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
        </label>
        <label className="inline-field">
          最大宽度
          <input type="number" min={16} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value) || 16)} />
        </label>
        <label className="inline-field">
          最大高度
          <input
            type="number"
            min={16}
            value={maxHeight}
            onChange={(e) => setMaxHeight(Number(e.target.value) || 16)}
          />
        </label>
        <button type="button" className="btn btn-primary" onClick={() => void compress()} disabled={!image}>
          开始压缩
        </button>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {image && (
        <div className="compare-grid">
          <figure>
            <img src={image.originalUrl} alt="压缩前预览" />
            <figcaption>
              原图 {image.width}×{image.height}，{formatBytes(image.originalSize)}
            </figcaption>
          </figure>
          {resultUrl && resultBlob && (
            <figure>
              <img src={resultUrl} alt="压缩后预览" />
              <figcaption>
                结果 {formatBytes(resultBlob.size)}
                {ratio !== null ? `，体积变化 ${ratio >= 0 ? '减少' : '增加'} ${Math.abs(ratio).toFixed(1)}%` : ''}
              </figcaption>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => downloadBlob(resultBlob, `压缩结果.${ext}`)}
              >
                下载结果
              </button>
            </figure>
          )}
        </div>
      )}
    </section>
  )
}
