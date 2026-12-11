import { checkStorage, readMarker, writeMarker } from './platform/storage.js';

const el = (id) => document.getElementById(id);
const say = (id, text) => { el(id).textContent = text; };
const field = el('field');
const ctx = field.getContext('2d');
const clamp = (v) => Math.max(0, Math.min(1, v));
const valid = (v) => Number.isFinite(v) && v >= 0 && v <= 1;
let x = .24;
let y = .53;
let active = null;

say('module', 'ES Modules：已載入');
function draw() {
  if (!ctx) return;
  const {width: w, height: h} = field.getBoundingClientRect();
  if (!w || !h) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  if (field.width !== bw) field.width = bw;
  if (field.height !== bh) field.height = bh;
  ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
  ctx.fillStyle = '#1c2841';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#334466';
  ctx.fillRect(0, h * .7, w, h * .3);
  ctx.strokeStyle = '#7896c5';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(0, h * .7);
  ctx.lineTo(w, h * .7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f3cf6c';
  ctx.beginPath();
  ctx.arc(x * w, y * h, 11, 0, Math.PI * 2);
  ctx.fill();
}

function place(event) {
  const rect = field.getBoundingClientRect();
  x = clamp((event.clientX - rect.left) / rect.width);
  y = clamp((event.clientY - rect.top) / rect.height);
  draw();
  say('pointer', `觸控：已收到 ${event.pointerType || 'pointer'} 輸入（${Math.round(x * 100)}%, ${Math.round(y * 100)}%）`);
}

if (ctx) {
  draw();
  say('canvas', 'Canvas：繪製完成');
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(field);
  else window.addEventListener('resize', draw);
  field.addEventListener('pointerdown', (e) => {
    if (active !== null || e.button !== 0) return;
    active = e.pointerId;
    field.setPointerCapture(active);
    place(e);
  });
  field.addEventListener('pointermove', (e) => { if (e.pointerId === active) place(e); });
  field.addEventListener('pointerup', (e) => {
    if (e.pointerId === active) { place(e); active = null; }
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    field.addEventListener(event, (e) => { if (e.pointerId === active) active = null; });
  }
} else say('canvas', 'Canvas：無法建立 2D 畫布');

const buttons = [el('save'), el('load')];
function lock(value) { buttons.forEach((button) => { button.disabled = value; }); }
function reportError(error) {
  say('storage', 'IndexedDB：' + (error?.message || '操作失敗'));
}
function command(button, action) {
  button.addEventListener('click', async () => {
    lock(true);
    try { await action(); }
    catch (error) { reportError(error); }
    finally { lock(false); }
  });
}
command(el('save'), async () => {
  const savedAt = new Date().toISOString();
  await writeMarker({schema: 1, x, y, savedAt});
  say('storage', 'IndexedDB：寫入成功 ' + new Date(savedAt).toLocaleTimeString('zh-TW'));
});
command(el('load'), async () => {
  const record = await readMarker();
  if (!record) return say('storage', 'IndexedDB：尚無紀錄，請先寫入');
  if (record.schema !== 1 || !valid(record.x) || !valid(record.y) || !Number.isFinite(Date.parse(record.savedAt))) {
    return say('storage', 'IndexedDB：測試紀錄格式不符，未套用');
  }
  x = record.x;
  y = record.y;
  draw();
  say('storage', `IndexedDB：讀取成功（${Math.round(x * 100)}%, ${Math.round(y * 100)}%）`);
});
checkStorage().then(() => {
  say('storage', 'IndexedDB：可用，請測試寫入及重開後讀取');
  lock(false);
}).catch(reportError);
