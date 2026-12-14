import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createVisualPool} from '../game/qa/visual-pool.js';
const results=[];function check(name,f){try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const v=(x=1,y=2,opacity=.5)=>({x,y,opacity});
check('初始化無配置',()=>{assert.deepEqual(createVisualPool().snapshot(),{created:0,reused:0,released:0,active:0,idle:0})});
check('同時租用不共用物件',()=>{const p=createVisualPool(),a=p.acquire(v()),b=p.acquire(v());assert.notEqual(p.identity(a),p.identity(b));assert.equal(p.snapshot().active,2)});
check('歸還後重新租用同一物件及新識別',()=>{const p=createVisualPool(),a=p.acquire(v()),id=p.identity(a);assert.equal(p.release(a),true);const b=p.acquire(v(0,0,0));assert.equal(p.identity(b),id);assert.notEqual(a,b);assert.deepEqual(p.inspect(b),v(0,0,0));assert.deepEqual(p.snapshot(),{created:1,reused:1,released:1,active:1,idle:0})});
check('舊租用識別不可影響新租用',()=>{const p=createVisualPool(),a=p.acquire(v());p.release(a);const b=p.acquire(v(3));assert.equal(p.release(a),false);assert.equal(p.inspect(a),null);assert.equal(p.identity(a),null);assert.deepEqual(p.inspect(b),v(3))});
check('外部快照及來源不能變更內部',()=>{const p=createVisualPool(),input=v(),a=p.acquire(input);input.x=9;p.inspect(a).x=10;p.snapshot().active=99;assert.deepEqual(p.inspect(a),v());assert.equal(p.snapshot().active,1);assert.ok(Object.isFrozen(p.identity(a)))});
check('非法輸入不改統計',()=>{const p=createVisualPool();for(const bad of [v(NaN),v(1,Infinity),v(1,2,-1),v(1,2,2),v('1')])assert.throws(()=>p.acquire(bad));assert.deepEqual(p.snapshot(),{created:0,reused:0,released:0,active:0,idle:0})});
check('1000輪20物件只建立20個實體',()=>{const p=createVisualPool(),ids=new Set();for(let i=0;i<1000;i++){const leases=Array.from({length:20},(_,j)=>p.acquire(v(i,j)));assert.equal(new Set(leases.map(p.identity)).size,20);for(const a of leases){ids.add(p.identity(a));assert.ok(p.release(a))}}assert.equal(ids.size,20);assert.deepEqual(p.snapshot(),{created:20,reused:19980,released:20000,active:0,idle:20})});
check('清理所有租用與閒置且重開不保留物件',()=>{const p=createVisualPool(),a=p.acquire(v()),b=p.acquire(v()),id=p.identity(a);p.release(b);p.clear();assert.equal(p.inspect(a),null);assert.equal(p.release(a),false);assert.deepEqual(p.snapshot(),{created:2,reused:0,released:2,active:0,idle:0});assert.notEqual(p.identity(p.acquire(v())),id);p.clear();p.clear();assert.equal(p.snapshot().idle,0)});
check('實例隔離與非本實例識別拒絕',()=>{const p=createVisualPool(),q=createVisualPool(),a=p.acquire(v());assert.equal(q.release(a),false);assert.equal(q.inspect(a),null);assert.notEqual(q.identity(q.acquire(v())),p.identity(a))});
check('不接玩家或戰鬥入口',()=>{for(const f of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/src/core/controller.js'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/visual-pool|createVisualPool/);assert.doesNotMatch(fs.readFileSync('game/qa/visual-pool.js','utf8'),/localStorage|indexedDB|sessionStorage/)});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
