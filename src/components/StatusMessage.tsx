interface StatusMessageProps {
  tone: 'ok' | 'error' | 'info'
  children: string
}

/** 成功 / 失败 / 提示信息 */
export function StatusMessage({ tone, children }: StatusMessageProps) {
  return <p className={`status status-${tone}`}>{children}</p>
}
