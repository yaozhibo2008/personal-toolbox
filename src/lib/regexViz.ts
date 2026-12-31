/** 正则可视化用的语法树节点 */
export type RegexNode =
  | { type: 'empty' }
  | { type: 'literal'; value: string }
  | { type: 'dot' }
  | { type: 'charset'; raw: string; negated: boolean }
  | { type: 'shorthand'; raw: string; meaning: string }
  | { type: 'anchor'; raw: string; meaning: string }
  | { type: 'group'; capturing: boolean; name?: string; body: RegexNode }
  | { type: 'alt'; options: RegexNode[] }
  | { type: 'concat'; parts: RegexNode[] }
  | { type: 'quant'; body: RegexNode; min: number; max: number | null; greedy: boolean; raw: string }

export interface RegexExplainItem {
  token: string
  text: string
}

export interface RegexVizOk {
  ok: true
  ast: RegexNode
  explain: RegexExplainItem[]
}

export interface RegexVizErr {
  ok: false
  message: string
}

const SHORTHAND: Record<string, string> = {
  d: '任意数字 0-9',
  D: '任意非数字',
  w: '字母、数字或下划线',
  W: '非单词字符',
  s: '空白字符，例如空格、制表符、换行',
  S: '非空白字符',
  n: '换行符',
  t: '制表符',
  r: '回车符',
  b: '单词边界',
  B: '非单词边界',
}

class Parser {
  private i = 0
  private readonly source: string

  constructor(source: string) {
    this.source = source
  }

  parse(): RegexNode {
    const node = this.parseAlt()
    if (this.i < this.source.length) {
      throw new Error(`第 ${this.i + 1} 个字符附近有无法理解的内容：${this.source[this.i]}`)
    }
    return node
  }

  private peek(): string {
    return this.source[this.i] ?? ''
  }

  private eat(): string {
    const ch = this.peek()
    this.i += 1
    return ch
  }

  private parseAlt(): RegexNode {
    const options = [this.parseConcat()]
    while (this.peek() === '|') {
      this.eat()
      options.push(this.parseConcat())
    }
    return options.length === 1 ? options[0] : { type: 'alt', options }
  }

  private parseConcat(): RegexNode {
    const parts: RegexNode[] = []
    while (this.i < this.source.length && this.peek() !== '|' && this.peek() !== ')') {
      parts.push(this.parseQuant())
    }
    if (parts.length === 0) return { type: 'empty' }
    if (parts.length === 1) return parts[0]
    return { type: 'concat', parts }
  }

  private parseQuant(): RegexNode {
    const atom = this.parseAtom()
    const ch = this.peek()
    if (ch === '*' || ch === '+' || ch === '?') {
      this.eat()
      const greedy = this.peek() !== '?'
      if (!greedy) this.eat()
      if (ch === '*') return { type: 'quant', body: atom, min: 0, max: null, greedy, raw: greedy ? '*' : '*?' }
      if (ch === '+') return { type: 'quant', body: atom, min: 1, max: null, greedy, raw: greedy ? '+' : '+?' }
      return { type: 'quant', body: atom, min: 0, max: 1, greedy, raw: greedy ? '?' : '??' }
    }
    if (ch === '{') {
      const saved = this.i
      this.eat()
      const minText = this.readDigits()
      if (!minText) {
        this.i = saved
        return atom
      }
      let max: number | null = Number(minText)
      let raw = `{${minText}`
      if (this.peek() === ',') {
        this.eat()
        raw += ','
        const maxText = this.readDigits()
        max = maxText ? Number(maxText) : null
        raw += maxText
      }
      if (this.peek() !== '}') {
        this.i = saved
        return atom
      }
      this.eat()
      raw += '}'
      const greedy = this.peek() !== '?'
      if (!greedy) {
        this.eat()
        raw += '?'
      }
      return { type: 'quant', body: atom, min: Number(minText), max, greedy, raw }
    }
    return atom
  }

  private readDigits(): string {
    let text = ''
    while (/\d/.test(this.peek())) text += this.eat()
    return text
  }

