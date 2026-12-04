export type EvidenceProject = {
  /** 稳定的详情锚点，不随作品排序改变 */
  id: string;
  displayName: string;
  detailDisplayName: string;
  galleryCaption: string;
  applicationLabel: string;
  number: string;
  kind: string;
  category: string;
  title: string;
  problem: string;
  architecture: string[];
  tradeoff: string;
  repairLabel: string;
  repair: string;
  result: string;
  tags: string[];
  href: string;
  /** 仓库内的真实截图，按顺序展示 */
  shots: { src: string; alt: string; width: number; height: number }[];
  shotCaption: string;
};

const dkdRepo = 'https://github.com/z3yc/DKD';
const copilotRepo = 'https://github.com/z3yc/copilot-lite';

export const dkdProject: EvidenceProject = {
  id: 'project-dkd',
  displayName: 'DKD',
  detailDisplayName: 'DKD',
  galleryCaption: 'SYSTEM / INTEGRATION',
  applicationLabel: 'AGENT',
  number: '01',
  kind: '主项目',
  category: 'DKD / AGENT INTEGRATION',
  title: '帝可得智能售货机运营平台',
  problem: '业务主系统基于 Java 8 与 RuoYi，AI 能力需要进入真实流程，同时不能获得业务表写权限。',
  architecture: ['运营平台', 'Java / RuoYi', 'FastAPI / LangGraph', '只读查询 / Java 写回'],
  tradeoff:
    '让 Java 保持业务数据唯一写入者，复用既有事务、鉴权与校验；Agent 可通过 agent.enabled=false 快速降级。',
  repairLabel: '修复',
  repair:
    '复盘发现旧版 Redis 与 LangGraph checkpointer / Stream 的兼容问题，改用 SQLite checkpointer；分析查询增加时间窗口与熔断。',
  result:
    '落地智能补货、故障诊断与 SSE 助手场景；仓库提供接入方案、权限矩阵、网关冒烟脚本和踩坑复盘。',
  tags: ['FastAPI', 'LangGraph', 'SSE', 'Playwright'],
  href: dkdRepo,
  shots: [
    {
      src: '/shots/dkd-assistant-overview.png',
      alt: 'DKD 运营平台首页：左侧业务导航，右侧 DKD AI 助手对话面板',
      width: 1440,
      height: 900,
    },
  ],
  shotCaption: '真实运营平台界面截图；点击可放大查看',
};

export const copilotProject: EvidenceProject = {
  id: 'project-copilot',
  displayName: 'COPILOT-LITE',
  detailDisplayName: 'COPILOT—LITE',
  galleryCaption: 'KNOWLEDGE / RETRIEVAL',
  applicationLabel: 'RAG',
  number: '02',
  kind: '主项目',
  category: 'COPILOT-LITE / PERSONAL AI ASSISTANT',
  title: 'Copilot-Lite 个人 AI 助理',
  problem: '个人知识库问答要回答有依据、检索可检查、工具调用可控，单看聊天结果无法判断系统质量。',
  architecture: ['React / TypeScript', 'FastAPI', '混合检索 / Rerank', '引用与工具'],
  tradeoff:
    '保留手写 ReAct 与 LangGraph Supervisor 两条编排路径；工具白名单、参数校验与用户隔离限制执行范围。',
  repairLabel: '约束',
  repair: 'CI 同时检查后端 lint、SQL 结构漂移、测试与覆盖率门槛，并运行前端类型检查、构建和测试。',
  result:
    '仓库公开混合检索、RAGAS 评测依赖、引用链路与部署指南；部署方案包含 Docker Compose、Nginx 和健康检查失败回滚。',
  tags: ['RAG', 'ReAct', 'Qdrant', 'React + TypeScript'],
  href: copilotRepo,
  shots: [
    {
      src: '/shots/copilot-lite.png',
      alt: 'Copilot-Lite 对话界面：提问、检索结果与引用溯源',
      width: 1440,
      height: 900,
    },
  ],
  shotCaption: '个人 AI 助理界面截图；点击可放大查看',
};

export const projects: EvidenceProject[] = [dkdProject, copilotProject];

export type EvidenceCard = {
  number: string;
  category: string;
  title: string;
  summary: string;
  tags: string[];
  href: string;
  note: string;
};

export const evidenceCards: EvidenceCard[] = [
  {
    number: 'E1',
    category: 'QUALITY GATE',
    title: '质量门禁',
    summary:
      'Copilot-Lite CI 检查后端 lint、SQL 漂移、测试与覆盖率门槛，也会运行前端类型检查、构建和测试。',
    tags: ['pytest', 'SQL drift', 'typecheck'],
    href: `${copilotRepo}/blob/main/.github/workflows/ci.yml`,
    note: 'Copilot-Lite · CI workflow',
  },
  {
    number: 'E2',
    category: 'RAG EVALUATION',
    title: 'RAG 检索评测',
    summary: '混合检索与 rerank 组成可检查的检索链路；仓库包含 RAGAS 评测依赖与后端测试入口。',
    tags: ['BM25', 'Vector', 'Rerank'],
    href: `${copilotRepo}/blob/main/backend/pyproject.toml`,
    note: 'Copilot-Lite · 评测与测试',
  },
  {
    number: 'E3',
    category: 'AGENT BOUNDARY',
    title: 'Agent 安全边界',
    summary:
      'DKD 业务表只读、Java 保持唯一写入权；需写操作回调既有 REST 校验，并保留人工确认与快速降级。',
    tags: ['只读账号', 'Java 写入', '人工确认'],
    href: `${dkdRepo}/blob/main/README.md`,
    note: 'DKD · 接入约束',
  },
  {
    number: 'E4',
    category: 'DEPLOYMENT / CI',
    title: '部署与回滚',
    summary:
      'Copilot-Lite 部署指南采用 Docker Compose 与 Nginx，健康检查失败时执行自动回滚；云端上线状态不作推断。',
    tags: ['Docker Compose', 'Nginx', 'Health check'],
    href: `${copilotRepo}/blob/main/deploy/DEPLOY.md`,
    note: 'Copilot-Lite · 部署指南',
  },
];

export const notes = [
  {
    title: '混合检索的取舍',
    project: 'Copilot-Lite',
    summary:
      'BM25 保留关键词线索，向量检索补足语义相似度，再用 rerank 收窄候选；引用链路让答案能回看依据。',
    href: `${copilotRepo}/blob/main/README.md`,
    source: '查看架构说明',
  },
  {
    title: 'Agent 写操作限权',
    project: 'DKD',
    summary:
      '业务库只读、Java 负责写入，Agent 通过既有 REST 与人工确认进入写路径；开关可快速停用 Agent。',
    href: `${dkdRepo}/blob/main/README.md`,
    source: '查看安全边界',
  },
  {
    title: '从接口到真实页面验收',
    project: 'DKD',
    summary:
      '接口通过只是起点；把鉴权、请求返回与页面交互放到浏览器验收，并保留网关冒烟脚本作为补充证据。',
    href: `${dkdRepo}/blob/main/docs/scripts/g1-gateway-smoke.sh`,
    source: '查看网关冒烟脚本',
  },
] as const;
