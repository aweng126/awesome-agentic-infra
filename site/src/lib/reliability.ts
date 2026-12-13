/** Enumerate subsets of four observed trials. Order within a subset is irrelevant. */
export function trialGroups(outcomes: readonly boolean[], k: number) {
  if (outcomes.length !== 4 || !Number.isInteger(k) || k < 1 || k > 4) {
    throw new RangeError('Choose 1–4 of four observed trials.');
  }
  const groups: { label: string; hits: number }[] = [];
  for (let mask = 1; mask < 16; mask++) {
    let label = '';
    let hits = 0;
    outcomes.forEach((passed, index) => {
      if (mask & (1 << index)) {
        label += 'ABCD'[index];
        if (passed) hits++;
      }
    });
    if (label.length === k) groups.push({ label, hits });
  }
  groups.sort((a,b) => a.label.localeCompare(b.label));
  return {
    groups,
    all: groups.filter(group => group.hits === k).length,
    any: groups.filter(group => group.hits > 0).length,
  };
}
