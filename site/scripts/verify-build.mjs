import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DOMParser, parseHTML } from 'linkedom';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { parse as parseYaml } from 'yaml';
import { visit } from 'unist-util-visit';

const root = path.resolve('dist');
const siteConfig = JSON.parse(await readFile(new URL('../site.config.json', import.meta.url), 'utf8'));
const { base, origin } = siteConfig;
assert.ok(typeof base === 'string' && base.startsWith('/') && base.endsWith('/'), 'Configured base must begin and end with a slash');
assert.equal(new URL(origin).origin, origin, 'Configured origin must not include a path');
const absolute = (sitePath) => new URL(sitePath, origin).href;
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]))).flat();
}
const files = await walk(root);
const pages = files.filter(file=>file.endsWith('.html'));
const directoryFile = path.join(root, 'topics/index.html');
const defaultTopicPath = `${base}topics/runtime-and-orchestration/`;
let checkedLinks = 0;
const documents = new Map();
const jsonExamples = new Map();
for (const page of pages) documents.set(page,parseHTML(await readFile(page,'utf8')).document);
const problems=[];
async function verifyLocalUrl(raw, label) {
  const url = new URL(raw, origin);
  assert.equal(url.origin, origin, `${label}: local URL uses the configured origin`);
  assert.ok(url.pathname.startsWith(base), `${label}: local URL stays under the configured base`);
  let target = path.join(root, decodeURIComponent(url.pathname.slice(base.length)));
  try {
    if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
    await stat(target);
  } catch {
    assert.fail(`${label}: missing local target: ${raw}`);
  }
  if (url.hash && target.endsWith('.html')) {
    assert.ok(documents.get(target)?.getElementById(decodeURIComponent(url.hash.slice(1))), `${label}: missing local anchor: ${raw}`);
  }
  checkedLinks++;
  return target;
}
for(const [file,document] of documents){
  const relative=path.relative(root,file);
  if(document.querySelectorAll('h1').length!==1)problems.push(`${relative}: expected one H1`);
  if(!document.querySelector('main#main-content'))problems.push(`${relative}: missing main target`);
  assert.equal(document.querySelector('main#main-content')?.getAttribute('tabindex'), '-1', `${relative}: skip target can receive focus`);
  assert.equal(document.querySelector('.skip-link')?.getAttribute('href'), '#main-content');
  const charts = [...document.querySelectorAll('figure.article-diagram')];
  assert.equal(charts.length, document.querySelectorAll('code.language-mermaid').length, relative + ' has a static rendering for every diagram');
  assert.equal(document.querySelectorAll('#diagram-viewer').length, Number(charts.length > 0));
  for (const chart of charts) {
    const source = chart.querySelector('.diagram-source code.language-mermaid')?.textContent;
    const svg = chart.querySelector('.mermaid-diagram svg');
    assert.ok(source && svg?.querySelector('text') && svg.querySelector('title'), relative + ' missing diagram content');
    assert.ok(chart.querySelector('button.diagram-zoom[hidden]'), relative + ' zoom is progressively enhanced');
    const description = svg.querySelector('desc')?.textContent;
    assert.ok(description && description === chart.querySelector('.diagram-caption')?.textContent);
    assert.equal(svg.getAttribute('aria-label'), chart.querySelector('figcaption span')?.textContent);
    assert.equal(svg.querySelector('script, style, foreignObject, [href], [style]'), null, relative + ' embeds only static shapes');
    for (const label of source.replace(/^\s*acc(?:Descr|Title):.*$/gmu, '').match(/\p{Script=Han}+/gu) ?? []) {
      assert.ok([...svg.querySelectorAll('text')].some(node => node.textContent.includes(label)), relative + ' is missing ' + label);
    }
    for (const ref of svg.querySelectorAll('[marker-start], [marker-end]')) {
      for (const key of ['marker-start', 'marker-end']) {
        const value = ref.getAttribute(key);
        if (value) assert.equal(svg.querySelector(value.slice(4,-1))?.localName, 'marker', relative + ' missing marker in diagram');
      }
    }
    if (source.trimStart().startsWith('flowchart')) {
      const arrows = source.match(/-->|-\.->/gu) ?? [];
      assert.equal(svg.querySelectorAll('[data-part=edge]').length, arrows.length, relative + ' flowchart connections');
    }
  }
  for (const table of document.querySelectorAll('.prose table')) {
    const wrapper = table.parentElement;
    assert.ok(wrapper.classList.contains('prose-table-scroll'), `${relative}: prose table has its own scroll region`);
    assert.equal(wrapper.getAttribute('tabindex'), '0');
    assert.equal(wrapper.getAttribute('role'), 'region');
    assert.ok(wrapper.getAttribute('aria-label'));
    assert.ok([...table.querySelectorAll('thead th')].every(cell => cell.getAttribute('scope') === 'col'));
  }
  const examples = [];
  for (const [index, sample] of [...document.querySelectorAll('main pre > code.language-json')].entries()) {
    assert.doesNotThrow(() => examples.push(JSON.parse(sample.textContent)), `${relative}: invalid JSON in example ${index + 1}`);
  }
  jsonExamples.set(file, examples);
  const ids = new Set();
  for (const element of document.querySelectorAll('[id]')) {
    const id = element.getAttribute('id');
    if (ids.has(id)) problems.push(`${relative}: duplicate ID: ${id}`);
    ids.add(id);
  }
  const pagePath=base+relative.replace(/index\.html$/,'');
  {
    for (const selector of ['.desktop-nav', '.mobile-nav']) {
      const navigation = document.querySelector(selector);
      const links = [...(navigation?.querySelectorAll('a[href]') ?? [])];
      assert.deepEqual(links.map((link) => [link.textContent.trim(), link.getAttribute('href')]), [
        ['首页', base], ['知识导览', `${base}notes/`], ['技术主题', `${base}topics/`], ['资源库', `${base}resources/`], ['方案对比', `${base}compare/`], ['行业动态', `${base}industry/`],
      ], `${relative}: ${selector} exposes the six primary sections`);
      for (const page of ['sources', 'changelog']) assert.ok(document.querySelector(`.footer-links a[href="${base}${page}/"]`));
      if (relative === path.join('industry', 'index.html')) {
        assert.deepEqual(links.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.getAttribute('href')), [`${base}industry/`], `${relative}: editorial digest has its own active navigation entry`);
      }
      if (relative.startsWith(`notes${path.sep}`)) {
        assert.deepEqual(links.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.getAttribute('href')), [`${base}notes/`], `${relative}: guides have their own active navigation entry in ${selector}`);
      }
      if (relative.startsWith(`topics${path.sep}`)) {
        assert.deepEqual(links.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.getAttribute('href')), [`${base}topics/`], `${relative}: topic pages keep the topic navigation active in ${selector}`);
      }
      if (relative === path.join('compare','index.html')) assert.equal(navigation.querySelector('[aria-current]')?.getAttribute('href'), `${base}compare/`);
    }
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    assert.ok(canonical, `${relative}: canonical URL is present`);
    if (relative !== '404.html') assert.equal(canonical, absolute(pagePath), `${relative}: canonical uses the configured page URL`);
    assert.equal(document.querySelector('meta[property="og:url"]')?.getAttribute('content'), canonical, `${relative}: Open Graph URL matches the canonical`);
    assert.equal(document.querySelector('meta[property="og:locale"]')?.getAttribute('content'), 'zh_CN');
    assert.equal(document.querySelector('meta[name="twitter:description"]')?.getAttribute('content'), document.querySelector('meta[name="description"]')?.getAttribute('content'));
    assert.equal(document.querySelector('meta[name="twitter:image"]')?.getAttribute('content'), document.querySelector('meta[property="og:image"]')?.getAttribute('content'));
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')];
    if (relative === '404.html') {
      assert.equal(document.querySelector('meta[name="robots"]')?.getAttribute('content'), 'noindex, follow');
      assert.equal(ld.length, 0, 'Error page does not advertise indexable structured content');
    } else {
      assert.equal(ld.length, 1, `${relative}: one structured metadata graph`);
      const graph = JSON.parse(ld[0].textContent)['@graph'];
      const website = graph.find(node => node['@type'] === 'WebSite');
      const page = graph.find(node => node['@type'] === 'WebPage');
      assert.equal(website?.url, absolute(base));
      assert.equal(page?.url, canonical);
      assert.equal(page?.inLanguage, 'zh-CN');
      assert.equal(page?.description, document.querySelector('meta[name="description"]').getAttribute('content'));
      assert.equal(page?.isPartOf?.['@id'], website?.['@id']);
      if (page.breadcrumb) {
        const crumbs = graph.find(node => node['@id'] === page.breadcrumb['@id']);
        const items = crumbs.itemListElement;
        assert.equal(items[0].item, absolute(base));
        assert.equal(items.at(-1).item, canonical);
        assert.deepEqual(items.map(item => item.position), items.map((_, index) => index + 1));
        for (const item of items) await verifyLocalUrl(item.item, `${relative}: structured breadcrumb`);
      }
    }
    assert.equal(document.querySelector('meta[property="og:image"]')?.getAttribute('content'), absolute(`${base}social-card.png`), `${relative}: Open Graph uses the shared absolute PNG URL`);
    assert.equal(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content'), '1200', `${relative}: sharing image width is declared`);
    assert.equal(document.querySelector('meta[property="og:image:height"]')?.getAttribute('content'), '630', `${relative}: sharing image height is declared`);
    assert.equal(document.querySelector('meta[name="twitter:card"]')?.getAttribute('content'), 'summary_large_image', `${relative}: sharing card uses the large image`);
    assert.equal(document.querySelector('link[rel="alternate"][type="application/rss+xml"]')?.getAttribute('href'), `${base}feed.xml`, `${relative}: RSS autodiscovery uses the project base`);
  }
  for(const element of document.querySelectorAll('a[href],link[href],script[src],img[src]')){
    const raw=element.getAttribute('href')||element.getAttribute('src');
    if(!raw||/^(https?:|mailto:|data:)/.test(raw))continue;
    const url=new URL(raw,absolute(pagePath));
    if(!url.pathname.startsWith(base)){problems.push(`${relative}: URL outside project base: ${raw}`);continue;}
    let target=path.join(root,decodeURIComponent(url.pathname.slice(base.length)));
    try {if((await stat(target)).isDirectory())target=path.join(target,'index.html');await stat(target);}
    catch{problems.push(`${relative}: missing local target: ${raw}`);continue;}
    if(url.hash&&target.endsWith('.html')){
      const doc=documents.get(target);
      if(!doc?.getElementById(decodeURIComponent(url.hash.slice(1))))problems.push(`${relative}: missing anchor: ${raw}`);
    }
    checkedLinks++;
  }
}
// The guide and three profiles describe one worked example across protocol layers.
function verifyOrderHandoff() {
  const orderExamples = (...route) => jsonExamples.get(path.join(root, ...route, 'index.html')) ?? [];
  const orderRequest = sample => sample?.method === 'tools/call' && sample.params?.name === 'orders_total';
  const earlierOrder = orderExamples('notes', 'tools-protocols').find(orderRequest);
  const mcpSamples = orderExamples('resources', 'mcp');
  const currentOrder = mcpSamples.find(orderRequest);
  assert.ok(earlierOrder && currentOrder, 'Both MCP examples show the same order query');
  for (const request of [earlierOrder, currentOrder]) {
    assert.equal(request.jsonrpc, '2.0');
    assert.ok(Number.isInteger(request.id) || typeof request.id === 'string');
  }
  assert.deepEqual(currentOrder.params.arguments, earlierOrder.params.arguments, 'Keep business arguments fixed across revisions');
  assert.equal(currentOrder.params._meta?.['io.modelcontextprotocol/protocolVersion'], '2026-07-28');
  assert.deepEqual(currentOrder.params._meta['io.modelcontextprotocol/clientCapabilities'], {});
  const orderResponse = mcpSamples.find(sample => sample?.result?.structuredContent?.netFen !== undefined);
  assert.ok(orderResponse && orderResponse.id === currentOrder.id, 'The result must match the order request');
  assert.equal(orderResponse.jsonrpc, '2.0');
  assert.ok(!('error' in orderResponse), 'The success example cannot also include a protocol error');
  assert.equal(orderResponse.result.resultType, 'complete', 'The MCP 2026-07-28 success example must be complete');
  assert.equal(orderResponse.result.isError, false);
  assert.deepEqual(orderResponse.result.structuredContent, { netFen: 8000, currency: 'CNY' });
  assert.deepEqual(JSON.parse(orderResponse.result.content[0].text), orderResponse.result.structuredContent,
    'The text fallback and structured order total must agree');

  const toolSpan = orderExamples('resources', 'opentelemetry-genai-semantic-conventions')
    .find(sample => sample?.['gen_ai.tool.name'] === currentOrder.params.name);
  assert.equal(toolSpan?.['jsonrpc.request.id'], String(currentOrder.id), 'Trace the same RPC request as the MCP example');
  assert.equal(toolSpan['gen_ai.tool.call.id'], 'call_A', 'Keep the model call ID separate from the JSON-RPC ID');
  const reply = orderExamples('resources', 'a2a').find(sample => sample?.messageId === 'M3');
  assert.equal(reply?.contextId, 'C7');
  assert.equal(reply.taskId, 'T2', 'The clarification belongs to the refund investigation');
}
verifyOrderHandoff();

