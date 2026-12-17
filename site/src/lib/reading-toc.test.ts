import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { activeReadingSection, markReadingSection, tocFragment } from './reading-toc';

test('reading position changes by heading order, without selecting before the first section', () => {
  const positions = [{ id: 'a', top: 200 }, { id: 'b', top: 400 }, { id: 'c', top: 700 }];
  assert.equal(activeReadingSection(positions, 140), undefined);
  assert.equal(activeReadingSection(positions, 200), 'a');
  assert.equal(activeReadingSection(positions, 550), 'b');
  assert.equal(activeReadingSection(positions, 550, true), 'c');
  assert.equal(activeReadingSection([], 500, true), undefined);
  assert.equal(tocFragment('#%E8%AE%B0%E5%BF%86'), '记忆');
  assert.equal(tocFragment('#%'), undefined);
  assert.equal(tocFragment('/resources/#section'), undefined);
});

test('desktop and mobile contents mark the same current section, leaving unrelated navigation untouched', () => {
  const { document } = parseHTML(`<main>
    <nav data-reading-toc><a href="#概述">概述</a><a href="#证据">证据</a></nav>
    <nav data-reading-toc><a href="#%E6%A6%82%E8%BF%B0">概述</a><a href="#证据">证据</a></nav>
    <nav><a href="#证据" aria-current="page">其他</a></nav>
    <nav data-reading-path><a href="#证据">分支</a></nav>
  </main>`);
  const root = document.querySelector('main')!;
  const current = () => [...root.querySelectorAll('[data-reading-toc] [aria-current="location"]')].map(link => link.textContent);
  markReadingSection(root, '概述');
  assert.deepEqual(current(), ['概述', '概述']);
  assert.equal(root.querySelector('[data-reading-path] a')?.hasAttribute('aria-current'), false);
  markReadingSection(root, '证据');
  assert.deepEqual(current(), ['证据', '证据']);
  assert.equal(root.querySelector('[data-reading-path] a')?.getAttribute('aria-current'), 'location');
  markReadingSection(root, undefined);
  assert.deepEqual(current(), []);
  assert.equal(root.querySelector('nav:not([data-reading-toc]) a')?.getAttribute('aria-current'), 'page');
});
