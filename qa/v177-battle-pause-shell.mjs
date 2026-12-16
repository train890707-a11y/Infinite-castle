import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBattlePauseSession, createPreviewStorage, resolvePreviewTabIdentity, PREVIEW_DB } from '../game/qa/battle-pause-shell.js';

const config = JSON.parse(fs.readFileSync('game/data/initial.json', 'utf8'));
const enemies = JSON.parse(fs.readFileSync('game/data/enemies.json', 'utf8'));
const placement = Object.fromEntries(config.slots.filter(s => s.initial).map(s => [s.id, s.initial]));
const levels = Object.fromEntries(Object.values(placement).map(id => [id, 1]));
const results = [];
function check(name, fn) {
  try { fn(); results.push({ name, pass: true }); }
  catch (error) { results.push({ name, pass: false, error: error.message, stack: error.stack }); }
}
function make(options = {}) {
  return createBattlePauseSession(config, enemies, { wave: 1, mp: 100, gold: '0', placement, levels, ...options });
}

check('initial session starts in prebattle ready state at Wave 1', () => {
  const s = make().snapshot();
  assert.equal(s.phase, 'ready');
  assert.equal(s.hud.wave, 1);
  assert.equal(s.hud.mode, 'manual');
  assert.equal(s.hud.resources.hp.current, config.base.hp);
  assert.equal(s.hud.resources.shield.current, config.base.shield);
  assert.equal(s.battleTimeMs, 0);
});
check('begin starts only once', () => {
  const session = make();
  assert.equal(session.begin(), true);
  assert.equal(session.begin(), false);
  assert.equal(session.snapshot().phase, 'running');
});
check('one logic step advances exactly 20 game milliseconds', () => {
  const session = make(); session.begin();
  const before = session.snapshot().battleTimeMs;
  session.tick();
  assert.equal(session.snapshot().battleTimeMs, before + 20);
});
check('pause retains the active battle session', () => {
  const session = make(); session.begin(); session.tick();
  assert.equal(session.pause(), true);
  assert.equal(session.snapshot().phase, 'paused');
  assert.equal(session.snapshot().isPaused, true);
});
check('paused session does not advance when ticks are requested', () => {
  const session = make(); session.begin(); session.tick(); session.pause();
  const before = session.snapshot();
  for (let i = 0; i < 100; i++) session.tick();
  assert.equal(session.snapshot().battleTimeMs, before.battleTimeMs);
  assert.deepEqual(session.snapshot().battleState, before.battleState);
});
check('resume continues from the exact frozen battle time', () => {
  const session = make(); session.begin(); session.tick(); session.pause();
  const atPause = session.snapshot().battleTimeMs;
  assert.equal(session.resume(), true);
  session.tick();
  assert.equal(session.snapshot().battleTimeMs, atPause + 20);
});
check('pause and resume reject invalid phase transitions', () => {
  const session = make();
  assert.equal(session.pause(), false);
  assert.equal(session.resume(), false);
  session.begin(); session.pause();
  assert.equal(session.pause(), false);
});
check('skill casting is blocked before start and while paused, permitted through engine when running', () => {
  const session = make();
  assert.equal(session.cast(4), false);
  session.begin();
  const before = session.snapshot().hud.resources.mp.current;
  assert.equal(session.cast(4), true);
  assert.ok(session.snapshot().hud.resources.mp.current < before);
  session.pause();
  const paused = session.snapshot();
  assert.equal(session.cast(4), false);
  assert.equal(session.snapshot().battleTimeMs, paused.battleTimeMs);
  assert.equal(session.snapshot().hud.resources.mp.current, paused.hud.resources.mp.current);
});
check('speed-independent battle context and resources are unchanged by pause/resume', () => {
  const session = make(); session.begin();
  for (let i = 0; i < 25; i++) session.tick();
  const before = session.snapshot();
  session.pause(); session.resume();
  const after = session.snapshot();
  for (const key of ['hp', 'shield', 'mp']) assert.deepEqual(after.hud.resources[key], before.hud.resources[key]);
  assert.equal(after.hud.mode, before.hud.mode);
  assert.equal(after.hud.wave, before.hud.wave);
  assert.equal(after.battleTimeMs, before.battleTimeMs);
});
check('exit is only available from paused state', () => {
  const session = make(); session.begin();
  assert.equal(session.exit(), null);
  session.pause();
  assert.equal(session.snapshot().phase, 'paused');
});
check('confirmed exit ends the battle as loss and preserves only the lawful kill-gold result', () => {
  const session = make(); session.begin();
  for (let i = 0; i < 1200; i++) session.tick();
  session.pause();
  const before = session.snapshot();
  const receipt = session.exit();
  assert.equal(receipt.outcome, 'loss');
  assert.equal(receipt.reason, 'player-confirmed-exit');
  assert.equal(receipt.wave, 1);
  assert.equal(receipt.gameTimeMs, before.battleTimeMs);
  assert.equal(receipt.earnedKillGold, receipt.rewards.kill);
  assert.equal(receipt.rewards.clear, '0');
  assert.equal(receipt.rewards.first, '0');
  assert.equal(receipt.productionSaveTouched, false);
  assert.equal(session.snapshot().phase, 'result');
});
check('exit cannot settle twice or change the receipt', () => {
  const session = make(); session.begin(); session.pause();
  const first = session.exit();
  assert.deepEqual(session.exit(), null);
  assert.deepEqual(session.snapshot().result, first);
});
check('disposed session cannot advance', () => {
  const session = make(); session.begin(); session.tick(); session.dispose();
  const before = session.snapshot().battleTimeMs;
  for (let i = 0; i < 20; i++) session.tick();
  assert.equal(session.snapshot().phase, 'disposed');
  assert.equal(session.snapshot().battleTimeMs, before);
});
check('invalid wave and gold fixtures are rejected', () => {
  assert.throws(() => make({ wave: 0 }), TypeError);
  assert.throws(() => make({ wave: 51 }), RangeError);
  assert.throws(() => make({ gold: '-1' }), TypeError);
  assert.throws(() => make({ gold: '01' }), TypeError);
});
check('1000 deterministic pause/resume cycles never step while paused', () => {
  let seed = 177;
  const session = make(); session.begin();
  for (let i = 0; i < 1000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    if (i % 10 === 0) session.tick();
    const before = session.snapshot().battleTimeMs;
    assert.equal(session.pause(), true);
    for (let j = 0; j < (seed % 7); j++) session.tick();
    assert.equal(session.snapshot().battleTimeMs, before);
    assert.equal(session.resume(), true);
    assert.equal(session.snapshot().battleTimeMs, before);
  }
  const before = session.snapshot().battleTimeMs;
  session.tick();
  assert.equal(session.snapshot().battleTimeMs, before + 20);
});

