import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeBattleHudSnapshot, mountBattleHud } from '../game/qa/battle-hud.js';

const results = [];
function check(name, fn) {
  try { fn(); results.push({ name, pass: true }); }
  catch (error) { results.push({ name, pass: false, error: error.message }); }
}
const snapshot = () => ({
  wave: 70,
  mode: 'auto',
  resources: {
    hp: { current: 900, maximum: 1000 },
    shield: { current: 250, maximum: 500 },
    mp: { current: 123, maximum: 300 }
  },
  progress: { killed: 12, alive: 3, unspawned: 5, elapsedMs: 35000, limitMs: 90000 },
  gold: { balance: '12345', earnedThisBattle: '250' }
});
function fakeElement() {
  const listeners = new Map();
  return {
    children: [], attrs: {}, hidden: false, textContent: '', style: {},
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = [...nodes]; },
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(k, fn) { listeners.set(k, fn); },
    removeEventListener(k) { listeners.delete(k); },
    click() { listeners.get('click')?.(); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    get listenerCount() { return listeners.size; }
  };
}
const walk = node => [node, ...(node.children ?? []).flatMap(walk)];
globalThis.document = { createElement: tag => Object.assign(fakeElement(), { tagName: tag.toUpperCase(), className: '', type: '', style: {}, hidden: false }) };

