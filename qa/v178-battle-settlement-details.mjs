import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBattlePauseSession } from '../game/qa/battle-pause-shell.js';
import { settlement, settlementDetails } from '../game/qa/battle-settlement-details.js';

const results = [];
function check(name, fn) {
  try { fn(); results.push({ name, pass: true }); }
  catch (error) { results.push({ name, pass: false, error: error.stack }); }
}
const rewards = { kill: '100', clear: '15', first: '100' };
const receipt = Object.freeze({ rewards: Object.freeze(rewards), earnedKillGold: '100' });
const values = Object.freeze(settlement(receipt));
const partial = changes => settlement({ rewards: { ...rewards, ...changes } });
check('separate first clear', () => assert.deepEqual(values,
  { kill: '100', clear: '15', first: '100', total: '215', equipment: '未提供' }));
check('no double counting earnedKillGold', () => assert.equal(partial({ first: '0' }).total, '115'));
check('zero is available', () => assert.equal(partial({ kill: '0', clear: '0', first: '0' }).total, '0'));
check('carry across 100 digits', () => assert.equal(partial({ kill: '9'.repeat(100), clear: '1', first: '0' }).total, '1'+'0'.repeat(100)));
check('large clear and first', () => assert.equal(partial({ clear: '9007199254740993', first: '9007199254740995' }).total, '18014398509482088'));
check('unknown equipment', () => assert.equal(settlement({}).equipment, '未提供'));
check('explicit zero equipment', () => assert.equal(settlement({ equipmentCount: 0 }).equipment, '0'));
check('known equipment', () => assert.equal(settlement({ equipmentCount: 8 }).equipment, '8'));
check('absent rewards', () => assert.equal(settlement({}).total, '未提供'));
check('partial receipt', () => assert.deepEqual(partial({ clear: null }), { ...values, clear: '未提供', total: '未提供' }));
check('invalid amounts', () => {
  for (const kill of ['-1','1e5','1.5','',NaN,2**53,'<b>1</b>',undefined]) {
    assert.equal(partial({ kill }).kill, '未提供');
    assert.equal(partial({ kill }).total, '未提供');
  }
});
class Element extends EventTarget {
  constructor(tag) { super(); this.tag = tag; this.children = []; this.open = false; }
  append(...nodes) { this.children.push(...nodes); }
}
const doc = { createElement: tag => new Element(tag) };
const details = settlementDetails(doc, values);
const [summary, list] = details.children;
function toggle(open) { details.open = open; details.dispatchEvent(new Event('toggle')); }
check('native disclosure', () => assert.deepEqual([details.tag, summary.tag, list.tag], ['details','summary','dl']));
check('initially collapsed', () => { assert.equal(details.open, false); assert.equal(summary.textContent, '展開戰鬥結算詳情'); });
check('open', () => { toggle(true); assert.equal(summary.textContent, '折疊戰鬥結算詳情'); });
check('labels and exact text', () => assert.deepEqual(list.children.map(n => n.textContent),
  ['擊殺金幣','100','通關金幣','15','首次通關金幣','100','金幣合計','215','裝備件數','未提供']));
check('repeated collapse', () => {
  for (let i=0;i<10;i++) { toggle(true); toggle(false); }
  assert.equal(summary.textContent, '展開戰鬥結算詳情');
  assert.equal(list.children.length, 10);
});
check('independent rendering', () => { toggle(true); assert.equal(settlementDetails(doc, values).open, false); });
const inputs = ['initial','enemies'].map(key => JSON.parse(fs.readFileSync('game/data/'+key+'.json')));
function play(ticks) {
  const session = createBattlePauseSession(...inputs);
  session.begin();
  for (let i=0;i<ticks;i++) if (session.tick().result) break;
  return session;
}
check('early exit', () => {
  const s = play(1); s.pause();
  const r = s.exit();
  assert.equal(r.outcome, 'loss'); assert.equal(settlement(r).total, '0');
});
check('exit with kills', () => {
  const s = play(1200); s.pause();
  const r = s.exit();
  assert.ok(BigInt(r.earnedKillGold)>0n);
  assert.deepEqual(settlement(r), { kill:r.earnedKillGold, clear:'0', first:'0', total:r.earnedKillGold, equipment:'未提供' });
  assert.equal(s.exit(), null);
});
const win = play(4501).snapshot().result;
check('natural Wave 1', () => {
  assert.equal(win.outcome, 'win');
  assert.deepEqual(settlement(win), { ...values, first:'0', total:'115' });
});
check('read-only receipt', () => {
  const before = structuredClone(win);
  const view = settlementDetails(doc, settlement(win));
  view.open = true; view.dispatchEvent(new Event('toggle'));
  assert.deepEqual(win, before); assert.equal(win.productionSaveTouched, false);
});
const passed = results.filter(item => item.pass).length;
console.log(JSON.stringify({ passed, failed: results.length-passed, results }, null, 2));
if (passed !== results.length) process.exitCode = 1;
