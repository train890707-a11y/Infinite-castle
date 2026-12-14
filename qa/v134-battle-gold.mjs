import assert from 'node:assert/strict';
import fs from 'node:fs';
import {battleGold,mountBattleGold} from '../game/qa/battle-gold.js';
import {numbers} from '../game/src/utils/numbers.js';
const numeric=numbers(),results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const initial=()=>({balance:'1000',earned:'0'});
function fixture(s=initial()){const nodes={balance:{},earned:{},output:{}};return {nodes,panel:mountBattleGold(nodes,s)}}
function verify(f,s){assert.deepEqual(f.panel.snapshot(),s);assert.deepEqual(JSON.parse(f.nodes.output.textContent),s);for(const k of ['balance','earned'])assert.equal(f.nodes[k].textContent,numeric.format(s[k]))}
check('explicit zero and initial snapshot',()=>{assert.deepEqual(battleGold({balance:'0',earned:'0'}),{balance:'0',earned:'0'});assert.deepEqual(battleGold(initial()),initial())});
check('only supplied settled fields projected',()=>{const s={balance:'1125',earned:'125'};assert.deepEqual(battleGold({...s,otherIncome:'900',pendingReward:'999'}),s)});
check('balance and earned independent, no derived amounts',()=>assert.deepEqual(battleGold({balance:'1',earned:'999'}),{balance:'1',earned:'999'}));
check('invalid canonical decimal values rejected',()=>{for(const k of ['balance','earned'])for(const v of [-1,0,1n,NaN,Infinity,null,undefined,'','01','-1','1.5','1e5',' 1','1\n'])assert.throws(()=>battleGold({...initial(),[k]:v}),TypeError);assert.throws(()=>battleGold(null),TypeError)});
check('large values exact and existing scientific format',()=>{const s={balance:(10n**100n+456n).toString(),earned:'9007199254740993'},f=fixture(s);verify(f,s);assert.equal(f.nodes.balance.textContent,'1e100');assert.equal(f.nodes.earned.textContent,'9Qa')});
check('input and output detached',()=>{const s=initial(),f=fixture(s);s.balance='999';f.panel.snapshot().earned='99';f.panel.update(initial()).balance='0';verify(f,initial())});
check('initial and updated projection',()=>{const f=fixture();verify(f,initial());for(const s of [{balance:'1125',earned:'125'},{balance:'0',earned:'0'},initial()]){f.panel.update(s);verify(f,s)}});
check('invalid update atomic',()=>{const f=fixture();assert.throws(()=>f.panel.update({...initial(),earned:'-1'}),TypeError);verify(f,initial())});
check('independent instances and fresh initial',()=>{const a=fixture(),b=fixture(),s={balance:'500',earned:'25'};a.panel.update(s);verify(a,s);verify(b,initial());verify(fixture(),initial())});
check('1000 deterministic supplied snapshots',()=>{let seed=134;const f=fixture();for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const s={balance:(BigInt(seed)*10n**BigInt(i%120)).toString(),earned:String(seed%101)};f.panel.update({...s,otherIncome:'999',pendingReward:'123'});verify(f,s)}});
check('markup and isolation',()=>{const h=fs.readFileSync('game/qa/battle-gold.html','utf8'),j=fs.readFileSync('game/qa/battle-gold.js','utf8');assert.match(h,/battle-gold\.js\?v=021340/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|innerHTML|setInterval|setTimeout/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/battle-gold|mountBattleGold/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
