import assert from 'node:assert/strict';
import fs from 'node:fs';
import {deploymentSlots,mountDeploymentSlots} from '../game/qa/deployment-slots.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
const rows=()=>Array.from({length:12},(_,i)=>i<4?{id:'S'+(i+1),locked:false}:{id:'S'+(i+1),locked:true,requiredWave:(i+1)*10,currentWave:20,price:String((i+1)*1000)});
function fixture(r=rows()){const buttons=r.map(()=>{const b=new EventTarget();b.attrs={};b.setAttribute=(k,v)=>b.attrs[k]=v;return b}),details={},output={};const panel=mountDeploymentSlots({buttons,details,output},r);return {buttons,details,output,panel,click(i){buttons[i].dispatchEvent(new Event('click'))}}}
function verify(f,r,selected=null){assert.deepEqual(f.panel.snapshot(),{slots:r,selected});assert.deepEqual(JSON.parse(f.output.textContent),{slots:r,selected});assert.equal(f.details.hidden,selected===null);r.forEach((s,i)=>{assert.equal(f.buttons[i].textContent,s.id+'：'+(s.locked?'鎖定':'可用'));assert.equal(f.buttons[i].attrs['aria-pressed'],String(selected===s.id))})}
check('all twelve supplied slots preserved',()=>assert.deepEqual(deploymentSlots(rows()),rows()));
check('initial four available eight locked in fixture',()=>{const f=fixture();verify(f,rows());assert.equal(f.panel.snapshot().slots.filter(s=>!s.locked).length,4)});
check('invalid lengths and duplicate ids rejected',()=>{assert.throws(()=>deploymentSlots(rows().slice(1)),TypeError);const r=rows();r[1].id=r[0].id;assert.throws(()=>deploymentSlots(r),TypeError)});
check('invalid supplied locked fields rejected',()=>{for(const [k,v] of [['locked',1],['requiredWave',-1],['currentWave',1.5],['price','01'],['price',100]]){const r=rows();r[4][k]=v;assert.throws(()=>deploymentSlots(r),TypeError)}});
check('no inference of unlock or purchase',()=>{const r=rows();r[4].currentWave=999;assert.equal(deploymentSlots(r)[4].locked,true);const f=fixture(r);f.click(4);verify(f,r,'S5')});
check('locked detail threshold progress price',()=>{const f=fixture();f.click(4);verify(f,rows(),'S5');assert.equal(f.details.textContent,'S5：鎖定\nWave門檻：50\n目前Wave：20\n價格：5K')});
check('all slots selectable and available details',()=>{const f=fixture();for(let i=0;i<12;i++){f.click(i);verify(f,rows(),'S'+(i+1));if(i<4)assert.equal(f.details.textContent,'S'+(i+1)+'：可用')}});
check('detached snapshots and independent instances',()=>{const r=rows(),a=fixture(r),b=fixture();r[4].price='0';a.panel.snapshot().slots[4].price='0';a.click(4);verify(a,rows(),'S5');verify(b,rows());verify(fixture(),rows())});
check('dispose removes slot listeners',()=>{const f=fixture();f.panel.dispose();f.click(4);verify(f,rows())});
check('1000 deterministic supplied snapshots and selections',()=>{let seed=136;for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const r=rows();r[4].currentWave=seed;r[4].price=(BigInt(seed)*10n**BigInt(i%120)).toString();const f=fixture(r);const k=seed%12;f.click(k);verify(f,r,r[k].id)}});
check('markup and isolation',()=>{const h=fs.readFileSync('game/qa/deployment-slots.html','utf8'),j=fs.readFileSync('game/qa/deployment-slots.js','utf8');assert.match(h,/deployment-slots\.js\?v=021360/);assert.doesNotMatch(j,/localStorage|indexedDB|sessionStorage|innerHTML|setInterval|setTimeout/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/deployment-slots|mountDeploymentSlots/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