const explorer=documents.get(path.join(root,'resources/index.html'));
assert.ok(explorer,'Resource explorer must be generated');
const parser = unified().use(remarkParse).use(remarkGfm);
const textContent = (node) => node.value ?? (node.children ?? []).map(textContent).join('');
const resourceSections = new Set([
  'Projects & Platforms', 'Papers', 'Specifications', 'Articles & Documentation', 'Articles & Talks',
]);
const resourceFiles=(await readdir('../resources')).filter((file) => file.endsWith('.md'));
const catalog = await Promise.all((await readdir('../resources/items')).filter((file) => file.endsWith('.md')).map(async (file) => {
  const markdown = await readFile(`../resources/items/${file}`, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/u.exec(markdown);
  assert.ok(match, `${file}: resource metadata must have frontmatter`);
  const bodyHeadings = parser.parse(match[2]).children.filter((node) => node.type === 'heading' && node.depth === 2).map(textContent);
  return { ...parseYaml(match[1]), slug: file.slice(0, -3), hasProfile: Boolean(match[2].trim()), bodyHeadings };
}));
const profiles = catalog.filter((resource) => resource.hasProfile);
const detailPages = pages.filter((file) => path.relative(root, file).startsWith(`resources${path.sep}`) && file !== path.join(root, 'resources/index.html'));
assert.equal(detailPages.length, profiles.length, 'Only resources with substantive introductions have detail pages');
assert.equal(pages.filter(p=>path.relative(root,p).startsWith(`topics${path.sep}`) && p !== path.join(root, 'topics/index.html')).length,resourceFiles.length,'Each source topic needs a detail page');
const servingSlug = 'inference-and-model-serving';
const servingPath = `${base}topics/${servingSlug}/`;
const primarySlugs = resourceFiles.map((filename) => filename.slice(0, -3)).filter((slug) => slug !== servingSlug);
assert.equal(primarySlugs.length, 7, 'The collection has seven primary Agent infrastructure topics');
assert.ok(resourceFiles.includes(`${servingSlug}.md`), 'Serving remains a source topic with its existing address');
const primaryTopicPaths = new Set(primarySlugs.map((slug) => `${base}topics/${slug}/`));
const directory = documents.get(directoryFile);
assert.deepEqual(new Set([...directory.querySelectorAll('.directory-row h3 a')].map(a=>a.getAttribute('href'))),new Set([...primaryTopicPaths,servingPath]));
const redirectScript = directory.querySelector('#topic-redirect')?.textContent;
for (const hash of ['', '#agent-core', '#cross-cutting', '#related-infrastructure']) {
  if (hash) assert.ok(directory.querySelector(hash));
  runInNewContext(redirectScript, { document:directory, location: { hash, replace: () => assert.fail('Keep directory sections on page') } });
}
let preservedDestination;
runInNewContext(redirectScript, { document:directory, location: { hash: '#resource-langgraph', search: '?from=bookmark', replace: url => { preservedDestination = url; } } }, { timeout: 1000 });
assert.equal(preservedDestination, `${defaultTopicPath}?from=bookmark#resource-langgraph`, 'Compatibility navigation preserves query parameters and content anchors');
const home = documents.get(path.join(root, 'index.html'));
assert.ok(home, 'Homepage must be generated');
const map = home.querySelector('[data-infrastructure-map]');
assert.ok(map, 'Homepage provides the infrastructure relationship map');
const mapTopics = resourceFiles.map(filename => filename.slice(0, -3));
const mapNodes = [...map.querySelectorAll('[data-map-topic]')];
assert.equal(mapNodes.length, mapTopics.length);
assert.deepEqual(new Set(mapNodes.map(node => node.getAttribute('data-map-topic'))), new Set(mapTopics), 'Every topic has one direct map link');
for (const node of mapNodes) {
  assert.equal(node.getAttribute('href'), `${base}topics/${node.getAttribute('data-map-topic')}/`);
}
const mapOptions = [...map.querySelectorAll('[data-map-select] option')];
assert.equal(mapOptions.length, mapTopics.length);
assert.deepEqual(new Set(mapOptions.map(node => node.getAttribute('value'))), new Set(mapTopics));
for (const option of mapOptions) {
  const slug = option.getAttribute('value');
  assert.equal(option.getAttribute('data-count'), String(catalog.filter(item => item.topic === slug).length), `${slug}: map preview uses real catalog count`);
  assert.equal(option.getAttribute('data-topic-url'), `${base}topics/${slug}/`);
  assert.equal(option.getAttribute('data-filter-url'), `${base}resources/?topic=${slug}`);
  assert.ok(option.getAttribute('data-description') && option.getAttribute('data-scope'));
}
assert.deepEqual([...map.querySelectorAll('[data-map-active="true"]')].map(node => node.getAttribute('data-map-topic')), ['runtime-and-orchestration']);
assert.equal(map.querySelector('[data-map-topic-link]')?.getAttribute('href'), defaultTopicPath, 'Map offers default topic navigation without JavaScript');
assert.equal(map.querySelector('[data-map-filter-link]')?.getAttribute('href'), `${base}resources/?topic=runtime-and-orchestration`);
const homeTopicCards = [...home.querySelectorAll('.topic-card')];
assert.equal(homeTopicCards.length, 7, 'Homepage highlights seven primary topic cards');
assert.deepEqual(new Set(homeTopicCards.map((card) => card.getAttribute('href'))), primaryTopicPaths, 'Homepage primary cards include all Agent topics and exclude Serving');
assert.equal(home.querySelector('[data-stat="topics"] strong')?.textContent.trim(), String(primarySlugs.length), 'Homepage reports the primary topic count');
assert.equal(home.querySelector('[data-stat="topics"]')?.getAttribute('href'),  `${base}topics/`, 'Homepage topic count opens the topic directory');
assert.equal(home.querySelector('#topics .section-heading .inline-link')?.getAttribute('href'),  `${base}topics/`, 'Homepage topic browsing opens the directory');
assert.equal(home.querySelector('[data-stat="resources"] strong')?.textContent.trim(), String(catalog.length), 'Homepage resource count comes from the catalog');
assert.equal(home.querySelector('[data-stat="projects"] strong')?.textContent.trim(), String(profiles.filter(resource => resource.type === 'project').length), 'Homepage project count excludes other resource guides');
assert.equal(home.querySelector('[data-stat="projects"]')?.getAttribute('href'), `${base}resources/?type=project`, 'Project count opens the project resource filter');
assert.ok(!home.querySelector('.reading-section'), 'Homepage omits the previous research reading column');
const featuredGuides = [...home.querySelectorAll('#guides .guide-card')];
assert.deepEqual(featuredGuides.map(guide => guide.getAttribute('href')), [`${base}notes/agentic-infra-overview/`, `${base}notes/agent-runtime-landscape/`], 'Homepage exposes both existing guides directly');
for (const guide of featuredGuides) {
  const guideFile = path.join(root, guide.getAttribute('href').slice(base.length), 'index.html');
  assert.equal(guide.querySelector('h3')?.textContent, documents.get(guideFile)?.querySelector('h1')?.textContent, 'Homepage guide titles match their source articles');
}
assert.ok(home.querySelector('.finder[data-search-open]'), 'Search is available on the cover');
const homeSections = [...home.querySelectorAll('section')];
assert.ok(homeSections.indexOf(home.querySelector('.briefing')) < homeSections.indexOf(home.getElementById('topics')), 'News precedes topic browsing');
const architecture = documents.get(path.join(root, 'notes/agentic-infra-reference-architecture/index.html'));
const scenarios = [...architecture.querySelectorAll('.document-body h2')].filter(h => h.textContent.startsWith('场景'));
assert.ok(scenarios.length >= 4, 'All four published reference architectures remain available');
assert.deepEqual(new Set([...home.querySelectorAll('.scenarios a')].map(a => a.getAttribute('href'))),
  new Set(scenarios.map(h => `${base}notes/agentic-infra-reference-architecture/#${h.id}`)), 'Each architecture scenario has an entry');
const searchItems = JSON.parse(await readFile(path.join(root, 'search-index.json'), 'utf8'));
const handoffs = [...architecture.querySelectorAll('[data-handoff]')];
assert.equal(handoffs.length, scenarios.length, 'Every scenario has a report handoff');
assert.deepEqual([...architecture.querySelectorAll('[data-report-trail] a')].map(a => a.getAttribute('href')),
  handoffs.map(step => '#' + step.dataset.handoff));
for (const step of handoffs) {
  const section = step.dataset.handoff;
  assert.ok(searchItems.some(item => item.url === base + 'notes/agentic-infra-reference-architecture/#' + section));
  assert.equal(step.querySelectorAll('details > summary').length, 3);
  assert.ok([...step.querySelectorAll('details > p')].every(answer => answer.textContent.trim().length > 0));
}
const practiceLinks = [...home.querySelectorAll('.practice a[href$="#exercise"]')].map(link => link.getAttribute('href'));
assert.ok(practiceLinks.length >= 4 && new Set(practiceLinks).size === practiceLinks.length);
const indexedExercises = searchItems.filter(item => item.url.endsWith('/#exercise')).map(item => item.url);
assert.deepEqual([...practiceLinks].sort(), indexedExercises.sort(), 'The search index and homepage offer the same exercises');
for (const href of practiceLinks) {
  assert.ok(searchItems.some(entry => entry.url === href && entry.category === '专题章节'), href + ' is searchable');
}
assert.ok(home.getElementById('scope'), 'Homepage keeps the existing scope anchor');
assert.ok(home.querySelector(`#related-infrastructure a[href="${servingPath}"]`), 'Homepage retains a Serving entry under related infrastructure');

for (const [groupName, expectedSlugs] of [['primary', primarySlugs], ['related', [servingSlug]]]) {
  const group = explorer.querySelector(`.topic-filter-group[data-topic-group="${groupName}"]`);
  assert.ok(group, `Explorer exposes a ${groupName} filter group`);
  const buttons = [...group.querySelectorAll('button[data-topic]')];
  assert.equal(buttons.length, expectedSlugs.length, `Explorer ${groupName} filter group contains each topic once`);
  assert.deepEqual(new Set(buttons.map((button) => button.getAttribute('data-topic'))), new Set(expectedSlugs), `Explorer ${groupName} filters retain their original topic identifiers`);
}
assert.equal(explorer.querySelectorAll('.topic-filters button[data-topic]').length, resourceFiles.length + 1, 'Explorer keeps every topic and the combined all-topics filter');

function assertTopicNavigation(sidebar, label) {
  assert.ok(sidebar, `${label}: topic sidebar must exist`);
  assert.equal(sidebar.querySelectorAll('.topic-nav-group').length, 2, `${label}: navigation separates primary and related infrastructure`);
  for (const [groupName, expectedPaths] of [['primary', primaryTopicPaths], ['related', new Set([servingPath])]]) {
    const group = sidebar.querySelector(`.topic-nav-group[data-topic-group="${groupName}"]`);
    assert.equal(group?.localName, 'div', `${label}: ${groupName} navigation uses a grouped container`);
    const links = [...group.querySelectorAll(`a[href^="${base}topics/"]`)];
    assert.equal(links.length, expectedPaths.size, `${label}: ${groupName} navigation includes each topic once`);
    assert.deepEqual(new Set(links.map((link) => link.getAttribute('href'))), expectedPaths, `${label}: ${groupName} navigation reaches the original topic pages`);
  }
}
for (const [file, document] of documents) {
  const sidebar = document.querySelector('.reader-sidebar');
  if (sidebar) assertTopicNavigation(sidebar, path.relative(root, file));
}
let sourceCount = 0;
const guideTopics = new Map();
for (const filename of resourceFiles) {
  const topicSlug = filename.slice(0, -3);
  const topic = documents.get(path.join(root, 'topics', topicSlug, 'index.html'));
  assert.ok(topic, `${filename}: topic page must be generated`);
  assertTopicNavigation(topic.querySelector('.topic-sidebar'), filename);
  const currentTopicLinks = [...topic.querySelectorAll('.topic-sidebar a[aria-current="page"]')];
  assert.equal(currentTopicLinks.length, 1, `${filename}: navigation marks only the current topic`);
  assert.equal(currentTopicLinks[0]?.getAttribute('href'), `${base}topics/${topicSlug}/`, `${filename}: the current topic remains active in its group`);
  assert.deepEqual([...topic.querySelectorAll('.breadcrumbs a')].map(link => link.getAttribute('href')), [base, `${base}topics/`], `${filename}: breadcrumb links to home and the directory`);
  assert.ok(topic.querySelector('.breadcrumbs')?.textContent.includes(topicSlug === servingSlug ? '关联基础设施' : '技术主题'), `${filename}: breadcrumb preserves the topic grouping`);
  assert.equal(topic.querySelector('.topic-menu summary > span')?.textContent, `切换主题 · ${topic.querySelector('h1').textContent}`, `${filename}: mobile topic switcher identifies the current topic`);
  const tree = parser.parse(await readFile(`../resources/${filename}`, 'utf8'));
  const anchors = new Set();
  const overviewLinks = new Set();
  let inResourceSection = false;
  let inOverviewSection = false;
  for (const node of tree.children) {
    if (node.type === 'heading' && node.depth <= 2) {
      inResourceSection = resourceSections.has(textContent(node));
      inOverviewSection = textContent(node) === '方案总览';
    }
    if (inOverviewSection && node.type === 'list') {
      visit(node, 'link', (link) => {
        const notePath = path.posix.normalize(path.posix.join('resources', link.url.split(/[?#]/u)[0]));
        overviewLinks.add(`${base}${notePath.replace(/\.md$/u, '/')}`);
      });
    }
    if (node.type !== 'list' || !inResourceSection) continue;
    // Only a top-level item's own first paragraph is a resource. Related
    // topics, nested lists and implementation links are not extra entries.
    for (const item of node.children) {
      const paragraph = item.children.find((child) => child.type === 'paragraph');
      if (!paragraph) continue;
      let primaryLink;
      visit(paragraph, 'link', (link) => { primaryLink ??= link; });
      if (!primaryLink || !/^https?:\/\//iu.test(primaryLink.url)) continue;
      sourceCount++;
      const rawAnchor = paragraph.children.slice(0, 2).filter((child) => child.type === 'html').map((child) => child.value).join('');
      const anchor = rawAnchor.match(/^<a id="(resource-[a-z0-9-]+)"><\/a>$/u)?.[1];
      assert.ok(anchor, `${filename}: ${textContent(primaryLink)} needs a stable resource anchor`);
      assert.ok(!anchors.has(anchor), `${filename}: duplicate source resource anchor ${anchor}`);
      anchors.add(anchor);
      const target = topic.getElementById(anchor);
      assert.equal(target?.localName, 'li', `${filename}: #${anchor} must locate the resource list item`);
      assert.ok([...target.querySelectorAll('a[href]')].some((link) => link.getAttribute('href') === primaryLink.url), `${filename}: #${anchor} must contain its original source link`);
      const card = explorer.getElementById(`${topicSlug}-${anchor}`);
      assert.ok(card?.matches('article.resource-card'), `${filename}: ${anchor} must have a directly addressable resource card`);
      assert.equal(card.querySelector('.resource-source-link')?.getAttribute('href'), primaryLink.url, `${filename}: ${anchor} must expose its original source explicitly`);
      assert.equal(card.querySelector('.resource-topic-link')?.getAttribute('href'), `${base}topics/${topicSlug}/`, `${filename}: ${anchor} must distinguish its topic guide from the external source`);
    }
  }
  assert.equal(topic.querySelectorAll('li[id^="resource-"]').length, anchors.size, `${filename}: every rendered resource anchor must match the source`);
  assert.ok(!topic.querySelector('.reading-navigation'), `${filename}: topic navigation must not imitate article pagination`);
  const renderedOverviewLinks = new Set([...topic.querySelectorAll('.solution-overviews h3 a')].map((link) => link.getAttribute('href')));
  assert.deepEqual(renderedOverviewLinks, overviewLinks, `${filename}: solution overviews must match the Markdown source`);
  for (const href of overviewLinks) {
    if (!guideTopics.has(href)) guideTopics.set(href, new Set());
    guideTopics.get(href).add(`${base}topics/${topicSlug}/`);
  }
  assert.equal(Boolean(topic.getElementById('solution-overviews')), overviewLinks.size > 0, `${filename}: omit empty overview sections`);
  if (overviewLinks.size) {
    const sections = [...topic.querySelectorAll('.topic-section')];
    assert.ok(sections.indexOf(topic.querySelector('.reference-section')) < sections.indexOf(topic.querySelector('.overview-section')), `${filename}: resources appear before supplementary overviews`);
  }
  assert.equal(explorer.querySelector(`.topic-filters button[data-topic="${topicSlug}"] [data-topic-count]`)?.textContent, String(anchors.size), `${filename}: the initial topic count must match its resources and be available to the filter script`);
}
assert.equal(sourceCount, catalog.length, 'Generated topic indexes and the single resource catalog have the same count');
assert.equal(explorer.querySelectorAll('.resource-card').length,sourceCount,'Every source resource must appear in the explorer');
const searchIndexPath = `${base}search-index.json`;
assert.ok(Array.isArray(searchItems) && searchItems.length > 0, 'Global search is generated as one asset');
for (const [file, document] of documents) {
  if (!document.querySelector('.site-header')) continue;
  assert.ok(!document.getElementById('search-data'), `${file}: no duplicated inline search index`);
  assert.equal(document.getElementById('search-dialog')?.getAttribute('data-search-index'), searchIndexPath, `${file}: lazy search index uses site base`);
}
await verifyLocalUrl(searchIndexPath, 'Global search index');
for (const item of searchItems.filter(item => !item.external)) {
  await verifyLocalUrl(item.url, `Search: ${item.title}`);
  for (const [offset, id] of item.sections ?? []) {
    assert.ok(offset >= 0 && offset < item.body.normalize('NFKC').toLocaleLowerCase().length);
    await verifyLocalUrl(item.url + '#' + id, `Search passage: ${item.title}`);
  }
}
const sourcesPage = documents.get(path.join(root, 'sources/index.html'));
assert.ok(sourcesPage, 'The information-source directory is generated');
const industryPage = documents.get(path.join(root, 'industry/index.html'));
assert.ok(industryPage?.querySelector('main.industry-page'), 'Independent editorial digest is generated');
assert.equal(sourcesPage.querySelector('.industry-link')?.getAttribute('href'), `${base}industry/`);
const industryEditions = [];
for (const node of parser.parse(await readFile('../INDUSTRY.md', 'utf8')).children) {
  if (node.type === 'heading' && node.depth === 2) industryEditions.push({date: textContent(node), items: []});
  if (node.type === 'list') {
    for (const item of node.children) {
      const [article, date, subject, summary] = item.children[0].children;
      const url = new URL(article.url);
      url.hash = '';
      for (const key of [...url.searchParams.keys()]) if (/^utm_/iu.test(key)) url.searchParams.delete(key);
      url.searchParams.sort();
      const id = `industry-item-${createHash('sha256').update(url.href).digest('hex').slice(0, 16)}`;
      const resources = [];
      const practice = new Map();
      for (const child of item.children[1]?.children ?? []) {
        const [field, value] = child.children[0].children;
        if (field.type === 'link') resources.push(field.url.slice('resources/items/'.length, -3));
        else practice.set(textContent(field), value.value.trim());
      }
      industryEditions.at(-1).items.push({ resources, practice, id, url: url.href, title: textContent(article), date: date.value.match(/\d{4}-\d{2}-\d{2}/u)[0],
        topic: subject.url.match(/^resources\/(.+)\.md$/u)[1], label: textContent(subject), summary: summary.value.replace(/^\s*—\s*/u, '').trim() });
    }
  }
}
industryEditions.sort((a,b) => b.date.localeCompare(a.date));
const allIndustryItems = industryEditions.flatMap(edition => edition.items);
const evolutionPath = `${base}notes/agentic-infra-evolution/`;
const evolutionPage = documents.get(path.join(root, 'notes/agentic-infra-evolution/index.html'));
const evolutionNodes = selector => [...evolutionPage.querySelectorAll(selector)];
const stageHeadings = evolutionNodes('.stage h3');
const routeHeadings = evolutionNodes('.route h2');
const turnHeadings = evolutionNodes('.turn h3');
assert.equal(stageHeadings.length, 6);
assert.equal(routeHeadings.length, resourceFiles.length);
for (const [selector, headings] of [
  ['.network a', stageHeadings],
  ['.route-index .topic', routeHeadings],
  ['.route-index .mechanisms a', turnHeadings],
]) {
  assert.deepEqual(evolutionNodes(selector).map(a => a.getAttribute('href')), headings.map(h => '#' + h.id),
    selector + ' should navigate directly to the corresponding analysis, in reading order');
}
assert.deepEqual(evolutionNodes('article #exercise, article #timeline').map(node => node.id), ['exercise', 'timeline']);
for (const heading of turnHeadings) {
  const turn = heading.closest('.turn');
  assert.ok(turn.querySelector('.analysis strong') && turn.querySelector('.evidence .milestones li[id]'), heading.id);
  assert.equal(turn.querySelector('.return')?.getAttribute('href'), '#' + heading.id);
}
const milestones = [...evolutionPage.querySelectorAll('.milestones li[id]')];
const timelineLinks = [...evolutionPage.querySelectorAll('#timeline .events a')];
assert.deepEqual(timelineLinks.map(a => a.getAttribute('href')).sort(), milestones.map(li => '#' + li.id).sort(),
  'Every dated milestone occurs exactly once in the year index');
const byDate = timelineLinks.map(a => a.querySelector('time').getAttribute('datetime'));
assert.deepEqual(byDate, [...byDate].sort(), 'Year navigation follows publication dates, including within each year');
for (const link of timelineLinks) {
  const date = link.querySelector('time').getAttribute('datetime');
  const entry = evolutionPage.getElementById(link.getAttribute('href').slice(1));
  assert.equal(link.closest('.annual').id, 'year-' + date.slice(0, 4));
  assert.equal(date, entry.querySelector('time').getAttribute('datetime'));
  const source = entry.querySelector('.milestone-source').getAttribute('href');
  const article = allIndustryItems.find(item => item.url === source);
  if (article) {
    assert.equal(date, article.date);
    assert.equal(entry.querySelector('.milestone-news')?.getAttribute('href'), `${base}industry/#${article.id}`);
    const related = [...industryPage.getElementById(article.id).querySelectorAll('.extended a')];
    assert.ok(related.some(a => a.getAttribute('href') === evolutionPath + '#' + entry.id), source);
  }
}
assert.equal(home.querySelector('.evolution-preview h3 a').getAttribute('href'), evolutionPath + '#' + allIndustryItems[0].label);
const frontRoute = evolutionPage.getElementById(allIndustryItems[0].label).closest('.route');
assert.deepEqual([...home.querySelectorAll('.evolution-preview li a')].map(a => a.getAttribute('href')),
  [...frontRoute.querySelectorAll('.turn h3')].map(h => evolutionPath + '#' + h.id), 'Home links to each question in the featured route');
assert.equal(industryPage.querySelector('[data-industry-timeline]')?.getAttribute('href'), evolutionPath + '#timeline');
const topicOptions = [...industryPage.querySelectorAll('#industry-topic-filter option')];
assert.equal(topicOptions.length, resourceFiles.length + 1, 'Industry filter includes all real topic options');
assert.equal(topicOptions[0].getAttribute('value'), 'all');
assert.equal(topicOptions[0].textContent, `全部主题（${allIndustryItems.length}）`);
assert.equal(industryPage.querySelector('[data-industry-result-count]').textContent, `共 ${allIndustryItems.length} 条动态`);
for (const filename of resourceFiles) {
  const slug = filename.slice(0, -3);
  const matching = allIndustryItems.filter(item => item.topic === slug);
  const topicDocument = documents.get(path.join(root, 'topics', slug, 'index.html'));
  const option = topicOptions.find(option => option.getAttribute('value') === slug);
  assert.ok(option, `${slug}: topic has a filter option`);
  const chapter = option.getAttribute('data-chapter');
  assert.ok(evolutionPage.getElementById(chapter), `${slug}: industry filter links to an existing evolution chapter`);
  assert.ok([...topicDocument.querySelectorAll('.prose a')].some(a => a.getAttribute('href') === evolutionPath + '#' + encodeURIComponent(chapter)),
    `${slug}: topic guide links to its own history`);
  assert.ok(option.textContent.endsWith(`（${matching.length}）`), `${slug}: industry filter count comes from the editorial digest`);
  const link = topicDocument.querySelector('.topic-industry-link');
  assert.equal(Boolean(link), matching.length > 0, `${slug}: only display related industry link when published items exist`);
  if (link) {
    assert.equal(link.getAttribute('data-topic-industry-count'), String(matching.length));
    assert.equal(link.getAttribute('href'), `${base}industry/?topic=${slug}`);
  }
}
assert.deepEqual([...industryPage.querySelectorAll('.industry-edition')].map(section => section.id), industryEditions.map(edition => `industry-${edition.date}`));
for (const edition of industryEditions) {
  const section = industryPage.getElementById(`industry-${edition.date}`);
  assert.equal(section.querySelector('.edition-heading time').getAttribute('datetime'), edition.date);
  const items = [...section.querySelectorAll('.industry-item')];
  assert.deepEqual(items.map(item => item.id), edition.items.map(item => item.id));
  for (const [index, item] of edition.items.entries()) {
    const row = items[index];
    assert.equal(row.querySelector('.industry-item-meta time').getAttribute('datetime'), item.date, 'Original source date is separate from editorial date');
    assert.deepEqual(Array.from(row.querySelectorAll('.industry-resource'), link => link.getAttribute('href')),
      item.resources.map(slug => `${base}resources/${slug}/`));
    for (const slug of item.resources) {
      const profile = documents.get(path.join(root, 'resources', slug, 'index.html'));
      const backlink = profile?.querySelector(`.resource-news-link[href="${base}industry/#${item.id}"]`);
      assert.ok(backlink, `${slug}: editorial association needs a published profile with a return link`);
      assert.equal(backlink.parentElement.querySelector('time').getAttribute('datetime'), item.date);
      assert.ok(backlink.parentElement.querySelector(`a[href="${item.url}"]`));
    }
    assert.equal(row.getAttribute('data-industry-topic'), item.topic);
    assert.equal(row.querySelector('.industry-topic').getAttribute('href'), `${base}topics/${item.topic}/`);
    assert.equal(row.querySelector('h3').textContent, item.title);
    assert.equal(row.querySelector('p').textContent, item.summary);
    const advice = row.querySelector('[data-industry-practice]');
    assert.equal(!!advice, item.practice.size > 0, 'Ordinary briefs do not have an empty assessment');
    if (advice) {
      assert.equal(advice.querySelector('summary span').textContent, item.practice.get('影响范围'));
      assert.ok(advice.querySelector('p').textContent.includes(item.practice.get('复测建议')));
    }
    assert.equal(row.querySelector('.industry-source').getAttribute('href'), item.url);
    assert.equal(row.querySelector('.industry-permalink').getAttribute('href'), `#${item.id}`);
    const indexed = searchItems.filter(data => data.url === `${base}industry/#${item.id}`);
    assert.equal(indexed.length, 1);
    assert.equal(indexed[0].title, item.title);
  }
}
assert.deepEqual([...home.querySelectorAll('.industry-preview-list a')].map(link => link.getAttribute('href')),
  industryEditions[0].items.slice(0, 3).map(item => `${base}industry/#${item.id}`), 'Homepage highlights first three items of the latest reviewed edition');
const feedConfig = JSON.parse(await readFile(new URL('../update-feeds.json', import.meta.url), 'utf8'));
const feedBySource = new Map(feedConfig.map(feed => [feed.sourceUrl, feed.feedUrl]));
assert.equal(sourcesPage.querySelector('[data-feed-count]')?.textContent, String(feedConfig.length), 'Source page displays the configured feed count');
assert.equal(sourcesPage.querySelectorAll('.source-subscribe').length, feedConfig.length, 'Only source directory entries with configured feeds offer subscriptions');
const sourceGroups = [];
for (const node of parser.parse(await readFile('../SOURCES.md', 'utf8')).children) {
  if (node.type === 'heading' && node.depth === 2) sourceGroups.push({ title: textContent(node), entries: [] });
  if (node.type === 'list') {
    for (const item of node.children) {
      const [link, ...description] = item.children[0].children;
      sourceGroups.at(-1).entries.push({ name: textContent(link), url: link.url, description: description.map(textContent).join('').replace(/^\s*—\s*/u, '') });
    }
  }
}
const renderedGroups = [...sourcesPage.querySelectorAll('.source-group')];
assert.deepEqual(renderedGroups.map(group => group.querySelector('h2').textContent), sourceGroups.map(group => group.title), 'The source directory preserves Markdown group order');
assert.equal(searchItems.find(item => item.title === '信息源')?.url, `${base}sources/`, 'Search opens the source directory directly');
assert.equal(searchItems.filter(item => item.external).length, sourceGroups.reduce((count, group) => count + group.entries.length, 0), 'Only directory sources become external search results');
for (const [index, group] of sourceGroups.entries()) {
  const rendered = renderedGroups[index];
  assert.equal(rendered.id, group.title, 'Source groups retain their Markdown anchors');
  const rows = [...rendered.querySelectorAll('.source-list li')];
  assert.equal(rows.length, group.entries.length, `${group.title}: every source is visible without expanding a list`);
  for (const [entryIndex, entry] of group.entries.entries()) {
    const row = rows[entryIndex];
    const link = row.querySelector('a.source-name');
    assert.equal(link?.querySelector('span')?.textContent, entry.name, 'Source names match Markdown');
    assert.equal(link?.getAttribute('href'), entry.url, `${entry.name}: source name opens the original website directly`);
    assert.equal(link.getAttribute('target'), '_blank', `${entry.name}: external source opens a new tab`);
    assert.ok(link.getAttribute('rel').split(/\s+/u).includes('noopener'), `${entry.name}: external source isolates the opener`);
    assert.equal(row.querySelector('p')?.textContent, entry.description, `${entry.name}: reading reason matches Markdown`);
    const subscription = row.querySelector('.source-subscribe');
    assert.equal(subscription?.getAttribute('href'), feedBySource.get(entry.url), `${entry.name}: subscription matches the official feed configuration`);
    if (subscription) {
      assert.equal(subscription.getAttribute('target'), '_blank');
      const name = subscription.getAttribute('aria-label');
      assert.ok(name?.includes(subscription.textContent.trim()) && name.includes(entry.name), 'Feed link names include the visible label and publisher');
      assert.ok(subscription.getAttribute('rel').split(/\s+/u).includes('noopener'));
    }
    const matches = searchItems.filter(item => item.external && item.url === entry.url);
    assert.equal(matches.length, 1, `${entry.name}: global search includes the source exactly once`);
    assert.equal(matches[0].title, entry.name, `${entry.name}: search uses the source name`);
    assert.equal(matches[0].description, entry.description, `${entry.name}: search uses the reading reason`);
  }
}
assert.equal(searchItems.find(item => item.title === '技术主题')?.url, `${base}topics/`, 'Search opens the topic directory');
assert.equal(searchItems.find(item => item.title === '关联基础设施')?.url, servingPath, 'Related-infrastructure search opens the Serving content directly');
const compare = documents.get(path.join(root, 'compare/index.html'));
assert.ok(compare?.querySelector('main.comparison'), 'Comparison page is generated');
assert.equal(explorer.querySelector('.comparison-entry')?.getAttribute('href'), `${base}compare/`, 'Resource library links to comparisons');
assert.equal(searchItems.filter(item => item.url === `${base}compare/`).length, 1, 'Search includes the comparison entry once');
const roles = new Map();
for (const resource of catalog.filter(item => item.type === 'project' && item.role)) {
  if (!roles.has(resource.role)) roles.set(resource.role, []);
  roles.get(resource.role).push(resource);
}
const comparableRoles = new Map([...roles].filter(([, members]) => members.length >= 2));
const capabilityIds = new Set(catalog.flatMap(item => (item.capabilities ?? []).map(capability => capability.id)));
assert.deepEqual(new Set([...explorer.querySelectorAll('#resource-capability option')].map(option => option.getAttribute('value'))), new Set(['all', ...capabilityIds]), 'Capability filter only lists evidenced IDs');
const groupedCapabilityOptions = [...explorer.querySelectorAll('#resource-capability optgroup option')];
assert.equal(groupedCapabilityOptions.length, capabilityIds.size, 'Every evidenced capability is grouped exactly once');
assert.deepEqual(new Set(groupedCapabilityOptions.map(option => option.getAttribute('value'))), capabilityIds, 'Grouped capability options preserve the stable filter values');
const projectRecords = catalog.filter(item => item.type === 'project');
const capabilityRecords = projectRecords.filter(item => item.capabilities?.length);
assert.equal(explorer.querySelector('[data-capability-topics]')?.textContent, String(new Set(capabilityRecords.map(item => item.topic)).size), 'Capability coverage counts recorded topics');
assert.equal(explorer.querySelector('[data-capability-projects]')?.textContent, `${capabilityRecords.length}/${projectRecords.length}`, 'Capability coverage counts recorded versus all projects');
const comparableRecords = [...comparableRoles.values()].flat();
assert.equal(compare.querySelector('[data-comparison-capability-projects]')?.textContent, `${comparableRecords.filter(item => item.capabilities?.length).length}/${comparableRecords.length}`, 'Comparison coverage counts only comparable projects');
const expectedGroupIds = new Set([...comparableRoles.keys()].map(role => `role-${role}`));
assert.deepEqual(new Set([...compare.querySelectorAll('.comparison-group')].map(group => group.id)), expectedGroupIds, 'Only roles with multiple projects are compared');
assert.deepEqual(new Set([...compare.querySelectorAll('.comparison-index a')].map(link => link.getAttribute('href').slice(1))), expectedGroupIds, 'Comparison index covers each group');
for (const [role, members] of comparableRoles) {
  const group = compare.getElementById(`role-${role}`);
  const picker = compare.querySelector(`[data-role-picker] option[value="${role}"]`);
  assert.ok(picker, `${role}: mobile role picker includes this group`);
  const checks = [...group.querySelectorAll('.comparison-case [data-check]')];
  assert.ok(checks.length >= 2, `${role}: task has actionable steps`);
  for (const button of checks) {
    const id = button.getAttribute('data-check');
    assert.ok(group.querySelector(`[data-dimension] option[value="${id}"]`), `${role}/${id}: reachable dimension`);
    assert.ok(group.querySelector(`[data-capability="${id}"] a`), `${role}/${id}: primary source on this table`);
  }
  assert.ok(group.querySelector('.comparison-case .case-conclusion a'), `${role}: next reading`);
  const rows = [...group.querySelectorAll('tbody tr')];
  assert.equal(rows.length, members.length, `${role}: comparison table has every project once`);
  assert.deepEqual(new Set(rows.map(row => row.getAttribute('data-resource'))), new Set(members.map(item => item.slug)), `${role}: group membership matches the catalog`);
  assert.equal(group.querySelector('.comparison-group-heading a')?.getAttribute('href'), `${base}resources/?type=project&role=${role}`);
  for (const member of members) {
    const row = group.querySelector(`[data-resource="${member.slug}"]`);
    const expectedPath = member.hasProfile ? `${base}resources/${member.slug}/` : `${base}topics/${member.topic}/#${member.anchor}`;
    assert.equal(row.querySelector('.comparison-name')?.getAttribute('href'), expectedPath);
    assert.equal(row.querySelector('.comparison-name')?.textContent, member.name);
    assert.equal(row.querySelector('.comparison-source')?.getAttribute('href'), member.url);
    assert.equal(row.querySelector('.comparison-license')?.textContent, member.license ?? '尚未记录');
    assert.equal(row.querySelector('.comparison-review time')?.getAttribute('datetime') ?? null, member.reviewedAt ?? null);
    const status = row.querySelector('.comparison-status');
    assert.equal(Boolean(status), Boolean(member.status), 'Only recorded project status is shown');
    if (member.status) {
      assert.equal(status.querySelector('.comparison-status-label')?.textContent, member.status.label);
      assert.equal(status.querySelector('a')?.getAttribute('href'), member.status.source);
      assert.equal(status.querySelector('time')?.getAttribute('datetime'), member.status.checked, 'Status date remains separate from article review date');
    }
    assert.deepEqual([...row.querySelectorAll('.comparison-capabilities li')].map(item => [item.getAttribute('data-capability'), item.querySelector('a').getAttribute('href')]), (member.capabilities ?? []).map(item => [item.id, item.source]), 'Comparison exposes only recorded evidence');
  }
}
function verifyFavoriteButton(container, resource) {
  const buttons = [...container.querySelectorAll('[data-favorite-toggle]')];
  assert.equal(buttons.length, 1, `${resource.slug}: exactly one favorite control`);
  const [button] = buttons;
  assert.equal(button.getAttribute('data-favorite-slug'), resource.slug, 'Favorite identity matches the catalog slug');
  assert.equal(button.getAttribute('data-favorite-name'), resource.name);
  assert.equal(button.getAttribute('aria-label'), `收藏 ${resource.name}`);
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(button.getAttribute('type'), 'button');
  assert.ok(button.hasAttribute('disabled'), 'Favorite controls await local storage initialization');
  assert.equal(button.querySelector('[data-favorite-label]')?.textContent, '收藏');
}
assert.equal(explorer.querySelectorAll('[data-favorites-filter]').length, 1);
assert.ok(explorer.querySelector('[data-favorites-count]'));
assert.ok(explorer.querySelector('[data-favorites-status][role="status"]'));
assert.ok(explorer.querySelector('[data-favorites-error][role="alert"]'));
for (const resource of catalog) {
  const card = explorer.getElementById(`${resource.topic}-${resource.anchor}`);
  assert.ok(card, `${resource.slug}: catalog record has a resource card`);
  assert.equal(card.getAttribute('data-resource-slug'), resource.slug);
  verifyFavoriteButton(card, resource);
  assert.deepEqual((card.getAttribute('data-capabilities') ?? '').split(/\s+/u).filter(Boolean), (resource.capabilities ?? []).map(item => item.id), `${resource.slug}: card capability IDs match the source`);
  const cardEvidence = card.querySelector('[data-capability-evidence]');
  assert.equal(Boolean(cardEvidence), Boolean(resource.capabilities?.length), `${resource.slug}: card evidence is only generated for recorded capabilities`);
  if (cardEvidence) {
    assert.ok(cardEvidence.hasAttribute('hidden'), 'Unfiltered resource cards remain compact before interaction');
    assert.deepEqual([...cardEvidence.querySelectorAll('li')].map(item => [item.getAttribute('data-evidence-capability'), item.querySelector('.resource-evidence-scope')?.textContent, item.querySelector('.resource-evidence-source')?.getAttribute('href')]),
      resource.capabilities.map(item => [item.id, item.scope, item.source]), `${resource.slug}: card displays the exact matching scope and source`);
    assert.ok([...cardEvidence.querySelectorAll('li')].every(item => item.hasAttribute('hidden')), 'Evidence rows are revealed only after capability selection');
  }
  const matches = searchItems.filter((item) => item.title === resource.name);
  assert.equal(matches.length, 1, `${resource.slug}: search includes one resource result`);
  const expectedPath = resource.hasProfile ? `${base}resources/${resource.slug}/` : `${base}topics/${resource.topic}/#${resource.anchor}`;
  assert.equal(matches[0].url, expectedPath, `${resource.slug}: search uses the detail page or existing topic anchor`);
  assert.deepEqual(matches[0].aliases, resource.aliases ?? [], `${resource.slug}: search preserves official aliases as a separate rankable field`);
  if (resource.hasProfile) {
    assert.ok(resource.bodyHeadings.every(heading => matches[0].body?.includes(heading)), `${resource.slug}: search includes readable profile body text`);
  } else {
    assert.equal(matches[0].body, undefined, `${resource.slug}: metadata-only entries do not invent body text`);
  }
  if (!resource.hasProfile) {
    assert.ok(!documents.has(path.join(root, 'resources', resource.slug, 'index.html')), `${resource.slug}: metadata-only entries do not create empty detail pages`);
    continue;
  }
  assert.equal(card.querySelector('h2 a')?.getAttribute('href'), expectedPath, `${resource.slug}: resource title opens its introduction`);
  const topic = documents.get(path.join(root, 'topics', resource.topic, 'index.html'));
  assert.ok(topic.getElementById(resource.anchor).querySelector(`a[href="${expectedPath}"]`), `${resource.slug}: existing topic entry links to its introduction`);
  const page = documents.get(path.join(root, 'resources', resource.slug, 'index.html'));
  assert.ok(page?.querySelector('main.resource-profile'), `${resource.slug}: detail page uses the resource layout`);
  verifyFavoriteButton(page, resource);
  assert.ok(page.querySelector(`.favorites-link[href="${base}resources/?favorites=1"]`));
  const schemaGraph = JSON.parse(page.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  const pageSchema = schemaGraph.find(node => node['@type'] === 'WebPage');
  assert.equal(pageSchema.lastReviewed, resource.reviewedAt, `${resource.slug}: only the recorded content review date appears in metadata`);
  assert.deepEqual(schemaGraph.find(node => node['@type'] === 'BreadcrumbList').itemListElement.map(crumb => crumb.item),
    [absolute(base), absolute(`${base}resources/`), absolute(expectedPath)]);
  const capabilitySection = page.querySelector('.profile-capabilities');
  assert.equal(Boolean(capabilitySection), Boolean(resource.capabilities?.length), `${resource.slug}: omit unrecorded capability sections`);
  for (const capability of resource.capabilities ?? []) {
    const item = capabilitySection.querySelector(`li[data-capability="${capability.id}"]`);
    assert.ok(item?.textContent.includes(capability.scope), `${resource.slug}: evidence includes scope`);
    assert.equal(item.querySelector('.capability-source')?.getAttribute('href'), capability.source);
    const shared = comparableRoles.get(resource.role)?.some(peer =>
      peer.slug !== resource.slug && peer.capabilities?.some(c => c.id === capability.id));
    assert.equal(item.querySelector('.capability-compare')?.getAttribute('href'),
      shared ? `${base}compare/?dimension=${capability.id}#role-${resource.role}` : undefined,
      `${resource.slug}: link to same-role evidence only for shared dimensions`);
    assert.equal(item.querySelector('.capability-filter-link')?.getAttribute('href'), `${base}resources/?capability=${capability.id}`);
  }
  const comparable = resource.type === 'project' && comparableRoles.has(resource.role);
  const cross = page.querySelector('.cross-topic-resources');
  const expectedCross = new Map();
  if (resource.type === 'project') {
    for (const evidence of resource.capabilities ?? []) {
      for (const candidate of projectRecords) {
        if (candidate.topic === resource.topic || !(candidate.capabilities ?? []).some(item => item.id === evidence.id)) continue;
        const key = `${evidence.id}:${candidate.topic}`;
        expectedCross.set(key, (expectedCross.get(key) ?? 0) + 1);
      }
    }
  }
  assert.equal(Boolean(cross), expectedCross.size > 0, `${resource.slug}: cross-topic evidence navigation appears only when recorded matches exist`);
  if (cross) {
    const links = [...cross.querySelectorAll('[data-cross-topic]')];
    assert.equal(links.length, expectedCross.size);
    for (const link of links) {
      const id = link.closest('[data-cross-capability]').getAttribute('data-cross-capability');
      const topic = link.getAttribute('data-cross-topic');
      const key = `${id}:${topic}`;
      assert.equal(Number(link.getAttribute('data-cross-count')), expectedCross.get(key), `${resource.slug}: recorded cross-topic count`);
      assert.equal(link.getAttribute('href'), `${base}resources/?topic=${topic}&type=project&capability=${id}`);
      expectedCross.delete(key);
    }
    assert.equal(expectedCross.size, 0);
    assert.equal(cross.querySelector('.cross-topic-guide')?.getAttribute('href'), `${base}notes/agentic-infra-reference-architecture/`);
  }
  const related = page.querySelector('.related-resources');
  assert.equal(Boolean(related), comparable, `${resource.slug}: related resources only appear for comparable projects`);
  if (comparable) {
    const members = [...compare.getElementById(`role-${resource.role}`).querySelectorAll('tbody tr')];
    const expectedPeers = members.filter(row => row.getAttribute('data-resource') !== resource.slug).slice(0, 3)
      .map(row => row.querySelector('.comparison-name').getAttribute('href'));
    assert.deepEqual([...related.querySelectorAll('li a')].map(link => link.getAttribute('href')), expectedPeers, `${resource.slug}: related entries are other same-role projects in catalog order`);
    assert.equal(related.querySelector('.related-compare')?.getAttribute('href'), `${base}compare/#role-${resource.role}`);
  }
  const tocTargets = [...page.querySelectorAll('.profile-toc [data-reading-toc] a')].map(link => link.getAttribute('href'));
  for (const [section, id] of [[capabilitySection, '#profile-capabilities-title'], [related, '#related-resources-title'], [cross, '#cross-topic-title']]) {
    assert.equal(tocTargets.includes(id), Boolean(section), `${resource.slug}: directory includes generated sections only when present`);
  }
  assert.equal(page.querySelector('h1').textContent.trim(), resource.name, `${resource.slug}: detail title uses catalog data`);
  assert.ok(resource.bodyHeadings.length > 0, `${resource.slug}: introduction declares substantive sections`);
  assert.deepEqual([...page.querySelectorAll('.profile-body h2')].map((node) => node.textContent.trim()), resource.bodyHeadings,
    `${resource.slug}: detail preserves its own ${resource.type} sections in source order`);
  for (const link of resource.links ?? []) {
    assert.ok([...page.querySelectorAll('.official-links a')].some((node) => node.getAttribute('href') === link.url), `${resource.slug}: official links expose ${link.label}`);
  }
  const review = page.querySelector('.profile-review');
  assert.ok(review, `${resource.slug}: detail displays content review information`);
  if (resource.reviewedAt) {
    assert.equal(review.querySelector('time')?.getAttribute('datetime'), resource.reviewedAt, `${resource.slug}: content review date uses the recorded date`);
  } else {
    assert.equal(review.querySelector('dd')?.textContent.trim(), '尚未记录', `${resource.slug}: missing content review date is explicit`);
    assert.ok(!review.querySelector('time'), `${resource.slug}: missing dates are not inferred`);
  }
  if (resource.status) {
    assert.ok(page.querySelector('.profile-facts').textContent.includes(resource.status.label), `${resource.slug}: detail displays its sourced status`);
    assert.ok(page.querySelector(`.profile-facts a[href="${resource.status.source}"]`), `${resource.slug}: status links to evidence`);
    assert.equal(page.querySelector('.profile-status time')?.getAttribute('datetime'), resource.status.checked, `${resource.slug}: status date stays beside the field`);
  }
  assert.equal(page.querySelector(`.desktop-nav a[href="${base}resources/"]`)?.getAttribute('aria-current'), 'page', `${resource.slug}: resource navigation is active`);
}
assert.equal(explorer.querySelector('.topic-filters button[data-topic="all"] [data-topic-count]')?.textContent, String(sourceCount), 'The initial all-topics count must match the full explorer');

const changelog = documents.get(path.join(root, 'changelog', 'index.html'));
assert.ok(changelog, 'Changelog page must be generated');
const changelogMarkdown = await readFile('../CHANGELOG.md', 'utf8');
const changelogSource = parser.parse(changelogMarkdown);
const dateHeadings = changelogSource.children.filter((node) => node.type === 'heading' && node.depth === 2);
const dates = dateHeadings.map(textContent);
assert.ok(dates.length > 0, 'Changelog must include a dated update');
assert.ok(dates.every((date) => /^\d{4}-\d{2}-\d{2}$/u.test(date)), 'Changelog H2 headings must be release dates');
assert.equal(new Set(dates).size, dates.length, 'Changelog dates must be unique');
const expectedDates = [...dates].sort().reverse();
const entries = [...changelog.querySelectorAll('main article[id^="update-"]')];
assert.deepEqual(entries.map((entry) => entry.id), expectedDates.map((date) => `update-${date}`), 'Every changelog date must render once, newest first');
for (const [index, entry] of entries.entries()) {
  assert.equal(entry.querySelector('time')?.getAttribute('datetime'), expectedDates[index], `Changelog ${expectedDates[index]} must expose its date semantically`);
  assert.ok(entry.contains(changelog.getElementById(expectedDates[index])), 'Markdown date links must locate the same published update');
}
const normalizeText = (text) => text.replace(/\s+/gu, ' ').trim();
const linkHrefs = (node) => [...node.querySelectorAll('a[href]')].map((link) => link.getAttribute('href'));
const legacyChangelog = JSON.parse(await readFile(new URL('../src/lib/changelog-legacy.json', import.meta.url), 'utf8'));
const sourceDays = new Map(dateHeadings.map((heading, index) => {
  const date = textContent(heading);
  const body = changelogMarkdown.slice(heading.position.end.offset, dateHeadings[index + 1]?.position.start.offset ?? changelogMarkdown.length);
  const tree = parser.parse(body);
  const items = tree.children.flatMap(node => node.type === 'list' ? node.children : []);
  assert.ok(items.length, `${date}: daily source contains changes`);
  assert.ok(!tree.children.some(node => node.type === 'heading' && /^\d{1,2}:\d{2}/u.test(textContent(node))), `${date}: no timed batch headings remain`);
  return [date, items];
}));
assert.equal(changelog.querySelectorAll('.changelog-batch').length, 0, 'Changelog renders daily lists without batch sections');
const dailyUpdates = entries.map(entry => {
  const date = entry.querySelector('.changelog-date time').getAttribute('datetime');
  assert.ok(entry.querySelector('.changelog-date a')?.getAttribute('aria-label')?.includes(date), 'Date link name includes the visible date');
  assert.equal(entry.querySelectorAll('time').length, 1, `${date}: only the day is displayed`);
  const details = entry.querySelector('.changelog-body');
  const items = [...details.querySelectorAll(':scope > ul > li, :scope > ol > li')];
  assert.deepEqual(items.map(item => normalizeText(item.textContent)), sourceDays.get(date).map(item => normalizeText(textContent(item))), `${date}: daily list preserves source order and content`);
  assert.equal(entry.querySelector('.changelog-date-meta')?.textContent.replace(/最新/u, '').trim(), `${items.length} 项更新`, `${date}: count reflects the merged points`);
  for (const id of legacyChangelog[date]?.legacyIds ?? []) {
    const alias = changelog.getElementById(id);
    assert.ok(alias && entry.contains(alias), `${id}: old bookmarks still locate the corresponding day`);
  }
  return { id: entry.id, date, items, details };
});
const expectedChanges = dailyUpdates.slice(0, 3).map(day => ({ date: day.date,
  href: `${base}changelog/#${day.id}`,
  text: normalizeText(day.items.slice(0, 2).map(item => item.textContent).join(' ')),
  links: day.items.slice(0, 2).flatMap(linkHrefs),
  count: Math.min(2, day.items.length),
}));
const recentChanges = [...home.querySelectorAll('.recent-update')].map(item => {
  const summary = item.querySelector('.recent-update-summary');
  assert.equal(item.querySelectorAll('time').length, 1, 'Homepage shows one date per daily summary');
  assert.equal(item.querySelector('time').textContent, item.querySelector('time').getAttribute('datetime'), 'Homepage date omits time');
  assert.equal(item.querySelector('.recent-update-date').getAttribute('href'), item.querySelector('.recent-update-link').getAttribute('href'), 'Date and read-more link reach the same daily update');
  return { date: item.querySelector('time').getAttribute('datetime'),
    href: item.querySelector('.recent-update-link').getAttribute('href'),
    text: normalizeText(summary.textContent), links: linkHrefs(summary),
    count: summary.querySelectorAll(':scope > ul > li, :scope > ol > li').length,
  };
});
assert.deepEqual(recentChanges, expectedChanges, 'Homepage shows the latest three distinct dates with two complete, linked points per day');

const feedSource = await readFile(path.join(root, 'feed.xml'), 'utf8');
assert.match(feedSource, /^<\?xml version="1\.0" encoding="UTF-8"\?>/u, 'RSS declares its encoding');
const feed = new DOMParser().parseFromString(feedSource, 'application/xml');
assert.equal(feed.documentElement.localName, 'rss', 'RSS root is present');
assert.equal(feed.documentElement.getAttribute('version'), '2.0', 'Feed uses RSS 2.0');
assert.equal(feed.querySelector('channel > link')?.textContent, absolute(base), 'RSS channel links to the configured homepage');
assert.equal(feed.getElementsByTagName('atom:link')[0]?.getAttribute('href'), absolute(`${base}feed.xml`), 'RSS self-link uses the configured feed URL');
const feedItems = [...feed.querySelectorAll('channel > item')];
assert.equal(feedItems.length, dailyUpdates.length, 'RSS includes one item per day');
const feedGuids = new Set();
for (const [index, item] of feedItems.entries()) {
  const day = dailyUpdates[index];
  const permalink = absolute(`${base}changelog/#${day.id}`);
  assert.equal(item.querySelector('title')?.textContent, `${day.date} · 资源与站点更新`, `${day.id}: RSS uses a daily title`);
  assert.equal(item.querySelector('link')?.textContent, permalink, `${day.id}: RSS links directly to the daily update`);
  const guid = item.querySelector('guid');
  const expectedGuid = absolute(`${base}changelog/#${legacyChangelog[day.date]?.feedId ?? day.id}`);
  assert.equal(guid?.textContent, expectedGuid, `${day.id}: RSS reuses published identity or the stable daily ID`);
  assert.equal(guid?.getAttribute('isPermaLink'), 'true', `${day.id}: RSS GUID remains a permalink`);
  assert.ok(!feedGuids.has(guid.textContent), `${day.id}: RSS GUID is unique`);
  feedGuids.add(guid.textContent);
  assert.equal(item.querySelector('pubDate'), null, `${day.id}: date-only records do not invent a publication time`);
  await verifyLocalUrl(permalink, `${day.id}: RSS permalink`);
  await verifyLocalUrl(guid.textContent, `${day.id}: RSS GUID bookmark`);
  const description = item.querySelector('description')?.textContent;
  assert.ok(description, `${day.id}: RSS contains readable details`);
  const body = parseHTML(`<main>${description}</main>`).document.querySelector('main');
  assert.equal(normalizeText(body.textContent), normalizeText(day.details.textContent), `${day.id}: RSS preserves all daily updates`);
  for (const element of body.querySelectorAll('a[href],img[src]')) {
    const raw = element.getAttribute('href') ?? element.getAttribute('src');
    const url = new URL(raw);
    assert.ok(['https:', 'http:'].includes(url.protocol), `${day.id}: feed links are absolute HTTP(S) URLs`);
    if (url.origin === origin && url.pathname.startsWith(base)) await verifyLocalUrl(raw, `${day.id}: RSS content`);
  }
}

const sitemapSource = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
assert.match(sitemapSource, /^<\?xml version="1\.0" encoding="UTF-8"\?>/u, 'Sitemap declares its encoding');
const sitemap = new DOMParser().parseFromString(sitemapSource, 'application/xml');
assert.equal(sitemap.documentElement.localName, 'urlset', 'Sitemap root is present');
assert.equal(sitemap.documentElement.getAttribute('xmlns'), 'http://www.sitemaps.org/schemas/sitemap/0.9', 'Sitemap declares the standard namespace');
const sitemapUrls = [...sitemap.querySelectorAll('url > loc')].map(node => node.textContent);
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, 'Sitemap URLs are unique');
const expectedSitemapUrls = pages.filter(file => path.relative(root, file) !== '404.html')
  .map(file => absolute(base + path.relative(root, file).replace(/index\.html$/u, ''))).sort();
assert.deepEqual([...sitemapUrls].sort(), expectedSitemapUrls, 'Sitemap lists content pages and excludes error and compatibility pages');
for (const url of sitemapUrls) {
  const parsed = new URL(url);
  assert.ok(!parsed.search && !parsed.hash, 'Sitemap lists canonical pages without filters or anchors');
  await verifyLocalUrl(url, 'Sitemap');
}

const socialImage = await readFile(await verifyLocalUrl(absolute(`${base}social-card.png`), 'Open Graph image'));
assert.deepEqual(socialImage.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 'Sharing image has a PNG signature');
assert.equal(socialImage.toString('ascii', 12, 16), 'IHDR', 'Sharing image has a PNG header');
assert.equal(socialImage.readUInt32BE(16), 1200, 'Sharing image is 1200 pixels wide');
assert.equal(socialImage.readUInt32BE(20), 630, 'Sharing image is 630 pixels high');
const compressedImage = [];
let imageEnd = false;
for (let offset = 8; offset < socialImage.length;) {
  const size = socialImage.readUInt32BE(offset);
  const kind = socialImage.toString('ascii', offset + 4, offset + 8);
  assert.ok(offset + size + 12 <= socialImage.length, 'PNG chunks are complete');
  if (kind === 'IDAT') compressedImage.push(socialImage.subarray(offset + 8, offset + 8 + size));
  offset += size + 12;
  if (kind === 'IEND') { imageEnd = true; assert.equal(offset, socialImage.length, 'PNG terminates after IEND'); }
}
assert.ok(imageEnd && compressedImage.length, 'PNG contains image data and its terminating chunk');
assert.ok(inflateSync(Buffer.concat(compressedImage)).length > 0, 'PNG image data can be decompressed');
const guideIndex = documents.get(path.join(root, 'notes/index.html'));
assert.ok(guideIndex?.querySelector('h1')?.textContent.includes('知识导览'), 'The existing notes address remains the resource-guide index');
assert.deepEqual([...guideIndex.querySelectorAll('.practice a[href$="#exercise"]')].map(a => a.getAttribute('href')),
  practiceLinks, 'The guide directory and homepage list the same exercises in order');
const exercisePaths = [...guideIndex.querySelectorAll('[data-local-example]')].map(link => link.getAttribute('href'));
assert.ok(exercisePaths.length >= 12 && exercisePaths.length === new Set(exercisePaths).size);
assert.ok(searchItems.some(item => item.url === base + 'notes/#local-examples'));
const labSearch = searchItems.filter(item => item.category === '本地实验');
assert.deepEqual(labSearch.map(item => item.url).sort(), [...exercisePaths].sort());
assert.ok(documents.get(path.join(root, 'index.html')).querySelector(`a[href="${base}notes/#local-examples"]`));
assert.equal(guideIndex.querySelectorAll('[data-lab-group][hidden]').length, 0, 'No-script visitors see every example');
assert.ok(guideIndex.querySelector('.lab-filter[hidden]'));
for (const button of guideIndex.querySelectorAll('[data-lab-filter]')) {
  const group = button.dataset.labFilter;
  const matches = group === 'all' ? exercisePaths.length : guideIndex.querySelectorAll(`[data-lab-group="${group}"]`).length;
  assert.ok(matches > 0);
  assert.equal(Number(button.querySelector('span').textContent), matches);
}
for (const slug of [...primarySlugs, servingSlug]) {
  const topic = documents.get(path.join(root, 'topics', slug, 'index.html'));
  const count = guideIndex.querySelectorAll('[data-lab-topic="' + slug + '"]').length;
  assert.ok(count > 0, 'Every topic has a runnable experiment: ' + slug);
  const entry = topic.querySelector('[data-topic-labs]');
  assert.equal(entry?.getAttribute('href'), base + 'notes/?topic=' + slug + '#local-examples');
  assert.ok(entry.textContent.includes('· ' + count + ' 项'));
  assert.ok(guideIndex.querySelector('#lab-topic option[value="' + slug + '"]'));
}
const reportInputs = [];
for (const href of exercisePaths) {
  const [route, id] = href.split('#');
  const page = documents.get(path.join(root, route.slice(base.length), 'index.html'));
  assert.equal(page?.querySelector('[data-lab-shortcut]')?.getAttribute('href'), '#' + id, 'Profile shortcut targets the same experiment');
  const heading = page?.getElementById(decodeURIComponent(id));
  assert.ok(heading?.matches('.prose h2, .prose h3'), href + ' must point at a section');
  let sibling = heading.nextElementSibling;
  while (sibling && !sibling.matches('h2, h3, pre')) sibling = sibling.nextElementSibling;
  assert.ok(sibling?.matches('pre') && sibling.querySelector('code'), href + ' must still contain sample code');
  if (/\/resources\/(vllm|keda)\/$/u.test(route)) {
    const rows = sibling.querySelector('code').textContent.split('\n').filter(line => line.trim().startsWith('Row('));
    assert.ok(rows.length > 0, href + ' must include the report sample');
    reportInputs.push(rows);
  }
}
assert.equal(reportInputs.length, 2);
assert.deepEqual(reportInputs[0], reportInputs[1], 'The two report experiments use identical request data');
const noteFiles = (await readdir('../notes')).filter(file => file.endsWith('.md') && file.toLowerCase() !== 'readme.md');
const notePaths = new Set(noteFiles.map(file => `${base}notes/${file.slice(0, -3)}/`));
const guideIndexLinks = [...guideIndex.querySelectorAll('.guide-list h2 a')].map(link => link.getAttribute('href'));
assert.equal(guideIndexLinks.length, notePaths.size, 'Guide index includes each Markdown guide once');
assert.deepEqual(new Set(guideIndexLinks), notePaths, 'Guide index links to all source guides');
const featuredPaths = new Set(featuredGuides.map(guide => guide.getAttribute('href')));
const additionalGuidePaths = [...home.querySelectorAll('.additional-guides a')].map(link => link.getAttribute('href'));
const expectedAdditionalGuides = new Set([...notePaths].filter(href => !featuredPaths.has(href)));
assert.equal(additionalGuidePaths.length, expectedAdditionalGuides.size, 'Homepage supplementary guides have no duplicates');
assert.deepEqual(new Set(additionalGuidePaths), expectedAdditionalGuides, 'New guides are automatically exposed on the homepage');
assert.deepEqual(additionalGuidePaths, guideIndexLinks.filter(href => !featuredPaths.has(href)), 'Homepage follows the directory order');
for (const href of notePaths) {
  const guide = documents.get(path.join(root, href.slice(base.length), 'index.html'));
  assert.ok(guide, `${href}: guide page must be generated`);
  const chapterLinks = [...guide.querySelectorAll('.guide-nav-group .note-link')];
  assert.deepEqual(chapterLinks.map(link => link.getAttribute('href')), guideIndexLinks, 'Article navigation follows the directory order');
  assert.deepEqual(chapterLinks.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.getAttribute('href')), [href]);
  const searchMatches = searchItems.filter(item => item.url === href);
  assert.equal(searchMatches.length, 1, `${href}: global search includes each guide once`);
  assert.equal(searchMatches[0].title, guide.querySelector('h1').textContent, `${href}: search title matches the article`);
  assert.ok(searchMatches[0].body?.length > searchMatches[0].description.length, `${href}: search includes the article text`);
  const related = guideTopics.get(href);
  const expectedTarget = related?.size === 1 ? [...related][0] : `${base}resources/`;
  assert.deepEqual([...guide.querySelectorAll('.document-navigation a')].map(link => link.getAttribute('href')), [`${base}notes/`, expectedTarget], `${href}: footer links to the guide index and its unique associated topic or the resource library`);
}
for (const [file, document] of documents) {
  const reader = document.querySelector('[data-reading-page]');
  if (reader) {
    const navs = [...reader.querySelectorAll('[data-reading-toc]')];
    if (navs.length) {
      assert.equal(navs.length, 2, `${file}: both desktop and mobile contents are available`);
      const links = navs.map(nav => [...nav.querySelectorAll('a')].map(link => link.getAttribute('href')));
      assert.deepEqual(links[0], links[1], `${file}: mobile and desktop contents point to identical anchors`);
      assert.equal(links[0].length, new Set(links[0]).size, `${file}: contents anchors are unique`);
      assert.ok(links[0].every(href => href.startsWith('#') && document.getElementById(decodeURIComponent(href.slice(1)))), `${file}: all reading targets exist`);
      assert.equal(reader.querySelector('.mobile-toc-return')?.getAttribute('href'), '#page-toc');
      assert.ok(reader.querySelector('#page-toc'));
    }
  }
  if (path.relative(root, file).startsWith(`notes${path.sep}`)) {
    assert.ok(!document.querySelector('.reading-navigation'), `${file}: resource guides do not have an automatic article sequence`);
    assert.ok(!document.querySelector('main').textContent.includes('研究笔记'), `${file}: guides use the resource-focused positioning`);
  }
}
assert.deepEqual(problems,[],'Generated site link/semantic checks');
console.log(`Verified ${pages.length} HTML pages, ${checkedLinks} internal links/assets, ${sourceCount} resource anchors/cards, ${profiles.length} resource introductions, ${dailyUpdates.length} daily updates, RSS, sitemap, and the sharing PNG.`);
