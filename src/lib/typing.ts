export interface TypingPassage {
  id: string
  lang: 'zh' | 'en'
  title: string
  text: string
}

export const TYPING_PASSAGES: TypingPassage[] = [
  {
    id: 'zh-1',
    lang: 'zh',
    title: '清晨的工具箱',
    text: '清晨打开电脑，先把今天要做的三件事写下来。工具箱里的小功能都在本地运行，不用担心内容被传到网上。慢慢打，准确比速度更重要。',
  },
  {
    id: 'zh-2',
    lang: 'zh',
    title: '周末计划',
    text: '周末我想去公园散步，顺便买一杯热豆浆。如果下雨，就留在家里整理书架，把常用的笔记重新分类。晚上给家人打个电话，聊聊这周发生的小事。',
  },
  {
    id: 'zh-3',
    lang: 'zh',
    title: '学习提醒',
    text: '学习新技能时，先理解它解决什么问题，再动手练习。遇到报错不要慌，把提示读一遍，往往就能找到漏掉的括号或拼错的名字。',
  },
  {
    id: 'en-1',
    lang: 'en',
    title: 'Local tools',
    text: 'Small tools work best when they stay on your computer. You paste a note, get a result, and nothing is uploaded. Practice a little every day, and accuracy will lift your speed.',
  },
  {
    id: 'en-2',
    lang: 'en',
    title: 'A quiet morning',
    text: 'The morning light fell across the desk. I opened a blank page, wrote three short goals, and started with the easiest one. Slow and steady still gets the work done.',
  },
  {
    id: 'en-3',
    lang: 'en',
    title: 'Keep going',
    text: 'Typing is a habit of looking ahead. Read the next word, keep your hands relaxed, and do not chase mistakes. When you finish, take a breath and try one more round.',
  },
]

export interface TypingScore {
  speed: number
  accuracy: number
  seconds: number
  lang: 'zh' | 'en'
}

const STORE_KEY = 'toolbox-typing-best'

export function readBestScores(): Partial<Record<'zh' | 'en', TypingScore>> {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<Record<'zh' | 'en', TypingScore>>
  } catch {
    return {}
  }
}

export function writeBestScore(score: TypingScore): Partial<Record<'zh' | 'en', TypingScore>> {
  const current = readBestScores()
  const prev = current[score.lang]
  if (!prev || score.speed > prev.speed) {
    current[score.lang] = score
    localStorage.setItem(STORE_KEY, JSON.stringify(current))
  }
  return current
}

/** 中文按字/分，英文按 WPM（每 5 个字符算 1 词） */
export function calcSpeed(correctChars: number, seconds: number, lang: 'zh' | 'en'): number {
  if (seconds <= 0) return 0
  const minutes = seconds / 60
  if (lang === 'zh') return Math.round(correctChars / minutes)
  return Math.round(correctChars / 5 / minutes)
}

export function calcAccuracy(correct: number, typed: number): number {
  if (typed <= 0) return 100
  return Math.round((correct / typed) * 1000) / 10
}
