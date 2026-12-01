export const profile = {
  displayName: "张宇",
  role: "AI 测试开发 / 大模型应用开发",
  intro:
    "测试开发出身，兼具 Agent / RAG 全栈实践。用自动化与评测体系守住质量边界，也把模型能力落到真实业务。",
  github: "https://github.com/z3yc",
  email: "2434519173@qq.com",
  emailHref: "mailto:2434519173@qq.com",
  resume: {
    primary: "/resume/resume-ai-testing.pdf",
    primaryLabel: "下载简历 PDF",
    secondary: "/resume/resume-llm-app.pdf",
    secondaryLabel: "大模型应用方向简历",
  },
  // 每个指标都对应一个可点开核验的 GitHub 地址，页面不做无出处声明。
  highlights: [
    {
      value: "349",
      label: "Copilot-Lite 提交",
      href: "https://github.com/z3yc/copilot-lite/commits/main",
      verify: "查看提交记录",
    },
    {
      value: "370",
      label: "后端用例",
      href: "https://github.com/z3yc/copilot-lite/tree/main/backend/tests",
      verify: "查看测试目录",
    },
    {
      value: "80%",
      label: "覆盖率门槛",
      href: "https://github.com/z3yc/copilot-lite/blob/main/backend/pyproject.toml",
      verify: "查看 CI 配置",
    },
  ],
  experience: [
    {
      period: "2025.07 — 至今",
      company: "智农天地有限公司",
      title: "测试工程师",
      summary:
        "负责政务与企业级数据管理系统全流程质量保障，参与需求评审、用例设计、自动化回归和上线验收。",
      highlights: [
        "累计参与 70 轮版本迭代，保障 5 个项目按期交付。",
        "Python + Requests 接口自动化结合 Jenkins，将回归耗时由 5 小时缩短至 3 小时。",
        "使用 JMeter 设计 900+ 并发场景，推动核心接口优化。",
      ],
      points: [
        { value: "70", label: "轮版本迭代" },
        { value: "5h → 3h", label: "回归耗时" },
        { value: "900+", label: "并发压测" },
      ],
    },
    {
      period: "2025.01 — 2025.03",
      company: "亚信科技（中国）有限公司",
      title: "Web 项目交付（开发 / 测试）",
      summary:
        "参与 Web 需求分析与交付，覆盖功能验证、需求修改和编码逻辑优化。",
      highlights: [],
      points: [],
    },
    {
      period: "2024.06 — 2024.09",
      company: "上海泛微网络科技股份有限公司",
      title: "实施工程师（实习）",
      summary: "参与企业客户需求调研与项目沟通，实习考核优秀。",
      highlights: [],
      points: [],
    },
  ],
  education: {
    school: "内蒙古科技大学",
    degree: "本科",
    major: "计算机科学与技术（人工智能方向）",
    period: "2021 — 2025",
  },
} as const;

// 技术栈逐项标注用到它的项目，避免笼统罗列。
export const toolkit = [
  {
    title: "应用开发",
    code: "BUILD",
    items: [
      { name: "Python / FastAPI", for: ["DKD", "Copilot-Lite"] },
      { name: "Java / Spring Boot", for: ["DKD"] },
      { name: "TypeScript / React", for: ["Copilot-Lite"] },
      { name: "LangGraph / ReAct", for: ["DKD", "Copilot-Lite"] },
    ],
  },
  {
    title: "AI 与数据",
    code: "RETRIEVE",
    items: [
      { name: "RAG / RAGAS 评测", for: ["Copilot-Lite"] },
      { name: "Qdrant / BM25 / Rerank", for: ["Copilot-Lite"] },
      { name: "MySQL / PostgreSQL", for: ["DKD", "Copilot-Lite"] },
      { name: "Redis / SSE", for: ["DKD"] },
    ],
  },
  {
    title: "质量与交付",
    code: "VERIFY",
    items: [
      { name: "pytest / Playwright", for: ["DKD", "Copilot-Lite"] },
      { name: "JMeter 压测", for: ["DKD"] },
      { name: "GitHub Actions / Jenkins", for: ["DKD", "Copilot-Lite"] },
      { name: "覆盖率门禁", for: ["DKD", "Copilot-Lite"] },
    ],
  },
] as const;
