# AI 质量工程作品集

基于 **Astro + TypeScript** 的轻量级个人作品集，面向 AI 测试与大模型应用开发岗位。页面为静态生成，不需要数据库、模型 API 或运行时服务，适合 2 核 / 2 GB 内存、3 Mbps 带宽的 Linux 服务器。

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

## 编辑个人资料与作品

- `src/data/profile.ts`：姓名、求职方向、简历成果、工作经历、教育背景和技术栈。
- `src/data/projects.ts`：公开项目、GitHub 链接和 Copilot-Lite 在线体验链接。
- `src/pages/index.astro`：单屏场景结构、导航与切换交互。
- `src/styles/global.css`：完整响应式视觉样式。

主页内容依据两份简历和公开仓库整理，展示 DKD、Copilot-Lite、个人站点 RAG 原型及两个 make.fun 挑战仓库，以及工作经历与教育背景。未确认的个人贡献范围不作独立原创表述。页面不展示手机号或邮箱。

页面固定在一个视口中，以轻柔转场切换个人定位、项目作品、更多仓库、经历教育和技术栈。可使用导航、鼠标滚轮、底部箭头或进度点切换；键盘支持左右方向键、Home 和 End，触屏支持左右滑动。页面不请求在线模型、不上传内容，并支持系统的减少动态效果设置。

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

    location ~* \.(css|js|svg|ico|woff2)$ {
        expires 7d;
        add_header Cache-Control "public, max-age=604800, immutable";
    }
}
```

域名、HTTPS 证书和服务器凭据尚未提供，因此本仓库只包含可运行站点与通用部署步骤，没有连接或改动真实服务器。

## 版本管理

提交遵循常规 Git 提交；首次版本标记为 `v0.1.0`。后续可以按 `fix:`、`feat:` 等前缀记录变更。
