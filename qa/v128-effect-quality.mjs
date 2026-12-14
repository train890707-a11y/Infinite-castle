import assert from 'node:assert/strict';
import fs from 'node:fs';
import {qualities,createEffectQuality,mountEffectQuality} from '../game/qa/effect-quality.js';
const results=[];function check(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
function fixture(){const select=new EventTarget(),output={textContent:''};select.value='';const panel=mountEffectQuality({select,output});return {select,output,panel,change(v){select.value=v;select.dispatchEvent(new Event('change'))}}}
function verify(f,q){assert.deepEqual(f.panel.snapshot(),{quality:q});assert.deepEqual(JSON.parse(f.output.textContent),{quality:q});assert.equal(f.select.value,q)}
check('exact three approved choices',()=>{assert.deepEqual(qualities,['full','simplified','minimum']);assert(Object.isFrozen(qualities))});
check('default simplified',()=>assert.deepEqual(createEffectQuality().snapshot(),{quality:'simplified'}));
check('all choices immediately selected',()=>{const s=createEffectQuality();for(const q of qualities)assert.deepEqual(s.set(q),{quality:q})});
check('invalid inputs leave setting unchanged',()=>{const s=createEffectQuality();s.set('minimum');for(const x of [null,undefined,0,{},[],true,'','FULL','toString','__proto__']){assert.throws(()=>s.set(x),RangeError);assert.deepEqual(s.snapshot(),{quality:'minimum'})}});
check('detached snapshots and return values',()=>{const s=createEffectQuality();s.snapshot().quality='minimum';assert.equal(s.snapshot().quality,'simplified');s.set('full').quality='minimum';assert.equal(s.snapshot().quality,'full')});
check('initial DOM projection',()=>verify(fixture(),'simplified'));
check('all native change event paths through event double',()=>{const f=fixture();for(const q of [...qualities,'full']){f.change(q);verify(f,q)}});
check('independent mounts and fresh default',()=>{const a=fixture(),b=fixture();a.change('minimum');verify(b,'simplified');b.change('full');verify(a,'minimum');verify(fixture(),'simplified')});
check('dispose removes listener',()=>{const f=fixture();f.change('minimum');f.panel.dispose();f.select.value='full';f.select.dispatchEvent(new Event('change'));assert.equal(f.panel.snapshot().quality,'minimum');assert.equal(JSON.parse(f.output.textContent).quality,'minimum')});
check('1000 deterministic valid changes',()=>{const f=fixture();let seed=128;for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const q=qualities[seed%3];f.change(q);verify(f,q)}});
check('HTML exact options and no game or storage integration',()=>{const html=fs.readFileSync('game/qa/effect-quality.html','utf8');assert.deepEqual([...html.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]),[['full','完整'],['simplified','簡化'],['minimum','最低']]);assert.match(html,/<option value="simplified" selected>/);assert.match(html,/effect-quality\.js\?v=021280/);assert.doesNotMatch(fs.readFileSync('game/qa/effect-quality.js','utf8'),/localStorage|indexedDB|sessionStorage|innerHTML/);for(const p of ['game/index.html','game/qa/index.html','game/qa/ui.js','game/qa/store.js','game/qa/engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/effect-quality|mountEffectQuality/)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
