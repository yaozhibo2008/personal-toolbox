import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { calculateSubnet, parseSubnetInput } from '../lib/subnet'

const EXAMPLE_IP = '192.168.1.10/24'

export function SubnetTool() {
  const [ip, setIp] = useState('')
  const [extra, setExtra] = useState('24')

  const result = useMemo(() => {
    if (!ip.trim()) return null
    try {
      const parsed = parseSubnetInput(ip, extra)
      return { ok: true as const, data: calculateSubnet(parsed.ip, parsed.cidr) }
    } catch (err) {
      return { ok: false as const, message: err instanceof Error ? err.message : '计算失败' }
    }
  }, [ip, extra])

  const summary = result?.ok
    ? [
        `网络地址 ${result.data.network}`,
        `广播地址 ${result.data.broadcast}`,
        `可用主机 ${result.data.firstHost} ~ ${result.data.lastHost}`,
      ].join('\n')
    : ''

  return (
    <section className="tool-panel">
      <ToolIntro
        title="IP 子网计算"
        summary="输入一个 IPv4 地址和子网范围，立刻算出网络地址、广播地址、可用主机和掩码。全部在本地计算。"
        example="192.168.1.10/24 的网络地址是 192.168.1.0，可用主机是 192.168.1.1 到 192.168.1.254。"
        onFillExample={() => {
          setIp(EXAMPLE_IP)
          setExtra('24')
        }}
      />

      <div className="toolbar">
        <label className="inline-field grow-field">
          IPv4 地址或 CIDR
          <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="例如 192.168.1.10/24" spellCheck={false} />
        </label>
        <label className="inline-field">
          前缀或掩码
          <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="24 或 255.255.255.0" spellCheck={false} />
        </label>
        <CopyButton text={summary} label="复制摘要" />
      </div>

      {result && !result.ok && <StatusMessage tone="error">{result.message}</StatusMessage>}

      {result?.ok && (
        <>
          <StatusMessage tone="info">{`${result.data.ipClass}。${result.data.privateHint}`}</StatusMessage>
          <div className="stat-grid">
            <div className="stat-card">
              <span>网络地址</span>
              <strong className="stat-small">{result.data.network}</strong>
            </div>
            <div className="stat-card">
              <span>广播地址</span>
              <strong className="stat-small">{result.data.broadcast}</strong>
            </div>
            <div className="stat-card">
              <span>子网掩码</span>
              <strong className="stat-small">{result.data.mask}</strong>
            </div>
            <div className="stat-card">
              <span>反掩码</span>
              <strong className="stat-small">{result.data.wildcard}</strong>
            </div>
            <div className="stat-card">
              <span>可用主机范围</span>
              <strong className="stat-small">
                {result.data.firstHost} ~ {result.data.lastHost}
              </strong>
            </div>
            <div className="stat-card">
              <span>地址数量</span>
              <strong className="stat-small">
                共 {result.data.total}，可用 {result.data.usable}
              </strong>
            </div>
          </div>
          <div className="hint-box">
            <p>二进制表示</p>
            <p>
              IP：<code>{result.data.binary.ip}</code>
            </p>
            <p>
              掩码：<code>{result.data.binary.mask}</code>
            </p>
            <p>
              网络：<code>{result.data.binary.network}</code>
            </p>
          </div>
        </>
      )}
    </section>
  )
}
