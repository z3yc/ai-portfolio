# AI 质量工程作品集

基于 **Astro + TypeScript** 的单页作品集，面向 AI 测试开发与大模型应用开发岗位。页面为静态生成，不需要数据库、模型 API 或运行时服务，适合 2 核 / 2 GB 内存、3 Mbps 带宽的 Linux 服务器。

## 页面结构与交互

整页固定在一个视口内，按"场景"切换，保留线上版本的整体过渡动画：滚轮、方向键、PageUp/PageDown、Home/End、触屏左右滑动、顶部导航与底部圆点都可以切换场景，切换时场景做位移淡入（`.48s` 位移 + `.38s` 淡入），进入后内容播放 `scene-arrive` 动效。

六个场景可用锚点直达（`#intro`、`#work`、`#evidence`、`#notes`、`#experience`、`#toolkit`），地址栏 hash 与场景保持同步，浏览器前进/后退可用：

| 锚点 | 内容 |
| --- | --- |
| `#intro` | 个人定位、邮箱与简历下载、3 个 GitHub 可核验指标 |
| `#work` | DKD、Copilot-Lite 两个主项目：截图 + 架构 / 取舍 / 踩坑修复 |
| `#evidence` | 工程证据墙：质量门禁、RAG 检索评测、Agent 安全边界、部署与 CI |
| `#notes` | 三篇从真实项目拆出的短笔记，分别链接到仓库说明或脚本 |
| `#experience` | 工作经历与教育背景 |
| `#toolkit` | 大模型应用 / AI 测试开发双轨能力地图与联系方式 |

首屏和末屏都直接展示 **邮箱地址** 与 **简历 PDF 下载**，不会尝试启动本机邮件客户端；首屏的三项信息分别链接到 Copilot-Lite 覆盖率配置、Agent 编排说明与 DKD 写入边界。

窄屏（≤ 820px）会自动退回普通文档流：场景全部展开、可正常滚动阅读，避免一屏塞不下的内容被裁切；系统开启"减少动态效果"时所有动画降级为无动画。导航与锚点支持键盘，跳过链接可直接跳到代表项目。

## 本地运行

需要 Node.js `>=22.23.4`。

```bash
npm install
npm run dev
```

打开终端显示的本地地址（默认 `http://localhost:4321`）。生产构建与本地预览：

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`，可直接由 Nginx、Caddy 或任何静态文件服务器托管。

> 当前机器若仍是 Node `22.22.x`，Astro 7 会直接拒绝启动；升级到 `22.23.4` 及以上即可。

## 编辑内容与素材

- `src/data/profile.ts`：姓名、联系方式、简历文件路径、可核验指标、工作经历、教育背景、技术栈分组（每项带 `for` 字段标注所属项目）。
- `src/data/projects.ts`：两个主项目（问题 / 架构 / 取舍 / 踩坑或风险约束 / 交付 / 截图 / 仓库链接）、工程证据卡片与三篇短笔记。
- `src/pages/index.astro`：页面结构与锚点导航、滚动高亮脚本。
- `src/styles/global.css`：完整响应式样式。

素材目录：

- `public/resume/`：简历 PDF（`resume-ai-testing.pdf` 为主按钮，`resume-llm-app.pdf` 为大模型应用方向）。
- `public/shots/`：DKD 与 Copilot-Lite 各一张真实项目截图；点击截图可放大查看，页面不嵌入不稳定的在线演示。

页面不请求在线模型、不上传内容，并支持系统的减少动态效果设置。

## 部署到轻量 Linux 服务器

推荐使用静态托管，避免在 2 GB 内存机器上常驻 Node 服务。先构建，再将 `dist/` 内容同步到服务器：

```bash
npm run build
rsync -avz --delete dist/ <user>@<server>:/var/www/ai-portfolio/
```

Nginx 站点配置示例（将 `example.com` 替换成自己的域名）：

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    root /var/www/ai-portfolio;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    location ~* \.(css|js|svg|ico|woff2|png|pdf)$ {
        expires 7d;
        add_header Cache-Control "public, max-age=604800, immutable";
    }
}
```

域名、HTTPS 证书和服务器凭据尚未提供，因此本仓库只包含可运行站点与通用部署步骤，没有连接或改动真实服务器。

## 版本管理

提交遵循常规 Git 提交；`v0.1.0` 为初始单屏版本，转化/证据改造与动画对齐在 `fix/portfolio-p0-p2` 分支上提交。
