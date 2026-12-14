import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesQuery, matchesResource, searchRank, prepareSearch, searchHighlights, searchItemsForQuery, searchResultExcerpt, createSearchIndexLoader, isSearchItem, type SearchItem } from './search';
import { guidePaths, scenarios } from './guide-paths';
import { getResources, getNotes, sitePath, markdownSearchText } from './content';
import { exercises } from './guide-exercises';
import { getSearchIndex, indexedProse } from './search-index';

test('search supports Chinese, case-insensitive text, full-width and multiple terms', () => {
  assert.equal(matchesQuery('MCP 工具协议 Model Context Protocol', 'ｍｃｐ 工具'), true);
  assert.equal(matchesQuery('长期记忆与上下文', '记忆'), true);
  assert.equal(matchesQuery('MCP 工具协议', 'mcp sandbox'), false);
  assert.equal(matchesQuery('anything', '   '), true);
});

test('exact names rank before mentions and catalog aliases expose Chinese discovery terms', async () => {
  const names = ['E2B integration', 'Using E2B', 'E2B', 'Sandbox'];
  assert.deepEqual(names.sort((a, b) => searchRank(b, 'ｅ２ｂ') - searchRank(a, 'ｅ２ｂ')), ['E2B', 'E2B integration', 'Using E2B', 'Sandbox']);
  const resources = await getResources();
  for (const [slug, term] of [['volcengine-agentkit-runtime', '字节'], ['e2b', '沙盒'], ['langgraph', '检查点']]) {
    const resource = resources.find(item => item.slug === slug)!;
    assert.ok(matchesQuery([resource.name, ...resource.aliases, ...resource.keywords].join(' '), term), `${slug}: ${term}`);
  }
  const resource = { search: 'Sandbox 沙箱', topic: 'sandbox', type: 'project', role: 'sandbox-service', delivery: 'managed' };
  const filters = { query: '沙箱', topic: 'sandbox', type: 'project', role: 'sandbox-service', delivery: 'managed' };
  assert.equal(matchesResource(resource, filters), true);
  assert.equal(matchesResource(resource, { ...filters, delivery: 'self-hosted' }), false);
  assert.equal(matchesResource(resource, { ...filters, role: 'isolation-runtime' }), false);
});
test('topic, type, and text constraints intersect instead of overriding each other', () => {
  const resource = {search:'MemGPT memory 记忆',topic:'memory-and-context',type:'paper'};
  assert.equal(matchesResource(resource,{query:'记忆',topic:'memory-and-context',type:'paper'}),true);
  assert.equal(matchesResource(resource,{query:'记忆',topic:'all',type:'project'}),false);
  assert.equal(matchesResource(resource,{query:'',topic:'sandbox-and-execution',type:'paper'}),false);
  assert.equal(matchesResource(resource,{query:'',topic:'all',type:'all'}),true);
});

test('capability filter uses confirmed IDs only, not free-text mentions or missing records', () => {
  const resource = { search: '执行追踪分析', topic: 'observability', type: 'project', capabilities: ['trace-analysis'] };
  const filters = { query: '', topic: 'all', type: 'all', capability: 'trace-analysis' };
  assert.equal(matchesResource(resource, filters), true);
  assert.equal(matchesResource({ ...resource, capabilities: [] }, filters), false);
  assert.equal(matchesResource({ ...resource, capabilities: undefined }, filters), false);
  assert.equal(matchesResource(resource, { ...filters, topic: 'other' }), false);
  assert.equal(matchesResource(resource, { ...filters, capability: 'all' }), true);
});

test('global search ranks exact aliases before incidental mentions and supports terms spread between metadata and body', () => {
  const common = { url: '/example/', category: '资料', description: '背景介绍', keywords: '' };
  const exact: SearchItem = { ...common, title: 'MCP' };
  const alias: SearchItem = { ...common, title: 'Model Context Protocol', aliases: ['MCP'] };
  const mention: SearchItem = { ...common, title: '另一篇资料', body: '文档介绍 MCP 以及具体的上下文范围。' };
  assert.deepEqual(searchItemsForQuery([mention, alias, exact], 'ｍｃｐ'), [exact, alias, mention]);
  assert.equal(searchResultExcerpt(mention, 'MCP').bodyMatch, true);
  assert.match(searchResultExcerpt(mention, 'MCP').text, /上下文范围/);
  assert.equal(searchResultExcerpt(alias, 'MCP').bodyMatch, false);
  assert.deepEqual(searchItemsForQuery([mention, alias, exact], '资料 上下文'), [mention]);
  assert.deepEqual(searchItemsForQuery([mention, alias, exact], '没有匹配'), []);
  assert.deepEqual(searchItemsForQuery([mention, alias, exact], ''), [mention, alias, exact]);
});

