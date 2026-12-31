import type { ToolMeta } from '../types'

/**
 * 全部工具清单。
 * 新增工具时，只要在这里加一条，并在 App.tsx 里挂上对应组件即可。
 */
export const TOOLS: ToolMeta[] = [
  {
    id: 'json',
    name: 'JSON 格式化',
    category: '开发调试',
    summary: '把乱糟糟的 JSON 整理整齐，或检查哪里写错了。',
    keywords: ['json', '格式化', '校验', '压缩', '美化'],
  },
  {
    id: 'timestamp',
    name: '时间戳转换',
    category: '开发调试',
    summary: '在 Unix 时间戳和人类能看懂的日期时间之间互相转换。',
    keywords: ['时间戳', 'unix', '日期', 'utc', '毫秒'],
  },
  {
    id: 'color',
    name: '颜色转换',
    category: '图像媒体',
    summary: '取色，并在 HEX、RGB、HSL 等写法之间互相转换。',
    keywords: ['颜色', 'hex', 'rgb', 'hsl', '取色', '对比度'],
  },
  {
    id: 'regex',
    name: '正则测试',
    category: '开发调试',
    summary: '写好正则后，立刻在文本里高亮所有匹配结果。',
    keywords: ['正则', 'regex', '匹配', '手机号', '邮箱'],
  },
  {
    id: 'markdown',
    name: 'Markdown 预览',
    category: '文本处理',
    summary: '左边写 Markdown，右边马上看到排版效果。',
    keywords: ['markdown', '预览', 'md', '文档'],
  },
  {
    id: 'text',
    name: '文本统计',
    category: '文本处理',
    summary: '统计字数，并按行去重、排序、去掉空行。',
    keywords: ['字数', '统计', '去重', '排序', '文本'],
  },
  {
    id: 'password',
    name: '密码生成',
    category: '安全实用',
    summary: '在浏览器里随机生成高强度密码，不会发到网上。',
    keywords: ['密码', '随机', '生成', '强度'],
  },
  {
    id: 'image',
    name: '图片压缩',
    category: '图像媒体',
    summary: '在本地压缩图片、改尺寸，并转换成 JPEG / PNG / WebP。',
    keywords: ['图片', '压缩', 'jpeg', 'webp', '缩放'],
  },
  {
    id: 'qrcode',
    name: '二维码生成',
    category: '图像媒体',
    summary: '把文字或网址变成本地生成的二维码图片。',
    keywords: ['二维码', 'qr', '扫码', '网址'],
  },
  {
    id: 'codec',
    name: '编解码',
    category: '开发调试',
    summary: '对网址和 Base64 做编码、解码，中文也不会乱码。',
    keywords: ['url', 'base64', '编码', '解码', 'encode'],
  },
]

export const CATEGORIES = ['全部', '文本处理', '开发调试', '图像媒体', '安全实用'] as const
