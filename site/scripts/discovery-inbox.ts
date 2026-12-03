import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { getIndustry } from '../src/lib/content';
import { indexDecisions } from '../src/lib/editorial-review';
import { indexPublications, pendingDiscoveries, type ArchivedCandidate } from '../src/lib/discovery-archive';

const archive: ArchivedCandidate[] = JSON.parse(execFileSync('git',
  ['show', 'refs/remotes/origin/discovery-data:candidates.json'],
  {encoding: 'utf8', maxBuffer: 128 * 1024 * 1024}));
const industry = await getIndustry();
const publications = indexPublications(industry.editions.flatMap(edition =>
  edition.items.map(item => ({source: item.source, editionDate: edition.date}))));
const decisions = indexDecisions(JSON.parse(await readFile(new URL('../editorial-decisions.json', import.meta.url), 'utf8')));
console.log(JSON.stringify(pendingDiscoveries(archive, publications, decisions), null, 2));
