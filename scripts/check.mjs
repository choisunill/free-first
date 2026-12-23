// Walks the built site in Chrome like a visitor. Needs `npm run build` and `npm start` running.
// `node scripts/check.mjs flow` and `node scripts/check.mjs pages` can run side by side.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { open } from './chrome.mjs';

const B = process.env.SITE_URL ?? 'http://localhost:4173', part = process.argv[2];
const c = await open();
const click = q => c.run(`document.querySelector(${JSON.stringify(q)}).click()`);
const text = q => c.run(`document.querySelector(${JSON.stringify(q)})?.innerText`);
const shown = () => c.run(`[...document.querySelectorAll('.receipt')].filter(r=>r.offsetHeight).map(r=>r.id)`);
await c.size(375, 740, 1);
if (part !== 'pages') {
  await c.go(B + '/appliance/');
  assert.deepEqual(await shown(), []);
  assert.equal(await c.run(`document.querySelector('#back').offsetHeight`), 0);
  await click('.key.yes'); await click('.key.no');
  assert.equal(await text('#screen .q'), '카드를 빼 주세요');
  assert.deepEqual(await shown(), ['r-ok']);
  assert.equal(await c.run(`document.querySelector('.receipt.on a[href^="tel:"]').getAttribute('href')`), 'tel:15990903');
  await click('.receipt.on [data-done]');
  assert.match(await text('.receipt.on [data-done]'), /신청했어요/);
  // One key back returns to the last question, and the other answer gives another receipt.
  await click('#back'); assert.match(await text('#screen .q'), /달려/); assert.deepEqual(await shown(), []);
  await click('.key.yes'); assert.deepEqual(await shown(), ['r-remove']);
  await c.go(B + '/');
  assert.match(await text('#mine'), /냉장고[^]*신청했어요/);
  // A shared link opens the same receipt; a wrong one starts from the question.
  await c.go(B + '/lawyer/#call'); assert.deepEqual(await shown(), ['r-call']);
  await c.run(`Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}},configurable:true})`);
  await click('.receipt.on [data-share]'); await c.run('new Promise(r=>setTimeout(r,50))');
  assert.match(await c.run('window.copied'), /\/lawyer\/#call$/);
  await c.go('about:blank'); await c.go(B + '/lawyer/#constructor'); assert.deepEqual(await shown(), []); assert.ok(await c.run(`!!document.querySelector('.key.yes')`));
  // A paid result keeps the card in and is not saved as a free receipt.
  await c.go(B + '/tax/'); await click('.key.yes');
  assert.equal(await c.run(`document.querySelector('.term').classList.contains('done')`), false);
  assert.equal(await c.run(`localStorage.getItem('free-receipts').includes('"tax"')`), false);
  // Region list, and a browser that refuses storage.
  await c.go(B + '/suit/'); assert.equal(await c.run(`document.querySelectorAll('.key').length`), 7);
  await c.run(`Storage.prototype.setItem=()=>{throw new Error('blocked')};Storage.prototype.getItem=()=>{throw new Error('blocked')}`);
  await click('.key'); assert.deepEqual(await shown(), ['r-seoul']);
}
const paths = part === 'flow' ? [] : [...(await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')).matchAll(/<loc>https?:\/\/[^/]+(.*?)<\/loc>/g)].map(m => m[1]);
const titles = new Set(), links = new Set();
await c.size(320, 640, 1);
for (const p of paths) {
  await c.go(new URL(B).origin + p);
  const r = await c.run(`({h:document.querySelectorAll('h1').length,t:document.title,g:document.querySelectorAll('a[href*="genrank.com/ko-kr/q/"]').length,o:document.documentElement.scrollWidth-innerWidth,og:document.querySelector('[property="og:image"]').content,l:[...document.querySelectorAll('a')].filter(a=>a.origin===location.origin).map(a=>a.pathname),s:[...document.querySelectorAll('.lcd,.key,.go')].filter(e=>e.scrollWidth>e.clientWidth+1).length})`);
  assert.equal(r.h, 1, p); assert.ok(r.o <= 0, `${p} scrolls sideways by ${r.o}`); assert.ok(r.g > 0, `${p} has no source link`); assert.equal(r.s, 0, `${p} text is cut`);
  assert.equal((await fetch(new URL(B).origin + new URL(r.og).pathname)).status, 200, r.og);
  titles.add(r.t); r.l.forEach(l => links.add(decodeURI(l)));
}
assert.equal(titles.size, paths.length, 'titles repeat');
for (const l of links) assert.ok(paths.includes(l), `dead link ${l}`);
assert.deepEqual(c.errors, []);
await c.close();
console.log(`ok ${part ?? 'all'}, ${paths.length} pages`);
