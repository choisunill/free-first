// Retakes the README captures in docs/. Needs `npm start` running.
import { mkdir, writeFile } from 'node:fs/promises';
import { open } from './chrome.mjs';
const c = await open(), B = 'http://localhost:4173', docs = new URL('../docs/', import.meta.url);
await mkdir(docs, { recursive: true });
const save = async n => writeFile(new URL(n + '.png', docs), await c.shot());
const click = q => c.run(`document.querySelector(${JSON.stringify(q)}).click()`);
const top = q => c.run(`window.scrollTo(0, document.querySelector(${JSON.stringify(q)}).getBoundingClientRect().top + scrollY - 8)`);
const wait = () => c.run('new Promise(r=>setTimeout(r,1200))');
await c.size(375, 740, 2);
await c.go(B + '/'); await save('375-home');
await c.go(B + '/appliance/'); await save('375-ask');
await click('.key.yes'); await click('.key.no'); await wait(); await top('.shell'); await save('375-receipt');
await top('.tally'); await save('375-count');
await c.size(1280, 800, 1); await c.go(B + '/lawyer/#call'); await save('1280-lawyer');
await c.close();
