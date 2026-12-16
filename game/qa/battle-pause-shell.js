// Interface 011-029 (battle screen/pause), 111-128 (local visual settings),
// technical 326-355 (IndexedDB isolation). This is a disposable QA player shell.
import { settlement, settlementDetails } from './battle-settlement-details.js?v=021780';
import { build } from './engine.js?v=02540qa';
import { outcome } from '../src/battle/rewards.js?v=02540qa';
import { mountBattleHud } from './battle-hud.js?v=021760';
import { drawBattleCanvas } from './battle-canvas.js?v=021190qa';
import { frontHP, frontHPText } from '../src/ui/front-hp.js?v=02520r1qa';

export const PREVIEW_DB = 'InfiniteCastlePlayerPreview177';
const VALID_EFFECTS = new Set(['simple', 'standard', 'full']);
const copy = value => structuredClone(value);
const integer = (v, name, min = 0) => {
  if (!Number.isSafeInteger(v) || v < min) throw new TypeError(`${name} must be a safe integer >= ${min}`);
  return v;
};

export function createBattlePauseSession(config, enemyData, options = {}) {
  if (!config?.slots || !Array.isArray(config.slots) || !enemyData?.enemies) throw new TypeError('game data is required');
  const wave = integer(options.wave ?? 1, 'wave', 1);
  if (wave > 50) throw new RangeError('Wave 1–50 is the ordinary Wave test range');
  const mp = integer(options.mp ?? config.base.mp, 'mp');
  const gold = String(options.gold ?? '0');
  if (!/^(0|[1-9]\d*)$/.test(gold)) throw new TypeError('gold must be a canonical non-negative integer string');
  const placement = options.placement ?? Object.fromEntries(config.slots.filter(s => s.initial).map(s => [s.id, s.initial]));
  const levels = options.levels ?? Object.fromEntries(Object.values(placement).map(id => [id, 1]));
  const engine = build(config, enemyData, { wave, mp, count: 3, gold, enemy: 'wave', placement, levels });
  let phase = 'ready';
  let result = null;
  let disposed = false;

  function state() { return engine.battle.snapshot(); }
  function rewardsFor(kind) {
    return Object.fromEntries(Object.entries(engine.summary(kind)).map(([k, v]) => [k, String(v)]));
  }
  function makeReceipt(kind, reason = kind) {
    const s = state();
    const rewards = rewardsFor(kind);
    const earned = BigInt(rewards.kill ?? '0');
    return {
      outcome: kind === 'quit' ? 'loss' : kind,
      reason,
      wave,
      gameTimeMs: s.time,
      killed: s.dead.length,
      earnedKillGold: earned.toString(),
      rewards,
      productionSaveTouched: false
    };
  }
  function snapshot() {
    const s = state(), d = s.defense, m = s.magic;
    const killGold = BigInt(rewardsFor('quit').kill ?? '0');
    return {
      phase,
      battleTimeMs: s.time,
      isPaused: phase === 'paused',
      hud: {
        wave,
        mode: 'manual',
        resources: {
          hp: { current: d.hp, maximum: d.maxHP },
          shield: { current: d.shield, maximum: d.maxShield },
          mp: { current: m.mp, maximum: m.capacity }
        },
        progress: {
          killed: s.dead.length,
          alive: s.enemies.length,
          unspawned: s.remaining,
          elapsedMs: s.time,
          limitMs: s.limit
        },
        gold: { balance: (BigInt(gold) + killGold).toString(), earnedThisBattle: killGold.toString() }
      },
      skillButtons: m.buttons.map(b => ({ slot: b.slot, name: b.name, cost: b.cost, cooldownMs: b.cd, ready: b.ready })),
      battleState: {
        defense: copy(d),
        remaining: s.remaining,
        enemyCount: s.enemies.length,
        enemyHp: s.enemies.reduce((n, e) => n + Math.max(0, e.hp), 0)
      },
      rawBattle: copy(s),
      result: result ? copy(result) : null
    };
  }
  function begin() { if (phase !== 'ready') return false; phase = 'running'; return true; }
  function tick() {
    if (phase !== 'running' || disposed) return snapshot();
    engine.battle.step();
    const s = state();
    if (s.done) {
      const kind = outcome(s);
      if (kind) {
        result = makeReceipt(kind, 'natural');
        phase = 'result';
      }
    }
    return snapshot();
  }
  function pause() { if (phase !== 'running') return false; phase = 'paused'; return true; }
  function resume() { if (phase !== 'paused') return false; phase = 'running'; return true; }
  function cast(slot) {
    if (phase !== 'running') return false;
    integer(slot, 'skill slot', 1);
    return engine.battle.cast(slot);
  }
  function exit() {
    if (phase !== 'paused' || result) return null;
    result = makeReceipt('quit', 'player-confirmed-exit');
    phase = 'result';
    return copy(result);
  }
  function dispose() { disposed = true; phase = 'disposed'; }
  return { begin, tick, pause, resume, cast, exit, snapshot, dispose };
}

