/** Deterministic fluid model for the 100-file example. Rates are files/minute. */
export interface Load {
  arrivals: number;
  slots: number;
  warmup: number;
  limit: number;
}

export const initialLoad: Load = { arrivals: 30, slots: 10, warmup: 0, limit: 60 };
export const initialBacklog = 100;
export const minutesShown = 10;

export function estimate({ arrivals, slots, warmup, limit }: Load) {
  // Each file occupies one slot for 12 seconds and uses the downstream service once.
  const potential = slots * (60 / 12);
  const throughput = Math.min(potential, limit);
  const spare = throughput - arrivals;
  const peakAtStart = initialBacklog + warmup * arrivals;
  const drainTime = spare > 0 ? warmup + peakAtStart / spare : null;
  const remaining = (minute: number) => minute < warmup
    ? initialBacklog + minute * arrivals
    : Math.max(0, peakAtStart - (minute - warmup) * spare);

  // Include the exact change of slope, even when the zero crossing is between minutes.
  const times = [0];
  if (warmup > 0 && warmup < minutesShown) times.push(warmup);
  if (drainTime !== null && drainTime < minutesShown) times.push(drainTime);
  times.push(minutesShown);
  const points = times.map(minute => ({ minute, files: minute === drainTime ? 0 : remaining(minute) }));
  return { potential, throughput, spare, peakAtStart, drainTime, remaining, points };
}
