import { appendFile, mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSources, getIndustry } from '../src/lib/content';
import { loadResourceCatalog } from '../src/lib/resource-catalog';
import { auditResource } from '../src/lib/resource-audit';
import { collectCandidates, parseUpdateFeed, renderDiscoveryMarkdown, summarizeDiscovery, validateFeedConfigs, type FeedResult } from '../src/lib/update-discovery';
import { readOfficialFeed } from '../src/lib/feed-transport';
import { randomUUID } from 'node:crypto';
import { classifyCandidate, indexDecisions, type Decision } from '../src/lib/editorial-review';
import { escapeText } from '../src/lib/update-discovery';
import { indexPublications, mergeDiscoveryArchive, type ArchivedCandidate } from '../src/lib/discovery-archive';
import config from '../update-feeds.json';

const options = { offline: false, days: 14, outDir: 'reports/update-discovery' };
const selected = new Set<string>();
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index++) {
  const flag = args[index];
  if (flag === '--offline') { options.offline = true; continue; }
  if (flag === '--help') {
    console.log('updates:discover [--offline] [--days 1..90] [--source ID (repeatable)] [--out-dir PATH]');
    process.exit(0);
  }
  const value = args[++index];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
  if (flag === '--source') selected.add(value);
  else if (flag === '--out-dir') options.outDir = value;
  else if (flag === '--days') {
    options.days = Number(value);
    if (!Number.isInteger(options.days) || options.days < 1 || options.days > 90) throw new Error('days must be 1..90');
  } else throw new Error(`Unknown option: ${flag}`);
}
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const [directory, catalog, industry] = await Promise.all([getSources(), loadResourceCatalog(repositoryRoot), getIndustry()]);
const feeds = validateFeedConfigs(config, directory.groups.flatMap(group => group.entries), catalog.map(item => item.slug));
for (const id of selected) if (!feeds.some(feed => feed.id === id)) throw new Error(`Unknown configured feed: ${id}`);
const resources = await Promise.all(catalog.map(async item => auditResource(await readFile(`${repositoryRoot}/${item.sourcePath}`, 'utf8'), item.slug)));

// Sequential, bounded GETs to the configured feeds only. A failed source remains visible in the report.
const results: FeedResult[] = [];
for (const source of feeds) {
  if (options.offline || selected.size && !selected.has(source.id)) {
    results.push({ source, state: 'not-requested', entries: [], invalid: 0, reason: options.offline ? '离线配置校验' : '未纳入本次源范围' });
    continue;
  }
  try {
    const xml = await readOfficialFeed(source);
    results.push({ source, state: 'ok', ...parseUpdateFeed(xml, source) });
  } catch (error) {
    results.push({ source, state: 'needs-review', entries: [], invalid: 0, reason: error instanceof Error ? error.message : String(error) });
  }
}
const generatedAt = new Date().toISOString();
const published = industry.editions.flatMap(edition => edition.items.map(item => ({ source: item.source, editionDate: edition.date })));
const report = collectCandidates(results, resources, generatedAt, options.days, options.offline ? 'offline' : 'online', published);
const summary = summarizeDiscovery(report);
const outDir = resolve(options.outDir);
await mkdir(outDir, { recursive: true });
const snapshotPath = resolve(outDir, 'seen.json');
const archivePath = resolve(outDir, 'candidates.json');
async function readPrevious<T>(path: string, fallback: T): Promise<T> {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return fallback;
  }
}
const archive = await readPrevious<ArchivedCandidate[]>(archivePath, []);
const seen = await readPrevious<Record<string, string>>(snapshotPath, {});
for (const row of archive) seen[row.url] = row.fingerprint;
const decisions = indexDecisions(JSON.parse(await readFile(new URL('../editorial-decisions.json', import.meta.url), 'utf8')) as Decision[]);
const queue = report.candidates.map(candidate => ({...candidate, ...classifyCandidate(candidate, seen, decisions)}));
const firstSeen = queue.filter(row => row.status === '新增').length;
const revisions = queue.filter(row => row.status === '元数据有变化，待复核').length;
const lines = ['## 编辑复核队列', '', `需首次审阅 ${firstSeen} 条，已见链接元数据变化 ${revisions} 条。`, ''];
for (const status of ['元数据有变化，待复核', '新增', '待跟进', '待审阅', '已收录', '已略过']) {
  const rows = queue.filter(row => row.status === status);
  if (!rows.length) continue;
  lines.push(`### ${status}（${rows.length}）`, '');
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.group + ' · ' + row.channel;
    const members = groups.get(key) ?? [];
    members.push(row);
    groups.set(key, members);
  }
  for (const [group, members] of groups) {
    lines.push(`**${escapeText(group)}**`, '');
    for (const row of members) {
      const date = row.date ? row.date.slice(0,10) + (row.dateKind === 'published' ? ' 发布' : ' 更新') : '日期未提供';
      const context = [date, row.updatedAt && '订阅更新 ' + row.updatedAt.slice(0,10),
        row.referencedBy.length && '已有引用 ' + row.referencedBy.join('、'),
        row.publishedEdition && '收录于 ' + row.publishedEdition, row.reason && '审阅记录 ' + escapeText(row.reason)].filter(Boolean);
      lines.push(`- [${escapeText(row.title)}](<${row.url}>) · ${context.join(' · ')}`);
    }
    lines.push('');
  }
}
const markdown = renderDiscoveryMarkdown(report, lines.join('\n'));
await writeFile(`${outDir}/report.json`, `${JSON.stringify({ ...report, candidates: queue, summary }, null, 2)}\n`);
await writeFile(`${outDir}/report.md`, markdown);
if (summary.fetched) {
  const merged = mergeDiscoveryArchive(archive, report.candidates, generatedAt, indexPublications(published));
  const archiveTemp = archivePath + '.' + randomUUID();
  await writeFile(archiveTemp, JSON.stringify(merged, null, 2) + '\n');
  await rename(archiveTemp, archivePath);
  for (const row of queue) seen[row.url] = row.fingerprint;
  const temp = snapshotPath + '.' + randomUUID();
  await writeFile(temp, JSON.stringify(seen));
  await rename(temp, snapshotPath);
}
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(JSON.stringify({ ...summary, firstSeen, revisions, mode: report.mode, reports: outDir }));
if (!options.offline && !summary.fetched) {
  console.error('No selected feed was read successfully. Reports saved; review source failures before relying on this run.');
  process.exitCode = 2;
}
