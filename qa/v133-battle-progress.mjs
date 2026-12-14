import assert from 'node:assert/strict';
import fs from 'node:fs';
import {battleProgress,mountBattleProgress} from '../game/qa/battle-progress.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const initial=()=>({killed:0,present:0,unspawned:10,summoned:0,timeMs:0,limitMs:null});
function fixture(s=initial()){const nodes=Object.fromEntries(['killed','present','unspawned','summoned','time','limit','output'].map(k=>[k,{}]));return {nodes,panel:mountBattleProgress(nodes,s)}}
function verify(f,s){assert.deepEqual(f.panel.snapshot(),s);assert.deepEqual(JSON.parse(f.nodes.output.textContent),s);for(const k of ['killed','present','unspawned','summoned'])assert.equal(f.nodes[k].textContent,String(s[k]));assert.equal(f.nodes.time.textContent,s.timeMs+' ms');assert.equal(f.nodes.limit.textContent,s.limitMs===null?'不適用':s.limitMs+' ms')}
check('initial snapshot preserves zero and absent limit',()=>assert.deepEqual(battleProgress(initial()),initial()));
check('planned and actual summoned counts independent',()=>{const s={...initial(),killed:2,present:3,unspawned:5,summoned:4};assert.deepEqual(battleProgress(s),s);assert.equal(Object.hasOwn(battleProgress(s),'total'),false)});
check('limit supplied without outcome inference',()=>{const s={...initial(),timeMs:10000,limitMs:10000};assert.deepEqual(battleProgress(s),s);assert.equal(Object.hasOwn(battleProgress(s),'result'),false)});
check('invalid counters rejected',()=>{for(const k of ['killed','present','unspawned','summoned','timeMs'])for(const v of [-1,1.5,NaN,Infinity,'1',null,undefined,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>battleProgress({...initial(),[k]:v}),TypeError)});
check('invalid limits rejected',()=>{for(const v of [-1,1.5,NaN,Infinity,'1',undefined])assert.throws(()=>battleProgress({...initial(),limitMs:v}),TypeError)});
check('input and returned snapshot detached',()=>{const s=initial(),f=fixture(s);s.killed=99;f.panel.snapshot().present=99;verify(f,initial());const r=f.panel.update(initial());r.summoned=99;verify(f,initial())});
check('initial projection and subsequent updates',()=>{const f=fixture();verify(f,initial());for(const s of [{killed:2,present:3,unspawned:5,summoned:4,timeMs:1200,limitMs:10000},{killed:7,present:3,unspawned:0,summoned:8,timeMs:10000,limitMs:10000},initial()]){f.panel.update(s);verify(f,s)}});
check('invalid update atomic',()=>{const f=fixture();assert.throws(()=>f.panel.update({...initial(),summoned:-1}),TypeError);verify(f,initial())});
check('independent instances and fresh initial',()=>{const a=fixture(),b=fixture(),s={...initial(),summoned:9};a.panel.update(s);verify(a,s);verify(b,initial());verify(fixture(),initial())});
check('1000 deterministic supplied snapshots',()=>{let seed=133;const f=fixture();for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const s={killed:seed%23,present:(seed>>>5)%31,unspawned:(seed>>>10)%37,summoned:(seed>>>15)%41,timeMs:seed,limitMs:i%2?null:10000};f.panel.update(s);verify(f,s)}});
check('markup and isolation',()=>{const h=fs.readFileSync('game/qa/battle-progress.html','utf8'),j=fs.readFileSync('game/qa/battle-progress.js','utf8');assert.match(h,/battle-progress\.js\?v=021330/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|innerHTML|setInterval|setTimeout/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/battle-progress|mountBattleProgress/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
