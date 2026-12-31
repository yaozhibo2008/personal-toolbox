import { useMemo, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { checkPassword } from '../lib/pwdCheck'

export function PwdCheckTool() {
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const result = useMemo(() => checkPassword(password), [password])

  return (
    <section className="tool-panel">
      <ToolIntro
        title="密码强度检测"
        summary="在本地检查密码够不够长、种类够不够多，以及是不是常见弱密码。输入内容不会上传，也不会被记录。"
        example="试试 password、12345678，再试试 Correct-Horse-9! 这种更长、种类更多的写法。"
        onFillExample={() => setPassword('Correct-Horse-9!')}
      />

      <label className="field">
        输入密码
        <input
          type={visible ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="只在本机检测，不会保存"
          autoComplete="off"
        />
      </label>

      <div className="toolbar">
        <button type="button" className="btn" onClick={() => setVisible((v) => !v)}>
          {visible ? '隐藏密码' : '显示密码'}
        </button>
        <button type="button" className="btn" onClick={() => setPassword('')}>
          清空
        </button>
      </div>

      <div className="hint-box">
        <p>
          强度：<strong>{result.label}</strong>　信息熵约 {result.entropy.toFixed(1)} bits
        </p>
        <div className="strength-bar" data-score={result.score}>
          <span />
        </div>
        <p>字符集覆盖：{result.coverage.join('、') || '尚未输入'}</p>
        <p>估算破解耗时：{result.crackTime}</p>
      </div>

      {result.warnings.map((item) => (
        <StatusMessage key={item} tone="error">
          {item}
        </StatusMessage>
      ))}
      {result.suggestions.map((item) => (
        <StatusMessage key={item} tone="info">
          {item}
        </StatusMessage>
      ))}
    </section>
  )
}
