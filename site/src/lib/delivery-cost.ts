export interface OperatingCosts {
  fixed: number;
  variable: number;
  migration: number;
  accepted: number;
}

// Synthetic examples share a workload and an acceptance rule. Costs cover
// every submitted task, even those which failed independent acceptance.
export const exampleCosts = [
  { name: '自建', key: 'self', fixed: 60, variable: 0.5, migration: 60, accepted: 90 },
  { name: '托管', key: 'hosted', fixed: 0, variable: 1, migration: 30, accepted: 75 },
] as const;

export function deliveryCost(tasks: number, months: number, costs: OperatingCosts) {
  const { fixed, variable, migration, accepted } = costs;
  if (!Number.isSafeInteger(tasks) || tasks < 1 || !Number.isSafeInteger(months) || months < 1
    || ![fixed, variable, migration, accepted].every(v => Number.isFinite(v) && v >= 0)
    || accepted > 100) return null;
  const usage = tasks * variable;
  const spread = migration / months;
  const total = fixed + usage + spread;
  const count = tasks * accepted / 100;
  const unit = count ? total / count : null;
  if (!Number.isFinite(total) || !Number.isFinite(count) || (unit !== null && !Number.isFinite(unit))) return null;
  return { usage, spread, total, count, unit };
}

export type DeliveryCost = NonNullable<ReturnType<typeof deliveryCost>>;

export function showAmount(value: number, unit = false) {
  if (value > 0 && value < 0.01) return '<0.01';
  return value.toLocaleString('zh-CN', { minimumFractionDigits: unit ? 2 : 0, maximumFractionDigits: 2 });
}

export function compareBills(self: DeliveryCost, hosted: DeliveryCost) {
  if (self.unit === null || hosted.unit === null) return '预计合格数为零时，无法比较单位成本。先核对失败原因和验收标准。';
  if (showAmount(self.unit, true) === showAmount(hosted.unit, true)) return '按当前显示精度，两种单位成本接近。再比较合格数、交付时限与迁移风险。';
  const cheaper = self.unit < hosted.unit ? '自建' : '托管';
  const higherBill = self.unit < hosted.unit ? self.total > hosted.total : hosted.total > self.total;
  if (higherBill) return cheaper + '的月总成本更高，但合格报告更多，摊到每份的成本反而更低。';
  return cheaper + '的每份合格成本更低。还要确认合格数量和交付时间能满足需求。';
}
