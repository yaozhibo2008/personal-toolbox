import { useEffect, useState } from 'react'
import type { ToolId } from '../types'
import { TOOLS } from '../data/tools'

const IDS = new Set(TOOLS.map((tool) => tool.id))

function readHash(): ToolId | 'home' {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (IDS.has(raw as ToolId)) return raw as ToolId
  return 'home'
}

/**
 * 用网址哈希切换工具，例如 #/json。
 * GitHub Pages 是静态托管，刷新子路径容易 404，哈希路由更稳妥。
 */
export function useHashRoute() {
  const [route, setRoute] = useState<ToolId | 'home'>(() => readHash())

  useEffect(() => {
    const onHash = () => setRoute(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (next: ToolId | 'home') => {
    window.location.hash = next === 'home' ? '#/' : `#/${next}`
  }

  return { route, go }
}
