import assert from 'node:assert/strict';
import fs from 'node:fs';
import {autoFarmPurchase,mountAutoFarmPurchase} from '../game/qa/convenience-auto-farm-purchase.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const make=(g='3000',o=false,p='prebattle')=>autoFarmPurchase(g,o,p);
function fixture(g='3000',o=false,p='prebattle'){const views=Array.from({length:2},()=>{const buy=new EventTarget();buy.click=()=>buy.dispatchEvent(new Event('click'));return {buy,balance:{},status:{},reason:{},output:{}}});return {views,m:mountAutoFarmPurchase({views},g,o,p)};}
function verify(f){const s=f.m.snapshot();for(const v of f.views){assert.deepEqual(JSON.parse(v.output.textContent),s);assert.equal(v.balance.textContent,s.gold);assert.equal(v.buy.disabled,!s.canBuy);assert.equal(v.status.textContent,s.unlocked?'自動刷關 已解鎖':'自動刷關 未解鎖');}}
check('exact price and initial state',()=>assert.deepEqual(make().snapshot(),{phase:'prebattle',gold:'3000',unlocked:false,price:'3000',canBuy:true}));
check('purchase exact balance once',()=>{const m=make();m.purchase();assert.equal(m.snapshot().gold,'0');assert.equal(m.snapshot().unlocked,true);assert.equal(m.snapshot().canBuy,false);for(let i=0;i<20;i++)m.purchase();assert.equal(m.snapshot().gold,'0');});
check('below price rejects',()=>{const m=make('2999'),s=m.snapshot();assert.deepEqual(m.purchase(),s);});
check('battle rejects even sufficient gold',()=>{const m=make('3000',false,'battle'),s=m.snapshot();assert.equal(s.canBuy,false);assert.deepEqual(m.purchase(),s);});
check('already owned no charge',()=>{const m=make('3000',true),s=m.snapshot();assert.deepEqual(m.purchase(),s);});
check('large exact balance',()=>{const m=make('90071992547409931234567890');assert.equal(m.purchase().gold,'90071992547409931234564890');});
check('invalid fixtures reject',()=>{for(const g of [null,3000,'01','-1','1e3','1.0',''])assert.throws(()=>make(g),TypeError);for(const o of [null,0,'false'])assert.throws(()=>make('3000',o),TypeError);assert.throws(()=>make('3000',false,'unknown'),TypeError);});
check('two views share one transaction',()=>{const f=fixture();verify(f);f.views[1].buy.click();verify(f);f.views[0].buy.click();verify(f);assert.equal(f.m.snapshot().gold,'0');});
check('denied states render both controls disabled',()=>{for(const args of [['2999',false,'prebattle'],['3000',false,'battle'],['3000',true,'prebattle']]){const f=fixture(...args),s=f.m.snapshot();verify(f);f.views[0].buy.click();f.views[1].buy.click();assert.deepEqual(f.m.snapshot(),s);verify(f);}});
check('independent instances and detached snapshots',()=>{const f=fixture(),g=fixture();f.m.snapshot().gold='0';f.views[0].buy.click();verify(f);verify(g);assert.equal(g.m.snapshot().gold,'3000');});
check('dispose prevents events',()=>{const f=fixture();f.m.dispose();f.m.dispose();f.views[0].buy.click();assert.equal(f.m.snapshot().gold,'3000');assert.ok(f.views.every(v=>v.buy.disabled));});
check('1000 deterministic exact boundary cases',()=>{let seed=172;for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const g=BigInt(seed%6000),o=Boolean(seed&4),p=seed&8?'battle':'prebattle',m=make(String(g),o,p),ok=g>=3000n&&!o&&p==='prebattle';m.purchase();m.purchase();assert.equal(m.snapshot().gold,String(g-(ok?3000n:0n)));assert.equal(m.snapshot().unlocked,o||ok);}});
check('standalone markup and no production linkage',()=>{const h=fs.readFileSync('game/qa/convenience-auto-farm-purchase.html','utf8'),j=fs.readFileSync('game/qa/convenience-auto-farm-purchase.js','utf8');assert.match(h,/convenience-auto-farm-purchase\.js\?v=021720/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|fetch\(/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/convenience-auto-farm-purchase|mountAutoFarmPurchase/);});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