check('full explicit snapshot maps without changing values', () => {
  const s = normalizeBattleHudSnapshot(snapshot());
  assert.equal(s.wave, 70); assert.equal(s.modeLabel, '自動施法');
  assert.equal(s.resources.hp.percent, 90); assert.equal(s.resources.shield.percent, 50);
  assert.deepEqual(s.resources.mp, { current: 123, maximum: 300 });
  assert.deepEqual(s.progress, { killed: 12, alive: 3, unspawned: 5, elapsedMs: 35000, limitMs: 90000 });
  assert.deepEqual(s.gold, { balance: '12345', earnedThisBattle: '250' });
});
check('manual and idle mode labels are preserved', () => {
  assert.equal(normalizeBattleHudSnapshot({ ...snapshot(), mode: 'manual' }).modeLabel, '手動');
  assert.equal(normalizeBattleHudSnapshot({ ...snapshot(), mode: 'idle' }).modeLabel, '完全放置');
});
check('HP and shield percentages are independent', () => {
  const s = snapshot(); s.resources.hp = { current: 200, maximum: 400 }; s.resources.shield = { current: 450, maximum: 900 };
  const n = normalizeBattleHudSnapshot(s);
  assert.equal(n.resources.hp.percent, 50); assert.equal(n.resources.shield.percent, 50);
  s.resources.shield.current = 900;
  assert.equal(normalizeBattleHudSnapshot(s).resources.shield.percent, 100);
});
check('MP is current over maximum and has no percentage field', () => {
  const mp = normalizeBattleHudSnapshot(snapshot()).resources.mp;
  assert.deepEqual(mp, { current: 123, maximum: 300 });
  assert.equal(Object.hasOwn(mp, 'percent'), false);
});
check('progress counters stay separate without arithmetic inference', () => {
  const s = snapshot(); s.progress = { killed: 8, alive: 2, unspawned: 11, elapsedMs: 125000, limitMs: 90000 };
  const n = normalizeBattleHudSnapshot(s);
  assert.deepEqual([n.progress.killed, n.progress.alive, n.progress.unspawned], [8, 2, 11]);
  assert.equal(n.progress.elapsedMs, 125000);
});
check('game time accepts elapsed beyond limit without rewriting it', () => {
  const s = snapshot(); s.progress.elapsedMs = 91001;
  assert.equal(normalizeBattleHudSnapshot(s).progress.elapsedMs, 91001);
});
check('gold large integer strings remain exact', () => {
  const s = snapshot(); s.gold.balance = '90071992547409931234567890'; s.gold.earnedThisBattle = '900719925474099312345';
  assert.equal(normalizeBattleHudSnapshot(s).gold.balance, s.gold.balance);
  assert.equal(normalizeBattleHudSnapshot(s).gold.earnedThisBattle, s.gold.earnedThisBattle);
});
check('safe integer and bigint gold normalize exactly', () => {
  const s = snapshot(); s.gold.balance = 12345; s.gold.earnedThisBattle = 250n;
  assert.deepEqual(normalizeBattleHudSnapshot(s).gold, { balance: '12345', earnedThisBattle: '250' });
});
check('rejects unknown mode and malformed root', () => {
  assert.throws(() => normalizeBattleHudSnapshot(null), TypeError);
  assert.throws(() => normalizeBattleHudSnapshot([]), TypeError);
  assert.throws(() => normalizeBattleHudSnapshot({ ...snapshot(), mode: 'auto-push' }), TypeError);
});
check('rejects invalid resource values and denominators', () => {
  for (const pair of [[-1, 10], [1, 0], [11, 10], [NaN, 10], [1, Infinity]]) {
    const s = snapshot(); s.resources.hp = { current: pair[0], maximum: pair[1] };
    assert.throws(() => normalizeBattleHudSnapshot(s));
  }
});
check('rejects invalid progress counters and time limits', () => {
  for (const v of [-1, 1.2, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    const s = snapshot(); s.progress.killed = v;
    assert.throws(() => normalizeBattleHudSnapshot(s));
  }
  const s = snapshot(); s.progress.limitMs = 0;
  assert.throws(() => normalizeBattleHudSnapshot(s));
});
check('rejects malformed or unsafe gold values', () => {
  for (const v of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, '01', '-1', '1.0', '1e3', '']) {
    const s = snapshot(); s.gold.balance = v;
    assert.throws(() => normalizeBattleHudSnapshot(s));
  }
});
check('mount renders the named HUD regions and exact snapshot', () => {
  const root = fakeElement(), audit = { textContent: '' };
  const mounted = mountBattleHud(root, snapshot(), audit);
  const nodes = walk(root);
  assert.equal(root.children.length, 1);
  assert.ok(nodes.some(n => n.textContent === 'Wave 70'));
  assert.ok(nodes.some(n => n.textContent === '戰鬥進度'));
  assert.ok(nodes.some(n => n.textContent === '目前餘額'));
  assert.deepEqual(JSON.parse(audit.textContent), mounted.snapshot());
});
check('HP and shield details open and close independently', () => {
  const root = fakeElement(); mountBattleHud(root, snapshot());
  const buttons = walk(root).filter(n => n.className === 'detail-toggle');
  const details = walk(root).filter(n => n.className === 'detail');
  assert.equal(buttons.length, 3); assert.equal(details.length, 3);
  buttons[0].click(); assert.equal(details[0].hidden, false); assert.equal(buttons[0].getAttribute('aria-expanded'), 'true');
  assert.equal(details[1].hidden, true);
  buttons[0].click(); assert.equal(details[0].hidden, true); assert.equal(buttons[0].getAttribute('aria-expanded'), 'false');
  buttons[1].click(); assert.equal(details[1].hidden, false);
});
check('input and returned snapshots are detached; view is read only', () => {
  const input = snapshot(), before = structuredClone(input), root = fakeElement();
  const mounted = mountBattleHud(root, input); input.resources.hp.current = 0;
  const exposed = mounted.snapshot(); exposed.resources.hp.current = 1;
  assert.deepEqual(mounted.snapshot().resources.hp, { ...before.resources.hp, percent: 90 });
  assert.deepEqual(input.resources.hp, { current: 0, maximum: 1000 });
});
check('dispose clears UI and listeners; no storage or timers', () => {
  const root = fakeElement(), audit = { textContent: 'x' };
  const mounted = mountBattleHud(root, snapshot(), audit);
  const buttons = walk(root).filter(n => n.className === 'detail-toggle');
  assert.ok(buttons.every(b => b.listenerCount === 1));
  mounted.dispose(); mounted.dispose();
  assert.equal(root.children.length, 0); assert.equal(audit.textContent, '');
  assert.ok(buttons.every(b => b.listenerCount === 0));
});
check('1000 deterministic snapshots preserve supplied display data', () => {
  let seed = 176;
  for (let i = 0; i < 1000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const s = snapshot();
    s.wave = (seed % 100000) + 1;
    s.resources.hp.current = seed % 1001;
    s.resources.shield.current = seed % 501;
    s.progress.killed = seed % 1000;
    s.progress.alive = (seed >>> 5) % 40;
    s.progress.unspawned = (seed >>> 9) % 1000;
    s.gold.balance = `${seed}${i}`;
    const n = normalizeBattleHudSnapshot(s);
    assert.equal(n.wave, s.wave); assert.equal(n.resources.hp.current, s.resources.hp.current);
    assert.equal(n.progress.unspawned, s.progress.unspawned); assert.equal(n.gold.balance, s.gold.balance);
  }
});
check('QA preview is not linked to player entry, game source or persistent storage', () => {
  const html = fs.readFileSync('game/qa/battle-hud.html', 'utf8');
  const js = fs.readFileSync('game/qa/battle-hud.js', 'utf8');
  assert.match(html, /battle-hud\.js\?v=021760/);
  assert.doesNotMatch(js, /localStorage|indexedDB|sessionStorage|fetch\(|setInterval|setTimeout|requestAnimationFrame/);
  for (const path of ['game/index.html', 'game/qa/index.html', 'game/qa/ui.js', 'game/qa/store.js', 'game/qa/engine.js', 'game/src/core/controller.js', 'game/src/core/integration.js']) {
    assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /battle-hud|mountBattleHud/);
  }
});

const failed = results.filter(item => !item.pass).length;
console.log(JSON.stringify({ passed: results.length - failed, failed, results }, null, 2));
if (failed) process.exitCode = 1;
