/** 国际摩斯电码对照表：字母、数字和常用标点 */
export const MORSE_MAP: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  _: '..--.-',
  '"': '.-..-.',
  $: '...-..-',
  '@': '.--.-.',
}

const REVERSE_MAP = Object.fromEntries(Object.entries(MORSE_MAP).map(([key, value]) => [value, key]))

/** 明文转摩斯电码，单词之间用 / 分隔 */
export function encodeMorse(text: string): { output: string; skipped: string[] } {
  const skipped: string[] = []
  const words = text
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      [...word]
        .map((ch) => {
          const code = MORSE_MAP[ch]
          if (!code) {
            skipped.push(ch)
            return ''
          }
          return code
        })
        .filter(Boolean)
        .join(' '),
    )
  return { output: words.join(' / '), skipped: [...new Set(skipped)] }
}

/** 摩斯电码转明文。字母之间空格，单词之间用 / 或 | */
export function decodeMorse(code: string): { output: string; unknown: string[] } {
  const unknown: string[] = []
  const words = code
    .trim()
    .replace(/\|/g, '/')
    .split(/\s*\/\s*/)
    .filter(Boolean)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => {
          const letter = REVERSE_MAP[token]
          if (!letter) {
            unknown.push(token)
            return '?'
          }
          return letter
        })
        .join(''),
    )
  return { output: words.join(' '), unknown: [...new Set(unknown)] }
}

export const MORSE_HINTS = Object.entries(MORSE_MAP)
  .slice(0, 36)
  .map(([key, value]) => `${key} ${value}`)
