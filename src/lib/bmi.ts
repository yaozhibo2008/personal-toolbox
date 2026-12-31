export type Sex = 'male' | 'female'
export type ActivityId = 'sedentary' | 'light' | 'moderate' | 'active' | 'very'

export const ACTIVITIES: { id: ActivityId; label: string; factor: number; hint: string }[] = [
  { id: 'sedentary', label: '久坐少动', factor: 1.2, hint: '几乎不运动，以坐着为主' },
  { id: 'light', label: '轻度活动', factor: 1.375, hint: '每周轻松运动 1~3 次' },
  { id: 'moderate', label: '中度活动', factor: 1.55, hint: '每周运动 3~5 次' },
  { id: 'active', label: '高度活动', factor: 1.725, hint: '每周运动 6~7 次' },
  { id: 'very', label: '非常高', factor: 1.9, hint: '体力劳动或一天训练两次' },
]

export interface BmiResult {
  bmi: number
  category: string
  hint: string
  /** 刻度条上的位置，0~100 */
  marker: number
  bmr: number
  tdee: number
  cut: { low: number; high: number }
  keep: number
  bulk: { low: number; high: number }
}

/** 中国成人 BMI 标准：偏瘦 / 正常 / 超重 / 肥胖 */
export function classifyBmi(bmi: number): { category: string; hint: string } {
  if (bmi < 18.5) return { category: '偏瘦', hint: '体重偏低，可以适当增加营养和力量训练，必要时咨询医生。' }
  if (bmi < 24) return { category: '正常', hint: '体重处于中国成人常见的正常范围，继续保持规律作息即可。' }
  if (bmi < 28) return { category: '超重', hint: '体重略高，可以优先增加日常步行，并留意含糖饮料和夜宵。' }
  return { category: '肥胖', hint: '体重明显高于建议范围，建议结合饮食控制和就医评估，循序渐进调整。' }
}

function markerOf(bmi: number): number {
  // 把 15~35 映射到刻度条，超出时夹在两端
  const clamped = Math.min(35, Math.max(15, bmi))
  return ((clamped - 15) / 20) * 100
}

/**
 * Mifflin-St Jeor 基础代谢：
 * 男：10*体重 + 6.25*身高 - 5*年龄 + 5
 * 女：10*体重 + 6.25*身高 - 5*年龄 - 161
 */
export function calcBmr(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(sex === 'male' ? base + 5 : base - 161)
}

export function calcHealth(input: {
  heightCm: number
  weightKg: number
  age: number
  sex: Sex
  activity: ActivityId
}): BmiResult | { error: string } {
  const { heightCm, weightKg, age, sex, activity } = input
  if (!(heightCm >= 80 && heightCm <= 250)) return { error: '请输入 80~250 厘米之间的身高。' }
  if (!(weightKg >= 20 && weightKg <= 300)) return { error: '请输入 20~300 公斤之间的体重。' }
  if (!(age >= 10 && age <= 100)) return { error: '请输入 10~100 岁之间的年龄。' }

  const meters = heightCm / 100
  const bmi = Math.round((weightKg / (meters * meters)) * 10) / 10
  const { category, hint } = classifyBmi(bmi)
  const bmr = calcBmr(weightKg, heightCm, age, sex)
  const factor = ACTIVITIES.find((item) => item.id === activity)?.factor ?? 1.2
  const tdee = Math.round(bmr * factor)
  return {
    bmi,
    category,
    hint,
    marker: markerOf(bmi),
    bmr,
    tdee,
    cut: { low: Math.max(1000, tdee - 500), high: Math.max(1100, tdee - 300) },
    keep: tdee,
    bulk: { low: tdee + 200, high: tdee + 400 },
  }
}
