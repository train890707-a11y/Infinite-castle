import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createDebugRing,runDebugRingChecks} from '../game/qa/debug-ring.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
check('empty and partial',()=>{const r=createDebugRing(3);assert.deepEqual(r.snapshot(),[]);r.append('a');assert.deepEqual(r.snapshot(),['a'])});
check('exact full and overflow',()=>{const r=createDebugRing(3);for(const s of ['a','b','c'])r.append(s);assert.deepEqual(r.snapshot(),['a','b','c']);r.append('d');assert.deepEqual(r.snapshot(),['b','c','d'])});
check('capacity one',()=>{const r=createDebugRing(1);r.append('a');r.append('b');assert.deepEqual(r.snapshot(),['b'])});
check('long deterministic differential',()=>{for(const cap of [1,2,3,8,32]){const r=createDebugRing(cap),ref=[];for(let i=0;i<1000;i++){const s=String(i);r.append(s);ref.push(s);if(ref.length>cap)ref.shift();assert.deepEqual(r.snapshot(),ref)}}});
check('clear after wrapping and reuse',()=>{const r=createDebugRing(2);for(const s of ['a','b','c'])r.append(s);r.clear();assert.deepEqual(r.snapshot(),[]);r.clear();r.append('d');assert.deepEqual(r.snapshot(),['d'])});
check('snapshot detached in both directions',()=>{const r=createDebugRing(2);r.append('a');const old=r.snapshot();old[0]='x';assert.deepEqual(r.snapshot(),['a']);r.append('b');assert.deepEqual(old,['x'])});
check('invalid append atomic',()=>{const r=createDebugRing(2);r.append('a');for(const v of [null,undefined,1,{},[]])assert.throws(()=>r.append(v),TypeError);assert.deepEqual(r.snapshot(),['a']);r.append('b');assert.deepEqual(r.snapshot(),['a','b'])});
check('invalid capacity rejected',()=>{for(const v of [0,-1,1.5,NaN,Infinity,'3',null])assert.throws(()=>createDebugRing(v),RangeError)});
check('independent instances and text unchanged',()=>{const a=createDebugRing(2),b=createDebugRing(2);a.append('');a.append('測試\n🙂');assert.deepEqual(a.snapshot(),['','測試\n🙂']);assert.deepEqual(b.snapshot(),[])});
check('fixed browser sequence deterministic',()=>{const r=runDebugRingChecks();assert.equal(r.status,'PASS');assert.equal(r.rows.length,9);assert.deepEqual(r,runDebugRingChecks())});
check('isolation',()=>{for(const f of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/engine.js','game/qa/store.js'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/debug-ring|createDebugRing/);assert.doesNotMatch(fs.readFileSync('game/qa/debug-ring.js','utf8'),/localStorage|indexedDB|sessionStorage/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
