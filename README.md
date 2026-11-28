# JG Hub

基于 VitePress 构建的架构师备考知识库，当前包含「综合 / 案例 / 论文」三个栏目。

## 本地开发

```bash
npm ci
npm run dev
```

浏览器访问 `http://localhost:5173/`。

## 构建

```bash
npm run build
```

构建产物位于 `.vitepress/dist/`。

## 部署

推送到 `main` 分支后，GitHub Actions 会自动构建并部署到 GitHub Pages：
https://weinloop.github.io/JG/

站点使用 `VITEPRESS_BASE=/JG/` 适配项目站点路径，新增 Markdown 文档会自动进入对应栏目的侧边栏。
