// Manual post-deploy check. Only URLs in this build's sitemap may be requested.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DOMParser, parseHTML } from 'linkedom';
import { setTimeout as delay } from 'node:timers/promises';

const { base, origin } = JSON.parse(await readFile(new URL('../site.config.json', import.meta.url), 'utf8'));
const root = new URL(base, origin);
const sitemap = new DOMParser().parseFromString(await readFile('dist/sitemap.xml', 'utf8'), 'text/xml');
const pages = new Map();
for (const loc of sitemap.querySelectorAll('loc')) {
  const url = new URL(loc.textContent);
  if (url.origin !== root.origin || !url.pathname.startsWith(base) || !url.pathname.endsWith('/') || url.search || url.hash) {
    throw new Error('Unexpected sitemap entry: ' + url);
  }
  const route = url.pathname.slice(base.length);
  pages.set(route, url);
}
if (!pages.has('')) throw new Error('The sitemap must include the homepage');

const args = process.argv.slice(2);
const all = args.length === 1 && args[0] === '--all';
const routes = all ? [...pages.keys()] : [...new Set((args.length ? args : ['/']).map(arg => {
  const route = arg === '/' ? '' : arg.replace(/\/?$/u, '/');
  if (!pages.has(route)) throw new Error('Unknown page. Use paths such as /, compare/ or resources/cedar/. Received ' + arg);
  return route;
}))];

function snapshot(html) {
  const { document } = parseHTML(html);
  const main = document.querySelector('main');
  if (!main?.querySelector('h1')?.textContent.trim() || !document.title) {
    throw new Error('empty or incomplete HTML');
  }
  return {
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    content: main.textContent.replace(/\s+/gu, ' ').trim(),
    links: JSON.stringify([...main.querySelectorAll('a[href]')].map(link => link.getAttribute('href'))),
  };
}

async function verify(route) {
  const url = pages.get(route);
  const expected = snapshot(await readFile(path.join('dist', route, 'index.html'), 'utf8'));
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const actual = snapshot(await response.text());
  for (const key of Object.keys(expected)) {
    if (expected[key] !== actual[key]) throw new Error(key + ' differs from local build');
  }
}

let pending = routes;
for (let attempt = 1; attempt <= 3 && pending.length; attempt++) {
  const failed = [];
  const queue = [...pending];
  async function worker() {
    while (queue.length) {
      const route = queue.shift();
      try {
        await verify(route);
      } catch (error) {
        failed.push(route);
        console.error('Attempt', attempt, route || '/', error.message, error.cause?.code ?? '');
      }
    }
  }
  await Promise.all(Array.from({length: Math.min(3, queue.length)}, worker));
  pending = failed;
  if (pending.length && attempt < 3) await delay(2000 * attempt);
}
console.log('Verified', routes.length - pending.length, 'of', routes.length, 'published pages at', root.href);
if (pending.length) process.exitCode = 1;
