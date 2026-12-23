// Draws the 1200x630 link previews into src/og/ with Chrome. Run again when a title changes.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { open } from './chrome.mjs';
import { SERVICES } from '../src/services.js';

const out = new URL('../src/og/', import.meta.url);
await mkdir(out, { recursive: true });
const b64 = async f => (await readFile(new URL('../src/fonts/' + f, import.meta.url))).toString('base64');
const [lcd, plex] = await Promise.all([b64('neodgm.woff2'), b64('body-600.woff2')]);
const css = `@font-face{font-family:L;src:url(data:font/woff2;base64,${lcd})}@font-face{font-family:P;src:url(data:font/woff2;base64,${plex})}
body{margin:0;width:1200px;height:630px;background:#cfe0e5;color:#17232b;overflow:hidden;position:relative;word-break:keep-all}
i{position:absolute;left:120px;top:34px;width:330px;height:130px;background:#f3b61f;border-radius:22px}i::after{content:"";position:absolute;left:0;right:0;top:26px;height:28px;background:#17232b}
.s{position:absolute;left:60px;right:60px;top:122px;height:440px;background:#26343f;border-radius:40px;box-shadow:0 14px 0 #16212a}
.l{position:absolute;left:36px;right:36px;top:36px;height:260px;background:#c5dcb0;border-radius:10px;padding:26px 36px;box-sizing:border-box;font:400 58px/1.34 L}
.b{position:absolute;left:36px;right:36px;bottom:36px;display:flex;justify-content:space-between;align-items:center;color:#fff;font:600 40px/1 P}
.b b{background:#157a41;border-radius:16px;padding:22px 44px;font:400 48px/1 L}`;
const jobs = [{ id: 'home', text: '카드 꽂기 전에 잠깐.<br>지금 어디에 돈 쓰려고요?', zero: '0원' }, ...SERVICES.map(s => ({ id: s.id, text: s.title, zero: Object.values(s.outs).map(o => o.zero === undefined ? '0원' : o.zero).find(Boolean) }))];
const c = await open();
await c.size(1200, 630, 1);
await c.go('about:blank');
await c.run(`{const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s)};Promise.all([document.fonts.load('10px L','가'),document.fonts.load('600 10px P','가')]).then(()=>1)`);
for (const j of jobs) {
  const over = await c.run(`document.body.innerHTML=${JSON.stringify(`<i></i><div class="s"><div class="l">${j.text}</div><div class="b"><span>그거 공짜로 돼요</span><b>${j.zero}</b></div></div>`)};document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>{const l=document.querySelector('.l');r(l.scrollHeight-l.clientHeight)})))`);
  if (over > 0) throw new Error(`${j.id}: text does not fit the preview by ${over}px`);
  await writeFile(new URL(j.id + '.png', out), await c.shot());
}
await c.close();
console.log(`${jobs.length} previews`);
