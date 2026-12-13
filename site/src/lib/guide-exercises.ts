export const exercises = [
  {
    slug: 'durable-execution',
    title: '模拟工单回执丢失',
    description: '切换恢复策略，观察工单是否重复创建。',
    keywords: '任务恢复 回执 幂等 重试 重复交付',
  },
  {
    slug: 'inference-serving',
    title: '将一次任务缩短到 5 秒',
    description: '调节检索和生成耗时，找出最慢的一步。',
    keywords: '延迟 推理耗时 TTFT 端到端',
  },
  {
    slug: 'observability-evaluation-landscape',
    title: '四次里成功三次，够可靠吗？',
    description: '改变试验结果，对照至少一次和每次都成功。',
    keywords: 'τ-bench tau-bench pass^k pass@k 可靠性 重复运行 一致性 组合',
  },
] as const;

export function guideLevel(slug: string) {
  if (['agentic-infra-overview', 'agentic-infra-reference-architecture'].includes(slug)) return '入门';
  if (['inference-serving', 'durable-execution', 'managed-agent-runtime-landscape'].includes(slug)) return '进阶';
  return '实践';
}
