import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

function luminance(hex: string) {
  const channels = hex.match(/[0-9a-f]{2}/giu)!.map(value => parseInt(value, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}
function ratio(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x,y) => y-x);
  return (values[0] + .05) / (values[1] + .05);
}
test('light and dark text palette meets 4.5:1 on the four shared page surfaces', async () => {
  const css = await readFile(new URL('../styles/global.css', import.meta.url), 'utf8');
  for (const selector of [':root', ':root[data-theme=dark]']) {
    const start = css.indexOf(selector + '{');
    assert.ok(start >= 0);
    const rule = css.slice(start, css.indexOf('}', start));
    const colors = Object.fromEntries([...rule.matchAll(/--([a-z-]+):#([a-f\d]{6})(?:;|$)/giu)].map(match => [match[1], match[2]]));
    for (const fg of ['text', 'muted', 'accent']) for (const bg of ['bg','surface','surface-alt','accent-soft']) {
      assert.ok(colors[fg] && colors[bg], `${selector}: missing color tokens`);
      assert.ok(ratio(colors[fg], colors[bg]) >= 4.5, `${selector} ${fg} on ${bg}: ${ratio(colors[fg], colors[bg]).toFixed(2)}:1`);
    }
  }
});
