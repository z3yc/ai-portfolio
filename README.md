# 张宇 · AI 工程作品集

基于 Astro + TypeScript 的静态个人网站。以 Lando Norris 官网的沉浸式构图、浅色开场、橄榄绿叙事、双入口和黑色作品展廊为视觉参考，使用张宇现有的项目、工作经历和联系方式。

按最新反馈移除全站头盔造型，首屏以大号姓名和简洁线条呈现个人身份，作品卡片默认展示真实项目截图。英文采用本地托管的 Mona Sans 可变字体，许可见 public/fonts/OFL.txt。

## 页面与内容

首页为连续长页。桌面鼠标滚轮使用 Lenis 统一平滑滚动，首屏缩放、正文入场和横向叙事按同一滚动位置更新。手机与触屏保持原生滚动；没有全局滚轮翻页。

| 锚点        | 内容                                       |
| ----------- | ------------------------------------------ |
| #intro      | 姓名排版、个人定位、下滑入口               |
| #about      | 职业定位与项目叙事                         |
| #work       | DKD 与 Copilot-Lite 双作品展廊             |
| #evidence   | 质量门禁、RAG 评测、Agent 边界、部署与回滚 |
| #experience | 真实工作经历与教育                         |
| #notes      | 三篇项目技术笔记及原始仓库入口             |
| #toolkit    | 应用开发与测试验证能力地图                 |
| #contact    | 邮箱、GitHub 和两份简历                    |

固定导航提供菜单；作品截图可在原生对话框中放大。交互按渐进增强实现，正文和项目链接不依赖 JavaScript。系统开启“减少动态效果”时取消循环动画、视差和横向固定。

菜单与页脚的邮箱字段悬停时提示“双击复制”，双击可复制完整邮箱；键盘聚焦后按回车或空格也可复制。只有剪贴板写入成功后才提示“已复制”，浏览器拒绝或不支持时提示手动复制。大号 TALK 入口仍可发邮件。

事实来源保持在 src/data/profile.ts 和 src/data/projects.ts。其中80%是覆盖率门槛、2是编排路径数量、1是 DKD 业务写入者数量；这些数字不代表模型准确率或商业指标。

## 本地运行

需要 Node.js >=22.23.4。本机原系统 Node 为22.22.2，低于 Astro 要求；请使用较新版本。

    npm ci
    npm run dev -- --background

按照根目录 AGENTS.md 使用 Astro 后台模式管理服务：

    npm run astro -- dev status
    npm run astro -- dev logs
    npm run astro -- dev stop

打开启动命令返回的本地地址，通常为 http://localhost:4321/。

    npm run build
    npm test
    npm run preview

构建产物位于 dist/，可由静态文件服务器托管。网站不需要数据库、模型 API 或常驻应用后端。

Cloudflare Pages 应使用 `npm run build` 和发布目录 `dist/`。构建会自动生成安全响应头，并按最终 HTML 计算内联资源的授权哈希；生成失败会阻止发布。公开简历仅包含邮箱联系方式。安全配置、私有备份及历史版本的维护方式见 [SECURITY.md](SECURITY.md)。

npm test 使用 Node 内置测试工具检查滚动进度、空闲恢复、导航与菜单/图片对话框的联动；其中浏览器布局与 Lenis 加载边界使用受控替身，不能代替真实设备的视觉验收。

## 质量检查与浏览器测试

提交前运行统一检查；它会依次检查格式、Astro/TypeScript 类型、单元测试、生产构建与安全响应头：

    npm run verify

源码、组件和样式采用 Prettier 统一格式。修改后运行 npm run format；只检查格式可运行 npm run format:check。GitHub Actions 对 push 和 pull request 使用 Node 24 执行相同检查，再运行浏览器测试。

首次运行浏览器测试需安装 Chromium，然后按后台模式启动开发服务器：

    npx playwright install chromium
    npm run dev -- --host 127.0.0.1 --port 4321 --background
    npm run test:e2e
    npm run astro -- dev stop

测试覆盖 1440×900、1280×800、768×1024 和 390×844 四种视口，检查页面宽度、图片与简历资源、键盘菜单与焦点恢复、作品导航、截图灯箱、修饰键打开原图、滚动空闲恢复、减少动态效果和禁用 JavaScript 的内容访问。报告位于 playwright-report/，截图和失败轨迹位于 test-results/，均不进入版本控制。平板和手机项目启用触屏模拟，手机项目同时启用移动设备模拟；它们仍不能替代真机测试。

如复用已运行的 localhost 服务，可设置 PLAYWRIGHT_BASE_URL=http://localhost:4321；如使用本机已安装的 Chrome，可设置 PLAYWRIGHT_CHANNEL=chrome。默认使用 127.0.0.1:4321 和 Playwright Chromium。测试脚本不会启动或停止服务器，服务生命周期由运行者及 CI 管理。

添加项目时在 src/data/projects.ts 定义稳定 id、展示名称与标签，再加入 projects 数组。画廊链接、详情标题和状态总数均读取数据；重排不会改变既有详情锚点，FeaturePortals 通过具名项目引用定位入口。

## 文件组织

- src/pages/index.astro：页面组合。
- src/components/：导航、首屏、叙事、作品、经历和页脚。
- src/scripts/：导航、滚动与图片对话框交互。
- src/styles/global.css：设计令牌、排版、适配和减少动态效果。
- public/shots/：两张真实项目截图。
- public/resume/：AI 测试开发与大模型应用开发两份 PDF。
- public/fonts/：本地开源字体和许可。
- docs/superpowers/：设计稿与实施计划。

## 验证边界

源码和公开参考样式的结构比对可确认章节组织、颜色与布局意图；构建检查和静态链接检查不能证明视觉效果完全一致。

单元测试执行实际交互源码，布局和依赖边界使用受控替身；新增项目回归测试同时验证第三个作品、重排、空画廊和实际 Astro 模板输出。浏览器测试在真实 Chromium 引擎中验证上述四种视口下的行为并保存截图。

自动化检查不包含与参考站的像素级比对、性能帧率基准及真实手机触控手感。这些项目仍需单独验收。

## 本地分支备份

保留 main 和 codex/landonorris-portfolio。旧分支清理前的可恢复备份位于本地忽略目录 .local-backups/2026-12-03-branch-cleanup/，包含 Git bundle、二进制补丁、原文件、索引状态、校验值及试恢复记录。详见该目录的 RECOVERY.md。

旧工作区有五处未提交修改，保留原目录和共享依赖链接。上述备份仅用于本地恢复，不得加入公开仓库或网站发布目录。