  private parseAtom(): RegexNode {
    const ch = this.peek()
    if (!ch) throw new Error('表达式突然结束了')
    if (ch === '^') {
      this.eat()
      return { type: 'anchor', raw: '^', meaning: '必须从文本开头开始匹配' }
    }
    if (ch === '$') {
      this.eat()
      return { type: 'anchor', raw: '$', meaning: '必须匹配到文本结尾' }
    }
    if (ch === '.') {
      this.eat()
      return { type: 'dot' }
    }
    if (ch === '(') return this.parseGroup()
    if (ch === '[') return this.parseCharset()
    if (ch === '\\') return this.parseEscape()
    if (ch === ')' || ch === '|' || ch === '*' || ch === '+' || ch === '?') {
      throw new Error(`量词或分组符号位置不对：${ch}`)
    }
    this.eat()
    return { type: 'literal', value: ch }
  }

  private parseGroup(): RegexNode {
    this.eat() // (
    let capturing = true
    let name: string | undefined
    if (this.peek() === '?') {
      this.eat()
      const next = this.peek()
      if (next === ':') {
        this.eat()
        capturing = false
      } else if (next === '<') {
        this.eat()
        name = ''
        while (this.peek() && this.peek() !== '>') name += this.eat()
        if (this.peek() !== '>') throw new Error('命名分组缺少结束的 >')
        this.eat()
      } else if (next === '=' || next === '!') {
        throw new Error('暂不支持前瞻 (?=...) / (?!...) 的可视化，可先改成普通分组再查看。')
      } else {
        throw new Error('暂不支持这种特殊分组写法。')
      }
    }
    const body = this.parseAlt()
    if (this.peek() !== ')') throw new Error('分组缺少右边的括号 )')
    this.eat()
    return { type: 'group', capturing, name, body }
  }

  private parseCharset(): RegexNode {
    const start = this.i
    this.eat() // [
    const negated = this.peek() === '^'
    if (negated) this.eat()
    if (this.peek() === ']') this.eat()
    while (this.peek() && this.peek() !== ']') {
      if (this.peek() === '\\') {
        this.eat()
        if (this.peek()) this.eat()
      } else {
        this.eat()
      }
    }
    if (this.peek() !== ']') throw new Error('字符类缺少右边的 ]')
    this.eat()
    return { type: 'charset', raw: this.source.slice(start, this.i), negated }
  }

  private parseEscape(): RegexNode {
    this.eat() // \
    const ch = this.eat()
    if (!ch) throw new Error('反斜杠后面缺少字符')
    if (ch === 'd' || ch === 'D' || ch === 'w' || ch === 'W' || ch === 's' || ch === 'S') {
      return { type: 'shorthand', raw: `\\${ch}`, meaning: SHORTHAND[ch] }
    }
    if (ch === 'b' || ch === 'B') {
      return { type: 'anchor', raw: `\\${ch}`, meaning: SHORTHAND[ch] }
    }
    if (SHORTHAND[ch]) {
      return { type: 'literal', value: ch === 'n' ? '\n' : ch === 't' ? '\t' : ch === 'r' ? '\r' : ch }
    }
    return { type: 'literal', value: ch }
  }
}

