export interface CronFields {
  seconds: number[] | null
  minutes: number[]
  hours: number[]
  daysOfMonth: number[]
  months: number[]
  daysOfWeek: number[]
  hasSeconds: boolean
  raw: string
}

export interface CronParseResult {
  ok: true
  fields: CronFields
  description: string
}

export interface CronParseError {
  ok: false
  message: string
}

const MONTH_NAMES: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
}

const DOW_NAMES: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
}

function uniqueSorted(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b)
}

function parseAtom(token: string, names: Record<string, number> | null): number {
  const upper = token.toUpperCase()
  if (names && upper in names) return names[upper]
  if (!/^\d+$/.test(token)) {
    throw new Error(`无法识别“${token}”`)
  }
  return Number(token)
}

/** 解析单个字段，例如星号、1-5、每隔几步、或逗号列表 */
function parseField(
  field: string,
  min: number,
  max: number,
  names: Record<string, number> | null,
  label: string,
): number[] {
  if (!field) throw new Error(`${label} 不能为空`)
  const values: number[] = []
  for (const part of field.split(',')) {
    const [rangePart, stepPart] = part.split('/')
    const step = stepPart === undefined ? 1 : Number(stepPart)
    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`${label} 的步长必须是正整数`)
    }
    let start = min
    let end = max
    if (rangePart !== '*') {
      const bounds = rangePart.split('-')
      if (bounds.length === 1) {
        start = parseAtom(bounds[0], names)
        end = stepPart === undefined ? start : max
      } else if (bounds.length === 2) {
        start = parseAtom(bounds[0], names)
        end = parseAtom(bounds[1], names)
      } else {
        throw new Error(`${label} 的范围写法不正确`)
      }
    }
    if (start < min || end > max || start > end) {
      throw new Error(`${label} 超出允许范围 ${min}-${max}`)
    }
    for (let value = start; value <= end; value += step) {
      values.push(value)
    }
  }
  if (values.length === 0) throw new Error(`${label} 没有解析出任何取值`)
  return uniqueSorted(values)
}

function isStar(field: string): boolean {
  return field === '*'
}

function describeList(values: number[], unit: string, names?: string[]): string {
  if (values.length === 1) {
    const value = values[0]
    return names ? names[value] : `${value}${unit}`
  }
  const text = values.map((value) => (names ? names[value] : String(value))).join('、')
  return `${text}${names ? '' : unit}`
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 把 Cron 字段翻译成尽量好懂的中文 */
export function describeCron(fields: CronFields, parts: string[]): string {
  const [secPart, minPart, hourPart, domPart, monthPart, dowPart] = fields.hasSeconds
    ? parts
    : ['0', ...parts]
  const everyMinute = isStar(minPart) && isStar(hourPart) && isStar(domPart) && isStar(monthPart) && isStar(dowPart)
  if (everyMinute && (!fields.hasSeconds || isStar(secPart) || secPart === '0')) {
    return fields.hasSeconds && isStar(secPart) ? '每秒执行一次。' : '每分钟执行一次。'
  }

  const bits: string[] = []
  if (fields.hasSeconds) {
    bits.push(isStar(secPart) ? '每一秒' : `在第 ${describeList(fields.seconds ?? [], ' 秒')} `)
  }
  if (isStar(monthPart)) bits.push('每月')
  else bits.push(`${describeList(fields.months, ' 月')}`)

  if (!isStar(domPart) && isStar(dowPart)) bits.push(`${describeList(fields.daysOfMonth, ' 日')}`)
  else if (isStar(domPart) && !isStar(dowPart)) bits.push(describeList(fields.daysOfWeek, '', WEEKDAY_LABELS))
  else if (!isStar(domPart) && !isStar(dowPart)) {
    bits.push(`${describeList(fields.daysOfMonth, ' 日')} 或 ${describeList(fields.daysOfWeek, '', WEEKDAY_LABELS)}`)
  } else bits.push('每天')

  if (isStar(hourPart) && isStar(minPart)) bits.push('每小时每分钟')
  else if (isStar(hourPart)) bits.push(`每小时的第 ${describeList(fields.minutes, ' 分')}`)
  else if (fields.hours.length === 1 && fields.minutes.length === 1) {
    bits.push(`${String(fields.hours[0]).padStart(2, '0')}:${String(fields.minutes[0]).padStart(2, '0')}`)
  } else {
    bits.push(`${describeList(fields.hours, ' 点')} 的 ${describeList(fields.minutes, ' 分')}`)
  }

  return `${bits.join('，')} 执行。`
}

/** 解析 5 位或 6 位 Cron 表达式 */
export function parseCron(expression: string): CronParseResult | CronParseError {
  const raw = expression.trim().replace(/\s+/g, ' ')
  if (!raw) return { ok: false, message: '请先输入 Cron 表达式。' }
  const parts = raw.split(' ')
  if (parts.length !== 5 && parts.length !== 6) {
    return { ok: false, message: '标准 Cron 是 5 段（分 时 日 月 周），也可以用 6 段（秒 分 时 日 月 周）。' }
  }
  try {
    const hasSeconds = parts.length === 6
    const offset = hasSeconds ? 1 : 0
    const seconds = hasSeconds ? parseField(parts[0], 0, 59, null, '秒') : null
    const minutes = parseField(parts[offset], 0, 59, null, '分钟')
    const hours = parseField(parts[offset + 1], 0, 23, null, '小时')
    const daysOfMonth = parseField(parts[offset + 2], 1, 31, null, '日')
    const months = parseField(parts[offset + 3], 1, 12, MONTH_NAMES, '月')
    let daysOfWeek = parseField(parts[offset + 4], 0, 7, DOW_NAMES, '星期')
    // 有的系统用 7 表示周日，这里统一成 0
    daysOfWeek = uniqueSorted(daysOfWeek.map((value) => (value === 7 ? 0 : value)))
    const fields: CronFields = {
      seconds,
      minutes,
      hours,
      daysOfMonth,
      months,
      daysOfWeek,
      hasSeconds,
      raw,
    }
    return { ok: true, fields, description: describeCron(fields, parts) }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? `解析失败：${err.message}` : '解析失败。' }
  }
}

