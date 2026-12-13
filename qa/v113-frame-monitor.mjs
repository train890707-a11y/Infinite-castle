import assert from 'node:assert/strict';
import {createFrameMonitor} from '../game/qa/frame-monitor.js';
const results=[];function check(name,f){try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
function fixture(){let id=0;const pending=new Map(),updates=[];const m=createFrameMonitor({request:f=>{pending.set(++id,f);return id},cancel:i=>pending.delete(i),update:r=>updates.push(r)});return {m,pending,updates,fire:t=>{const f=[...pending.values()];pending.clear();for(const cb of f)cb(t)}}}
check('初始無樣本且不安排回呼',()=>{const {m,pending}=fixture();assert.deepEqual(m.snapshot(),{active:false,intervals:0,elapsedMs:0,callbackHz:null});assert.equal(pending.size,0)});
check('第一個回呼只建立時間基準',()=>{const {m,fire}=fixture();m.start();fire(100);assert.equal(m.snapshot().callbackHz,null)});
check('以實際時間戳間隔計算頻率',()=>{const {m,fire}=fixture();m.start();fire(100);fire(110);fire(140);assert.deepEqual(m.snapshot(),{active:true,intervals:2,elapsedMs:40,callbackHz:50})});
check('忽略無效或不遞增時間戳',()=>{const {m,fire}=fixture();m.start();for(const t of [NaN,100,100,90,Infinity,120])fire(t);assert.equal(m.snapshot().intervals,1);assert.equal(m.snapshot().callbackHz,50)});
check('重複開始不新增排程',()=>{const {m,pending}=fixture();m.start();m.start();assert.equal(pending.size,1)});
check('停止取消排程並凍結結果',()=>{const {m,fire,pending}=fixture();m.start();fire(100);fire(120);const stale=[...pending.values()][0];m.stop();const r=m.snapshot();stale(150);assert.deepEqual(m.snapshot(),r);assert.equal(pending.size,0)});
check('重新開始清零且舊回呼不能污染',()=>{const {m,pending,fire}=fixture();m.start();fire(100);const stale=[...pending.values()][0];m.stop();m.start();stale(200);assert.equal(pending.size,1);assert.equal(m.snapshot().intervals,0);fire(300);fire(350);assert.equal(m.snapshot().callbackHz,20)});
check('公開快照及更新結果隔離',()=>{const {m,updates,fire}=fixture();m.start();fire(100);fire(120);updates.at(-1).intervals=99;m.snapshot().elapsedMs=0;assert.equal(m.snapshot().intervals,1);assert.equal(m.snapshot().elapsedMs,20)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
