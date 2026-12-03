import { createHash } from 'node:crypto';
import { canonicalUpdateUrl, type Candidate } from './update-discovery';

export interface Decision {
  url: string;
  fingerprint: string;
  status: 'follow' | 'skip';
  reason: string;
}

export function indexDecisions(rows: readonly Decision[]) {
  const decisions = new Map<string, Decision>();
  for (const row of rows) {
    const url = canonicalUpdateUrl(row.url);
    if (!url || url !== row.url || decisions.has(url) || !['skip','follow'].includes(row.status) ||
        !row.reason?.trim() || !/^[a-f0-9]{64}$/.test(row.fingerprint)) {
      throw new Error(`Invalid or duplicate editorial decision: ${row.url}`);
    }
    decisions.set(url, row);
  }
  return decisions;
}

export function candidateFingerprint(candidate: Candidate) {
  return createHash('sha256').update(JSON.stringify([
    candidate.title, candidate.date ?? '', candidate.updatedAt ?? '',
  ])).digest('hex');
}

export function classifyCandidate(candidate: Candidate, previous: Record<string,string>, decisions: Map<string,Decision>) {
  const fingerprint = candidateFingerprint(candidate);
  const decision = decisions.get(candidate.url);
  const prior = decision?.fingerprint ?? previous[candidate.url];
  const changed = !!prior && prior !== fingerprint;
  let status = '新增';
  if (changed) status = '元数据有变化，待复核';
  else if (candidate.publishedEdition) status = '已收录';
  else if (decision) status = decision.status === 'skip' ? '已略过' : '待跟进';
  else if (prior) status = '待审阅';
  let channel = '官方文章';
  if (new URL(candidate.url).pathname.includes('/releases/tag/')) {
    const preview = /(?:^|[\W_])(canary|nightly|preview|alpha|beta|rc)(?:[\W_]|\d|$)/i.test(candidate.title + ' ' + candidate.url);
    channel = preview ? '预发布版本' : '发布记录';
  }
  return { fingerprint, status, reason: decision?.reason ?? '', channel,
    group: (candidate.resourceHints.length ? candidate.resourceHints : candidate.sources).slice().sort().join('、') };
}
