import assert from 'node:assert/strict';
import fs from 'node:fs';
import {summarizeStatuses,mountStatusSummary} from '../game/qa/status-summary.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const rows=n=>Array.from({length:n},(_,i)=>({name:'S'+i,remainingMs:i*1000}));
function fixture(input){const summary={},details={},output={},toggle=new EventTarget();toggle.attrs={};toggle.setAttribute=(k,v)=>toggle.attrs[k]=v;const panel=mountStatusSummary({summary,details,toggle,output},input);return {summary,details,output,toggle,panel,click(){toggle.dispatchEvent(new Event('click'))}}}
function verify(f,input,expanded){const s=f.panel.snapshot();assert.deepEqual(s,{visible:input.slice(0,3),extra:Math.max(0,input.length-3),all:input,expanded});assert.deepEqual(JSON.parse(f.output.textContent),s);assert.equal(f.details.hidden,!expanded);assert.equal(f.toggle.attrs['aria-expanded'],String(expanded));assert.equal(f.summary.textContent,input.slice(0,3).map(r=>r.name).join('、')+(s.extra?' ＋'+s.extra:''));assert.equal(f.details.textContent,input.map(r=>r.name+'：'+r.remainingMs+' ms').join('\n'))}
check('zero statuses',()=>assert.deepEqual(summarizeStatuses([]),{visible:[],extra:0,all:[]}));
check('one through three statuses',()=>{for(const n of [1,2,3])assert.deepEqual(summarizeStatuses(rows(n)),{visible:rows(n),extra:0,all:rows(n)})});
check('overflow count and all statuses preserved',()=>{const r=rows(100),s=summarizeStatuses(r);assert.equal(s.extra,97);assert.deepEqual(s.visible,r.slice(0,3));assert.deepEqual(s.all,r)});
check('supplied ordering and zero remaining preserved',()=>{const r=rows(5).reverse();assert.deepEqual(summarizeStatuses(r).all,r)});
check('invalid snapshots rejected',()=>{for(const r of [null,{},[null],[{name:'',remainingMs:1}],[{name:'a',remainingMs:-1}],[{name:'a',remainingMs:NaN}],[{name:'a',remainingMs:'1'}]])assert.throws(()=>summarizeStatuses(r),TypeError)});
check('input and result detached',()=>{const r=rows(5),s=summarizeStatuses(r);s.visible[0].name='x';assert.equal(s.all[0].name,'S0');r[0].name='y';assert.equal(s.all[0].name,'S0')});
check('initial collapsed and detail toggle for all fixture sizes',()=>{for(const n of [0,1,3,5]){const r=rows(n),f=fixture(r);verify(f,r,false);f.click();verify(f,r,true);f.click();verify(f,r,false)}});
check('independent instances and detached snapshot',()=>{const r=rows(5),a=fixture(r),b=fixture(r);a.click();a.panel.snapshot().all[0].name='x';verify(a,r,true);verify(b,r,false)});
check('dispose removes listener',()=>{const r=rows(5),f=fixture(r);f.panel.dispose();f.click();verify(f,r,false)});
check('1000 deterministic snapshots and toggles',()=>{let seed=132;for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const r=rows(seed%25),f=fixture(r);verify(f,r,false);f.click();verify(f,r,true)}});
check('markup and isolation',()=>{const h=fs.readFileSync('game/qa/status-summary.html','utf8'),j=fs.readFileSync('game/qa/status-summary.js','utf8');assert.match(h,/status-summary\.js\?v=021320/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|innerHTML|setInterval|setTimeout/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/status-summary|mountStatusSummary/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
