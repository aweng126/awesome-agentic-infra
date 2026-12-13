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
] as const;

export function guideLevel(slug: string) {
  if (['agentic-infra-overview', 'agentic-infra-reference-architecture'].includes(slug)) return '入门';
  if (['inference-serving', 'durable-execution', 'managed-agent-runtime-landscape'].includes(slug)) return '进阶';
  return '实践';
}
