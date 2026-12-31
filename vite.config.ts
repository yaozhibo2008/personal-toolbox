import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 项目站点会挂在 /personal-toolbox/ 路径下，
// 所以必须设置 base，否则打包后的 JS/CSS 会 404。
export default defineConfig({
  base: '/personal-toolbox/',
  plugins: [react()],
})