test('public search index exposes prose across guides and project profiles, excluding raw HTML and diagram source', async () => {
  assert.equal(markdownSearchText('# 标题\n\n文字 [链接](https://example.org)\n\n```mermaid\nflowchart TD\n```\n\n<div>secret marker</div>\n\n| 左 | 右 |\n| --- | --- |\n| 中 | 文 |'), '标题 文字 链接 左 右 中 文');
  const items = await getSearchIndex();
  assert.ok(items.every(isSearchItem));
  const guide = items.find(item => item.url.endsWith('/notes/agentic-infra-reference-architecture/'))!;
  assert.ok(guide.body?.includes('人工交接方式'));
  assert.ok(searchItemsForQuery(items, '人工交接方式').includes(guide));
  assert.equal(searchResultExcerpt(guide, '人工交接方式').bodyMatch, true);
  const project = items.find(item => item.url.endsWith('/resources/pi/'))!;
  assert.ok(project.body?.includes('核心概念与工作方式'));
  assert.ok(items.filter(item => item.external).every(item => !item.body));
  assert.equal(isSearchItem({ ...project, aliases: [3] }), false);
});

test('lazy index loader shares an in-flight request and permits retry after a failure', async () => {
  let calls = 0;
  const loader = createSearchIndexLoader(async () => {
    calls++;
    if (calls === 1) throw new Error('offline');
    return [];
  });
  assert.equal(calls, 0);
  const first = loader();
  assert.equal(first, loader());
  await assert.rejects(first, /offline/);
  const second = loader();
  assert.equal(second, loader());
  await second;
  await loader();
  assert.equal(calls, 2);
});

test('topic prose, guide sections and common engineering expressions are discoverable', async () => {
  const items = await getSearchIndex();
  assert.ok(searchItemsForQuery(items,'Infire').some(i=>i.url.endsWith('/topics/inference-and-model-serving/')));
  assert.equal(searchItemsForQuery(items,'记忆与上下文')[0].category,'技术主题');
  assert.ok(searchItemsForQuery(items,'核心概念速查')[0].url.includes('/#'));
  assert.equal(searchItemsForQuery(items,'交互演练').filter(i=>i.url.endsWith('/#exercise')).length, exercises.length);
  assert.ok(searchItemsForQuery(items,'交互演练 冷启动')[0].url.endsWith('deployment-capacity/#exercise'));
  assert.ok(searchItemsForQuery(items,'交互演练 可靠性')[0].url.endsWith('observability-evaluation-landscape/#exercise'));
  assert.ok(searchItemsForQuery(items,'本地实验 Python')[0].url.endsWith('notes/#local-examples'));
  assert.ok(searchItemsForQuery(items,'本地实验 工作树').some(i => i.url.endsWith('/qwen-code/#实验对照提交暂存区和两个工作目录')));
  assert.ok(searchItemsForQuery(items,'本地实验 RAG')[0].url.endsWith('/rag-paper/#实验答案正确时再查一遍引用'));
  assert.ok(searchItemsForQuery(items,'用四道题分别验收')[0].url.endsWith('/retrieval-evaluation/#用四道题分别验收'));
  assert.ok(searchItemsForQuery(items,'本地实验 CSV')[0].url.includes('/e2b/#实验'));
  assert.ok(searchItemsForQuery(items,'本地实验 A2A')[0].url.endsWith('/a2a/#实验让两份报告各归其位'));
  assert.ok(searchItemsForQuery(items,'本地实验 CodeBuddy')[0].url.endsWith('/codebuddy-code/#实验核对-sdk-包里的-cli-版本'));
  assert.ok(searchItemsForQuery(items,'本地实验 Pi')[0].url.includes('resources/pi/#实验'));
  assert.ok(searchItemsForQuery(items,'LangGraph 重启进程')[0].url.includes('resources/langgraph/#实验'));
  assert.ok(searchItemsForQuery(items,'本地实验 Node.js').filter(item => item.category === '本地实验').length >= 3);
  assert.ok(matchesQuery('持久工作流引擎','长任务'));
  assert.ok(matchesQuery('执行环境隔离','沙箱隔离'));
  assert.ok(matchesQuery('Checkpoint','任务恢复'));
  assert.ok(!matchesQuery('会话列表','任务恢复'));
});

test('body results land on the matching rendered section, without indexing diagrams or samples', () => {
  const data = indexedProse('<p>导语</p><h2 id="one">ＨＴＴＰ</h2><p>第一段</p><pre>hidden</pre><h3 id="two">后续</h3><p>模拟回执</p>');
  const item = {title:'Example', url:'/x/', keywords:'', category:'导览', description:'说明', ...data};
  assert.doesNotMatch(item.body,/hidden/);
  assert.equal(searchResultExcerpt(item,'导语').section, undefined);
  assert.equal(searchResultExcerpt(item,'第一段').section,'one');
  assert.equal(searchResultExcerpt(item,'模拟回执').section,'two');
  assert.equal(isSearchItem({...item,sections:[[0,null]]}),false);
  assert.equal(searchResultExcerpt(item,'Example').section,undefined);
});