function explainNode(node: RegexNode, items: RegexExplainItem[]): void {
  switch (node.type) {
    case 'empty':
      items.push({ token: '（空）', text: '这里什么都不匹配，通常出现在空分组或 | 的一侧。' })
      break
    case 'literal':
      items.push({
        token: node.value === '\n' ? '\\n' : node.value,
        text: `匹配字符“${node.value === '\n' ? '换行' : node.value}”。`,
      })
      break
    case 'dot':
      items.push({ token: '.', text: '匹配除换行以外的任意一个字符。' })
      break
    case 'charset':
      items.push({
        token: node.raw,
        text: node.negated
          ? `字符类 ${node.raw}：匹配一个不在括号名单里的字符。`
          : `字符类 ${node.raw}：匹配括号里列出的任意一个字符。`,
      })
      break
    case 'shorthand':
      items.push({ token: node.raw, text: `${node.raw} 表示${node.meaning}。` })
      break
    case 'anchor':
      items.push({ token: node.raw, text: `${node.raw}：${node.meaning}。` })
      break
    case 'group':
      items.push({
        token: node.name ? `(?<${node.name}>…)` : node.capturing ? '(…)' : '(?:…)',
        text: node.name
          ? `命名分组 ${node.name}：把里面匹配到的内容记下来，方便后面取用。`
          : node.capturing
            ? '捕获分组：把括号里匹配到的内容单独记下来。'
            : '非捕获分组：只把里面的规则捆在一起，不单独保存结果。',
      })
      explainNode(node.body, items)
      break
    case 'alt':
      items.push({ token: '|', text: `分支：下面 ${node.options.length} 条路线任选一条匹配即可。` })
      node.options.forEach((option, index) => {
        items.push({ token: `分支 ${index + 1}`, text: `第 ${index + 1} 条可选路线：` })
        explainNode(option, items)
      })
      break
    case 'concat':
      node.parts.forEach((part) => explainNode(part, items))
      break
    case 'quant': {
      const range =
        node.max === null
          ? `至少 ${node.min} 次，次数不封顶`
          : node.min === node.max
            ? `刚好 ${node.min} 次`
            : `${node.min} 到 ${node.max} 次`
      items.push({
        token: node.raw,
        text: `量词 ${node.raw}：前面这一段要出现 ${range}${node.greedy ? '，并且尽量多吃' : '，并且尽量少吃'}。`,
      })
      explainNode(node.body, items)
      break
    }
  }
}

/** 解析正则并生成中文拆解。失败时返回人话错误。 */
export function visualizeRegex(pattern: string): RegexVizOk | RegexVizErr {
  if (!pattern) return { ok: false, message: '请先输入正则表达式。' }
  try {
    // 先让浏览器引擎检查语法，错误信息更接近真实匹配时的报错
    void new RegExp(pattern)
    const ast = new Parser(pattern).parse()
    const explain: RegexExplainItem[] = []
    explainNode(ast, explain)
    return { ok: true, ast, explain }
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error)
    return { ok: false, message: raw.startsWith('暂不') || raw.includes('缺少') || raw.includes('位置') ? raw : `正则表达式写错了：${raw}` }
  }
}

export interface RailBox {
  width: number
  height: number
  /** 入口/出口所在的水平中线，相对盒子顶部 */
  mid: number
  svg: string
}

const PAD = 10
const BOX_H = 32

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function labelOf(node: RegexNode): string {
  switch (node.type) {
    case 'empty':
      return '空'
    case 'literal':
      return node.value === '\n' ? '\\n' : node.value
    case 'dot':
      return '任意字符 .'
    case 'charset':
      return node.raw
    case 'shorthand':
      return `${node.raw} ${node.meaning}`
    case 'anchor':
      return `${node.raw} ${node.meaning}`
    default:
      return ''
  }
}

function leafBox(text: string, kind: string): RailBox {
  const width = Math.max(56, text.length * 9 + 20)
  const svg = `<g>
    <rect x="0" y="0" width="${width}" height="${BOX_H}" rx="8" class="rail-box rail-${kind}" />
    <text x="${width / 2}" y="${BOX_H / 2 + 4}" text-anchor="middle" class="rail-text">${escapeXml(text)}</text>
  </g>`
  return { width, height: BOX_H, mid: BOX_H / 2, svg }
}

function translate(box: RailBox, x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">${box.svg}</g>`
}

function line(x1: number, y1: number, x2: number, y2: number): string {
  return `<path d="M ${x1} ${y1} L ${x2} ${y2}" class="rail-line" />`
}

