/** Tenths of a second, matching the worked example in inference-serving.md. */
export const stages = [
  { label: '第一次模型调用', initial: 12 },
  { label: '文档检索', initial: 30 },
  { label: '第二次调用到首个 Token', initial: 8 },
  { label: '后续生成', initial: 20 },
];
export function timing(values: readonly number[]) {
  const total = values.reduce((a, b) => a + b, 0);
  const baseline = stages.reduce((sum, stage) => sum + stage.initial, 0);
  const slowest = Math.max(...values);
  return {
    total,
    saved: baseline - total,
    excess: Math.max(0, total - 50),
    bottlenecks: stages.filter((_, index) => values[index] === slowest).map(s => s.label),
  };
}
