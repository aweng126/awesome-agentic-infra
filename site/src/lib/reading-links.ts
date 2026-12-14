import { parseHTML } from 'linkedom';
import { sitePath, type Note, type Topic } from './content';
import { canonicalUpdateUrl } from './update-discovery';

type Destination = { label: string; href: string };

/** Link an article to the precise passage where the editor cited its source. */
export function readingLinks(notes: Note[], topics: Topic[]) {
  const links = new Map<string, Destination[]>();
  function index(html: string, path: string, name: string, initial='') {
    const {document} = parseHTML('<main>'+html+'</main>');
    let section=initial;
    let label=name;
    for(const element of document.querySelectorAll('h2[id], h3[id], a[href]')) {
      if(element.localName!=='a'){
        section='#'+element.id;
        label=name+' · '+element.textContent;
        continue;
      }
      const url=element.getAttribute('href')!;
      const key=url.startsWith(sitePath('resources/')) ? url.split(/[?#]/u)[0] : canonicalUpdateUrl(url);
      if(!key) continue;
      const destinations=links.get(key) ?? [];
      const milestone = element.closest('.milestones li[id]');
      const href = path + (milestone ? '#' + milestone.id : section);
      if (!destinations.some(d => d.href === href)) destinations.push({ label, href });
      links.set(key,destinations);
    }
  }
  for(const n of notes) index(n.html,sitePath('notes/'+n.slug+'/'),n.title.split('：')[0]);
  for(const t of topics) index(t.introHtml,sitePath('topics/'+t.slug+'/'),t.zhTitle,'#topic-guide');
  return links;
}
