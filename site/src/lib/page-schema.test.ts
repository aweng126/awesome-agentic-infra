import assert from 'node:assert/strict';
import test from 'node:test';
import { pageSchema, serializePageSchema } from './page-schema';

test('structured page metadata describes the canonical page and real review and breadcrumb links only', () => {
  const canonical = new URL('https://blog.kingwen.cn/awesome-agentic-infra/resources/langgraph/');
  const schema = pageSchema({ title: 'LangGraph', description:'相关框架介绍', canonical, reviewedAt:'2026-12-03',
    breadcrumbs:[{ name:'首页', href:'/awesome-agentic-infra/' },{ name:'资源库', href:'/awesome-agentic-infra/resources/' },{ name:'LangGraph', href:canonical.href }] });
  assert.equal(schema['@graph'][0]['@type'],'WebSite');
  assert.equal(schema['@graph'][1].url,canonical.href);
  const page = schema['@graph'][1];
  assert.ok('lastReviewed' in page);
  assert.equal(page.lastReviewed,'2026-12-03');
  const crumbs = schema['@graph'][2].itemListElement!;
  assert.deepEqual(crumbs.map(c => c.position),[1,2,3]);
  assert.equal(crumbs.at(-1)?.item,canonical.href);
  const plain = pageSchema({ title:'</script>测试', description:'介绍', canonical });
  assert.ok(!('lastReviewed' in plain['@graph'][1]));
  assert.equal(plain['@graph'].length,2);
  assert.ok(!serializePageSchema(plain).includes('</script>'));
});
