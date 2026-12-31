export type UnitCategory = '长度' | '重量' | '温度' | '面积' | '体积' | '数据存储' | '速度' | '时间'

export interface UnitDef {
  id: string
  name: string
  /** 相对该分类基准单位的倍数；温度单独处理 */
  toBase: number
}

export const UNIT_CATEGORIES: UnitCategory[] = ['长度', '重量', '温度', '面积', '体积', '数据存储', '速度', '时间']

export const UNITS: Record<UnitCategory, UnitDef[]> = {
  长度: [
    { id: 'mm', name: '毫米', toBase: 0.001 },
    { id: 'cm', name: '厘米', toBase: 0.01 },
    { id: 'm', name: '米', toBase: 1 },
    { id: 'km', name: '千米', toBase: 1000 },
    { id: 'in', name: '英寸', toBase: 0.0254 },
    { id: 'ft', name: '英尺', toBase: 0.3048 },
    { id: 'yd', name: '码', toBase: 0.9144 },
    { id: 'mi', name: '英里', toBase: 1609.344 },
  ],
  重量: [
    { id: 'mg', name: '毫克', toBase: 0.000001 },
    { id: 'g', name: '克', toBase: 0.001 },
    { id: 'kg', name: '千克', toBase: 1 },
    { id: 't', name: '吨', toBase: 1000 },
    { id: 'oz', name: '盎司', toBase: 0.028349523125 },
    { id: 'lb', name: '磅', toBase: 0.45359237 },
    { id: 'jin', name: '斤', toBase: 0.5 },
  ],
  温度: [
    { id: 'c', name: '摄氏度 °C', toBase: 1 },
    { id: 'f', name: '华氏度 °F', toBase: 1 },
    { id: 'k', name: '开尔文 K', toBase: 1 },
  ],
  面积: [
    { id: 'cm2', name: '平方厘米', toBase: 0.0001 },
    { id: 'm2', name: '平方米', toBase: 1 },
    { id: 'km2', name: '平方千米', toBase: 1_000_000 },
    { id: 'ha', name: '公顷', toBase: 10000 },
    { id: 'mu', name: '亩', toBase: 666.6666667 },
    { id: 'acre', name: '英亩', toBase: 4046.8564224 },
  ],
  体积: [
    { id: 'ml', name: '毫升', toBase: 0.001 },
    { id: 'l', name: '升', toBase: 1 },
    { id: 'm3', name: '立方米', toBase: 1000 },
    { id: 'gal', name: '加仑（美）', toBase: 3.785411784 },
    { id: 'cup', name: '杯（美）', toBase: 0.2365882365 },
  ],
  数据存储: [
    { id: 'b', name: '字节 B', toBase: 1 },
    { id: 'kb', name: 'KB', toBase: 1024 },
    { id: 'mb', name: 'MB', toBase: 1024 ** 2 },
    { id: 'gb', name: 'GB', toBase: 1024 ** 3 },
    { id: 'tb', name: 'TB', toBase: 1024 ** 4 },
    { id: 'bit', name: '比特 bit', toBase: 0.125 },
  ],
  速度: [
    { id: 'mps', name: '米/秒', toBase: 1 },
    { id: 'kmh', name: '千米/时', toBase: 1 / 3.6 },
    { id: 'mph', name: '英里/时', toBase: 0.44704 },
    { id: 'knot', name: '节', toBase: 0.514444 },
  ],
  时间: [
    { id: 'ms', name: '毫秒', toBase: 0.001 },
    { id: 's', name: '秒', toBase: 1 },
    { id: 'min', name: '分钟', toBase: 60 },
    { id: 'h', name: '小时', toBase: 3600 },
    { id: 'd', name: '天', toBase: 86400 },
    { id: 'wk', name: '周', toBase: 604800 },
  ],
}

function toCelsius(value: number, unit: string): number {
  if (unit === 'c') return value
  if (unit === 'f') return ((value - 32) * 5) / 9
  return value - 273.15
}

function fromCelsius(value: number, unit: string): number {
  if (unit === 'c') return value
  if (unit === 'f') return (value * 9) / 5 + 32
  return value + 273.15
}

/** 把某个单位的数值换算成同分类下所有单位 */
export function convertAll(category: UnitCategory, fromId: string, value: number): { id: string; name: string; value: number }[] {
  const units = UNITS[category]
  if (category === '温度') {
    const celsius = toCelsius(value, fromId)
    return units.map((unit) => ({ id: unit.id, name: unit.name, value: fromCelsius(celsius, unit.id) }))
  }
  const from = units.find((unit) => unit.id === fromId)
  if (!from) return []
  const base = value * from.toBase
  return units.map((unit) => ({ id: unit.id, name: unit.name, value: base / unit.toBase }))
}

export function formatUnitValue(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  if (abs !== 0 && (abs >= 1e9 || abs < 1e-6)) return value.toExponential(6)
  return Number(value.toPrecision(10)).toString()
}
