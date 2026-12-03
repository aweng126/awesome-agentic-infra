/** Reader-facing roles describe what a component does, independently of delivery. */
export const roleLabels = {
  'agent-framework': 'Agent 开发框架',
  'agent-harness': 'Agent Harness（执行系统）',
  'agent-product': 'Agent 产品',
  'workflow-engine': '持久工作流引擎',
  'collaboration-platform': '组织协作平台',
  'sandbox-service': '沙箱环境与服务',
  'browser-service': '浏览器执行环境',
  'isolation-runtime': '执行与隔离底座',
  'memory-service': '记忆服务',
  'context-framework': '上下文与数据框架',
  'tool-integration': '工具集成',
  'tool-server': '工具服务',
  'inference-engine': '推理引擎',
  'inference-orchestration': '分布式推理服务编排',
  'model-gateway': '模型网关',
  'hosted-runtime': '托管运行平台',
  'workload-orchestration': '工作负载管理',
  'service-deployment': '服务部署',
  'autoscaling': '弹性伸缩',
  'observability-platform': '观测与评估平台',
  'telemetry-instrumentation': '观测数据采集',
  'policy-engine': '策略引擎',
  'agent-guardrails': 'Agent 护栏',
  'workload-identity': '工作负载身份',
} as const;

export const deliveryLabels = {
  library: '开发库 / SDK',
  'self-hosted': '自部署',
  managed: '托管服务',
  hybrid: '自部署与托管',
} as const;

export type ResourceRole = keyof typeof roleLabels;
export type ResourceDelivery = keyof typeof deliveryLabels;

/** Confirmed capabilities are deliberately distinct from roles and free-form search terms. */
export const capabilityLabels = {
  'trace-analysis': '执行追踪分析',
  'dataset-experiments': '数据集与对照实验',
  'evaluation-scoring': '任务结果评分',
  'dependency-instrumentation': '依赖调用插桩',
  'otel-export': 'OpenTelemetry 数据导出',
  'memory-extraction': '记忆提取',
  'scoped-memory': '记忆范围划分',
  'context-retrieval': '上下文检索',
  'temporal-graph': '时序上下文图',
  'versioned-memory': '记忆版本管理',
  'knowledge-indexing': '知识数据索引',
  'index-persistence': '索引持久化',
  'persistent-personal-memory': '个人 Agent 持久记忆',
  'workflow-definition': '工作流定义',
  'workflow-recovery': '工作流状态与恢复',
  'human-review': '人工介入与确认',
  'execution-events': '执行事件',
  'session-state': '会话与交互状态',
  'task-activity-view': '用户可见的任务进度',
  'instance-state': '实例状态持久化',
  'prefill-decode-separation': 'Prefill / Decode 分离',
  'kv-aware-routing': 'KV 缓存感知路由',
  'model-api-unification': '统一模型接口',
  'model-endpoint-routing': '模型端点路由',
  'model-usage-tracking': '模型用量与费用记录',
  'prefix-cache': '推理前缀缓存',
  'structured-output': '结构化输出约束',
  'policy-decision': '授权策略决策',
  'policy-verification': '策略验证与测试',
  'decision-audit': '策略决策审计',
  'interaction-guardrails': '交互内容检查',
  'tool-call-validation': '工具调用检查',
  'workload-attestation': '工作负载身份验证',
  'workload-identity-issuance': '工作负载身份证明签发',
  'execution-isolation': '执行环境隔离',
  'environment-lifecycle': '执行环境生命周期',
  'environment-template': '执行环境模板',
  'execution-state-preservation': '执行状态保存与恢复',
  'filesystem-persistence': '文件状态持久化',
  'resource-limits': '计算资源限制',
  'egress-policy': '出站访问控制',
  'browser-session-management': '浏览器会话管理',
  'browser-observability': '浏览器会话观测',
  'tool-discovery': '工具发现与目录',
  'account-connection': '授权账户连接',
  'tool-scope-control': '工具范围控制',
  'mcp-tool-interface': 'MCP 工具接入',
  'browser-state-inspection': '浏览器页面状态读取',
  'declarative-workload': '声明式工作负载管理',
  'event-driven-scaling': '事件驱动伸缩',
  'job-scaling': '批处理任务容量管理',
  'service-composition': '服务组合与部署',
  'replica-autoscaling': '服务副本自动伸缩',
  'managed-app-deployment': '自带代码的应用托管',
  'session-affinity': '会话亲和',
  'release-management': '应用版本与发布管理',
  'runtime-state-store': '应用状态存储',
  'runtime-identity': '运行时身份配置',
  'managed-harness': '平台提供 Harness',
  'workspace-governance': '工作空间资源治理',
  'budget-governance': '预算约束与费用治理',
  'execution-environment-choice': '执行环境归属选择',
  'self-hosted-service-option': '完整运行服务自托管选项',
} as const;

export type ResourceCapability = keyof typeof capabilityLabels;

/** Capability groups describe the nature of a capability, not a project's primary topic. */
export const capabilityGroups = [
  { label: '运行时与编排', ids: ['workflow-definition', 'workflow-recovery', 'human-review', 'execution-events', 'session-state', 'task-activity-view', 'instance-state', 'runtime-state-store'] },
  { label: '沙箱与执行环境', ids: ['execution-isolation', 'environment-lifecycle', 'environment-template', 'execution-state-preservation', 'filesystem-persistence', 'resource-limits', 'egress-policy', 'browser-session-management', 'browser-observability'] },
  { label: '记忆与上下文', ids: ['memory-extraction', 'scoped-memory', 'context-retrieval', 'temporal-graph', 'versioned-memory', 'knowledge-indexing', 'index-persistence', 'persistent-personal-memory'] },
  { label: '工具与协议', ids: ['tool-discovery', 'account-connection', 'tool-scope-control', 'mcp-tool-interface', 'browser-state-inspection'] },
  { label: '推理与模型服务', ids: ['prefill-decode-separation', 'kv-aware-routing', 'model-api-unification', 'model-endpoint-routing', 'model-usage-tracking', 'prefix-cache', 'structured-output'] },
  { label: '部署与调度', ids: ['declarative-workload', 'event-driven-scaling', 'job-scaling', 'service-composition', 'replica-autoscaling', 'managed-app-deployment', 'session-affinity', 'release-management', 'managed-harness', 'execution-environment-choice', 'self-hosted-service-option'] },
  { label: '安全与治理', ids: ['policy-decision', 'policy-verification', 'decision-audit', 'interaction-guardrails', 'tool-call-validation', 'workload-attestation', 'workload-identity-issuance', 'runtime-identity', 'workspace-governance', 'budget-governance'] },
  { label: '可观测性与评估', ids: ['trace-analysis', 'dataset-experiments', 'evaluation-scoring', 'dependency-instrumentation', 'otel-export'] },
] as const satisfies readonly { label: string; ids: readonly ResourceCapability[] }[];

export const resourceTypeLabels = {
  project: '项目与平台', paper: '论文', spec: '协议规范', article: '文章与文档',
} as const;

export function resourceIntroLabel(type: keyof typeof resourceTypeLabels): string {
  return { project: '项目介绍', paper: '论文导读', spec: '规范导读', article: '资料导读' }[type];
}
