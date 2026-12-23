// Writes the whole site as static HTML into dist/. SITE_URL sets canonical links and the base path.
import { readFile, writeFile, mkdir, cp, rm, access } from 'node:fs/promises';
import { SERVICES } from '../src/services.js';

const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
const SITE = (process.env.SITE_URL ?? 'http://localhost:4173').replace(/\/$/, '');
const BASE = new URL(SITE + '/').pathname.replace(/\/$/, '');
const G = 'https://www.genrank.com/ko-kr', CHECKED = '2026-12-23', NAME = '그거 공짜로 돼요';
const json = f => readFile(new URL(f, root)).then(JSON.parse);
const data = await json('data/free.json'), status = await json('data/status.json').catch(() => ({ ok: true }));
const MODELS = { 'anthropic/claude-haiku-5.5': 'Claude', 'google/gemini-3.5-flash-lite': 'Gemini', 'google/gemini-3.6-flash': 'Gemini', 'openai/gpt-6-luna': 'ChatGPT', 'serpapi/google-ai-mode': 'Google AI 모드', 'serpapi/bing-copilot': 'Bing Copilot', 'serpapi/google-ai-overview': 'Google AI 개요', 'serpapi/naver-ai-mode': '네이버 AI 탭', 'serpapi/naver-ai-overview': '네이버 AI 브리핑' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = w => `${+w.slice(5, 7)}월 ${+w.slice(8)}일`, n = x => x.toLocaleString('ko-KR');
const u = p => BASE + p;
const link = (href, text) => `<a href="${esc(href)}">${text}</a>`;
const qLink = (slug, text) => link(`${G}/q/${encodeURIComponent(slug)}`, text);
const count = Object.fromEntries(data.services.map(s => [s.id, s]));
// Most silent first: the moments where asking an AI helps least come up first.
const all = SERVICES.map(s => ({ ...s, ai: count[s.id] })).sort((a, b) => a.ai.told / a.ai.answers - b.ai.told / b.ai.answers || b.ai.answers - a.ai.answers);
const sum = (l, k) => l.reduce((t, s) => t + s.ai[k], 0);
const zeroOf = o => o.zero === undefined ? '0원' : o.zero;
const best = s => Object.values(s.outs).map(zeroOf).find(Boolean);
// A count of 0 names a place, so say what the answers did suggest.
const nearLine = s => s.near ? ` ${s.near.text}은 ${n(s.ai.near)}편 있었지만, 공짜로 빌리는 곳까지 말한 답은 ${s.ai.told ? `${n(s.ai.told)}편이에요` : '없었어요'}.` : '';
const span = `${day(data.weeks[0])} 주부터 ${day(data.week)} 주까지`;

function shell({ path, title, desc, og, body, page }) {
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#cfe0e5"><link rel="icon" href="${u('/icon.svg')}" type="image/svg+xml"><link rel="preload" href="${u('/fonts/neodgm.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${u('/style.css')}">
</head><body><header class="wrap top"><a class="home" href="${u('/')}">${NAME}</a><nav><a href="${u('/ai/')}">AI가 뺀 말</a></nav></header>
<main class="wrap">${status.ok === false ? `<p class="stale">이번 주 AI 답을 아직 받지 못했어요. ${day(data.week)} 주 자료로 보여 드려요.</p>` : ''}${body}</main>
<footer class="wrap foot"><p>AI 답 출처: ${link('https://www.genrank.com', 'GenRank.com')} API v2, ${span} ${data.weeks.length}주. 무료 조건은 ${CHECKED.replaceAll('-', '.')}에 각 기관 페이지에서 확인했어요.</p><p>소개하는 곳에서 돈을 받지 않아요. 영수증은 이 휴대폰에만 남아요.</p></footer>
${page ? `<script type="application/json" id="page">${JSON.stringify({ base: BASE, checked: CHECKED, ...page }).replace(/</g, '\\u003c')}</script><script type="module" src="${u('/app.js')}"></script>` : ''}</body></html>`;
}
const pages = [];
const add = async (path, html) => { const f = new URL('.' + path + 'index.html', dist); await mkdir(new URL('.', f), { recursive: true }); await writeFile(f, html); pages.push(path); };
const exists = f => access(f).then(() => true, () => false);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const f of ['style.css', 'app.js', 'terminal.js', 'fonts', 'icon.svg']) await cp(new URL('src/' + f, root), new URL(f, dist), { recursive: true });
if (await exists(new URL('src/og', root))) await cp(new URL('src/og', root), new URL('og', dist), { recursive: true });

const pays = list => `<ul class="pays">${list.map(s => `<li><a href="${u(`/${s.id}/`)}"><b>${s.short}</b><span>${s.name}${s.pick ? ', 지역마다 달라요' : ''}</span><i>${best(s)}</i></a></li>`).join('')}</ul>`;
const quote = h => `<blockquote><p>${esc(h.quote)}</p><footer>${esc(MODELS[h.model] ?? h.model)}, ${day(h.week)} 주, ${qLink(h.slug, 'GenRank.com에서 답 전체 보기')}</footer></blockquote>`;
const asked = s => `<ul class="asked">${s.ai.questions.map(q => `<li>${qLink(q.slug, `“${esc(q.text)}”`)}</li>`).join('')}</ul>`;

function receipt(s, id, o) {
  const zero = zeroOf(o);
  return `<article class="receipt" id="r-${id}"><dl class="bill"><div><dt>내려던 돈</dt><dd>${zero ? `<s>${s.pay}</s>` : s.pay}</dd></div><div><dt>대신 쓸 곳</dt><dd>${s.name}</dd></div>${zero ? `<div class="sum"><dt>합계</dt><dd>${zero}</dd></div>` : ''}${s.was && zero ? `<p class="note">${s.was.text}<br>출처: ${link(s.was.source.url, s.was.source.title)}</p>` : ''}</dl>
<h2>${o.head}</h2><ul class="lines">${o.lines.map(l => `<li>${l}</li>`).join('')}</ul>
<div class="act">${o.do.map((d, i) => `<a class="go${i ? ' alt' : ''}" href="${esc(d.href)}">${d.label}</a>`).join('')}</div>
${o.say ? `<div class="say"><b>전화하면 이렇게 말하세요</b><p>“${o.say}”</p><button class="link" type="button" data-copy="${esc(o.say)}">이 말 복사하기</button></div>` : ''}
<p class="not">${s.not}</p>
<div><button class="link" type="button" data-share>가족에게 보내기</button> ${zero ? '<button class="link" type="button" data-done>신청하면 여기를 눌러 표시</button>' : ''}</div><p class="msg" role="status"></p></article>`;
}

for (const s of all) {
  const a = s.ai, path = `/${s.id}/`, first = s.pick ?? s.ask.start;
  const said = s.said ?? s.name, share = a.told / a.answers, few = share < .5;
  const verdict = !a.told ? `${s.when}, ${said} 얘기는 한 번도 안 나왔어요` : few ? `${s.when}, ${said} 얘기는 드물게 나왔어요` : `${s.when}, ${said} 얘기는 AI도 자주 했어요`;
  const others = all.filter(x => x !== s).slice(0, 4);
  await add(path, shell({ path, og: s.id, title: `${s.title}: ${NAME}`, desc: `${s.one} 내가 되는지 두 번만 눌러 확인하고, 전화해서 할 말까지 받아 가세요.`,
    page: { service: { id: s.id, pay: s.pay, title: s.title, ask: s.ask, pick: s.pick, zeros: Object.fromEntries(Object.entries(s.outs).map(([k, o]) => [k, zeroOf(o)])) } },
    body: `<section class="stage two"><div><h1>${s.title}</h1><p class="lead">${s.one}</p><p class="heard">${s.when} AI 답 ${n(a.answers)}편 중 ${a.told ? `<b>${n(a.told)}편</b>${few ? '에만' : '에'} ${said} 얘기가 있었어요.` : `${said} 얘기를 한 답은 <b>0편</b>이에요.`} ${qLink(a.questions[0].slug, 'GenRank.com에서 답 보기')}</p><p class="stale" id="old" hidden></p></div>
<div><div class="term"><div class="card" aria-hidden="true"></div><div class="shell"><div class="lcd" id="screen" aria-live="polite"><p class="q">${first.q}</p><small>${s.pay}, 승인 전 확인</small></div><div class="keys" id="keys"></div><button class="back" id="back" type="button" hidden>한 칸 뒤로</button></div><div class="slot" aria-hidden="true"></div></div>
<div class="feed">${Object.entries(s.outs).map(([k, o]) => receipt(s, k, o)).join('')}</div></div></section>
<section class="shelf"><h2>${verdict}</h2><p class="tally"><strong>${n(a.told)}</strong> / 답 ${n(a.answers)}편</p>
<p>아래 질문 ${a.questions.length}개에 AI가 ${data.weeks.length}주 동안 한 답을 전부 세었어요. ${a.told ? `${said} 얘기를 한 답이 ${n(a.told)}편이에요.` : `${said} 얘기를 한 답은 없었어요.`}${nearLine(s)}${a.instead.length && few ? ` ${day(data.week)} 주에 대신 많이 부른 이름은 ${a.instead.slice(0, 3).map(([name, c]) => `${esc(name)}(${c}편)`).join(', ')}예요.` : ''}</p>
<ol class="weeks" aria-label="주마다 이름이 나온 답 수">${data.weeks.map(w => { const x = a.byWeek[w] ?? { told: 0, answers: 0 }; return `<li${x.told ? ' class="some"' : ''}><span>${+w.slice(5, 7)}/${+w.slice(8)}</span>${x.told}/${x.answers}</li>`; }).join('')}</ol>
<p class="src">출처: ${qLink(a.questions[0].slug, 'GenRank.com')}, ${span}. 칸마다 이름이 나온 답 / 전체 답이에요.</p>
<h2 style="margin-top:34px">AI에게 물은 말</h2>${asked(s)}${a.hits.length ? `<h2 style="margin-top:34px">그 답은 이렇게 말했어요</h2>${a.hits.slice(0, 2).map(quote).join('')}` : ''}</section>
<section class="shelf"><h2>조건을 확인한 곳</h2><p>${CHECKED.replaceAll('-', '.')}에 읽고 적었어요. 신청하기 전에 바뀐 게 없는지 한 번 더 보세요.</p><ul class="asked">${s.sources.map(x => `<li>${link(x.url, x.title)}</li>`).join('')}</ul></section>
<section class="shelf"><h2>이것도 돈 내기 전에</h2>${pays(others)}</section>` }));
}

const top = all[0];
await add('/', shell({ path: '/', og: 'home', title: `${NAME}: 결제하기 전에 눌러 보는 단말기`, desc: `냉장고 버릴 때, 전동드릴 살 때, 변호사 만나기 전에. 돈 내기 전에 공짜로 되는지 볼 일 ${all.length}가지를 전화번호와 할 말까지 적었어요.`,
  page: { home: true, names: Object.fromEntries(all.map(s => [s.id, s.short])) },
  body: `<section class="stage"><div class="term" style="max-width:none"><div class="card" style="width:min(58%,270px);left:auto;right:7%;margin:0" aria-hidden="true"></div><div class="shell"><div class="lcd"><h1>카드 꽂기 전에 잠깐.<br>지금 어디에 돈 쓰려고요?</h1><small>하나를 누르면 나도 공짜로 되는지 확인해요.</small></div>${pays(all)}</div><div class="slot" aria-hidden="true"></div></div></section>
<section class="shelf" id="mine" hidden><h2>내가 뽑은 영수증</h2><ul class="pays"></ul></section>
<section class="shelf"><h2>${top.when}, AI는 ${top.said ?? top.name} 얘기를 ${top.ai.told ? '거의 안 했어요' : '한 번도 안 했어요'}</h2><p class="tally"><strong>${n(top.ai.told)}</strong> / 답 ${n(top.ai.answers)}편</p><p>${qLink(top.ai.questions[0].slug, `“${esc(top.ai.questions[0].text)}”`)} 같은 질문 ${top.ai.questions.length}개에 AI가 ${data.weeks.length}주 동안 한 답이에요. ${top.said ?? top.name} 얘기를 한 답은 ${top.ai.told ? `${top.ai.told}편뿐이에요` : '한 편도 없었어요'}.${nearLine(top)}</p><p>${link(u('/ai/'), 'AI가 빼놓은 말 모두 보기')}</p></section>` }));

await add('/ai/', shell({ path: '/ai/', og: 'home', title: `AI가 뺀 말: ${NAME}`, desc: `어디에 돈을 쓰면 좋은지 물었을 때 나온 AI 답 ${n(sum(all, 'answers'))}편에서 공짜 서비스 이름이 나온 답을 셌어요.`,
  body: `<section class="stage"><h1>AI에게 물었더니,<br>공짜인 곳은 잘 안 나왔어요</h1><p class="lead">어디에 돈을 쓰면 좋은지 물은 질문 ${all.reduce((t, s) => t + s.ai.questions.length, 0)}개, AI 답 ${n(sum(all, 'answers'))}편에 공짜 서비스 이름이 나오는지 셌어요.</p></section>
<section class="shelf"><h2>많이 빼놓은 것부터</h2><ul class="rows">${all.map(s => `<li><div><b>${link(u(`/${s.id}/`), s.short)}</b><br>${s.when}, ${s.said ?? s.name}. ${qLink(s.ai.questions[0].slug, 'GenRank.com 질문 보기')}</div><p class="n">${n(s.ai.told)} / ${n(s.ai.answers)}편</p></li>`).join('')}</ul></section>
<section class="shelf"><h2>세는 방법</h2><p>답에서 링크 주소와 끝에 붙은 출처 목록을 지우고, 그 서비스의 이름이나 대표 번호가 나오면 한 편으로 셌어요. 답 하나에 여러 번 나와도 한 편이에요. “무료 상담”처럼 업체가 하는 말은 세지 않았어요. 이름만 셌으니, 다른 공짜 창구를 알려 준 답이 있을 수 있어요.</p><p>${span} ${data.weeks.length}주 동안의 답은 모두 ${link('https://www.genrank.com', 'GenRank.com')} API에서 받았어요. 새 주가 측정되면 다시 세요.</p></section>` }));

await writeFile(new URL('404.html', dist), shell({ path: '/404.html', og: 'home', title: `없는 쪽이에요: ${NAME}`, desc: '찾는 쪽이 없어요.', body: `<section class="stage"><h1>여기엔 영수증이 없어요</h1><p class="lead" style="margin-bottom:22px">주소가 바뀌었거나 잘못 눌렀어요.</p><a class="go" style="display:inline-flex" href="${u('/')}">무엇에 돈 쓰려는지 고르기</a></section>` }));
await writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${SITE}${p}</loc><lastmod>${data.week}</lastmod></url>`).join('')}</urlset>`);
await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(new URL('.nojekyll', dist), '');
console.log(`${pages.length} pages, week ${data.week}, ${SITE}`);
