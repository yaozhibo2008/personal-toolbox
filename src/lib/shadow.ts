export interface ShadowLayer {
  id: string
  x: number
  y: number
  blur: number
  spread: number
  color: string
  opacity: number
  inset: boolean
}

export const SHADOW_PRESETS: { name: string; layers: Omit<ShadowLayer, 'id'>[] }[] = [
  {
    name: '微阴影卡片',
    layers: [{ x: 0, y: 8, blur: 24, spread: 0, color: '#281c12', opacity: 0.12, inset: false }],
  },
  {
    name: '悬浮立体',
    layers: [
      { x: 0, y: 2, blur: 4, spread: 0, color: '#1c2430', opacity: 0.08, inset: false },
      { x: 0, y: 16, blur: 32, spread: -4, color: '#1c2430', opacity: 0.22, inset: false },
    ],
  },
  {
    name: '柔和发光',
    layers: [
      { x: 0, y: 0, blur: 0, spread: 1, color: '#0f6e6b', opacity: 0.18, inset: false },
      { x: 0, y: 0, blur: 28, spread: 6, color: '#3dbeb8', opacity: 0.45, inset: false },
    ],
  },
]

function hexToRgb(color: string): { r: number; g: number; b: number } {
  const hex = color.replace('#', '')
  const full = hex.length === 3 ? hex.split('').map((ch) => ch + ch).join('') : hex
  return {
    r: Number.parseInt(full.slice(0, 2), 16) || 0,
    g: Number.parseInt(full.slice(2, 4), 16) || 0,
    b: Number.parseInt(full.slice(4, 6), 16) || 0,
  }
}

export function layerToCss(layer: ShadowLayer): string {
  const { r, g, b } = hexToRgb(layer.color)
  const alpha = Math.round(layer.opacity * 1000) / 1000
  const inset = layer.inset ? 'inset ' : ''
  return `${inset}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function layersToCss(layers: ShadowLayer[]): string {
  if (layers.length === 0) return 'none'
  return layers.map(layerToCss).join(',\n    ')
}

export function layersToRule(layers: ShadowLayer[]): string {
  return `box-shadow: ${layers.length === 0 ? 'none' : layers.map(layerToCss).join(', ')};`
}
