/** 用浏览器本地振荡器播放一声短提示，不加载外部音频文件 */
export async function playBeep(options?: { frequency?: number; duration?: number; volume?: number }): Promise<void> {
  const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return
  const ctx = new AudioCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.value = options?.frequency ?? 880
  gain.gain.value = options?.volume ?? 0.08
  osc.connect(gain)
  gain.connect(ctx.destination)
  const duration = options?.duration ?? 0.25
  osc.start()
  osc.stop(ctx.currentTime + duration)
  await new Promise((resolve) => window.setTimeout(resolve, duration * 1000 + 40))
  await ctx.close()
}
