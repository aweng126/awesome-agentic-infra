import { getTopics, getResources, getNotes, getSources, getIndustry, getResourceProfiles, sitePath, resourcePath, resourceGuideLabel } from './content';
import { roleLabels, deliveryLabels, capabilityLabels } from './resource-taxonomy';
import { parseHTML } from 'linkedom';
import { comparableGroups } from './resource-comparison';
import { comparisonCase } from './comparison-cases';
import { exercises, localExercises } from './guide-exercises';
import { architectureSlug, isHandoff } from './report-steps';
import { guideQuestion } from './guide-questions';
import { scenarios, guidePaths } from './guide-paths';
import type { SearchItem } from './search';

// Keep one record per page. Link excerpts to rendered headings, including
// repeated titles and non-ASCII anchors, without shipping the body twice.
export function indexedProse(html: string) {
  const { document } = parseHTML('<article>' + html + '</article>');
  const sections: [number, string][] = [];
  let body = '';
  let offset = 0;
  let section = '';
  function append(block: Element, anchor: string) {
    if (block.localName === 'pre' || block.classList.contains('article-diagram')) return;
    block.querySelectorAll('pre, .article-diagram').forEach(el => el.remove());
    const text = (block.textContent ?? '').replace(/\s+/gu, ' ').trim();
    if (!text) return;
    if (body) { body += ' '; offset++; }
    if (anchor && anchor !== sections.at(-1)?.[1]) sections.push([offset, anchor]);
    offset += text.normalize('NFKC').toLocaleLowerCase().length;
    body += text;
  }
  for (const block of document.querySelectorAll('article > *')) {
    if (block.id && /^h[23]$/u.test(block.localName)) section = block.id;
    if (block.matches('.milestones, .year-summaries')) {
      for (const row of block.children) {
        row.querySelectorAll('.milestone-news, .milestone-year').forEach(link => link.remove());
        append(row, row.id);
      }
    } else append(block, section);
  }
  return { body, sections };
}

