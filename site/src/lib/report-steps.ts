import { parseHTML } from 'linkedom';
import { scenarios } from './guide-paths';

export const architectureSlug = 'agentic-infra-reference-architecture';
export const isHandoff = (text: string) => /^交接[一二三四]：/u.test(text);

// The GitHub article contains the full decisions as a numbered list. Render
// the same list as native disclosures without moving any heading or anchor.
export function prepareReport(html: string) {
  const { document } = parseHTML('<article>' + html + '</article>');
  const root = document.querySelector('article')!;
  const steps = [...root.querySelectorAll('h3')].filter(h => isHandoff(h.textContent ?? ''));
  if (steps.length !== scenarios.length) throw new Error('参考架构中每个场景都应有一段周报交接');
  steps.forEach((heading, i) => {
    let chapter = heading.previousElementSibling;
    while (chapter && chapter.localName !== 'h2') chapter = chapter.previousElementSibling;
    const lead = heading.nextElementSibling;
    const list = lead?.nextElementSibling;
    if (chapter?.id !== scenarios[i][3] || lead?.localName !== 'p'
      || list?.localName !== 'ol' || list.children.length !== 3) {
      throw new Error('检查交接场景的说明和三个选项：' + heading.textContent);
    }
    list.setAttribute('data-handoff', heading.id);
    list.setAttribute('aria-labelledby', heading.id);
    list.classList.add('handoff');
    lead.classList.add('handoff-record');
    for (const option of list.children) {
      const title = option.firstElementChild;
      if (!title?.matches('strong') || !title.textContent || !title.nextSibling?.textContent?.trim()) {
        throw new Error('每种处理方式需要加粗的标题及后果：' + heading.id);
      }
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      const outcome = document.createElement('p');
      summary.append(title);
      while (option.firstChild) outcome.append(option.firstChild);
      details.append(summary, outcome);
      option.append(details);
    }
  });
  return root.innerHTML;
}
