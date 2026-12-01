export type EvidenceProject = {
  number: string;
  kind: string;
  category: string;
  title: string;
  problem: string;
  approach: string;
  result: string;
  tags: string[];
  href: string;
  /** 仓库内的真实截图，按顺序展示 */
  shots: { src: string; alt: string; width: number; height: number }[];
  shotCaption: string;
  /** 卡片主视觉无法用截图时的兜底样式 */
  fallback: "flow" | "assistant";
};

export const projects: EvidenceProject[] = [
  {
    number: "01",
    kind: "GitHub 项目",
    category: "DKD / AGENT INTEGRATION",
    title: "帝可得智能售货机运营平台",
    problem:
      "主系统是锁定 Java 8 的 RuoYi 单体，AI 能力无法直接嵌进主链路，业务数据也不允许交给模型随意读写。",
    approach:
      "Python / FastAPI + LangGraph 旁路接入：只读账号读业务数据，写操作回调 Java REST 复用原有事务与校验，并用 agent.enabled 保留一键降级。",
    result:
      "智能补货、故障诊断、SSE 助手三类场景落地；pytest 412 项、Java 81 项、真浏览器验收 106 项全部通过，识别并修复 40+ 缺陷。",
    tags: ["FastAPI", "LangGraph", "SSE", "Playwright"],
    href: "https://github.com/z3yc/DKD",
    shots: [
      {
        src: "/shots/dkd-assistant-overview.png",
        alt: "DKD 运营平台首页：左侧业务导航，右侧 DKD AI 助手对话面板",
        width: 1440,
        height: 900,
      },
    ],
    shotCaption: "DKD AI 助手嵌入运营平台首页（仓库 docs/evidence 实拍）",
    fallback: "flow",
  },
  {
    number: "02",
    kind: "GitHub 项目",
    category: "COPILOT-LITE / PERSONAL AI ASSISTANT",
    title: "Copilot-Lite 个人 AI 助理",
    problem:
      "个人知识库问答既要答案可溯源、工具调用可控，也要能评测检索质量，通用聊天产品给不出这些验证。",
    approach:
      "手写 ReAct + Function Calling 与 LangGraph Supervisor 双引擎，BM25 与 Qdrant 向量经 RRF 融合后再用 bge-reranker 精排，工具调用带人工确认。",
    result:
      "349 次提交，后端 370 个用例、覆盖率门槛 80%（CI fail-under=80），并用 RAGAS + 黄金集持续跟踪 Recall@K、MRR 与空结果率。",
    tags: ["RAG", "ReAct", "Qdrant", "React + TypeScript"],
    href: "https://github.com/z3yc/copilot-lite",
    shots: [
      {
        src: "/shots/copilot-lite.png",
        alt: "Copilot-Lite 对话界面：提问、检索结果与引用溯源",
        width: 1440,
        height: 900,
      },
    ],
    shotCaption: "Copilot-Lite 对话与引用溯源界面",
    fallback: "assistant",
  },
];

// 只保留可以点开仓库核对的仓库实践卡片
export const moreProjects = [
  {
    number: "03",
    category: "CLI / EVALUATION",
    title: "mend · AI 编辑处理 CLI",
    summary:
      "make.fun 挑战仓库：为 AI 生成的文件编辑定义 CLI 规格与评测框架，公开实现正在补齐目标格式。",
    tags: ["TypeScript", "Node.js", "CLI"],
    href: "https://github.com/z3yc/hidden-spec-cli-01",
    note: "make.fun 挑战",
  },
  {
    number: "04",
    category: "PERFORMANCE / COMPATIBILITY",
    title: "静态站点生成性能挑战",
    summary:
      "make.fun 性能挑战仓库：围绕 Markdown 解析、模板渲染与输出兼容做优化，目标是与参考实现逐字节一致。",
    tags: ["JavaScript", "Node.js", "性能优化"],
    href: "https://github.com/z3yc/site-generator-speed-01",
    note: "make.fun 挑战",
  },
] as const;