const PREVIEW_TAB_KEY = 'infiniteCastlePlayerPreview177TabId';
const PREVIEW_CHANNEL = 'InfiniteCastlePlayerPreview177:tab-identity';
const createId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
};
export async function resolvePreviewTabIdentity({
  sessionStorage = globalThis.sessionStorage,
  BroadcastChannel: Channel = globalThis.BroadcastChannel,
  startupWaitMs = 80
} = {}) {
  if (!sessionStorage?.getItem || !sessionStorage?.setItem) throw new TypeError('QA 預覽需要 sessionStorage 以保留同分頁識別');
  let tabId = sessionStorage.getItem(PREVIEW_TAB_KEY);
  if (!tabId || !/^[\da-f-]{20,}$/i.test(tabId)) {
    tabId = createId();
    sessionStorage.setItem(PREVIEW_TAB_KEY, tabId);
  }

  if (typeof Channel !== 'function') throw new Error('目前瀏覽器不支援 BroadcastChannel，無法保證複製分頁的 QA 資料隔離');

  const instanceId = createId();
  let channel = null;
  let initializing = true;
  let rotateSelf = false;
  const handleMessage = event => {
    const message = event.data;
    if (!message || message.tabId !== tabId || message.instanceId === instanceId) return;
    if (message.type === 'hello') {
      // An already-running tab owns the copied session id. During simultaneous
      // starts, the lexicographically smaller in-memory instance id wins.
      if (!initializing || instanceId < message.instanceId) {
        channel?.postMessage({ type: 'rotate', tabId, target: message.instanceId, owner: instanceId });
      } else {
        rotateSelf = true;
      }
    } else if (message.type === 'rotate' && message.target === instanceId) {
      rotateSelf = true;
    }
  };

  channel = new Channel(PREVIEW_CHANNEL);
  channel.addEventListener?.('message', handleMessage);
  if (!channel.addEventListener) channel.onmessage = handleMessage;
  channel.postMessage({ type: 'hello', tabId, instanceId });
  await new Promise(resolve => setTimeout(resolve, startupWaitMs));

  if (rotateSelf) {
    tabId = createId();
    sessionStorage.setItem(PREVIEW_TAB_KEY, tabId);
  }
  initializing = false;

  return {
    tabId,
    close() {
      if (channel) {
        channel.removeEventListener?.('message', handleMessage);
        channel.close();
        channel = null;
      }
    }
  };
}

