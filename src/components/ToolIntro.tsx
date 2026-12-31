interface ToolIntroProps {
  title: string
  summary: string
  example: string
  onFillExample: () => void
}

/** 每个工具顶部的说明区：干什么用、举个例子、一键填入示例 */
export function ToolIntro({ title, summary, example, onFillExample }: ToolIntroProps) {
  return (
    <header className="tool-intro">
      <div>
        <h1>{title}</h1>
        <p className="summary">{summary}</p>
        <p className="example">
          <span>例子：</span>
          {example}
        </p>
      </div>
      <button type="button" className="btn btn-primary" onClick={onFillExample}>
        填入示例
      </button>
    </header>
  )
}
