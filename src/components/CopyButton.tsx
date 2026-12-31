import { useState } from 'react'
import { copyText } from '../lib/clipboard'

interface CopyButtonProps {
  text: string
  label?: string
  disabled?: boolean
}

/** 一键复制按钮，复制成功后短暂显示“已复制” */
export function CopyButton({ text, label = '复制', disabled }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  const onClick = async () => {
    if (!text) return
    const ok = await copyText(text)
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <button type="button" className="btn" onClick={onClick} disabled={disabled || !text}>
      {copied ? '已复制' : label}
    </button>
  )
}
