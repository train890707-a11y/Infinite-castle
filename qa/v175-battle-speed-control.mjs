import assert from 'node:assert/strict';
import fs from 'node:fs';
import { battleSpeedControl, mountBattleSpeedControl } from '../game/qa/battle-speed-control.js';

const results = [];
function check(name, fn) {
  try { fn(); results.push({ name, pass: true }); }
  catch (error) { results.push({ name, pass: false, error: error.message }); }
}

const context = () => ({
  wave: 70,
  gameTimeMs: 20000,
  hp: 900,
  mp: 123,
  cooldowns: { skillA: 25000, skillB: 0 },
  enemyCount: 3,
  battleGold: 45
});
function fixture(unlocked = [1, 2, 3], initial = 1, mode = 'manual') {
  const button = new EventTarget();
  button.setAttribute = (key, value) => { button[key] = value; };
  button.click = () => button.dispatchEvent(new Event('click'));
  const output = {};
  return { button, output, model: mountBattleSpeedControl({ button, output }, unlocked, initial, mode, context()) };
}
function clickSequence(model, count) {
  return Array.from({ length: count }, () => model.cycle().currentSpeed);
}

check('single unlocked 1x remains 1x', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([1], 1, 'manual', context()), 5), [1, 1, 1, 1, 1]);
});
check('1x and 2x cycle and wrap', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([1, 2], 1, 'idle', context()), 5), [2, 1, 2, 1, 2]);
});
check('1x 2x and 3x cycle and wrap', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([1, 2, 3], 1, 'auto', context()), 6), [2, 3, 1, 2, 3, 1]);
});
check('starting at 2x advances to 3x then 1x', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([1, 2, 3], 2, 'manual', context()), 2), [3, 1]);
});
check('starting at 3x wraps to 1x', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([1, 2, 3], 3, 'auto', context()), 1), [1]);
});
check('speed order is canonical even when supplied unsorted', () => {
  assert.deepEqual(clickSequence(battleSpeedControl([3, 1, 2], 1, 'idle', context()), 3), [2, 3, 1]);
});
check('invalid unlocked-speed fixtures reject', () => {
  for (const values of [null, [], [2], [1, 1], [1, 4], [1, '2']]) {
    assert.throws(() => battleSpeedControl(values, 1, 'manual', context()), TypeError);
  }
  assert.throws(() => battleSpeedControl([1, 2], 3, 'manual', context()), TypeError);
});
check('invalid mode and missing battle context reject', () => {
  assert.throws(() => battleSpeedControl([1], 1, 'unknown', context()), TypeError);
  assert.throws(() => battleSpeedControl([1], 1, 'manual', null), TypeError);
  assert.throws(() => battleSpeedControl([1], 1, 'manual', []), TypeError);
});
check('mode and battle context remain unchanged when speed cycles', () => {
  const before = context();
  const model = battleSpeedControl([1, 2, 3], 1, 'auto', before);
  for (let i = 0; i < 12; i++) {
    const state = model.cycle();
    assert.equal(state.mode, 'auto');
    assert.equal(state.phase, 'battle');
    assert.deepEqual(state.battleContext, before);
  }
});
check('input and returned snapshots are detached', () => {
  const original = context();
  const unlocked = [1, 2];
  const model = battleSpeedControl(unlocked, 1, 'manual', original);
  original.hp = 0;
  original.cooldowns.skillA = 0;
  unlocked.push(3);
  const exposed = model.snapshot();
  exposed.battleContext.hp = 0;
  exposed.unlockedSpeeds.push(3);
  assert.deepEqual(model.snapshot().battleContext, context());
  assert.deepEqual(model.snapshot().unlockedSpeeds, [1, 2]);
});
check('button label, aria-label and JSON remain synchronized', () => {
  const view = fixture([1, 2, 3]);
  for (const speed of [1, 2, 3, 1]) {
    assert.equal(view.button.textContent, `${speed}×`);
    assert.equal(view.button['aria-label'], `切換倍速，目前 ${speed}×`);
    assert.deepEqual(JSON.parse(view.output.textContent), view.model.snapshot());
    assert.equal(view.button.disabled, false);
    view.button.click();
  }
});
check('instances do not share speed state', () => {
  const left = fixture([1, 2]);
  const right = fixture([1, 2]);
  left.button.click();
  assert.equal(left.button.textContent, '2×');
  assert.equal(right.button.textContent, '1×');
});
check('dispose removes click handler and disables button', () => {
  const view = fixture([1, 2]);
  view.model.dispose();
  view.model.dispose();
  view.button.click();
  assert.equal(view.model.snapshot().currentSpeed, 1);
  assert.equal(view.button.disabled, true);
});
check('1000 deterministic runs preserve every non-speed battle field', () => {
  let seed = 175;
  for (let run = 0; run < 1000; run++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const count = (seed % 3) + 1;
    const unlocked = [1, 2, 3].slice(0, count);
    const initial = unlocked[(seed >>> 8) % unlocked.length];
    const mode = ['manual', 'idle', 'auto'][(seed >>> 16) % 3];
    const supplied = context();
    const model = battleSpeedControl(unlocked, initial, mode, supplied);
    for (let step = 0; step < 10; step++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const state = model.cycle();
      assert.equal(state.phase, 'battle');
      assert.equal(state.mode, mode);
      assert.deepEqual(state.battleContext, supplied);
      assert.ok(unlocked.includes(state.currentSpeed));
    }
  }
});
check('standalone QA source is not linked into production or real engine', () => {
  const html = fs.readFileSync('game/qa/battle-speed-control.html', 'utf8');
  const js = fs.readFileSync('game/qa/battle-speed-control.js', 'utf8');
  assert.match(html, /battle-speed-control\.js\?v=021750/);
  assert.match(js, /convenience-speed-cycle\.js/);
  assert.doesNotMatch(js, /localStorage|indexedDB|sessionStorage|fetch\(|setInterval|setTimeout|requestAnimationFrame/);
  for (const path of ['game/index.html', 'game/qa/index.html', 'game/qa/ui.js', 'game/qa/store.js', 'game/qa/engine.js', 'game/qa/battle-canvas.js']) {
    assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /battle-speed-control|mountBattleSpeedControl/);
  }
});

const failed = results.filter(item => !item.pass).length;
console.log(JSON.stringify({ passed: results.length - failed, failed, results }, null, 2));
if (failed) process.exitCode = 1;