/** 把语法树排成铁路图风格的 SVG 片段 */
export function layoutRegex(node: RegexNode): RailBox {
  switch (node.type) {
    case 'empty':
    case 'literal':
    case 'dot':
    case 'charset':
    case 'shorthand':
    case 'anchor':
      return leafBox(labelOf(node), node.type)
    case 'group': {
      const inner = layoutRegex(node.body)
      const title = node.name ? `分组 ${node.name}` : node.capturing ? '捕获分组' : '非捕获分组'
      const width = inner.width + PAD * 2
      const height = inner.height + PAD * 2 + 16
      const svg = `<g>
        <rect x="0" y="0" width="${width}" height="${height}" rx="12" class="rail-group" />
        <text x="10" y="14" class="rail-caption">${escapeXml(title)}</text>
        ${translate(inner, PAD, PAD + 16)}
      </g>`
      return { width, height, mid: PAD + 16 + inner.mid, svg }
    }
    case 'concat': {
      const boxes = node.parts.map(layoutRegex)
      const mid = Math.max(...boxes.map((box) => box.mid))
      const height = Math.max(...boxes.map((box, i) => mid - boxes[i].mid + box.height))
      let x = 0
      let svg = ''
      boxes.forEach((box, index) => {
        const y = mid - box.mid
        svg += translate(box, x, y)
        x += box.width
        if (index < boxes.length - 1) {
          svg += line(x, mid, x + 16, mid)
          x += 16
        }
      })
      return { width: x, height, mid, svg }
    }
    case 'alt': {
      const boxes = node.options.map(layoutRegex)
      const innerW = Math.max(...boxes.map((box) => box.width))
      const gap = 14
      let y = 0
      const placed = boxes.map((box) => {
        const item = { box, y }
        y += box.height + gap
        return item
      })
      const height = y - gap
      const width = innerW + 48
      const firstMid = placed[0].y + placed[0].box.mid
      const lastMid = placed[placed.length - 1].y + placed[placed.length - 1].box.mid
      let svg = line(8, firstMid, 8, lastMid)
      svg += line(width - 8, firstMid, width - 8, lastMid)
      placed.forEach((item) => {
        const mid = item.y + item.box.mid
        svg += line(8, mid, 24, mid)
        svg += translate(item.box, 24, item.y)
        svg += line(24 + item.box.width, mid, width - 8, mid)
      })
      const mid = (firstMid + lastMid) / 2
      return { width, height, mid, svg }
    }
    case 'quant': {
      const inner = layoutRegex(node.body)
      const extraTop = node.min === 0 ? 18 : 0
      const extraBottom = node.max === null || node.max > 1 ? 22 : 8
      const width = inner.width + 28
      const height = extraTop + inner.height + extraBottom
      const y = extraTop
      const mid = y + inner.mid
      let svg = translate(inner, 14, y)
      svg += line(0, mid, 14, mid)
      svg += line(14 + inner.width, mid, width, mid)
      if (node.min === 0) {
        svg += `<path d="M 8 ${mid} C 8 6, ${width - 8} 6, ${width - 8} ${mid}" class="rail-line" />`
      }
      if (node.max === null || (node.max ?? 0) > 1) {
        const by = y + inner.height + 12
        svg += `<path d="M ${width - 10} ${mid} C ${width - 10} ${by}, 10 ${by}, 10 ${mid}" class="rail-line" />`
      }
      svg += `<text x="${width / 2}" y="${height - 2}" text-anchor="middle" class="rail-caption">${escapeXml(node.raw)}</text>`
      return { width, height, mid, svg }
    }
  }
}

export function renderRegexSvg(node: RegexNode): { svg: string; width: number; height: number } {
  const box = layoutRegex(node)
  const pad = 16
  const width = box.width + pad * 2 + 36
  const height = box.height + pad * 2
  const mid = pad + box.mid
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" class="rail-svg">
    <circle cx="${pad}" cy="${mid}" r="5" class="rail-dot" />
    ${line(pad + 5, mid, pad + 18, mid)}
    <g transform="translate(${pad + 18} ${pad})">${box.svg}</g>
    ${line(pad + 18 + box.width, mid, width - pad - 5, mid)}
    <circle cx="${width - pad}" cy="${mid}" r="5" class="rail-dot" />
  </svg>`
  return { svg, width, height }
}

export const REGEX_VIZ_EXAMPLES = [
  { name: '手机号', pattern: '^1[3-9]\\d{9}$' },
  { name: '邮箱', pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$' },
  { name: '日期', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  { name: '网址', pattern: '^https?://[^\\s]+$' },
]
