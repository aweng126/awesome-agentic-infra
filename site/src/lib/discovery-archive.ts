import { canonicalUpdateUrl, type Candidate } from './update-discovery';
import { candidateFingerprint, classifyCandidate, type Decision } from './editorial-review';

export interface ArchivedCandidate extends Candidate {
  firstSeenAt: string;
  changedAt: string;
  fingerprint: string;
  publishedFingerprint?: string;
}

export function mergeDiscoveryArchive(
  previous: ArchivedCandidate[], batch: Candidate[], collectedAt: string,
  publications: Map<string, string>,
): ArchivedCandidate[] {
  const byUrl = new Map(previous.map(row => [row.url, row]));
  for (const item of batch) {
    const old = byUrl.get(item.url);
    const fingerprint = candidateFingerprint(item);
    byUrl.set(item.url, {
      ...item,
      sources: [...new Set([...(old?.sources ?? []), ...item.sources])].sort(),
      resourceHints: [...new Set([...(old?.resourceHints ?? []), ...item.resourceHints])].sort(),
      firstSeenAt: old?.firstSeenAt ?? collectedAt,
      changedAt: old?.fingerprint === fingerprint ? old.changedAt : collectedAt,
      fingerprint,
      publishedFingerprint: publications.has(item.url) ? old?.publishedFingerprint ?? old?.fingerprint ?? fingerprint : undefined,
    });
  }
  return [...byUrl.values()].map(item => {
    const publishedEdition = publications.get(item.url);
    return { ...item, publishedEdition, publishedFingerprint: publishedEdition
      ? item.publishedFingerprint ?? item.fingerprint : undefined };
  }).sort((a, b) => a.url.localeCompare(b.url, 'en'));
}

export function indexPublications(items: {source: string; editionDate: string}[]) {
  const result = new Map<string, string>();
  for (const item of items) {
    const url = canonicalUpdateUrl(item.source);
    if (url) result.set(url, item.editionDate);
  }
  return result;
}

export function pendingDiscoveries(archive: ArchivedCandidate[], publications: Map<string,string>, decisions: Map<string,Decision>) {
  return archive.flatMap(row => {
    const item = { ...row, publishedEdition: publications.get(row.url) };
    if (item.publishedEdition && (!row.publishedFingerprint || row.publishedFingerprint === row.fingerprint)) return [];
    const prior = item.publishedEdition ? row.publishedFingerprint ?? row.fingerprint : row.fingerprint;
    const review = classifyCandidate({ ...item, publishedEdition: undefined }, { [row.url]: prior }, decisions);
    if (review.status === '已略过') return [];
    return [{ ...item, ...review }];
  }).sort((a, b) => b.changedAt.localeCompare(a.changedAt) || (b.date ?? '').localeCompare(a.date ?? ''));
}
