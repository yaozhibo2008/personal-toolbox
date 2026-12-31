import { useEffect, useRef, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { downloadBlob, formatBytes } from '../lib/clipboard'
import {
  computePeaks,
  createSampleMelodyWav,
  encodeWav,
  formatClock,
  getAudioContext,
  sliceAudioBuffer,
} from '../lib/audioEdit'

export function AudioCutTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const bufferRef = useRef<AudioBuffer | null>(null)

  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [dragging, setDragging] = useState(false)
  const [ready, setReady] = useState(false)

  const stopPlayback = () => {
    try {
      sourceRef.current?.stop()
    } catch {
      // 已经停过的节点再 stop 会抛错，忽略即可
    }
    sourceRef.current = null
  }

  useEffect(() => {
    return () => {
      stopPlayback()
      void ctxRef.current?.close()
    }
  }, [])

  const drawWave = (buffer: AudioBuffer, from: number, to: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const width = Math.max(280, canvas.clientWidth || 320)
    const height = 140
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const styles = getComputedStyle(document.documentElement)
    ctx.fillStyle = styles.getPropertyValue('--surface-2').trim() || '#f7f3ea'
    ctx.fillRect(0, 0, width, height)

    const peaks = computePeaks(buffer, width)
    const mid = height / 2
    ctx.strokeStyle = styles.getPropertyValue('--accent').trim() || '#0f6e6b'
    ctx.beginPath()
    peaks.forEach((peak, x) => {
      ctx.moveTo(x + 0.5, mid + peak.min * (mid - 8))
      ctx.lineTo(x + 0.5, mid + peak.max * (mid - 8))
    })
    ctx.stroke()

    const x1 = (from / buffer.duration) * width
    const x2 = (to / buffer.duration) * width
    ctx.fillStyle = 'rgba(15, 110, 107, 0.18)'
    ctx.fillRect(x1, 0, Math.max(1, x2 - x1), height)
    ctx.fillStyle = styles.getPropertyValue('--warn').trim() || '#9b3d12'
    ctx.fillRect(x1, 0, 2, height)
    ctx.fillRect(x2 - 2, 0, 2, height)
  }

  useEffect(() => {
    const buffer = bufferRef.current
    if (buffer) drawWave(buffer, start, end)
  }, [start, end, ready])

  const ensureCtx = () => {
    if (!ctxRef.current) ctxRef.current = getAudioContext()
    return ctxRef.current
  }

  const acceptBuffer = async (arrayBuffer: ArrayBuffer, name: string, size: number) => {
    try {
      const ctx = ensureCtx()
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
      stopPlayback()
      bufferRef.current = decoded
      setDuration(decoded.duration)
      setStart(0)
      setEnd(decoded.duration)
      setFileName(name)
      setFileSize(size)
      setReady(true)
      setError('')
      setInfo(`已解码：${decoded.numberOfChannels} 声道，${decoded.sampleRate} Hz，时长 ${formatClock(decoded.duration)}`)
    } catch (err) {
      setReady(false)
      bufferRef.current = null
      setError(err instanceof Error ? `音频解码失败：${err.message}` : '音频解码失败，请换一个 MP3 / WAV / OGG 文件。')
    }
  }

  const acceptFile = async (file: File) => {
    const buffer = await file.arrayBuffer()
    await acceptBuffer(buffer, file.name, file.size)
  }

  const fillSample = async () => {
    const blob = await createSampleMelodyWav()
    const buffer = await blob.arrayBuffer()
    await acceptBuffer(buffer, '示例旋律.wav', blob.size)
    setStart(0.4)
    setEnd(2.6)
  }

  const clampRange = (nextStart: number, nextEnd: number) => {
    const safeStart = Math.max(0, Math.min(nextStart, duration))
    const safeEnd = Math.max(safeStart + 0.05, Math.min(nextEnd, duration || 0.05))
    setStart(safeStart)
    setEnd(safeEnd)
  }

  const preview = async () => {
    const buffer = bufferRef.current
    if (!buffer) return
    try {
      const ctx = ensureCtx()
      if (ctx.state === 'suspended') await ctx.resume()
      stopPlayback()
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.start(0, start, Math.max(0.05, end - start))
      sourceRef.current = source
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '试听失败')
    }
  }

  const exportWav = () => {
    const buffer = bufferRef.current
    if (!buffer) return
    try {
      const ctx = ensureCtx()
      const sliced = sliceAudioBuffer(ctx, buffer, start, end)
      const blob = encodeWav(sliced)
      downloadBlob(blob, '剪辑片段.wav')
      setInfo(`已导出 ${formatClock(end - start)} 的 WAV，大小 ${formatBytes(blob.size)}。`)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败')
    }
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="音频剪辑"
        summary="在浏览器里解码音频、查看波形，选出一段后可以试听，并导出成 WAV。文件不会上传。"
        example="点“生成示例音频”，会得到一段约 4 秒的本地旋律，可截取中间两秒再导出。"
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
        <p>把 MP3 / WAV / OGG 拖到这里，或选择本地文件</p>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            选择音频
          </button>
          <button type="button" className="btn" onClick={() => void fillSample()}>
            生成示例音频
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.m4a"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void acceptFile(file)
          }}
        />
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {info && !error && <StatusMessage tone="info">{info}</StatusMessage>}

      {ready && (
        <>
          <p className="muted">
            {fileName} · {formatBytes(fileSize)} · 总时长 {formatClock(duration)}
          </p>
          <canvas ref={canvasRef} className="wave-canvas" />

          <div className="toolbar wrap">
            <label className="inline-field grow-field">
              起点 {formatClock(start)}
              <input
                type="range"
                min={0}
                max={duration}
                step={0.01}
                value={start}
                onChange={(e) => clampRange(Number(e.target.value), end)}
              />
            </label>
            <label className="inline-field">
              起点（秒）
              <input
                type="number"
                min={0}
                max={duration}
                step={0.01}
                value={Number(start.toFixed(2))}
                onChange={(e) => clampRange(Number(e.target.value) || 0, end)}
              />
            </label>
          </div>

          <div className="toolbar wrap">
            <label className="inline-field grow-field">
              终点 {formatClock(end)}
              <input
                type="range"
                min={0}
                max={duration}
                step={0.01}
                value={end}
                onChange={(e) => clampRange(start, Number(e.target.value))}
              />
            </label>
            <label className="inline-field">
              终点（秒）
              <input
                type="number"
                min={0}
                max={duration}
                step={0.01}
                value={Number(end.toFixed(2))}
                onChange={(e) => clampRange(start, Number(e.target.value) || 0)}
              />
            </label>
          </div>

          <div className="toolbar">
            <button type="button" className="btn btn-primary" onClick={() => void preview()}>
              试听选中片段
            </button>
            <button type="button" className="btn" onClick={stopPlayback}>
              停止
            </button>
            <button type="button" className="btn" onClick={exportWav}>
              导出 WAV
            </button>
          </div>
        </>
      )}
    </section>
  )
}
