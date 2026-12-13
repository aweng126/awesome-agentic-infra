import { createHash } from 'node:crypto';
import { renderMermaidSVG } from 'beautiful-mermaid';
import type { Element as HtmlElement, ElementContent, Properties, Root, Text } from 'hast';
import { parseHTML } from 'linkedom';
import { visit, SKIP } from 'unist-util-visit';

function element(tagName: string, properties: Properties, children: ElementContent[] = []): HtmlElement {
  return { type: 'element', tagName, properties, children };
}
function text(value: string): Text { return { type: 'text', value }; }

// Rebuild a small set of geometry and text as HAST. Never admit raw markup,
// generated stylesheets, web fonts, links or event handlers into article HTML.
const shapes = new Set('svg defs marker polygon polyline line rect g text tspan'.split(' '));
const geometry = new Set(('x y x1 x2 y1 y2 rx ry dy points width height refX refY markerWidth markerHeight viewBox ' +
  'font-size font-weight stroke-width stroke-dasharray').split(' '));
const marker = /^(?:arrowhead(?:-start)?|seq-arrow(?:-open)?|lost)$/u;

function drawing(source: Element, prefix: string): HtmlElement {
  const name = source.localName;
  if (!shapes.has(name)) throw new Error('Unsupported diagram shape: ' + name);
  const props: Properties = {};
  for (const { name: attr, value } of source.attributes) {
    if (geometry.has(attr)) {
      if (!/^[\d., \-]+$/u.test(value)) throw new Error('Unexpected diagram coordinate');
      props[attr] = value.replace(/-?\d+\.\d+/gu, number => String(+Number(number).toFixed(2)));
    } else if (attr === 'fill' || attr === 'stroke') {
      if (!/^(?:none|var\(--[a-z_-]+\))$/u.test(value)) throw new Error('Unexpected diagram paint');
      props[attr] = value;
    } else if (attr === 'marker-start' || attr === 'marker-end') {
      const ref = value.match(/^url\(#([\w-]+)\)$/u)?.[1];
      if (!ref || !marker.test(ref)) throw new Error('Unexpected diagram reference');
      props[attr] = 'url(#' + prefix + '-' + ref + ')';
    } else if (attr === 'id' && name === 'marker' && marker.test(value)) {
      props.id = prefix + '-' + value;
    } else if (attr === 'class' && /^[a-z-]+$/u.test(value)) {
      props['data-part'] = value;
    } else if (attr === 'orient') {
      // The start marker is already mirrored, so rotating it twice hides it inside the node.
      props.orient = 'auto';
    } else if (attr === 'text-anchor' || attr === 'stroke-linejoin') {
      props[attr] = value;
    }
  }
  const children: ElementContent[] = [];
  for (const child of source.childNodes) {
    if (child.nodeType === 3 && (name === 'text' || name === 'tspan')) children.push(text(child.textContent ?? ''));
    if (child.nodeType === 1 && (child as Element).localName !== 'style') children.push(drawing(child as Element, prefix));
  }
  return element(name, props, children);
}

// The layout engine uses the same arrow for delivered and lost messages.
// Restore Mermaid's terminal cross on -x / --x before serializing.
function markLostMessages(root: Element, code: string) {
  const lines = [...code.matchAll(/^\s*\w+\s*(--?(?:>>|x))\s*\w+\s*:/gmu)];
  const messages = [...root.querySelectorAll('g.message')];
  if (messages.length !== lines.length) throw new Error('Check the sequence diagram message syntax');
  const lost = lines.flatMap((line, index) => line[1].endsWith('x') ? [messages[index]] : []);
  if (!lost.length) return;
  const cross = root.querySelector('marker')!.cloneNode(false) as Element;
  for (const [key, value] of Object.entries({ id:'lost', refX:'6', refY:'5', markerWidth:'12', markerHeight:'10' })) {
    cross.setAttribute(key, value);
  }
  for (const points of ['2,1 10,9', '2,9 10,1']) {
    const stroke = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    stroke.setAttribute('points', points);
    stroke.setAttribute('stroke', 'var(--_arrow)');
    stroke.setAttribute('stroke-width', '2');
    cross.append(stroke);
  }
  root.querySelector('defs')!.append(cross);
  for (const message of lost) message.querySelector('[marker-end]')!.setAttribute('marker-end', 'url(#lost)');
}

function diagram(source: string, number: number, original: HtmlElement) {
  const title = source.match(/^\s*accTitle:[ \t]*(.+)$/mu)?.[1].trim() || '图示 ' + number;
  const summary = source.match(/^\s*accDescr:[ \t]*(.+)$/mu)?.[1].trim();
  const code = source.replace(/^[ \t]*acc(?:Title|Descr):[^\n]*$/gmu, '').trim();
  if (!/^(?:flowchart|graph|sequenceDiagram)\b/u.test(code)) throw new Error('Expected a flowchart or sequence diagram');
  const svg = renderMermaidSVG(code, { padding: 15, layerSpacing: 45, nodeSpacing: 28, transparent: true });
  const root = parseHTML(svg).document.documentElement;
  if (code.startsWith('sequenceDiagram')) markLostMessages(root, code);
  if (!root.querySelector('text')) throw new Error('Empty diagram');
  const prefix = 'chart-' + number + '-' + createHash('sha256').update(code).digest('hex').slice(0, 8);
  const image = drawing(root, prefix);
  const width = Math.round(Number(image.properties.width));
  const height = Math.round(Number(image.properties.height));
  if (!(width > 0 && height > 0)) throw new Error('Missing diagram dimensions');
  image.properties.role = 'img';
  image.properties.ariaLabel = title;
  image.properties.className = ['article-graphic'];
  image.children.unshift(element('title', {}, [text(title)]));
  if (summary) image.children.splice(1, 0, element('desc', {}, [text(summary)]));
  return element('figure', { className: ['article-diagram'] }, [
    element('figcaption', {}, [
      element('span', {}, [text(title)]),
      element('button', { type: 'button', hidden: true, className: ['diagram-zoom'], ariaHasPopup: 'dialog' }, [text('放大图示')]),
    ]),
    element('div', { className: ['mermaid-diagram'], style: '--chart-size:' + Math.ceil(width * 1.35) + 'px' }, [image]),
    ...(summary ? [element('p', { className: ['diagram-caption'] }, [text(summary)])] : []),
    element('details', { className: ['diagram-source'] }, [
      element('summary', {}, [text('查看图示源码')]),
      original,
    ]),
  ]);
}

export function renderDiagrams(tree: Root, path: string) {
  let number = 0;
  visit(tree, 'element', (node, index, parent) => {
    if (node.tagName !== 'pre' || index === undefined || !parent) return;
    const [code] = node.children;
    if (code?.type !== 'element' || code.tagName !== 'code' || !Array.isArray(code.properties.className)
      || !code.properties.className.includes('language-mermaid')) return;
    const [value] = code.children;
    if (value?.type !== 'text') throw new Error('Missing Mermaid source in ' + path);
    try {
      parent.children[index] = diagram(value.value, ++number, node);
    } catch (cause) {
      throw new Error(path + ' diagram ' + number + ': ' + String(cause), { cause });
    }
    return [SKIP, index + 1];
  });
}
