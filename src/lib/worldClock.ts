export interface CityClock {
  id: string
  name: string
  timeZone: string
}

export const DEFAULT_CITIES: CityClock[] = [
  { id: 'shanghai', name: '北京 / 上海', timeZone: 'Asia/Shanghai' },
  { id: 'tokyo', name: '东京', timeZone: 'Asia/Tokyo' },
  { id: 'london', name: '伦敦', timeZone: 'Europe/London' },
  { id: 'paris', name: '巴黎', timeZone: 'Europe/Paris' },
  { id: 'newyork', name: '纽约', timeZone: 'America/New_York' },
  { id: 'chicago', name: '芝加哥', timeZone: 'America/Chicago' },
  { id: 'la', name: '洛杉矶', timeZone: 'America/Los_Angeles' },
  { id: 'sydney', name: '悉尼', timeZone: 'Australia/Sydney' },
]

export const EXTRA_CITIES: CityClock[] = [
  { id: 'hongkong', name: '香港', timeZone: 'Asia/Hong_Kong' },
  { id: 'singapore', name: '新加坡', timeZone: 'Asia/Singapore' },
  { id: 'dubai', name: '迪拜', timeZone: 'Asia/Dubai' },
  { id: 'berlin', name: '柏林', timeZone: 'Europe/Berlin' },
  { id: 'moscow', name: '莫斯科', timeZone: 'Europe/Moscow' },
  { id: 'saopaulo', name: '圣保罗', timeZone: 'America/Sao_Paulo' },
  { id: 'auckland', name: '奥克兰', timeZone: 'Pacific/Auckland' },
  { id: 'utc', name: 'UTC', timeZone: 'UTC' },
]

export const ALL_CITIES = [...DEFAULT_CITIES, ...EXTRA_CITIES]

/** 计算某个时区相对本地时区的小时差 */
export function offsetHours(timeZone: string, date = new Date()): number {
  const local = new Date(date.toLocaleString('en-US', { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }))
  const remote = new Date(date.toLocaleString('en-US', { timeZone }))
  return Math.round((remote.getTime() - local.getTime()) / 3600000)
}

export function formatCityTime(timeZone: string, hour12: boolean, date = new Date()): string {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    hour12,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
  }).format(date)
}

export function formatOffset(hours: number): string {
  if (hours === 0) return '与本地相同'
  return hours > 0 ? `比本地快 ${hours} 小时` : `比本地慢 ${Math.abs(hours)} 小时`
}