test('prepared search keeps stable ties, aliases and related terms across consecutive queries', () => {
  const common = { url: '/example/', category: '实验', description: '人工审批', keywords: '' };
  const first = { ...common, title: 'A', body: '如何在另一个进程继续', aliases: ['MCP'] };
  const second = { ...common, title: '工具', body: 'MCP 测试' };
  const find = prepareSearch([second, first]);
  assert.deepEqual(find('  ｍＣＰ '), [first, second]);
  assert.deepEqual(find('人工介入 进程'), [first]);
  assert.deepEqual(find('人工介入'), [second, first]);
  assert.deepEqual(find(''), [second, first]);
  const match = searchResultExcerpt(first, '人工介入 进程');
  assert.equal(match.bodyMatch, true);
  assert.match(match.text, /进程/);
});

test('highlight ranges respect full-width text, literal punctuation, synonyms and original character boundaries', () => {
  function marks(original: string, query: string) {
    return searchHighlights(query)(original).map(([from, to]) => original.slice(from, to));
  }
  assert.deepEqual(marks('…请阅读 ＭＣＰ 和 MCP…','mcp'), ['ＭＣＰ', 'MCP']);
  assert.deepEqual(marks('…🙂任务恢复与检查点…','恢复 任务恢复'), ['任务恢复', '检查点']);
  assert.deepEqual(marks('C++ [.*] and <img>', 'C++ [.*] <img>'), ['C++', '[.*]', '<img>']);
  assert.deepEqual(marks('表情 🌿 ﬃ，Cafe\u0301', 'ff café'), ['ﬃ', 'Cafe\u0301']);
  assert.deepEqual(marks('ABCD', 'A'), []);
  assert.deepEqual(marks('一张图', '图'), ['图']);
  assert.deepEqual(marks('MCP', ' '), []);
});

test('visible scenario and guide labels lead to their original chapter or guide', async () => {
  const find = prepareSearch(await getSearchIndex());
  for (const [, label,, anchor] of scenarios) {
    assert.equal(find(label)[0]?.url, sitePath('notes/agentic-infra-reference-architecture/#' + anchor), label);
  }
  for (const group of guidePaths(await getNotes())) {
    for (const { label, slug } of group.guides) {
      const first = find(label)[0];
      assert.equal(first?.url, sitePath('notes/' + slug + '/'), label);
      assert.equal(searchResultExcerpt(first, label).section, undefined);
    }
  }
});

test('questions suggest relevant sections only after a direct miss, with no change to the index', async () => {
  const index = await getSearchIndex();
  const find = prepareSearch(index);
  for (const [target, ...queries] of [
    ['durable-execution/#用故障位置决定恢复路径', '任务中断后怎么继续', '工作流断了还能接着跑吗？'],
    ['sandbox-execution-landscape/#环境状态与任务状态', '沙箱重启后文件还在吗', '重建容器能保留工作区么'],
    ['retrieval-evaluation/#从错误引用往回查', '回答正确但引用错了', '答案没问题，出处却对不上'],
    ['tools-protocols/#对照两种协作方式', '应该用 MCP 还是 A2A', 'Ａ２Ａ跟ｍｃｐ怎么选'],
    ['inference-serving/#从一条任务时间线开始', '首字快了为什么总时间没变', 'TTFT 降了但端到端没变'],
    ['deployment-capacity/#同样花十分钟为什么处理办法不同', '加机器能清掉队列积压吗', '扩容以后排队还是降不下来'],
    ['observability-evaluation-landscape/#exercise', '怎么判断多次运行都成功', '如何衡量每次都通过的概率'],
    ['security-governance/#人工确认应对应哪份内容', '审批之后内容改了怎么办', '确认后还能换收款人吗'],
  ]) {
    for (const query of queries) {
      const item = find(query)[0];
      assert.equal(item?.url, sitePath('notes/' + target), query);
      assert.ok(item.suggested && item.description === item.question?.hint);
    }
  }
  assert.ok(find('MCP').every(item => !item.suggested));
  assert.equal(find('我重启以后喜欢看什么文件呢').length, 0);
  assert.ok(index.every(item => !('suggested' in item)));
  const exact = { ...index[0], title: '为什么引用错了' };
  assert.deepEqual(prepareSearch([...index, exact])(exact.title), [exact]);
  assert.equal(isSearchItem({ ...exact, question: {groups: [[], ['']], hint: '空'} }), false);
});
