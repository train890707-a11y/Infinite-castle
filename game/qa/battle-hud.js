// Interface decisions 011, 012, 026 and 027: read-only battle HUD projection.
// This module accepts an explicit snapshot and never advances or persists game state.
const MODES = Object.freeze({ manual: '手動', idle: '完全放置', auto: '自動施法' });
const clone = value => structuredClone(value);

function finiteNonNegative(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`${name} must be a finite non-negative number`);
  }
  return value;
}

function safeCount(value, name, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new TypeError(`${name} must be a safe integer >= ${minimum}`);
  }
  return value;
}

function goldText(value, name) {
  if (typeof value === 'bigint') {
    if (value < 0n) throw new TypeError(`${name} must be non-negative`);
    return value.toString();
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(`${name} number must be a safe non-negative integer`);
    return String(value);
  }
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value)) {
    throw new TypeError(`${name} must be a canonical non-negative integer string`);
  }
  return value;
}

function resource(value, name, withBar) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${name} resource is required`);
  const current = finiteNonNegative(value.current, `${name}.current`);
  const maximum = finiteNonNegative(value.maximum, `${name}.maximum`);
  if (maximum <= 0 || current > maximum) throw new RangeError(`${name} current/maximum is outside the displayable range`);
  return { current, maximum, ...(withBar ? { percent: (current / maximum) * 100 } : {}) };
}

export function normalizeBattleHudSnapshot(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('battle HUD snapshot object is required');
  if (!Object.hasOwn(MODES, input.mode)) throw new TypeError('unknown battle mode');
  const resources = input.resources;
  const progress = input.progress;
  const gold = input.gold;
  if (!resources || !progress || !gold) throw new TypeError('resources, progress and gold are required');

  const elapsedMs = safeCount(progress.elapsedMs, 'progress.elapsedMs');
  const limitMs = safeCount(progress.limitMs, 'progress.limitMs', 1);
  return {
    wave: safeCount(input.wave, 'wave', 1),
    mode: input.mode,
    modeLabel: MODES[input.mode],
    resources: {
      hp: resource(resources.hp, 'hp', true),
      shield: resource(resources.shield, 'shield', true),
      mp: resource(resources.mp, 'mp', false)
    },
    progress: {
      killed: safeCount(progress.killed, 'progress.killed'),
      alive: safeCount(progress.alive, 'progress.alive'),
      unspawned: safeCount(progress.unspawned, 'progress.unspawned'),
      elapsedMs,
      limitMs
    },
    gold: {
      balance: goldText(gold.balance, 'gold.balance'),
      earnedThisBattle: goldText(gold.earnedThisBattle, 'gold.earnedThisBattle')
    }
  };
}

function formatGameTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function mountResourceCard(name, id, data, withBar) {
  const card = el('section', 'resource' + (id === 'mp' ? ' mp' : ''));
  card.setAttribute('aria-label', name);
  card.append(el('h2', '', name));
  card.append(el('div', 'value', `${data.current} / ${data.maximum}`));
  let bar = null;
  if (withBar) {
    bar = el('div', 'bar');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', name);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', String(data.percent));
    const fill = el('div', 'bar-fill');
    fill.style.width = `${data.percent}%`;
    bar.append(fill);
    card.append(bar);
  }
  const toggle = el('button', 'detail-toggle', '查看詳情');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  const detail = el('p', 'detail', `${name}：${data.current} / ${data.maximum}${withBar ? `（${data.percent.toFixed(1)}%）` : ''}`);
  detail.hidden = true;
  const onToggle = () => {
    detail.hidden = !detail.hidden;
    toggle.setAttribute('aria-expanded', String(!detail.hidden));
    toggle.textContent = detail.hidden ? '查看詳情' : '收合詳情';
  };
  toggle.addEventListener('click', onToggle);
  card.append(toggle, detail);
  return { node: card, dispose: () => toggle.removeEventListener('click', onToggle) };
}

export function mountBattleHud(root, input, auditOutput = null) {
  if (!root || typeof root.replaceChildren !== 'function') throw new TypeError('HUD root element is required');
  const state = normalizeBattleHudSnapshot(input);
  const section = el('section', 'hud');
  section.setAttribute('aria-label', '戰鬥資訊');

  const top = el('div', 'topline');
  top.append(el('div', 'wave', `Wave ${state.wave}`), el('div', 'mode', state.modeLabel));
  section.append(top);

  const resources = el('div', 'resources');
  const resourceMounts = [
    mountResourceCard('據點 HP', 'hp', state.resources.hp, true),
    mountResourceCard('結界盾', 'shield', state.resources.shield, true),
    mountResourceCard('MP', 'mp', state.resources.mp, false)
  ];
  for (const item of resourceMounts) resources.append(item.node);
  section.append(resources);

  const progress = el('section', 'progress');
  progress.append(el('h2', '', '戰鬥進度'));
  const metrics = el('div', 'progress-grid');
  const values = [
    ['已擊殺', String(state.progress.killed)],
    ['在場', String(state.progress.alive)],
    ['未生成', String(state.progress.unspawned)],
    ['遊戲時間／限時', `${formatGameTime(state.progress.elapsedMs)} / ${formatGameTime(state.progress.limitMs)}`]
  ];
  for (const [label, value] of values) {
    const metric = el('div', 'metric');
    metric.append(el('div', 'metric-label', label), el('div', 'metric-value', value));
    metrics.append(metric);
  }
  progress.append(metrics, el('p', 'summon-note', '未生成數只顯示預定 Wave 敵人；額外召喚依獨立規格處理。'));
  section.append(progress);

  const gold = el('section', 'gold');
  gold.append(el('h2', '', '金幣'));
  const goldGrid = el('div', 'gold-grid');
  for (const [label, value] of [['目前餘額', state.gold.balance], ['本場已取得', state.gold.earnedThisBattle]]) {
    const metric = el('div', 'metric');
    metric.append(el('div', 'metric-label', label), el('div', 'gold-value', value));
    goldGrid.append(metric);
  }
  gold.append(goldGrid);
  section.append(gold);

  root.replaceChildren(section);
  if (auditOutput) auditOutput.textContent = JSON.stringify(state, null, 2);
  let disposed = false;
  return {
    snapshot: () => clone(state),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const item of resourceMounts) item.dispose();
      root.replaceChildren();
      if (auditOutput) auditOutput.textContent = '';
    }
  };
}
