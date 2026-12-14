import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mountDebugPanel} from '../game/qa/debug-panel.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
function fixture(capacity=3){const input={value:''},append=new EventTarget(),clear=new EventTarget(),output={textContent:''},count={textContent:''};const panel=mountDebugPanel({input,append,clear,output,count},capacity);return {input,append,clear,output,count,panel,add(s){input.value=s;append.dispatchEvent(new Event('click'))},reset(){clear.dispatchEvent(new Event('click'))}}}
function verify(f,rows){assert.deepEqual(f.panel.snapshot(),rows);assert.deepEqual(JSON.parse(f.output.textContent),rows);assert.equal(f.count.textContent,String(rows.length))}
check('initial empty view',()=>verify(fixture(),[]));
check('append and input reset',()=>{const f=fixture();f.add('A');verify(f,['A']);assert.equal(f.input.value,'')});
check('full and oldest overwritten',()=>{const f=fixture();for(const s of ['A','B','C','D','E','F','G'])f.add(s);verify(f,['E','F','G'])});
check('clear resets view and input, then reuse',()=>{const f=fixture();f.add('A');f.input.value='pending';f.reset();verify(f,[]);assert.equal(f.input.value,'');f.add('H');verify(f,['H'])});
check('literal text and empty string',()=>{const f=fixture();f.add('<img src=x onerror=alert(1)>');f.add('測試🙂');f.add('');verify(f,['<img src=x onerror=alert(1)>','測試🙂',''])});
check('detached snapshot',()=>{const f=fixture();f.add('A');f.panel.snapshot()[0]='changed';verify(f,['A'])});
check('independent mounts',()=>{const a=fixture(),b=fixture();a.add('A');verify(a,['A']);verify(b,[]);b.add('B');a.reset();verify(b,['B'])});
check('dispose removes both listeners',()=>{const f=fixture();f.add('A');f.panel.dispose();f.add('B');f.reset();verify(f,['A'])});
check('fixed differential 1000 clicks',()=>{const f=fixture(),ref=[];for(let i=0;i<1000;i++){if(i%19===0){f.reset();ref.length=0}else{f.add(String(i));ref.push(String(i));if(ref.length>3)ref.shift()}verify(f,ref)}});
check('capacity parameter uses existing ring validation',()=>{assert.throws(()=>fixture(0),RangeError);const f=fixture(1);f.add('A');f.add('B');verify(f,['B'])});
check('no game/storage integration or HTML insertion',()=>{const js=fs.readFileSync('game/qa/debug-panel.js','utf8');assert.doesNotMatch(js,/localStorage|indexedDB|sessionStorage|innerHTML|insertAdjacentHTML/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/debug-panel|mountDebugPanel/);assert.match(fs.readFileSync('game/qa/debug-panel.html','utf8'),/debug-panel\.js\?v=021270/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