/** Generate once as a static JSON asset rather than embedding it in every page. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  const [resources, notes, sources, industry, topics, profiles] = await Promise.all([
    getResources(), getNotes(), getSources(), getIndustry(), getTopics(), getResourceProfiles(),
  ]);
  const guideLabels = new Map(guidePaths(notes).flatMap(group => group.guides.map(n => [n.slug, n.label] as const)));
  const scenarioLabels = new Map<string, string>(scenarios.map(([, label,, anchor]) => [anchor, label]));
  const bodies = new Map(profiles.map(r => [r.slug, indexedProse(r.html)]));
  return [
    {title:'资源库', description:'按主题、类型、角色与能力查找项目、论文、协议和文章。', category:'站点导航', url:sitePath('resources/'), keywords:'项目 全部资料 筛选 library'},
    {title:'我的收藏', description:'在当前浏览器中查找已收藏的资源。', category:'站点导航', url:sitePath('resources/?favorites=1'), keywords:'收藏夹 书签 favorites bookmarks'},
    {title:'知识导览', description:'从领域划分了解基础设施，通过方案全景浏览开发框架、Agent Harness、运行平台与 Agent 产品。', category:'站点导航', url:sitePath('notes/'), keywords:'领域 概览 全景 方案 总览 导览 guides landscape'},
    {
      title: '本地实验', category: '站点导航', url: sitePath('notes/#local-examples'),
      description: '核对发布包版本，用合成样例验证推理耗时、队列积压、任务恢复、会话查询、索引重载、授权和评分。可直达代码与预期结果。',
      keywords: ['动手实践 示例代码 脚本 无需密钥 代码示例', ...new Set(localExercises.map(lab => lab.tool.split(' ')[0]))].join(' '),
    },
    ...localExercises.map(({slug,section,name,title,tool,result}) => ({
      title: `${name} · ${title}`, category: '本地实验', url: sitePath(`resources/${slug}/#${section}`),
      description: `${tool} · ${result}`, keywords: `${tool} 实验 示例代码 脚本 复现 无需密钥`,
    })),
    {title:'同类方案对比', description:'按资源角色对照项目定位、交付形态、许可与最近核验日期。', category:'站点导航', url:sitePath('compare/'), keywords:'选型 对比 比较 同类 交付 compare'},
    {title:'技术主题', description:'从核心执行、跨领域能力和模型服务开始，进入相关资源、专题与方案对比。', category:'站点导航', url:sitePath('topics/'), keywords:'主题 导航 项目 topics'},
    {title:'关联基础设施', description:'了解 Agent 与推理、模型服务基础设施的连接。', category:'站点导航', url:sitePath('topics/inference-and-model-serving/'), keywords:'模型 推理 serving 关联'},
    {title:'信息源', description:sources.description, category:'站点导航', url:sitePath('sources/'), keywords:'博客 常读 关注 来源 动态 研究 releases blog sources'},
    {title:'行业动态', description:industry.description, category:'站点导航', url:sitePath('industry/'), keywords:'行业动态 技术进展 原文 核验 industry'},
    {title:'更新日志', description:'查看最近新增的资源、内容更新与站点改进。', category:'站点导航', url:sitePath('changelog/'), keywords:'更新 最近更新 新增 changelog updates'},
    {
      title: '自建和托管的交付成本', category: '成本演练', url: sitePath('compare/#delivery-cost'),
      description: '试算每份合格报告的成本，调整任务量、迁移投入、运维和验收率。',
      keywords: '自建与托管 成本测算 单位成本 交付成本 迁移成本 选型 计算器',
    },
    ...comparableGroups(resources).flatMap(({role, label, resources: members}) => {
      const example = comparisonCase(role);
      if (!example) return [];
      return [{
        title: label + '对比', description: example.question, category: '方案对比',
        url: sitePath('compare/#role-' + role),
        body: [example.baseline, example.trigger, example.migration, example.outcome].join(' '),
        keywords: ['同类 验证 选型 迁移', ...example.checks.map(([id]) => capabilityLabels[id]), ...members.map(r => r.name)].join(' '),
      }];
    }),
    ...exercises.map(({slug,title,description,keywords}) => ({
      title, description, category: '专题章节', question: guideQuestion(slug, 'exercise'), keywords: '交互演练 动手实验 ' + keywords,
      url: sitePath(`notes/${slug}/#exercise`),
    })),
    ...topics.map(t => ({
      title:t.zhTitle, description:t.description, category:'技术主题', url:sitePath(`topics/${t.slug}/`),
      aliases:[t.title], keywords:t.learningNotes.map(n=>n.title).join(' '), ...indexedProse(t.introHtml),
    })),
    ...notes.flatMap(n => n.headings.filter(h => h.depth === 2 || (n.slug === architectureSlug && isHandoff(h.text))).map(h=>({
      title:h.text, category:'专题章节', description:n.title,
      keywords: isHandoff(h.text) ? '售后周报 R-17 R17 交接 复盘' : '',
      question:guideQuestion(n.slug, h.id),
      ...(n.slug === architectureSlug && scenarioLabels.has(h.id)
        ? { aliases: [scenarioLabels.get(h.id)!] } : {}),
      url:sitePath(`notes/${n.slug}/#${h.id}`),
    }))),
    ...resources.map(r => ({
      title:r.name, description:r.description, category:r.topicZhTitle, url:resourcePath(r), aliases:r.aliases,
      keywords:[r.topicTitle, r.type, r.maintainer, r.form, ...r.keywords,
        ...r.capabilities.flatMap(item => [capabilityLabels[item.id], item.scope]),
        r.role && roleLabels[r.role], r.delivery && deliveryLabels[r.delivery]].filter(Boolean).join(' '),
      ...bodies.get(r.slug),
    })),
    ...notes.map(n => ({
      title:n.title, description:n.description, category:resourceGuideLabel(n.slug),
      url:sitePath(`notes/${n.slug}/`), keywords:'资源导览 方案总览 guide',
      aliases: [guideLabels.get(n.slug)!, ...(n.evolution ? ['时间线', '技术演进', '发展历程', '技术史', '里程碑', '演变', 'timeline', 'evolution'] : [])],
      ...indexedProse(n.html),
    })),
    ...industry.editions.flatMap(edition => edition.items.map(item => ({
      ...(item.practice ? { body: '影响范围 ' + item.practice.audience + ' 复测建议 ' + item.practice.check } : {}),
      title:item.title, description:item.summary, category:`行业动态 · ${item.topicLabel}`,
      url:sitePath(`industry/#${item.id}`), keywords:`${item.topicLabel} ${item.sourceDate} ${edition.date} ${new URL(item.source).hostname}`,
    }))),
    ...sources.groups.flatMap(group => group.entries.map(entry => ({
      title:entry.name, description:entry.description, category:`信息源 · ${group.title}`, url:entry.url,
      keywords:'信息源 博客 关注 blog sources', external:true,
    }))),
  ];
}
