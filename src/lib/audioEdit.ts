/** 浏览器 AudioContext 的兼容写法 */
export function getAudioContext(): AudioContext {
  const Ctor =
    window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) throw new Error('当前浏览器不支持 Web Audio，无法在本地处理音频。')
  return new Ctor()
}

/** 把秒数格式化成 0:03.20 这种更好读的样子 */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, seconds)
  const m = Math.floor(safe / 60)
  const s = safe - m * 60
  return `${m}:${s.toFixed(2).padStart(5, '0')}`
}

/**
 * 从 AudioBuffer 里切出 [start, end) 这一段，生成新的缓冲区。
 * 采样点按四舍五入对齐，避免切到一半采样。
 */
export function sliceAudioBuffer(ctx: AudioContext, buffer: AudioBuffer, start: number, end: number): AudioBuffer {
  const sampleRate = buffer.sampleRate
  const startSample = Math.max(0, Math.min(buffer.length, Math.round(start * sampleRate)))
  const endSample = Math.max(startSample + 1, Math.min(buffer.length, Math.round(end * sampleRate)))
  const length = endSample - startSample
  const sliced = ctx.createBuffer(buffer.numberOfChannels, length, sampleRate)
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    sliced.copyToChannel(buffer.getChannelData(ch).subarray(startSample, endSample), ch)
  }
  return sliced
}

/** 把 AudioBuffer 编码成 16-bit PCM WAV，方便下载后用常见播放器打开 */
export function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const length = buffer.length
  const bytesPerSample = 2
  const blockAlign = channels * bytesPerSample
  const dataSize = length * blockAlign
  const headerSize = 44
  const array = new ArrayBuffer(headerSize + dataSize)
  const view = new DataView(array)

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }

  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(8, 'WAVE')
  writeAscii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeAscii(36, 'data')
  view.setUint32(40, dataSize, true)

  const channelData = Array.from({ length: channels }, (_, ch) => buffer.getChannelData(ch))
  let offset = 44
  for (let i = 0; i < length; i += 1) {
    for (let ch = 0; ch < channels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, channelData[ch][i] ?? 0))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([array], { type: 'audio/wav' })
}

/**
 * 在本地合成一段大约 4 秒的简单旋律（正弦波 + 短包络），
 * 再导出成 WAV，方便没有现成音频文件时也能试用剪辑工具。
 */
export async function createSampleMelodyWav(): Promise<Blob> {
  const sampleRate = 44100
  const duration = 4
  const ctx = new OfflineAudioContext(1, sampleRate * duration, sampleRate)
  // C 大调上行再下行，听起来比较清楚
  const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0]
  const noteLen = duration / notes.length

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    const start = index * noteLen
    const end = start + noteLen * 0.86
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.28, start + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(end + 0.02)
  })

  const rendered = await ctx.startRendering()
  return encodeWav(rendered)
}

/** 按画布宽度抽取波形峰值，避免每个采样点都画一遍 */
export function computePeaks(buffer: AudioBuffer, buckets: number): { min: number; max: number }[] {
  const data = buffer.getChannelData(0)
  const size = Math.max(1, Math.floor(data.length / buckets))
  const peaks: { min: number; max: number }[] = []
  for (let i = 0; i < buckets; i += 1) {
    const start = i * size
    const end = Math.min(data.length, start + size)
    let min = 1
    let max = -1
    for (let j = start; j < end; j += 1) {
      const v = data[j] ?? 0
      if (v < min) min = v
      if (v > max) max = v
    }
    if (start >= data.length) {
      min = 0
      max = 0
    }
    peaks.push({ min, max })
  }
  return peaks
}
