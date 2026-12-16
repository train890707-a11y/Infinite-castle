import assert from 'node:assert/strict';
import fs from 'node:fs';
import {speedCycle,mountSpeedCycle} from '../game/qa/convenience-speed-cycle.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const cycle=(m,n)=>Array.from({length:n},()=>m.cycle().current);
function fixture(s,i=1){const button=new EventTarget(),output={};button.click=()=>button.dispatchEvent(new Event('click'));return {button,output,m:mountSpeedCycle({button,output},s,i)};}
check('free only',()=>assert.deepEqual(cycle(speedCycle([1],1),4),[1,1,1,1]));
check('two speeds',()=>assert.deepEqual(cycle(speedCycle([1,2],1),4),[2,1,2,1]));
check('three speeds',()=>assert.deepEqual(cycle(speedCycle([1,2,3],1),6),[2,3,1,2,3,1]));
check('initial speed two',()=>assert.deepEqual(cycle(speedCycle([1,2,3],2),3),[3,1,2]));
check('initial speed three',()=>assert.deepEqual(cycle(speedCycle([1,2,3],3),3),[1,2,3]));
check('invalid explicit fixtures',()=>{for(const a of [null,[],[2],[1,1],[1,4],[1,'2']])assert.throws(()=>speedCycle(a,1),TypeError);assert.throws(()=>speedCycle([1,2],3),TypeError);});
check('canonical cycle order',()=>assert.deepEqual(cycle(speedCycle([3,1,2],1),3),[2,3,1]));
check('no input or snapshot alias',()=>{const a=[1,2],m=speedCycle(a,1);a.push(3);m.snapshot().unlocked.push(3);assert.deepEqual(cycle(m,3),[2,1,2]);});
check('button and output synchronize',()=>{const f=fixture([1,2,3]);for(const x of [1,2,3,1]){assert.equal(f.button.textContent,x+'×');assert.deepEqual(JSON.parse(f.output.textContent),f.m.snapshot());assert.equal(f.button.disabled,false);f.button.click();}});
check('independent instances',()=>{const a=fixture([1,2]),b=fixture([1,2]);a.button.click();assert.equal(b.button.textContent,'1×');});
check('dispose prevents events',()=>{const f=fixture([1,2]);f.m.dispose();f.m.dispose();f.button.click();assert.equal(f.button.disabled,true);assert.equal(f.m.snapshot().current,1);});
check('1000 deterministic cycles',()=>{let seed=173;for(let j=0;j<1000;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed%3+1,a=[1,2,3].slice(0,n),i=(seed>>>8)%n,m=speedCycle(a,a[i]);for(let k=1;k<=10;k++)assert.equal(m.cycle().current,a[(i+k)%n]);}});
check('standalone no production linkage',()=>{const h=fs.readFileSync('game/qa/convenience-speed-cycle.html','utf8'),j=fs.readFileSync('game/qa/convenience-speed-cycle.js','utf8');assert.match(h,/convenience-speed-cycle\.js\?v=021730/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|fetch\(|setInterval|setTimeout/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/convenience-speed-cycle|mountSpeedCycle/);});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
