export type PortfolioProject = {
  number: string;
  kind: "GitHub 项目";
  category: string;
  title: string;
  summary: string;
  tags: string[];
  href: string;
  demoUrl?: string;
  icon: "terminal" | "layers";
};

export const projects: PortfolioProject[] = [
  {
    number: "01",
    kind: "GitHub 项目",
    category: "DKD / AGENT INTEGRATION",
    title: "帝可得智能售货机运营平台",
    summary:
      "主导 Agent 旁路接入与全栈改造。FastAPI / LangGraph 服务以只读账号读取业务数据，写操作回调 Java REST，复用原有事务与校验，并保留一键降级路径。",
    tags: ["FastAPI", "LangGraph", "Agent 安全", "SSE"],
    href: "https://github.com/z3yc/DKD",
    icon: "terminal",
  },
  {
    number: "02",
    kind: "GitHub 项目",
    category: "COPILOT-LITE / PERSONAL AI ASSISTANT",
    title: "Copilot-Lite 个人 AI 助理",
    summary:
      "独立开发 CLI + Web 双入口助手：手写 ReAct / Function Calling，并可切换 LangGraph Supervisor；结合 BM25、Qdrant 向量检索与 Rerank，提供引用溯源、双层记忆和工具确认。",
    tags: ["RAG", "ReAct", "Qdrant", "React + TypeScript"],
    href: "https://github.com/z3yc/copilot-lite",
    demoUrl: "https://copilot-lite-z3yc.vercel.app",
    icon: "layers",
  },
];

export const moreProjects = [
  {
    number: "03",
    category: "RAG / PERSONAL SITE",
    title: "个人站点 · RAG 智能介绍官",
    summary: "个人博客与站内问答原型，结合 LangGraph、pgvector 和本地嵌入模型；实现检索、低相似度拒答与 SSE 来源返回。",
    tags: ["FastAPI", "LangGraph", "pgvector"],
    href: "https://github.com/z3yc/myslef",
    note: "仓库原型 · 贡献范围未核实",
  },
  {
    number: "04",
    category: "CLI / EVALUATION",
    title: "mend · AI 编辑处理 CLI",
    summary: "make.fun 挑战仓库，围绕 AI 生成的文件编辑提供 CLI 规格与评测框架；公开实现尚未覆盖所有目标格式。",
    tags: ["TypeScript", "Node.js", "CLI"],
    href: "https://github.com/z3yc/hidden-spec-cli-01",
    note: "挑战项目 · 含 kit 代码，尚未完成",
  },
  {
    number: "05",
    category: "PERFORMANCE / COMPATIBILITY",
    title: "静态站点生成性能挑战",
    summary: "make.fun 性能挑战仓库：围绕 Markdown 解析、模板渲染与输出兼容进行优化，目标是与参考实现逐字节一致。",
    tags: ["JavaScript", "Node.js", "性能优化"],
    href: "https://github.com/z3yc/site-generator-speed-01",
    note: "挑战项目 · 性能数据未独立复测",
  },
] as const;
