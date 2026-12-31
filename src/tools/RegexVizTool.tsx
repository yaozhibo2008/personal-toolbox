import { useMemo, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { REGEX_VIZ_EXAMPLES, renderRegexSvg, visualizeRegex } from '../lib/regexViz'

export function RegexVizTool() {
  const [pattern, setPattern] = useState(REGEX_VIZ_EXAMPLES[0].pattern)
  const result = useMemo(() => visualizeRegex(pattern), [pattern])
  const diagram = result.ok ? renderRegexSvg(result.ast) : null

  return (
    <section className="tool-panel">
      <ToolIntro
        title="正则可视化"
        summary="把正则表达式画成铁路图，并用中文逐段解释每个符号在干什么。解析只在本地进行。"
        example="输入 ^1[3-9]\\d{9}$ ，就能看到“开头、1、3到9、九位数字、结尾”是怎样串起来的。"
        onFillExample={() => setPattern(REGEX_VIZ_EXAMPLES[0].pattern)}
      />

      <div className="chip-row">
        {REGEX_VIZ_EXAMPLES.map((item) => (
          <button key={item.name} type="button" className="chip" onClick={() => setPattern(item.pattern)}>
            {item.name}
          </button>
        ))}
      </div>

      <label className="field">
        正则表达式
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} />
      </label>

      {!result.ok && <StatusMessage tone="error">{result.message}</StatusMessage>}

      {diagram && (
        <div className="rail-wrap" dangerouslySetInnerHTML={{ __html: diagram.svg }} />
      )}

      {result.ok && (
        <ol className="explain-list">
          {result.explain.map((item, index) => (
            <li key={`${item.token}-${index}`}>
              <code>{item.token}</code>
              <span>{item.text}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
