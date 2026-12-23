// Counts, for each moment of paying, how many AI answers mentioned the free way. Writes data/free.json.
import { readFile, writeFile } from 'node:fs/promises';
import { SERVICES } from '../src/services.js';
import { QUESTIONS } from './questions.mjs';
import { plain, told } from './match.js';

const raw = f => readFile(new URL('../data/raw/' + f, import.meta.url)).then(JSON.parse, () => null);
const weeks = (await raw('weeks.json')).sort();
const out = [];
for (const s of SERVICES) {
  const questions = [], byWeek = {}, hits = [], instead = {};
  let answers = 0, near = 0;
  for (const slug of QUESTIONS[s.id]) for (const week of weeks) {
    const d = await raw(`${week}_${slug}.json`);
    if (!d) continue;
    if (week === weeks.at(-1) || !questions.some(q => q.slug === slug)) { const i = questions.findIndex(q => q.slug === slug); if (i >= 0) questions.splice(i, 1); questions.push({ slug, text: d.question.text }); }
    byWeek[week] ??= { answers: 0, told: 0 };
    for (const r of d.responses) {
      if (!r.response_text) continue;
      answers++; byWeek[week].answers++;
      if (s.near?.match.test(plain(r.response_text))) near++;
      const quote = told(r.response_text, s.match);
      if (quote) { byWeek[week].told++; hits.push({ week, slug, model: r.model_id, quote }); }
      if (week === weeks.at(-1)) for (const n of new Set(r.entities.filter(e => e.role === 'answer').map(e => e.name))) instead[n] = (instead[n] ?? 0) + 1;
    }
  }
  out.push({ id: s.id, answers, told: hits.length, ...(s.near && { near }), questions, byWeek, hits: hits.reverse(), instead: Object.entries(instead).sort((a, b) => b[1] - a[1]).slice(0, 5) });
}
await writeFile(new URL('../data/free.json', import.meta.url), JSON.stringify({ week: weeks.at(-1), weeks, services: out }, null, 1));
for (const o of out) console.log(o.id.padEnd(10), `${o.told}/${o.answers}`, Object.values(o.byWeek).map(w => w.told).join(' '), '|', o.instead.map(x => x.join(' ')).join(', '));
