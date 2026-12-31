import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'

const EXAMPLE = 'https://yaozhibo2008.github.io/personal-toolbox/'

export function QrTool() {
  const [text, setText] = useState(EXAMPLE)
  const [size, setSize] = useState(256)
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [dark, setDark] = useState('#1c2430')
  const [light, setLight] = useState('#ffffff')
  const [dataUrl, setDataUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!text.trim()) {
        setDataUrl('')
        setError('请输入要生成二维码的文字或网址。')
        return
      }
      try {
        // qrcode 库完全在本地计算二维码矩阵，不会请求外部接口
        const url = await QRCode.toDataURL(text, {
          width: size,
          errorCorrectionLevel: level,
          margin: 2,
          color: { dark, light },
        })
        if (!cancelled) {
          setDataUrl(url)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setDataUrl('')
          setError(err instanceof Error ? `生成失败：${err.message}` : '生成失败')
        }
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [text, size, level, dark, light])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="二维码生成"
        summary="把一段文字或网址变成二维码，方便别人用手机扫。生成过程完全在本地完成。"
        example="输入 https://example.com ，调整尺寸和颜色后下载 PNG。"
        onFillExample={() => {
          setText(EXAMPLE)
          setSize(256)
          setLevel('M')
          setDark('#1c2430')
          setLight('#ffffff')
        }}
      />

      <label className="field">
        文本或网址
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="输入文字或网址" />
      </label>

      <div className="toolbar wrap">
        <label className="inline-field">
          尺寸 {size}px
          <input type="range" min={128} max={512} step={16} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <label className="inline-field">
          容错级别
          <select value={level} onChange={(e) => setLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}>
            <option value="L">L 低（7%）</option>
            <option value="M">M 中（15%）</option>
            <option value="Q">Q 较高（25%）</option>
            <option value="H">H 高（30%）</option>
          </select>
        </label>
        <label className="inline-field">
          前景色
          <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} />
        </label>
        <label className="inline-field">
          背景色
          <input type="color" value={light} onChange={(e) => setLight(e.target.value)} />
        </label>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {dataUrl && (
        <div className="qr-box">
          <img src={dataUrl} alt="生成的二维码" width={size} height={size} />
          <a className="btn btn-primary" href={dataUrl} download="二维码.png">
            下载 PNG
          </a>
        </div>
      )}
    </section>
  )
}
