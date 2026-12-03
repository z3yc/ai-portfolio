# 张宇 · AI 工程作品集

基于 Astro + TypeScript 的静态个人网站。以 Lando Norris 官网的沉浸式构图、浅色三维开场、橄榄绿叙事、双入口和黑色作品展廊为视觉参考，使用张宇现有的项目、工作经历和联系方式。

首屏为原创合成智能雕塑，采用本地 SVG 静态画面与交互式 Canvas 曲面绘制。英文采用本地托管的 Mona Sans 可变字体，许可见 public/fonts/OFL.txt。

## 页面与内容

首页为连续长页。桌面保留局部固定和横向叙事，手机采用自然纵向阅读；没有全局滚轮翻页。

| 锚点 | 内容 |
| --- | --- |
| #intro | 原创交互雕塑、个人标识、下滑入口 |
| #about | 职业定位与项目叙事 |
| #work | DKD 与 Copilot-Lite 双作品展廊 |
| #evidence | 质量门禁、RAG 评测、Agent 边界、部署与回滚 |
| #experience | 真实工作经历与教育 |
| #notes | 三篇项目技术笔记及原始仓库入口 |
| #toolkit | 应用开发与测试验证能力地图 |
| #contact | 邮箱、GitHub 和两份简历 |

固定导航提供菜单；作品截图可在原生对话框中放大。交互按渐进增强实现，正文和项目链接不依赖 JavaScript。系统开启“减少动态效果”时取消循环动画、视差和横向固定。

事实来源保持在 src/data/profile.ts 和 src/data/projects.ts。其中80%是覆盖率门槛、2是编排路径数量、1是 DKD 业务写入者数量；这些数字不代表模型准确率或商业指标。

## 本地运行

需要 Node.js >=22.23.4。本机原系统 Node 为22.22.2，低于 Astro 要求；请使用较新版本。

    npm install
    npm run dev -- --background

按照根目录 AGENTS.md 使用 Astro 后台模式管理服务：

    npm run astro -- dev status
    npm run astro -- dev logs
    npm run astro -- dev stop

打开启动命令返回的本地地址，通常为 http://localhost:4321/。

    npm run build
    npm run preview

构建产物位于 dist/，可由静态文件服务器托管。网站不需要数据库、模型 API 或常驻应用后端。

## 文件组织

- src/pages/index.astro：页面组合。
- src/components/：导航、首屏、叙事、作品、经历和页脚。
- src/scripts/：画布与页面交互。
- src/styles/global.css：设计令牌、排版、适配和减少动态效果。
- public/visuals/：原创矢量素材。
- public/shots/：两张真实项目截图。
- public/resume/：AI 测试开发与大模型应用开发两份 PDF。
- public/fonts/：本地开源字体和许可。
- docs/superpowers/：设计稿与实施计划。

## 验证边界

源码和公开参考样式的结构比对可确认章节组织、颜色与布局意图；构建检查和静态链接检查不能证明视觉效果完全一致。

2026-12-03 已通过生产构建、构建产物的8个章节锚点与42个链接检查、原始项目/经历内容核对、本地素材存在性检查。后台开发服务的首页、原创SVG、字体、两张项目截图及两份PDF均返回 HTTP200。静态SVG素材已单独转换并检查画面。

本次浏览器最初受到自动审批限制；用户授权后重试，Chrome 与内置预览均明确返回当前会话无法访问本地浏览器。因此尚未完成参考站与本地页面在1440×900、1280×800、768×1024、390×844 下的渲染对照，也未以真实浏览器确认键盘、触屏和动态效果。高保真视觉验收保持待完成状态。

## 本地分支备份

保留 main 和 codex/landonorris-portfolio。旧分支清理前的可恢复备份位于本地忽略目录 .local-backups/2026-12-03-branch-cleanup/，包含 Git bundle、二进制补丁、原文件、索引状态、校验值及试恢复记录。详见该目录的 RECOVERY.md。

旧工作区有五处未提交修改，保留原目录和共享依赖链接。任何远端分支、线上服务器或部署均未在本次工作中修改。
