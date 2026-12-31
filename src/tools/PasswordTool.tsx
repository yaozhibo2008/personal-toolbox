import { useMemo, useState } from 'react'
import { CopyButton } from '../components/CopyButton'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { evaluateStrength, generateMany, generatePassword, type PasswordOptions } from '../lib/password'

const DEFAULTS: PasswordOptions = {
  length: 16,
  upper: true,
  lower: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: true,
}

export function PasswordTool() {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULTS)
  const [count, setCount] = useState(5)
  const [passwords, setPasswords] = useState<string[]>([])
  const [error, setError] = useState('')

  const first = passwords[0] ?? ''
  const strength = useMemo(
    () => (first ? evaluateStrength(first, options) : null),
    [first, options],
  )

  const update = (patch: Partial<PasswordOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }))
  }

  const run = (many: boolean) => {
    try {
      const next = many ? generateMany(options, count) : [generatePassword(options)]
      setPasswords(next)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  return (
    <section className="tool-panel">
      <ToolIntro
        title="密码生成器"
        summary="用浏览器自带的安全随机数在本地生成密码。页面不会把密码发到任何服务器。"
        example="长度 16、打开大小写字母、数字和符号，并排除 0/O/l/1 这类容易看错的字符。"
        onFillExample={() => {
          setOptions(DEFAULTS)
          setCount(5)
          setPasswords([generatePassword(DEFAULTS)])
          setError('')
        }}
      />

      <label className="field">
        长度：{options.length}
        <input
          type="range"
          min={6}
          max={64}
          value={options.length}
          onChange={(e) => update({ length: Number(e.target.value) })}
        />
      </label>

      <div className="chip-row">
        <label className="check-chip">
          <input type="checkbox" checked={options.upper} onChange={(e) => update({ upper: e.target.checked })} />
          大写字母
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={options.lower} onChange={(e) => update({ lower: e.target.checked })} />
          小写字母
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={options.digits} onChange={(e) => update({ digits: e.target.checked })} />
          数字
        </label>
        <label className="check-chip">
          <input type="checkbox" checked={options.symbols} onChange={(e) => update({ symbols: e.target.checked })} />
          特殊符号
        </label>
        <label className="check-chip">
          <input
            type="checkbox"
            checked={options.excludeAmbiguous}
            onChange={(e) => update({ excludeAmbiguous: e.target.checked })}
          />
          排除易混淆字符
        </label>
      </div>

      <div className="toolbar">
        <button type="button" className="btn btn-primary" onClick={() => run(false)}>
          生成一个
        </button>
        <label className="inline-field">
          批量个数
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
          />
        </label>
        <button type="button" className="btn" onClick={() => run(true)}>
          批量生成
        </button>
        <CopyButton text={passwords.join('\n')} label="复制全部" />
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}

      {strength && (
        <div className="hint-box">
          <p>
            强度：<strong>{strength.label}</strong>
          </p>
          <div className="strength-bar" data-score={strength.score}>
            <span />
          </div>
          <p>{strength.hint}</p>
        </div>
      )}

      <ul className="password-list">
        {passwords.map((item) => (
          <li key={item}>
            <code>{item}</code>
            <CopyButton text={item} />
          </li>
        ))}
      </ul>
    </section>
  )
}
