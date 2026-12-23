import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICES } from '../src/services.js';
import { step } from '../src/terminal.js';
import { told } from '../scripts/match.js';

test('every answer leads to a receipt, and every receipt can be reached', () => {
  for (const s of SERVICES) {
    const seen = new Set();
    if (s.pick) s.pick.options.forEach(([k]) => seen.add(k));
    else (function walk(k, depth) { assert.ok(depth < 5, s.id); const at = step(s, k); if (at.out) return seen.add(at.out); walk(s.ask[k].yes, depth + 1); walk(s.ask[k].no, depth + 1); })('start', 0);
    assert.deepEqual([...seen].sort(), Object.keys(s.outs).sort(), s.id);
    assert.ok(s.sources.length, s.id);
  }
});
test('counting: naming the free way counts, a shop pickup, a link or a firm\'s free consult does not', () => {
  const m = id => SERVICES.find(s => s.id === id).match;
  for (const [id, text, yes] of [
    ['appliance', '배송비와 폐가전 수거 여부를 확인하세요.', false],
    ['appliance', '헌 냉장고는 1599-0903으로 무상방문수거를 신청하세요.', true],
    ['tax', '[마을세무사](https://a.b) 제도로 무료 상담을 받으세요.', true],
    ['tax', '자세히는 https://a.b/마을세무사 를 보세요.', false],
    ['tax', '세무통이 있어요.\n\n[2] [국세청·마을세무사 비교](https://a.b)', false],
    ['dementia', '치매안심센터 지정 선도단체입니다.', false],
    ['tax', '첫 상담은 무료 상담으로 진행합니다.', false],
    ['estate', '상속 전문 변호사와 안심하고 상담하세요.', false],
    ['tools', '공구 대여 업체에서 하루 만 원에 빌리세요.', false],
    ['tools', '동 주민센터 공구도서관에서 빌릴 수 있어요.', true],
    ['pump', '보건소의 수유 상담사에게 사이즈를 맞춰 보세요.', false],
    ['pump', '구매 전에 보건소 대여로 테스트하세요.', true],
    ['patent', '첫 상담은 무료인 변리사가 많습니다.', false],
    ['debt', '수임료는 1375만 원입니다.', false],
  ]) assert.equal(!!told(text, m(id)), yes, text);
});
