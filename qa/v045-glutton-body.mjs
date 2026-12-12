import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gluttonBody,gluttonActive,enemyDef,enemyReduction,damageEnemy} from '../game/src/battle/enemy-defense.js';
import {attacks} from '../game/src/battle/attacks.js';
import {skills} from '../game/src/battle/skills.js';
import {defense} from '../game/src/battle/defense.js';
import {summons} from '../game/src/battle/summons.js';
import {simulation,schedule} from '../game/src/battle/spawn.js';
import {forbiddenDamage} from '../game/src/battle/forbidden.js';
import {build} from '../game/qa/engine.js';
import {rewards} from '../game/src/battle/rewards.js';
import {numbers} from '../game/src/utils/numbers.js';
const cfg=JSON.parse(fs.readFileSync(new URL('../game/data/initial.json',import.meta.url))),data=JSON.parse(fs.readFileSync(new URL('../game/data/enemies.json',import.meta.url))),t=data.bosses.find(x=>x.id==='B002');
const results=[],eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`),test=(name,f)=>{try{results.push({name,pass:true,details:f()})}catch(e){results.push({name,pass:false,error:e.stack})}};
const enemy=(extra={})=>({id:1,x:50,hp:5000,maxHp:5000,template:t,...extra});
const active=(extra={})=>enemy({hp:3000,gluttonAt:0,gluttonUntil:15000,...extra});
const normal=(extra={})=>enemy({hp:3000,gluttonAt:0,gluttonUntil:0,...extra});
const magicRatio=150/160*.9,physicalRatio=170/184*.9;
const slots=[{id:7,x:30,kind:'any'}];
test('formal B002 data and separate catalog',()=>{assert.deepEqual([t.hp,t.atk,t.pdef,t.mdef,t.speed,t.interval,t.range,t.gold,t.wave,t.controlResist],[5000,90,70,50,3,2000,5,500,100,80]);assert.equal(t.boss,true);assert.equal(t.kind,'G');assert.deepEqual([t.earthResist,t.darkResist,t.lightResist,t.fireResist],[30,40,-30,-20]);assert.ok(!data.enemies.some(e=>e.id==='B002'))});
test('strict threshold and exactly 60%',()=>{let e=enemy({hp:3000.01});assert.equal(gluttonBody(e,100),false);damageEnemy(e,.01,120);eq(e.hp,3000);assert.equal(e.gluttonAt,120);assert.equal(e.gluttonUntil,15120)});
test('triggering hit uses old defense, next hit uses new defense',()=>{const e=enemy({hp:3001});eq(enemyDef(e,'pdef',20),70);damageEnemy(e,2,20);eq(e.hp,2999);eq(enemyDef(e,'pdef',20),84);eq(enemyDef(e,'mdef',20),60);eq(enemyReduction(e,20),.9)});
test('15 second half-open interval and no retrigger',()=>{let e=enemy({hp:3000});assert.equal(gluttonBody(e,1000),true);assert.equal(gluttonActive(e,15999),true);assert.equal(gluttonActive(e,16000),false);eq(enemyDef(e,'pdef',16000),70);eq(enemyReduction(e,16000),1);e.hp=100;assert.equal(gluttonBody(e,16001),false);assert.equal(e.gluttonUntil,16000)});
test('no heal, cleanse, immunity, attack or speed changes',()=>{let e=enemy({hp:3000,stunUntil:5000,rootUntil:6000,silenceUntil:7000});assert.equal(gluttonBody(e,20),true);eq(e.hp,3000);assert.equal(e.stunUntil,5000);assert.equal(e.rootUntil,6000);assert.equal(e.silenceUntil,7000);assert.equal(e.invulnerableUntil,undefined);assert.deepEqual([e.template.atk,e.template.speed,e.template.interval],[90,3,2000])});
test('dead and non-B002 excluded; state is instance-local',()=>{for(const e of [enemy({hp:0}),enemy({hp:2000,template:{...t,id:'B001'}}),enemy({hp:2000,template:{...t,id:'E022'}})])assert.equal(gluttonBody(e,20),false);const a=enemy({hp:3000}),b=enemy({hp:3000});gluttonBody(a,20);assert.equal(b.gluttonAt,undefined);assert.equal(gluttonBody(b,40),true)});
function ordinary(id,e,time=20){const a=attacks({7:id},slots);const before=e.hp;a.step(time,[e]);const event=a.snapshot().events.at(-1);assert.ok(event,`missing ordinary event ${id}`);eq(before-e.hp,event.damage);return event.damage}
test('actual magic ordinary HP loss and event',()=>eq(ordinary('FAC01',active()),ordinary('FAC01',normal())*magicRatio));
test('actual physical ordinary HP loss and event',()=>eq(ordinary('CHR027',active()),ordinary('CHR027',normal())*physicalRatio));
test('penetration remains after defense multiplier',()=>eq(ordinary('FAC04',active()),ordinary('FAC04',normal())*(100+70*.75)/(100+84*.75)*.9));
test('true damage retains defense bypass but additional reduction applies',()=>eq(ordinary('CHR019',active()),ordinary('CHR019',normal())*.9));
test('forbidden penetration uses effective defense',()=>eq(forbiddenDamage(active(),100,20,false),forbiddenDamage(normal(),100,20,false)*(100+50*.85)/(100+60*.85)));
function cast(id,e,time=20){const d=defense(null),m=skills({7:id},slots,null,d,'manual',null,null,null,null,null,null,null,null,null,null,null,null,null,null,100);const before=e.hp;assert.equal(m.cast(7,time,[e]),true);const event=m.snapshot(time,[e]).events.at(-1);assert.ok(event,`missing active event ${id}`);eq(before-e.hp,event.damage);return event.damage}
test('actual active magic HP loss and event',()=>eq(cast('FAC01',active()),cast('FAC01',normal())*magicRatio));
test('actual active physical damage and penetration',()=>eq(cast('FAC04',active()),cast('FAC04',normal())*(100+70*.75)/(100+84*.75)*.9));
function dot(type,isActive){let init=false;const fields={bleed:{power:100,slot:7,x:50,next:40,end:40},poison:{damage:100,slot:7,x:50,next:40,end:40},talismanBurn:{damage:100,slot:7,x:50,next:40,end:40},abyss:{damage:100,slot:7,x:50,next:40,end:40},burn:{atk:100,slot:7,x:50,next:40,end:40}};const s=simulation([{at:0,template:t}],{step(time,es){if(init)return;init=true;const e=es[0];e.hp=3000;e.gluttonAt=0;e.gluttonUntil=isActive?15000:0;e[type]=fields[type]},snapshot(){return {events:[]}}});s.step();s.step();const q=s.snapshot(),v=q.burnEvents.at(-1);assert.ok(v,`missing ${type}`);eq(3000-q.enemies[0].hp,v.damage);return v.damage}
for(const [type,ratio] of [['bleed',(100+70*.85)/(100+84*.85)*.9],['poison',(100+50*.9)/(100+60*.9)*.9],['talismanBurn',magicRatio],['abyss',(100+50*.8)/(100+60*.8)*.9],['burn',magicRatio]])test(`actual ${type} damage`,()=>eq(dot(type,true),dot(type,false)*ratio));
function familiar(e){const p=summons({7:'CHR024'},slots);const hp=e.hp;p.step(20,[e]);return hp-e.hp}
test('summon familiar magic damage',()=>eq(familiar(active()),familiar(normal())*magicRatio));
function base(e){const d=defense(null);const hp=e.hp;d.step(5000,[e]);return hp-e.hp}
test('automatic base magic damage',()=>eq(base(active()),base(normal())*magicRatio));
test('B002 never borrows B001 rage or pounce',()=>{const e=enemy({x:20}),d=defense(null);d.step(20,[e]);assert.equal(e.rageUntil,undefined);assert.equal(e.pounceNext,undefined);eq(e.x,20);eq(d.snapshot().shield,500);const b=enemy({x:20,template:{...t,id:'B001'}});d.step(40,[b]);assert.ok(b.rageUntil>40);assert.ok(b.pounceNext>40);eq(b.x,5)});
test('B002 uses normal boss reward',()=>{const p=[{template:t}],a=rewards(numbers(),100n,p,[1],'quit',false),b=rewards(numbers(),100n,[{template:{...t,id:'B001'}}],[1],'quit',false);assert.equal(a.kill,b.kill);return String(a.kill)});
test('ordinary W1–50 excludes B002 and QA normal W51 rejected',()=>{for(let w=1;w<=50;w++)assert.ok(schedule(data,w).every(p=>p.template.id!=='B002'));assert.throws(()=>schedule(data,51));assert.throws(()=>build(cfg,data,{wave:51,enemy:'wave',count:1,mp:100,gold:'0',placement:{},levels:{}}))});
function runQA(){const {battle:b}=build(cfg,data,{wave:100,enemy:'B002',count:1,mp:100,gold:'0',placement:{7:'FAC01'},levels:{FAC01:1100}});const out=[];for(let i=0;i<2500;i++){b.step();const s=b.snapshot(),e=s.enemies[0];if([11680,12680,13680,26680,27680,28680].includes(s.time))out.push({time:s.time,hp:e?.hp,maxHp:e?.maxHp,gluttonAt:e?.gluttonAt,gluttonUntil:e?.gluttonUntil,damage:s.events.find(x=>x.time===s.time)?.damage,baseHP:s.defense.hp,shield:s.defense.shield});if(s.done)return {out,time:s.time,dead:s.dead,defense:s.defense};}throw Error('QA did not finish')}
test('legal W100 QA threshold, active reduction, expiry, no retrigger and victory',()=>{const q=runQA(),a=q.out;assert.equal(a[0].gluttonAt,undefined);assert.equal(a[1].gluttonAt,12680);assert.equal(a[1].gluttonUntil,27680);assert.ok(a[1].hp/a[1].maxHp<=.6);eq(a[2].damage,a[1].damage*magicRatio);eq(a[3].damage,a[2].damage);eq(a[4].damage,a[1].damage);assert.equal(a[5].gluttonAt,12680);assert.equal(q.time,31680);assert.deepEqual(q.dead,[1]);eq(q.defense.hp,1000);return q});
test('identical QA restart',()=>assert.deepEqual(runQA(),runQA()));
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
