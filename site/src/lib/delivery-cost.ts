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
  if (!Number.isFinite(total) || !Number.isFinite(count)) return null;
  return { usage, spread, total, count, unit: count ? total / count : null };
}
