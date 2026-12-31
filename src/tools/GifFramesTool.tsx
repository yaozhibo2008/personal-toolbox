import { useEffect, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadBlob, formatBytes } from '../lib/clipboard'
import { createSampleGif, decodeGif, paintFrame, type GifDecoded } from '../lib/gifCodec'

export function GifFramesTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const stageRef = useRef<HTMLCanvasElement>(null)
  const thumbRefs = useRef<(HTMLCanvasElement | null)[]>([])
  const timerRef = useRef<number>(0)

  const [gif, setGif] = useState<GifDecoded | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const stopPlay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = 0
    setPlaying(false)
  }

  useEffect(() => () => stopPlay(), [])

  useEffect(() => {
    if (!gif) return
    const frame = gif.frames[index]
    if (stageRef.current && frame) paintFrame(stageRef.current, gif.width, gif.height, frame.rgba)
    gif.frames.forEach((item, i) => {
      const canvas = thumbRefs.current[i]
      if (canvas) paintFrame(canvas, gif.width, gif.height, item.rgba)
    })
  }, [gif, index])

  useEffect(() => {
    if (!playing || !gif) return
    const delay = gif.frames[index]?.delayMs ?? 120
    timerRef.current = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % gif.frames.length)
    }, delay)
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [playing, gif, index])

  const acceptBuffer = (buffer: ArrayBuffer, name: string, size: number) => {
    try {
      const decoded = decodeGif(buffer)
      stopPlay()
      setGif(decoded)
      setIndex(0)
      setFileName(name)
      setFileSize(size)
      setError('')
    } catch (err) {
      setGif(null)
      setError(err instanceof Error ? err.message : 'GIF 解析失败')
    }
  }

  const acceptFile = async (file: File) => {
    if (!file.type.includes('gif') && !file.name.toLowerCase().endsWith('.gif')) {
      setError('请选择 GIF 文件。')
      return
    }
    const buffer = await file.arrayBuffer()
    acceptBuffer(buffer, file.name, file.size)
  }

  const fillSample = () => {
    const bytes = createSampleGif()
    const copy = new Uint8Array(bytes.byteLength)
    copy.set(bytes)
    acceptBuffer(copy.buffer, '示例动画.gif', copy.byteLength)
  }

  const exportFrame = () => {
    if (!gif) return
    const canvas = document.createElement('canvas')
    const frame = gif.frames[index]
    if (!frame) return
    paintFrame(canvas, gif.width, gif.height, frame.rgba)
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('导出 PNG 失败')
        return
      }
      downloadBlob(blob, `gif-第${index + 1}帧.png`)
    }, 'image/png')
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="GIF 拆帧预览"
        summary="把 GIF 动画拆成一张张静态画面，查看每帧停留多久，也可以单独导出某一帧。文件只在浏览器里解析。"
        example="点“生成示例 GIF”，会得到一段 4 帧的小球弹跳动画，可播放、逐帧查看并导出 PNG。"
        onFillExample={fillSample}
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
        <p>把 GIF 拖到这里，或选择本地文件</p>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            选择 GIF
          </button>
          <button type="button" className="btn" onClick={fillSample}>
            生成示例 GIF
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/gif,.gif"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void acceptFile(file)
          }}
        />
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {gif && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span>总帧数</span>
              <strong>{gif.frames.length}</strong>
            </div>
            <div className="stat-card">
              <span>尺寸</span>
              <strong className="stat-small">
                {gif.width}×{gif.height}
              </strong>
            </div>
            <div className="stat-card">
              <span>当前帧延迟</span>
              <strong className="stat-small">{gif.frames[index]?.delayMs ?? 0} ms</strong>
            </div>
            <div className="stat-card">
              <span>文件</span>
              <strong className="stat-small">
                {fileName} · {formatBytes(fileSize)}
              </strong>
            </div>
          </div>

          <div className="gif-stage">
            <canvas ref={stageRef} />
          </div>

          <div className="toolbar wrap">
            <button
              type="button"
              className="btn"
              onClick={() => {
                stopPlay()
                setIndex((prev) => (prev - 1 + gif.frames.length) % gif.frames.length)
              }}
            >
              上一帧
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setPlaying((v) => !v)}
            >
              {playing ? '暂停' : '播放'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                stopPlay()
                setIndex((prev) => (prev + 1) % gif.frames.length)
              }}
            >
              下一帧
            </button>
            <label className="inline-field grow-field">
              第 {index + 1} / {gif.frames.length} 帧
              <input
                type="range"
                min={0}
                max={gif.frames.length - 1}
                value={index}
                onChange={(e) => {
                  stopPlay()
                  setIndex(Number(e.target.value))
                }}
              />
            </label>
            <button type="button" className="btn" onClick={exportFrame}>
              导出当前帧 PNG
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>帧</th>
                  <th>延迟</th>
                </tr>
              </thead>
              <tbody>
                {gif.frames.map((frame, i) => (
                  <tr key={`delay-${i}`}>
                    <td>第 {i + 1} 帧</td>
                    <td>{frame.delayMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="gif-thumbs">
            {gif.frames.map((_, i) => (
              <button
                key={`thumb-${i}`}
                type="button"
                className={i === index ? 'gif-thumb is-active' : 'gif-thumb'}
                onClick={() => {
                  stopPlay()
                  setIndex(i)
                }}
              >
                <canvas
                  ref={(node) => {
                    thumbRefs.current[i] = node
                  }}
                />
                <span>#{i + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