export async function createPreviewStorage(factory = globalThis.indexedDB, environment = {}) {
  if (!factory?.open) throw new TypeError('IndexedDB is required for the disposable QA save');
  const identity = await resolvePreviewTabIdentity(environment);
  const settingKey = `${identity.tabId}:visual`;
  const receiptKey = `${identity.tabId}:last`;
  let db;
  try {
    db = await new Promise((resolve, reject) => {
      const req = factory.open(PREVIEW_DB, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings');
        if (!d.objectStoreNames.contains('receipts')) d.createObjectStore('receipts');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || Error('QA 預覽存檔開啟失敗'));
      req.onblocked = () => reject(Error('QA 預覽存檔被其他分頁占用'));
    });
  } catch (error) {
    identity.close();
    throw error;
  }
  function tx(store, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode), request = fn(t.objectStore(store));
      t.oncomplete = () => resolve(request?.result ?? null);
      t.onerror = () => reject(t.error || Error('QA 預覽存檔交易失敗'));
      t.onabort = () => reject(t.error || Error('QA 預覽存檔交易中止'));
    });
  }
  return {
    tabId: identity.tabId,
    loadSettings: async () => (await tx('settings', 'readonly', s => s.get(settingKey))) ?? null,
    saveSettings: value => {
      if (!value || !VALID_EFFECTS.has(value.effectsLevel) || typeof value.damageNumbers !== 'boolean') throw new TypeError('invalid visual settings');
      return tx('settings', 'readwrite', s => s.put(copy(value), settingKey));
    },
    loadLastReceipt: () => tx('receipts', 'readonly', s => s.get(receiptKey)),
    saveReceipt: receipt => {
      if (!receipt || receipt.productionSaveTouched !== false || !['win', 'loss'].includes(receipt.outcome)) throw new TypeError('invalid QA receipt');
      return tx('receipts', 'readwrite', s => s.put(copy(receipt), receiptKey));
    },
    clear: async () => {
      await Promise.all([
        tx('settings', 'readwrite', s => s.delete(settingKey)),
        tx('receipts', 'readwrite', s => s.delete(receiptKey))
      ]);
    },
    close: () => { db.close(); identity.close(); }
  };
}

const $ = id => document.getElementById(id);
async function fetchJson(path) { const r = await fetch(path); if (!r.ok) throw Error(`資料載入失敗：${path}`); return r.json(); }

