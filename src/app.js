import { step } from './terminal.js';
const $ = q => document.querySelector(q), page = JSON.parse($('#page').textContent);
const KEY = 'free-receipts';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; } };
const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
const el = (tag, text, attrs = {}) => { const e = Object.assign(document.createElement(tag), attrs); if (text) e.textContent = text; return e; };
document.documentElement.classList.add('js');

if (page.home) {
  const mine = read().filter(r => page.names[r.id]);
  if (mine.length) {
    $('#mine').hidden = false;
    $('#mine ul').append(...mine.map(r => { const li = el('li'), a = el('a', '', { href: `${page.base}/${r.id}/#${r.out}` }); a.append(el('b', page.names[r.id]), el('span', r.done ? '신청했어요' : '아직 신청 전이에요'), el('i', r.zero)); li.append(a); return li; }));
  }
}

if (page.service) {
  const s = page.service, term = $('.term'), screen = $('#screen'), keys = $('#keys'), back = $('#back');
  let trail = [];
  const key = (label, cls, to) => el('button', label, { type: 'button', className: `key ${cls}`, onclick: () => { trail.push(to); show(true); } });
  function show(focus, print = true) {
    const at = trail.at(-1) ?? 'start', now = s.pick ? (trail.length ? { out: at } : { ask: 'start' }) : step(s, at);
    document.querySelectorAll('.receipt').forEach(r => r.classList.remove('on', 'print'));
    back.hidden = !trail.length;
    if (now.ask) {
      term.classList.remove('done');
      const node = s.pick ?? s.ask[now.ask];
      screen.replaceChildren(el('p', node.q, { className: 'q', tabIndex: -1 }), el('small', `${s.pay}, 승인 전 확인`));
      keys.replaceChildren(...(s.pick ? s.pick.options.map(([id, name]) => key(name, 'opt', id)) : [key('아니요', 'no', node.no), key('네', 'yes', node.yes)]));
    } else {
      const r = document.getElementById(`r-${now.out}`), zero = s.zeros[now.out];
      term.classList.toggle('done', !!zero);
      screen.replaceChildren(el('p', now.out === 'now' ? '결제보다 전화가 먼저예요' : zero ? '카드를 빼 주세요' : '아직 결제하지 마세요', { className: 'q', tabIndex: -1 }), el('small', zero ? '영수증이 나왔어요. 아래를 보세요.' : '이 경우는 공짜가 아니거나 확인이 더 필요해요. 아래를 보세요.'));
      keys.replaceChildren();
      r.classList.add('on'); if (print) r.classList.add('print');
      history.replaceState(null, '', `#${now.out}`);
      if (zero) { const list = read(), old = list.find(x => x.id === s.id); write([{ id: s.id, out: now.out, zero, done: old?.done ?? false }, ...list.filter(x => x.id !== s.id)]); }
      paintDone();
      if (focus) $('.shell').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }
    if (focus) screen.firstChild.focus({ preventScroll: true });
  }
  const paintDone = () => { const mine = read().find(x => x.id === s.id); document.querySelectorAll('[data-done]').forEach(b => { b.textContent = mine?.done ? '신청했어요 (누르면 취소)' : '신청하면 여기를 눌러 표시'; }); };
  back.onclick = () => { trail.pop(); if (!trail.length) history.replaceState(null, '', location.pathname); show(true); };
  const say = (b, text) => { b.closest('.receipt').querySelector('.msg').textContent = text; };
  const copy = async (b, text, ok) => { try { await navigator.clipboard.writeText(text); say(b, ok); } catch { say(b, '복사가 막혀 있어요. 글을 길게 눌러 복사해 주세요.'); } };
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) copy(b, b.dataset.copy, '복사했어요. 전화할 때 보고 읽으세요.');
    if ('share' in b.dataset) {
      const text = `${s.title}`, url = location.href;
      if (navigator.share) try { await navigator.share({ text, url }); } catch (x) { if (x.name !== 'AbortError') copy(b, `${text}\n${url}`, '보낼 글을 복사했어요. 대화방에 붙여 넣으세요.'); }
      else copy(b, `${text}\n${url}`, '보낼 글을 복사했어요. 대화방에 붙여 넣으세요.');
    }
    if ('done' in b.dataset) { const list = read(), m = list.find(x => x.id === s.id); if (m) { m.done = !m.done; if (!write(list)) say(b, '이 브라우저는 기록을 저장하지 못해요.'); paintDone(); } }
  });
  const shared = location.hash.slice(1);
  if (shared in s.zeros) trail = [shared];
  show(false, false);
  const old = Math.floor((Date.now() - Date.parse(page.checked)) / 864e5);
  if (old > 90) { $('#old').hidden = false; $('#old').textContent = `조건을 확인한 지 ${old}일이 지났어요. 바뀌었을 수 있으니 전화로 한 번 더 물어보세요.`; }
}
