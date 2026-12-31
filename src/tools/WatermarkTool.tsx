import { useEffect, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadBlob } from '../lib/clipboard'
import { createSampleImageBlob, drawWatermark, loadImage, type WatermarkPosition } from '../lib/watermark'

type OutputType = 'image/png' | 'image/jpeg' | 'image/webp'

const POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'tl', label: '左上' },
  { id: 'tr', label: '右上' },
  { id: 'bl', label: '左下' },
  { id: 'br', label: '右下' },
  { id: 'center', label: '居中' },
  { id: 'tile', label: '满屏平铺' },
]

export function WatermarkTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sourceUrlRef = useRef('')
  const resultUrlRef = useRef('')
  const imageRef = useRef<HTMLImageElement | null>(null)

  const [sourceUrl, setSourceUrl] = useState('')
  const [text, setText] = useState('个人工具箱')
  const [fontSize, setFontSize] = useState(36)
  const [color, setColor] = useState('#ffffff')
  const [opacity, setOpacity] = useState(0.45)
  const [rotate, setRotate] = useState(-24)
  const [position, setPosition] = useState<WatermarkPosition>('tile')
  const [type, setType] = useState<OutputType>('image/png')
  const [quality, setQuality] = useState(0.92)
  const [resultUrl, setResultUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    }
  }, [])

  // 参数一变就重绘预览，所见即所得
  useEffect(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    drawWatermark(ctx, canvas.width, canvas.height, { text, fontSize, color, opacity, rotate, position })
  }, [sourceUrl, text, fontSize, color, opacity, rotate, position])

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
      imageRef.current = img
      setSourceUrl(url)
      setResultUrl('')
      setResultBlob(null)
      setError('')
    } catch (err) {
      URL.revokeObjectURL(url)
      setError(err instanceof Error ? err.message : '读取失败')
    }
  }

  const fillSample = async () => {
    const blob = await createSampleImageBlob()
    await acceptFile(new File([blob], '水印示例.png', { type: 'image/png' }))
    setText('仅供内部传阅')
    setPosition('tile')
    setOpacity(0.4)
    setRotate(-22)
  }

  const exportImage = async () => {
    const img = imageRef.current
    if (!img) return
    try {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持画布')
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(img, 0, 0)
      drawWatermark(ctx, canvas.width, canvas.height, { text, fontSize, color, opacity, rotate, position })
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
      setError(err instanceof Error ? err.message : '导出失败')
    }
  }

  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'

  return (
    <section className="tool-panel">
      <ToolIntro
        title="图片加水印"
        summary="在本地给图片叠上文字水印，可改字号、颜色、透明度和角度。图片不会离开你的电脑。"
        example="生成一张示例图，铺上“仅供内部传阅”，再导出 PNG。"
        onFillExample={() => void fillSample()}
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
          <button type="button" className="btn" onClick={() => void fillSample()}>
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

      <label className="field">
        水印文字
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="例如：内部资料" />
      </label>

      <div className="toolbar wrap">
        <label className="inline-field">
          字号 {fontSize}px
          <input type="range" min={12} max={96} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
        </label>
        <label className="inline-field">
          颜色
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <label className="inline-field">
          透明度 {Math.round(opacity * 100)}%
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
        </label>
        <label className="inline-field">
          旋转 {rotate}°
          <input type="range" min={-90} max={90} value={rotate} onChange={(e) => setRotate(Number(e.target.value))} />
        </label>
      </div>

      <div className="chip-row">
        {POSITIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={position === item.id ? 'chip is-active' : 'chip'}
            onClick={() => setPosition(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="toolbar wrap">
        <label className="inline-field">
          导出格式
          <select value={type} onChange={(e) => setType(e.target.value as OutputType)}>
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        {type !== 'image/png' && (
          <label className="inline-field">
            质量 {Math.round(quality * 100)}%
            <input
              type="range"
              min={0.4}
              max={1}
              step={0.02}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </label>
        )}
        <button type="button" className="btn btn-primary" disabled={!sourceUrl} onClick={() => void exportImage()}>
          导出带水印图片
        </button>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {sourceUrl && (
        <figure className="mini-card watermark-preview">
          <canvas ref={canvasRef} />
          <figcaption>实时预览，改参数会马上看到效果</figcaption>
        </figure>
      )}

      {resultUrl && resultBlob && (
        <figure className="mini-card">
          <img src={resultUrl} alt="加水印后的预览" />
          <figcaption>导出结果</figcaption>
          <button type="button" className="btn btn-primary" onClick={() => downloadBlob(resultBlob, `水印结果.${ext}`)}>
            下载结果
          </button>
        </figure>
      )}
    </section>
  )
}
