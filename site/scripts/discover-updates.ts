import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSources, getIndustry } from '../src/lib/content';
import { loadResourceCatalog } from '../src/lib/resource-catalog';
import { auditResource } from '../src/lib/resource-audit';
import { collectCandidates, parseUpdateFeed, renderDiscoveryMarkdown, summarizeDiscovery, validateFeedConfigs, type FeedResult } from '../src/lib/update-discovery';
import { readOfficialFeed } from '../src/lib/feed-transport';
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
const markdown = renderDiscoveryMarkdown(report);
const outDir = resolve(options.outDir);
await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}/report.json`, `${JSON.stringify({ ...report, summary }, null, 2)}\n`);
await writeFile(`${outDir}/report.md`, markdown);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(JSON.stringify({ ...summary, mode: report.mode, reports: outDir }));
if (!options.offline && !summary.fetched) {
  console.error('No selected feed was read successfully. Reports saved; review source failures before relying on this run.');
  process.exitCode = 2;
}