function matchesDay(date: Date, fields: CronFields, parts: string[]): boolean {
  const monthOk = fields.months.includes(date.getMonth() + 1)
  if (!monthOk) return false
  const offset = fields.hasSeconds ? 1 : 0
  const domStar = parts[offset + 2] === '*'
  const dowStar = parts[offset + 4] === '*'
  const domOk = fields.daysOfMonth.includes(date.getDate())
  const dowOk = fields.daysOfWeek.includes(date.getDay())
  // 常见约定：日和星期都写了具体值时，满足其中一个即可
  if (!domStar && !dowStar) return domOk || dowOk
  return (domStar || domOk) && (dowStar || dowOk)
}

/** 从当前本地时间往后，列出接下来若干次预计执行时间 */
export function nextCronRuns(expression: string, count = 8, from = new Date()): Date[] {
  const parsed = parseCron(expression)
  if (!parsed.ok) return []
  const { fields } = parsed
  const parts = fields.raw.split(' ')
  const result: Date[] = []
  const cursor = new Date(from.getTime())
  cursor.setMilliseconds(0)
  if (fields.hasSeconds) cursor.setSeconds(cursor.getSeconds() + 1)
  else {
    cursor.setSeconds(0)
    cursor.setMinutes(cursor.getMinutes() + 1)
  }

  // 按“日 → 时 → 分 → 秒”跳跃，避免一秒一秒地扫完整年
  for (let guard = 0; guard < 200000 && result.length < count; guard += 1) {
    if (cursor.getFullYear() - from.getFullYear() > 4) break
    if (!matchesDay(cursor, fields, parts)) {
      cursor.setDate(cursor.getDate() + 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }
    if (!fields.hours.includes(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0)
      continue
    }
    if (!fields.minutes.includes(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
      continue
    }
    if (fields.hasSeconds) {
      if ((fields.seconds ?? []).includes(cursor.getSeconds())) {
        result.push(new Date(cursor.getTime()))
      }
      cursor.setSeconds(cursor.getSeconds() + 1)
      continue
    }
    result.push(new Date(cursor.getTime()))
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
  }
  return result
}

export const CRON_TEMPLATES = [
  { label: '每分钟', value: '* * * * *' },
  { label: '每天早 8 点', value: '0 8 * * *' },
  { label: '工作日早 9 点', value: '0 9 * * 1-5' },
  { label: '每周一 0 点', value: '0 0 * * 1' },
  { label: '每 5 分钟', value: '*/5 * * * *' },
  { label: '每小时整点', value: '0 * * * *' },
  { label: '每月 1 号 0 点', value: '0 0 1 * *' },
  { label: '每秒（6 位）', value: '* * * * * *' },
] as const
