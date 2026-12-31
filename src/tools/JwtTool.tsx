import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { createSampleJwt, decodeJwt, inspectJwtTimes, prettyJson } from '../lib/jwt'

function formatTime(date?: Date): string {
  return date ? date.toLocaleString('zh-CN', { hour12: false }) : '未提供'
}

export function JwtTool() {
  const [token, setToken] = useState('')

  const decoded = useMemo(() => {
    if (!token.trim()) return null
    try {
      const parts = decodeJwt(token)
      return { ok: true as const, parts, times: inspectJwtTimes(parts.payload) }
    } catch (err) {
      return { ok: false as const, message: err instanceof Error ? err.message : '解码失败' }
    }
  }, [token])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="JWT 本地解码"
        summary="JWT 是网站登录后常见的一串令牌。这里只在浏览器里拆开看内容，不会上传，也不会验证签名是否伪造。"
        example="粘贴一段 Header.Payload.Signature，就能看到里面的用户名、签发时间和过期时间。"
        onFillExample={() => setToken(createSampleJwt())}
      />

      <label className="field">
        JWT 字符串
        <textarea
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="粘贴 eyJhbGciOi... 这样的令牌，前面带 Bearer 也可以"
          spellCheck={false}
        />
      </label>

      <div className="toolbar">
        <CopyButton text={token} label="复制原文" />
        <button type="button" className="btn" onClick={() => setToken('')}>
          清空
        </button>
      </div>

      {decoded && !decoded.ok && <StatusMessage tone="error">{decoded.message}</StatusMessage>}

      {decoded?.ok && (
        <>
          <StatusMessage
            tone={decoded.times.expired ? 'error' : decoded.times.notYetValid ? 'info' : 'ok'}
          >
            {decoded.times.remainingText}
          </StatusMessage>

          <div className="stat-grid">
            <div className="stat-card">
              <span>签发时间 iat</span>
              <strong className="stat-small">{formatTime(decoded.times.iat)}</strong>
            </div>
            <div className="stat-card">
              <span>生效时间 nbf</span>
              <strong className="stat-small">{formatTime(decoded.times.nbf)}</strong>
            </div>
            <div className="stat-card">
              <span>过期时间 exp</span>
              <strong className="stat-small">{formatTime(decoded.times.exp)}</strong>
            </div>
          </div>

          <div className="card-grid">
            <div className="mini-card">
              <div className="toolbar">
                <strong>Header</strong>
                <CopyButton text={prettyJson(decoded.parts.header)} />
              </div>
              <pre className="json-block">{prettyJson(decoded.parts.header)}</pre>
            </div>
            <div className="mini-card">
              <div className="toolbar">
                <strong>Payload</strong>
                <CopyButton text={prettyJson(decoded.parts.payload)} />
              </div>
              <pre className="json-block">{prettyJson(decoded.parts.payload)}</pre>
            </div>
          </div>

          <div className="mini-card">
            <div className="toolbar">
              <strong>Signature</strong>
              <CopyButton text={decoded.parts.signature} />
            </div>
            <p className="muted">签名只展示原文。本工具不验证签名，所以不能当作“这个令牌一定合法”的证明。</p>
            <code className="wrap-code">{decoded.parts.signature || '（没有第三段签名）'}</code>
          </div>
        </>
      )}
    </section>
  )
}