export async function mountBattlePauseShell() {
  const [config, enemyData, storage] = await Promise.all([
    fetchJson('../data/initial.json?v=02510qa'),
    fetchJson('../data/enemies.json?v=02510qa'),
    createPreviewStorage()
  ]);
  const loadedSettings = await storage.loadSettings();
  let visual = loadedSettings ?? { effectsLevel: 'simple', damageNumbers: false };
  let session = null, interval = null, countdownTimer = null, countdown = 3, hudMount = null, disposed = false, lastPersisted = null;
  let hudExpanded = new Set(), hudFocusIndex = null;
  let phase = 'ready';
  const placement = Object.fromEntries(config.slots.filter(s => s.initial).map(s => [s.id, s.initial]));
  const levels = Object.fromEntries(Object.values(placement).map(id => [id, 1]));
  function stopLoop() { if (interval !== null) clearInterval(interval); interval = null; }
  function clearHud() {
    const root = $('hud');
    const oldButtons = [...root.querySelectorAll('.detail-toggle')];
    hudExpanded = new Set(oldButtons.flatMap((button, index) => button.getAttribute('aria-expanded') === 'true' ? [index] : []));
    const active = document.activeElement;
    hudFocusIndex = active && root.contains(active) ? oldButtons.indexOf(active) : null;
    hudMount?.dispose(); hudMount = null; root.replaceChildren();
  }
  function applyVisual() {
    $('app').classList.remove('effects-simple', 'effects-standard', 'effects-full');
    $('app').classList.add(`effects-${visual.effectsLevel}`);
    $('damage-demo').hidden = !visual.damageNumbers;
    $('effects-level').value = visual.effectsLevel;
    $('damage-numbers').checked = visual.damageNumbers;
  }
  function draw() {
    if (!session) return;
    const s = session.snapshot(), raw = s.rawBattle;
    clearHud();
    hudMount = mountBattleHud($('hud'), s.hud);
    const newDetailButtons = [...$('hud').querySelectorAll('.detail-toggle')];
    newDetailButtons.forEach((button, index) => {
      button.dataset.hudDetailIndex = String(index);
      if (hudExpanded.has(index)) button.click();
    });
    if (hudFocusIndex !== null && newDetailButtons[hudFocusIndex]) newDetailButtons[hudFocusIndex].focus();
    const hpRows = frontHP(raw, config.units);
    $('front-hp').textContent = frontHPText(hpRows);
    drawBattleCanvas($('field'), { hpRows, placement, slots: config.slots, enemies: raw.enemies });
    $('phase').textContent = phaseLabel(s.phase);
    $('skills').replaceChildren();
    for (const skill of s.skillButtons) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${skill.name}｜${skill.cost} MP｜${(skill.cooldownMs / 1000).toFixed(1)}s`;
      button.disabled = s.phase !== 'running' || !skill.ready;
      button.addEventListener('click', () => { if (session?.cast(skill.slot)) draw(); });
      $('skills').append(button);
    }
    $('pause').disabled = s.phase !== 'running';
    $('battle-panel').hidden = false;
    $('ready-panel').hidden = true;
    $('result').hidden = s.phase !== 'result';
    $('result').replaceChildren();
    if (s.result) showResult(s.result);
    $('save-status').textContent = `獨立 QA 存檔：${PREVIEW_DB}（不連接正式存檔）`;
    applyVisual();
  }
  function phaseLabel(value) {
    return ({ ready: '戰前準備', starting: `準備倒數 ${countdown}`, running: '戰鬥中', paused: '已暫停', result: '戰鬥結束', disposed: '已清除' })[value] ?? value;
  }
  function showResult(receipt) {
    const root = $('result');
    const heading = document.createElement('h2');
    heading.textContent = receipt.outcome === 'win' ? '勝利' : '失敗／已退出';
    const p = document.createElement('p');
    p.textContent = receipt.reason === 'player-confirmed-exit' ? '已依確認退出本場；不再執行後續戰鬥。' : '本場已結束。以下為隔離 QA 預覽結算。';
    const values = settlement(receipt);
    const grid = document.createElement('div'); grid.className = 'result-grid';
    for (const [label, value] of [['Wave', receipt.wave], ['遊戲時間', `${(receipt.gameTimeMs / 1000).toFixed(2)} 秒`], ['已擊殺', receipt.killed], ['合法擊殺金幣（預覽）', values.kill], ['金幣合計（預覽）', values.total], ['裝備件數', values.equipment]]) {
      const item = document.createElement('div'); item.className = 'metric';
      const small = document.createElement('small'); small.textContent = label;
      const strong = document.createElement('strong'); strong.textContent = String(value);
      item.append(small, strong); grid.append(item);
    }
    const again = document.createElement('button'); again.type = 'button'; again.className = 'primary'; again.textContent = '重新開始 Wave 1';
    again.addEventListener('click', () => resetForNewBattle());
    const details = settlementDetails(document, values);
    root.append(heading, p, grid, details, again);
    details.querySelector('summary').focus();
  }
  async function persistReceipt(receipt) {
    if (!receipt || receipt === lastPersisted) return;
    await storage.saveReceipt(receipt);
    lastPersisted = receipt;
    $('save-status').textContent = `QA 預覽結算已保存｜${receipt.outcome}｜正式存檔未觸及`;
  }
  function closeOverlay(id) { $(id).hidden = true; }
  function focus(id) { $(id)?.focus(); }
  const overlayIds = ['pause-overlay', 'visual-overlay', 'exit-overlay'];
  function trapDialogFocus(event) {
    if (event.key !== 'Tab') return;
    const id = overlayIds.find(value => !$(value).hidden);
    if (!id) return;
    const root = $(id);
    const focusable = [...root.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }
  function onPageHide() {
    stopLoop();
    if (countdownTimer !== null) clearInterval(countdownTimer);
    countdownTimer = null;
    session?.dispose();
    hudMount?.dispose();
    storage.close();
  }
  function pause() {
    stopLoop();
    if (!session?.pause()) return;
    phase = 'paused';
    $('pause-overlay').hidden = false;
    $('app').inert = true;
    closeOverlay('visual-overlay'); closeOverlay('exit-overlay');
    draw(); focus('continue');
  }
  function resume() {
    closeOverlay('visual-overlay'); closeOverlay('exit-overlay'); closeOverlay('pause-overlay');
    $('app').inert = false;
    if (!session?.resume()) return;
    phase = 'running'; draw();
    interval = setInterval(tick, 20);
    focus('pause');
  }
  async function finishNatural(s) {
    stopLoop(); phase = 'result';
    $('app').inert = false; closeOverlay('pause-overlay');
    draw(); await persistReceipt(s.result);
  }
  async function tick() {
    if (!session || phase !== 'running') return;
    const s = session.tick();
    if (s.phase === 'result') { await finishNatural(s); return; }
    if ((s.battleTimeMs % 100) === 0) draw();
  }
  async function startBattle() {
    try {
      session = createBattlePauseSession(config, enemyData, { wave: 1, mp: config.base.mp, gold: '0', placement, levels });
      $('ready-panel').hidden = true; $('battle-panel').hidden = false;
      phase = 'starting'; countdown = 3; $('countdown').textContent = '3';
      $('phase').textContent = phaseLabel(phase);
      let remain = 3;
      countdownTimer = setInterval(() => {
        remain -= 1; countdown = remain;
        $('countdown').textContent = remain > 0 ? String(remain) : '';
        $('phase').textContent = phaseLabel(phase);
        if (remain <= 0) {
          clearInterval(countdownTimer); countdownTimer = null;
          session.begin(); phase = 'running'; draw();
          interval = setInterval(tick, 20); focus('pause');
        }
      }, 1000);
    } catch (error) { $('save-status').textContent = `無法開始：${error.message}`; }
  }
  async function confirmExit() {
    closeOverlay('exit-overlay'); closeOverlay('pause-overlay'); $('app').inert = false;
    const receipt = session?.exit();
    stopLoop(); phase = 'result'; draw();
    await persistReceipt(receipt);
  }
  function resetForNewBattle() {
    stopLoop();
    session?.dispose(); session = null; phase = 'ready'; clearHud();
    $('result').hidden = true; $('result').replaceChildren(); $('battle-panel').hidden = true;
    $('ready-panel').hidden = false; $('phase').textContent = '戰前準備';
    $('front-hp').textContent = ''; $('skills').replaceChildren(); $('field').width = 800; $('field').height = 180;
    $('save-status').textContent = '獨立 QA 存檔可用；重新開始會建立新的合成戰鬥。';
    focus('start');
  }

  $('start').addEventListener('click', startBattle);
  $('pause').addEventListener('click', pause);
  $('continue').addEventListener('click', resume);
  $('visual-settings').addEventListener('click', () => { closeOverlay('pause-overlay'); $('visual-overlay').hidden = false; focus('effects-level'); });
  async function saveVisualSettings() {
    visual = { effectsLevel: $('effects-level').value, damageNumbers: $('damage-numbers').checked };
    applyVisual();
    try { await storage.saveSettings(visual); $('save-status').textContent = '視覺設定已即時保存於獨立 QA 存檔'; }
    catch (e) { $('save-status').textContent = `視覺設定保存失敗：${e.message}`; }
  }
  $('effects-level').addEventListener('change', saveVisualSettings);
  $('damage-numbers').addEventListener('change', saveVisualSettings);
  $('visual-close').addEventListener('click', async () => {
    await saveVisualSettings();
    closeOverlay('visual-overlay'); $('pause-overlay').hidden = false; focus('continue');
  });
  $('request-exit').addEventListener('click', () => { closeOverlay('pause-overlay'); $('exit-overlay').hidden = false; focus('cancel-exit'); });
  $('cancel-exit').addEventListener('click', () => { closeOverlay('exit-overlay'); $('pause-overlay').hidden = false; focus('request-exit'); });
  $('confirm-exit').addEventListener('click', confirmExit);
  $('reset-preview').addEventListener('click', async () => {
    stopLoop(); if (countdownTimer !== null) clearInterval(countdownTimer); countdownTimer = null;
    session?.dispose(); session = null; phase = 'ready'; await storage.clear(); visual = { effectsLevel: 'simple', damageNumbers: false }; lastPersisted = null; applyVisual(); resetForNewBattle(); $('save-status').textContent = '僅 InfiniteCastlePlayerPreview177 已清除；正式玩家存檔未讀寫。';
  });
  applyVisual();
  window.addEventListener('keydown', trapDialogFocus, true);
  window.addEventListener('pagehide', onPageHide, { once: true });
  const last = await storage.loadLastReceipt();
  if (last) $('save-status').textContent = `讀回上次 QA 預覽結算：${last.outcome}／Wave ${last.wave}；正式存檔未觸及`;
  focus('start');
  return { dispose() { disposed = true; window.removeEventListener('keydown', trapDialogFocus, true); window.removeEventListener('pagehide', onPageHide); stopLoop(); if (countdownTimer !== null) clearInterval(countdownTimer); session?.dispose(); hudMount?.dispose(); storage.close(); } };
}

if (typeof document !== 'undefined') mountBattlePauseShell().catch(error => {
  const status = document.getElementById('save-status');
  if (status) status.textContent = `載入失敗：${error.message}`;
});

function phaseLabelSafe() { return 'ready'; }
