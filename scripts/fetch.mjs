// Reads GenRank.com API v2 and keeps every answer on disk, so a week is requested once.
// GENRANK_API_KEY=... node scripts/fetch.mjs
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { SLUGS } from './questions.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY is not set'); process.exit(1); }
// A failed refresh keeps the last good week on the site and says so on every tool page.
process.on('uncaughtException', async e => {
  console.error(e.message);
  await writeFile(new URL('../data/status.json', import.meta.url), JSON.stringify({ ok: false, error: e.message })).catch(() => {});
  process.exit(1);
});
const raw = new URL('../data/raw/', import.meta.url);
await mkdir(raw, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const exists = f => access(f).then(() => true, () => false);

async function get(path) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` } });
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    const body = await r.json().catch(() => ({}));
    if (body.code === 'QUOTA_EXCEEDED' || (r.status !== 429 && r.status !== 503)) throw new Error(`${path}: HTTP ${r.status} ${body.code ?? ''}`);
    await sleep(1000 * Number(r.headers.get('retry-after') ?? 20));
  }
  throw new Error(`${path}: gave up after 5 attempts`);
}

// /runs lists only the latest runs, so earlier weeks are counted back from the newest one.
const FIRST_WEEK = '2026-10-25', KEEP = 9;
const runs = await get('/runs?language=ko');
const newest = runs.runs.filter(r => r.status === 'completed' && r.scope === 'national').map(r => r.week_start).sort().at(-1);
const weeks = Array.from({ length: KEEP }, (_, i) => new Date(Date.parse(newest) - i * 7 * 864e5).toISOString().slice(0, 10)).filter(w => w >= FIRST_WEEK);
await writeFile(new URL('weeks.json', raw), JSON.stringify(weeks));
const todo = [];
for (const week of weeks) for (const slug of SLUGS) {
  const file = new URL(`${week}_${slug}.json`, raw);
  if (!await exists(file)) todo.push({ week, slug, file });
}
const calls = todo.length;
// 30 requests a minute are allowed: starts are 2.1 s apart, and slow replies overlap.
let slot = Date.now();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t; (t = todo.shift());) {
    const wait = slot - Date.now();
    slot = Math.max(slot, Date.now()) + 2100;
    if (wait > 0) await sleep(wait);
    const d = await get(`/questions/${t.slug}/results?language=ko&week=${t.week}`);
    await writeFile(t.file, JSON.stringify(d && { question: d.question, week_start: d.week_start, methodology_version: d.methodology_version, models: d.models, responses: d.responses }));
  }
}));
await writeFile(new URL('../data/status.json', import.meta.url), JSON.stringify({ ok: true, week: newest }));
console.log(`weeks ${weeks.length}, questions ${SLUGS.length}, new requests ${calls}`);
