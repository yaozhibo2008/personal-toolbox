/** 工具的唯一编号，同时用作网址哈希，例如 #/json */
export type ToolId =
  | 'json'
  | 'timestamp'
  | 'color'
  | 'regex'
  | 'markdown'
  | 'text'
  | 'password'
  | 'image'
  | 'qrcode'
  | 'codec'
  | 'diff'
  | 'cron'
  | 'jwt'
  | 'hash'
  | 'uuid'
  | 'mdtable'
  | 'crop'
  | 'units'
  | 'radix'
  | 'morse'
  | 'lottery'
  | 'pomodoro'
  | 'todo'
  | 'ledger'
  | 'pwdcheck'
  | 'subnet'
  | 'worldclock'
  | 'countdown'
  | 'tts'
  | 'stt'
  | 'watermark'
  | 'gifframes'
  | 'audiocut'
  | 'csv2json'
  | 'json2csv'
  | 'regexviz'
  | 'shadow'
  | 'flexplay'
  | 'typing'
  | 'bmi'

/** 首页分类，方便按用途筛选工具 */
export type ToolCategory = '文本处理' | '开发调试' | '图像媒体' | '安全实用' | '换算计算' | '效率生活' | '时间日期'

/** 每个工具在导航和首页卡片上展示的信息 */
export interface ToolMeta {
  id: ToolId
  name: string
  category: ToolCategory
  /** 一句话大白话说明 */
  summary: string
  /** 搜索用的关键词 */
  keywords: string[]
}
