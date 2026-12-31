import { useMemo, useRef, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { HASH_ALGOS, hashBytes, hashText, normalizeHash, type HashAlgo } from '../lib/hash'
import { formatBytes } from '../lib/clipboard'

const EXAMPLE = '个人工具箱'

export function HashTool() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null)
  const [upper, setUpper] = useState(false)
  const [results, setResults] = useState<Partial<Record<HashAlgo, string>>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [compareA, setCompareA] = useState('')
  const [compareB, setCompareB] = useState('')

  const compareResult = useMemo(() => {
    if (!compareA.trim() || !compareB.trim()) return null
    return normalizeHash(compareA, false) === normalizeHash(compareB, false)
  }, [compareA, compareB])

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      const next: Partial<Record<HashAlgo, string>> = {}
      for (const algo of HASH_ALGOS) {
        const value = fileBytes ? await hashBytes(fileBytes, algo) : await hashText(text, algo)
        next[algo] = upper ? value.toUpperCase() : value
      }
      setResults(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : '计算失败')
    } finally {
      setBusy(false)
    }
  }

  const onFile = async (file: File) => {
    const buffer = await file.arrayBuffer()
    setFileBytes(new Uint8Array(buffer))
    setFileName(`${file.name}（${formatBytes(file.size)}）`)
    setResults({})
    setError('')
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="哈希计算"
        summary="哈希就像给内容拍一张指纹。同样的输入永远得到同样的结果，改一个字指纹就会变。计算只在本地进行。"
        example="对“个人工具箱”计算 SHA-256，再改成“个人工具箱！”对比，两串结果会完全不同。"
        onFillExample={() => {
          setText(EXAMPLE)
          setFileBytes(null)
          setFileName('')
          setResults({})
        }}
      />

      <label className="field">
        输入文本
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setFileBytes(null)
            setFileName('')
          }}
          placeholder="输入要计算哈希的文字"
          spellCheck={false}
        />
      </label>

      <div className="toolbar">
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          选择本地文件
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void onFile(file)
          }}
        />
        <label className="check-chip">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          结果用大写
        </label>
        <button type="button" className="btn btn-primary" onClick={() => void run()} disabled={busy}>
          {busy ? '计算中…' : '开始计算'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setText('')
            setFileBytes(null)
            setFileName('')
            setResults({})
            setError('')
          }}
        >
          清空
        </button>
      </div>

      {fileName && <StatusMessage tone="info">{`当前按文件计算：${fileName}。文件不会上传。`}</StatusMessage>}
      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      <div className="format-list">
        {HASH_ALGOS.map((algo) => (
          <div key={algo} className="format-row">
            <div>
              <strong>{algo}</strong>
              <div>
                <code>{results[algo] || '尚未计算'}</code>
              </div>
            </div>
            <CopyButton text={results[algo] ?? ''} />
          </div>
        ))}
      </div>

      <div className="hint-box">
        <p>比对两段哈希值（忽略大小写和空格）：</p>
        <div className="split">
          <label className="field">
            哈希 A
            <input value={compareA} onChange={(e) => setCompareA(e.target.value)} spellCheck={false} />
          </label>
          <label className="field">
            哈希 B
            <input value={compareB} onChange={(e) => setCompareB(e.target.value)} spellCheck={false} />
          </label>
        </div>
        {compareResult !== null && (
          <StatusMessage tone={compareResult ? 'ok' : 'error'}>
            {compareResult ? '两段哈希一致。' : '两段哈希不一致。'}
          </StatusMessage>
        )}
      </div>
    </section>
  )
}
