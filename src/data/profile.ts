export const profile = {
  displayName: "张宇",
  role: "AI 测试开发 / 大模型应用开发",
  intro:
    "测试开发出身，兼具 Agent / RAG 全栈实践。用自动化与评测体系守住质量边界，也把模型能力落到真实业务。",
  github: "https://github.com/z3yc",
  highlights: [
    { value: "70+", label: "轮版本迭代" },
    { value: "900+", label: "并发压测" },
    { value: "5,200+", label: "用户覆盖" },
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
    },
    {
      period: "2025.01 — 2025.03",
      company: "亚信科技",
      title: "Web 项目交付（开发 / 测试）",
      summary:
        "参与 Web 需求分析与交付，覆盖功能验证、需求修改和编码逻辑优化。",
      highlights: [],
    },
    {
      period: "2024.06 — 2024.09",
      company: "泛微网络",
      title: "实施工程师（实习）",
      summary: "参与企业客户需求调研与项目沟通，实习考核优秀。",
      highlights: [],
    },
  ],
  education: {
    school: "内蒙古科技大学",
    degree: "本科",
    major: "计算机科学与技术（人工智能方向）",
    period: "2021 — 2025",
  },
  skills: [
    "Python / pytest",
    "Java / Spring AI",
    "FastAPI / LangGraph",
    "RAG / RAGAS",
    "Qdrant / PostgreSQL",
    "React / TypeScript",
    "Playwright",
    "JMeter / Jenkins",
    "GitHub Actions",
  ],
} as const;