class FakeDB {
  constructor() { this.maps = new Map(); this.objectStoreNames = { contains: name => this.maps.has(name) }; }
  createObjectStore(name) { this.maps.set(name, new Map()); }
  transaction(name, mode) {
    const map = this.maps.get(name); if (!map) throw Error(`missing store ${name}`);
    const tx = { oncomplete: null, onerror: null, onabort: null };
    tx.objectStore = () => {
      const req = (action) => { const r = {}; queueMicrotask(() => { try { r.result = action(); tx.oncomplete?.(); } catch (e) { tx.error = e; tx.onerror?.(); } }); return r; };
      return {
        get: key => req(() => structuredClone(map.get(key))),
        put: (value, key) => req(() => { assert.equal(mode, 'readwrite'); map.set(key, structuredClone(value)); return key; }),
        clear: () => req(() => { assert.equal(mode, 'readwrite'); map.clear(); return undefined; }),
        delete: key => req(() => { assert.equal(mode, 'readwrite'); return map.delete(key); })
      };
    };
    return tx;
  }
  close() {}
}
function fakeFactory() {
  const db = new FakeDB(), opened = [];
  return { db, opened, open(name) { opened.push(name); const req = {}; queueMicrotask(() => { req.result = db; req.onupgradeneeded?.(); req.onsuccess?.(); }); return req; } };
}
class FakeSessionStorage {
  constructor(values = new Map()) { this.values = new Map(values); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  clone() { return new FakeSessionStorage(this.values); }
}
class FakeBroadcastChannel {
  static channels = new Map();
  constructor(name) { this.name = name; this.listeners = new Set(); this.closed = false; const set = FakeBroadcastChannel.channels.get(name) ?? new Set(); set.add(this); FakeBroadcastChannel.channels.set(name, set); }
  addEventListener(type, fn) { if (type === 'message') this.listeners.add(fn); }
  removeEventListener(type, fn) { if (type === 'message') this.listeners.delete(fn); }
  postMessage(data) {
    for (const peer of FakeBroadcastChannel.channels.get(this.name) ?? []) {
      if (peer !== this && !peer.closed) queueMicrotask(() => { for (const fn of peer.listeners) fn({ data: structuredClone(data) }); peer.onmessage?.({ data: structuredClone(data) }); });
    }
  }
  close() { this.closed = true; FakeBroadcastChannel.channels.get(this.name)?.delete(this); }
}
function tabEnvironment(sessionStorage) { return { sessionStorage, BroadcastChannel: FakeBroadcastChannel, startupWaitMs: 5 }; }

check('preview database is uniquely named and never opens the production game DB', async () => {
  const f = fakeFactory(), storage = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  assert.equal(PREVIEW_DB, 'InfiniteCastlePlayerPreview177');
  assert.deepEqual(f.opened, [PREVIEW_DB]);
  assert.ok(f.db.maps.has('settings') && f.db.maps.has('receipts'));
  storage.close();
});
check('visual settings round trip only inside disposable preview database', async () => {
  const f = fakeFactory(), storage = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  const settings = { effectsLevel: 'standard', damageNumbers: true };
  await storage.saveSettings(settings);
  assert.deepEqual(await storage.loadSettings(), settings);
  await assert.throws(() => storage.saveSettings({ effectsLevel: 'ultra', damageNumbers: true }), TypeError);
  storage.close();
});
check('QA result receipt is stored separately from visual settings', async () => {
  const f = fakeFactory(), storage = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  const receipt = { outcome: 'loss', reason: 'player-confirmed-exit', wave: 1, gameTimeMs: 800, killed: 0, earnedKillGold: '0', rewards: { kill: '0', clear: '0', first: '0' }, productionSaveTouched: false };
  await storage.saveReceipt(receipt);
  assert.deepEqual(await storage.loadLastReceipt(), receipt);
  assert.deepEqual(await storage.loadSettings(), null);
  storage.close();
});
check('QA reset clears only preview settings and receipts', async () => {
  const f = fakeFactory(), storage = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  await storage.saveSettings({ effectsLevel: 'full', damageNumbers: true });
  await storage.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 1, gameTimeMs: 0, killed: 0, earnedKillGold: '0', rewards: { kill: '0' }, productionSaveTouched: false });
  await storage.clear();
  assert.equal(await storage.loadSettings(), null);
  assert.equal(await storage.loadLastReceipt(), null);
  assert.deepEqual(f.opened, [PREVIEW_DB]);
  storage.close();
});
check('same-tab refresh restores settings and receipt under the same tab namespace', async () => {
  const f = fakeFactory(), session = new FakeSessionStorage();
  const first = await createPreviewStorage(f, tabEnvironment(session));
  const id = first.tabId;
  const visual = { effectsLevel: 'full', damageNumbers: true };
  const receipt = { outcome: 'loss', reason: 'player-confirmed-exit', wave: 1, gameTimeMs: 800, killed: 0, earnedKillGold: '0', rewards: { kill: '0' }, productionSaveTouched: false };
  await first.saveSettings(visual); await first.saveReceipt(receipt); first.close();
  const refreshed = await createPreviewStorage(f, tabEnvironment(session));
  assert.equal(refreshed.tabId, id);
  assert.deepEqual(await refreshed.loadSettings(), visual);
  assert.deepEqual(await refreshed.loadLastReceipt(), receipt);
  refreshed.close();
});
check('copied sessionStorage in a second live tab receives a new namespace', async () => {
  const f = fakeFactory(), sessionA = new FakeSessionStorage();
  const a = await createPreviewStorage(f, tabEnvironment(sessionA));
  await a.saveSettings({ effectsLevel: 'full', damageNumbers: true });
  await a.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 1, gameTimeMs: 800, killed: 0, earnedKillGold: '0', rewards: { kill: '0' }, productionSaveTouched: false });
  const sessionB = sessionA.clone();
  const b = await createPreviewStorage(f, tabEnvironment(sessionB));
  assert.notEqual(a.tabId, b.tabId);
  assert.equal(await b.loadSettings(), null);
  assert.equal(await b.loadLastReceipt(), null);
  await b.saveSettings({ effectsLevel: 'standard', damageNumbers: false });
  await b.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 2, gameTimeMs: 1200, killed: 1, earnedKillGold: '5', rewards: { kill: '5' }, productionSaveTouched: false });
  assert.deepEqual(await a.loadSettings(), { effectsLevel: 'full', damageNumbers: true });
  assert.equal((await a.loadLastReceipt()).wave, 1);
  assert.deepEqual(await b.loadSettings(), { effectsLevel: 'standard', damageNumbers: false });
  assert.equal((await b.loadLastReceipt()).wave, 2);
  a.close(); b.close();
});
check('reset in tab B deletes only B keys and preserves tab A data', async () => {
  const f = fakeFactory(), sessionA = new FakeSessionStorage();
  const a = await createPreviewStorage(f, tabEnvironment(sessionA));
  await a.saveSettings({ effectsLevel: 'full', damageNumbers: true });
  await a.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 1, gameTimeMs: 800, killed: 0, earnedKillGold: '0', rewards: { kill: '0' }, productionSaveTouched: false });
  const b = await createPreviewStorage(f, tabEnvironment(sessionA.clone()));
  await b.saveSettings({ effectsLevel: 'standard', damageNumbers: false });
  await b.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 2, gameTimeMs: 1200, killed: 1, earnedKillGold: '5', rewards: { kill: '5' }, productionSaveTouched: false });
  await b.clear();
  assert.deepEqual(await a.loadSettings(), { effectsLevel: 'full', damageNumbers: true });
  assert.equal((await a.loadLastReceipt()).wave, 1);
  assert.equal(await b.loadSettings(), null); assert.equal(await b.loadLastReceipt(), null);
  await b.saveSettings({ effectsLevel: 'standard', damageNumbers: true });
  await b.saveReceipt({ outcome: 'loss', reason: 'player-confirmed-exit', wave: 3, gameTimeMs: 1600, killed: 2, earnedKillGold: '10', rewards: { kill: '10' }, productionSaveTouched: false });
  await a.clear();
  assert.equal(await a.loadSettings(), null); assert.equal(await a.loadLastReceipt(), null);
  assert.deepEqual(await b.loadSettings(), { effectsLevel: 'standard', damageNumbers: true });
  assert.equal((await b.loadLastReceipt()).wave, 3);
  a.close(); b.close();
});
check('simultaneous duplicate-tab startup converges to one retained namespace and one fresh namespace', async () => {
  const f = fakeFactory(), seed = new FakeSessionStorage();
  seed.setItem('infiniteCastlePlayerPreview177TabId', '0123456789abcdef0123456789abcdef');
  const [a, b] = await Promise.all([
    createPreviewStorage(f, tabEnvironment(seed.clone())),
    createPreviewStorage(f, tabEnvironment(seed.clone()))
  ]);
  assert.notEqual(a.tabId, b.tabId);
  await a.saveSettings({ effectsLevel: 'full', damageNumbers: true });
  await b.saveSettings({ effectsLevel: 'standard', damageNumbers: false });
  assert.notDeepEqual(await a.loadSettings(), await b.loadSettings());
  a.close(); b.close();
});
check('legacy shared visual and receipt keys are ignored by tab-scoped storage', async () => {
  const f = fakeFactory();
  const open = await new Promise(resolve => { const req = f.open(PREVIEW_DB); req.onupgradeneeded = () => { f.db.createObjectStore('settings'); f.db.createObjectStore('receipts'); }; req.onsuccess = () => resolve(req.result); });
  const legacyVisual = { effectsLevel: 'full', damageNumbers: true };
  const legacyReceipt = { outcome: 'loss', wave: 1, productionSaveTouched: false };
  for (const [store, key, value] of [['settings', 'visual', legacyVisual], ['receipts', 'last', legacyReceipt]]) {
    await new Promise((resolve, reject) => { const tx = open.transaction(store, 'readwrite'), req = tx.objectStore(store).put(value, key); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  }
  open.close();
  const scoped = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  assert.equal(await scoped.loadSettings(), null);
  assert.equal(await scoped.loadLastReceipt(), null);
  scoped.close();
});
check('missing tab-isolation browser APIs fail closed instead of sharing state', async () => {
  await assert.rejects(
    () => resolvePreviewTabIdentity({ sessionStorage: new FakeSessionStorage(), BroadcastChannel: null }),
    /BroadcastChannel/
  );
  await assert.rejects(
    () => resolvePreviewTabIdentity({ sessionStorage: null, BroadcastChannel: FakeBroadcastChannel }),
    /sessionStorage/
  );
});
check('new independent tab starts with empty preview state', async () => {
  const f = fakeFactory(), a = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  await a.saveSettings({ effectsLevel: 'full', damageNumbers: true });
  const b = await createPreviewStorage(f, tabEnvironment(new FakeSessionStorage()));
  assert.notEqual(a.tabId, b.tabId); assert.equal(await b.loadSettings(), null);
  a.close(); b.close();
});
check('pause, visual and exit dialogs trap native keyboard focus', () => {
  const js = fs.readFileSync('game/qa/battle-pause-shell.js', 'utf8');
  assert.match(js, /function trapDialogFocus\(event\)/);
  assert.match(js, /event\.shiftKey[\s\S]*last\.focus\(\)/);
  assert.match(js, /document\.activeElement === last[\s\S]*first\.focus\(\)/);
});
check('exit confirmation replaces pause dialog and cancel restores it', () => {
  const js = fs.readFileSync('game/qa/battle-pause-shell.js', 'utf8');
  assert.match(js, /request-exit[\s\S]*closeOverlay\('pause-overlay'\)[\s\S]*exit-overlay/);
  assert.match(js, /cancel-exit[\s\S]*closeOverlay\('exit-overlay'\)[\s\S]*pause-overlay/);
});
check('pagehide and explicit dispose stop clocks and close only the preview DB', () => {
  const js = fs.readFileSync('game/qa/battle-pause-shell.js', 'utf8');
  assert.match(js, /function onPageHide\(\)[\s\S]*stopLoop\(\)[\s\S]*session\?\.dispose\(\)[\s\S]*storage\.close\(\)/);
  assert.match(js, /addEventListener\('pagehide', onPageHide/);
  assert.match(js, /removeEventListener\('pagehide', onPageHide/);
});
check('QA shell source imports no production persistence or player entry', () => {
  const html = fs.readFileSync('game/qa/battle-pause-shell.html', 'utf8');
  const js = fs.readFileSync('game/qa/battle-pause-shell.js', 'utf8');
  assert.match(html, /battle-pause-shell\.js\?v=021771/);
  assert.doesNotMatch(js, /pause-alt/);
  assert.match(js, /InfiniteCastlePlayerPreview177/);
  assert.doesNotMatch(js, /InfiniteCastleGame|localStorage/);
  assert.match(js, /BroadcastChannel/);
  assert.match(js, /sessionStorage/);
  assert.match(js, /settings', 'readwrite', s => s.delete\(settingKey\)/);
  assert.match(js, /receipts', 'readwrite', s => s.delete\(receiptKey\)/);
  assert.doesNotMatch(js, /core\/storage|core\/controller|src\/main/);
  for (const path of ['game/index.html', 'game/qa/index.html', 'game/qa/ui.js', 'game/qa/store.js']) {
    assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /battle-pause-shell|mountBattlePauseShell/);
  }
});

const failed = results.filter(x => !x.pass).length;
console.log(JSON.stringify({ passed: results.length - failed, failed, results }, null, 2));
if (failed) process.exitCode = 1;
