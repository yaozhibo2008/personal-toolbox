# 个人工具箱

一个纯前端的日常工具网站。所有输入和计算都在浏览器本地完成，**不会把数据上传到任何服务器**。

在线地址：[https://yaozhibo2008.github.io/personal-toolbox/](https://yaozhibo2008.github.io/personal-toolbox/)

## 功能清单

1. **JSON 格式化与校验**：美化（2/4 空格）、压缩、语法检查，并用中文提示大概出错位置。
2. **时间戳与日期互转**：实时显示当前时间戳，支持暂停；秒/毫秒自动识别；本地时间与 UTC 对照。
3. **颜色格式转换与取色**：HEX / RGB / RGBA / HSL 互转、实时预览，并给出文字对比度提示。
4. **正则表达式测试**：实时高亮匹配，列出索引和捕获组，内置手机号、邮箱、网址、中文示例。
5. **Markdown 实时预览**：安全渲染（防 XSS），可复制 HTML 或下载 `.md`。
6. **文本字数统计与去重排序**：统计字符、中文、英文词、行数、段落，并支持按行处理。
7. **密码生成器**：使用 `crypto.getRandomValues` 本地随机生成，可评估强度、批量生成。
8. **图片压缩与格式转换**：本地 Canvas 压缩、缩放，导出 JPEG / PNG / WebP。
9. **二维码生成**：本地 JS 库生成二维码，可调尺寸、容错级别和颜色。
10. **URL / Base64 编解码**：支持中文 UTF-8，可互换输入输出。

另外还支持：中文界面、手机优先布局、工具搜索与分类、浅色/深色模式（默认跟随系统，选择会保存到 `localStorage`）。

## 本地运行

需要先安装 [Node.js](https://nodejs.org/)（建议 20 或更高版本）。

```bash
npm install
npm run dev
```

浏览器打开终端里给出的地址即可。开发时如果资源路径带了 `/personal-toolbox/`，请按页面提示访问对应地址。

生产构建与本地预览：

```bash
npm run build
npm run preview
```

预览地址一般是 `http://localhost:4173/personal-toolbox/`。

类型检查：

```bash
npm run typecheck
```

## GitHub Pages 部署说明

本仓库已经配置好自动部署：

1. 推送到 `main` 分支，或在 GitHub Actions 页面手动运行 `部署 GitHub Pages` 工作流。
2. 工作流会执行 `npm ci` 和 `npm run build`，再通过官方 Pages Actions 发布 `dist` 目录。
3. 如果是第一次部署，请到仓库 **Settings → Pages**，把 Source 设为 **GitHub Actions**。

Vite 已设置 `base: '/personal-toolbox/'`，这样项目站点路径下的 JS/CSS 才能正确加载。

站点发布后访问：

[https://yaozhibo2008.github.io/personal-toolbox/](https://yaozhibo2008.github.io/personal-toolbox/)

## 隐私说明

- 不调用外部接口处理用户数据。
- 二维码、图片压缩、密码生成、Markdown 渲染都在本地完成。
- 主题偏好只保存在你自己浏览器的 `localStorage` 里。

## 给初学者的代码结构

- `src/App.tsx`：页面骨架、导航、搜索和主题切换
- `src/tools/`：每个工具一个组件
- `src/lib/`：格式转换、统计、随机密码等核心算法
- `src/index.css`：浅色/深色主题和手机优先布局
