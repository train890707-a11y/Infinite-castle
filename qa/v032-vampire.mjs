// E013, 敵人與Wave V1.0 §3.2, decision 035. Tests use actual defense/target/QA engine modules.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defense} from '../game/src/battle/defense.js';
import {knight} from '../game/src/battle/knight.js';
import {reaper} from '../game/src/battle/reaper.js';
import {zombie} from '../game/src/battle/zombie.js';
import {tiger} from '../game/src/battle/tiger.js';
import {turtle} from '../game/src/battle/turtle.js';
import {golem} from '../game/src/battle/golem.js';
import {barrier} from '../game/src/battle/barrier.js';
import {summons} from '../game/src/battle/summons.js';
import {build} from '../game/qa/engine.js';
const results=[];const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);function test(name,fn){try{const details=fn();results.push({name,pass:true,...(details?{details}:{})})}catch(e){results.push({name,pass:false,error:e.stack})}}
const enemy=(opts={})=>({id:1,x:5,hp:100,maxHp:150,template:{id:'E013',kind:'G',range:5,atk:15,interval:1000,points:1},...opts});
const hit=(d,e)=>{d.step(20,[e]);d.step(520,[e])};
const base=(hp=1000,shield=0)=>defense(null,{hp,shield});
const atk=(value,interval=1000,id='E013')=>({id,kind:'G',range:5,atk:value,interval,points:1});
const slots=[{id:4,x:50}],placement=id=>({4:id});
const defWith=(index,target)=>{const a=Array(13).fill(null);a[index]=target;return defense(...a)};

test('35% actual HP loss',()=>{const e=enemy({template:atk(2)}),d=base();hit(d,e);eq(d.snapshot().hp,998);eq(e.hp,100.7)});
test('1% of scaled max HP, not template base HP',()=>{const e=enemy({maxHp:300}),d=base();hit(d,e);eq(e.hp,103)});
test('base shield only produces no heal',()=>{const e=enemy(),d=defense(null);hit(d,e);eq(d.snapshot().shield,485);eq(e.hp,100);assert.equal(e.vampireHeals,undefined)});
test('partial shield: only actual HP loss',()=>{const e=enemy(),d=base(1000,14);hit(d,e);eq(d.snapshot().hp,999);eq(e.hp,100.35)});
test('lethal overkill: only remaining target HP',()=>{const e=enemy(),d=base(2);hit(d,e);eq(d.snapshot().hp,0);eq(e.hp,100.7)});
test('full-health heal does not consume budget',()=>{const e=enemy({hp:150,template:atk(15,200)}),d=base();d.step(20,[e]);d.step(120,[e]);eq(e.hp,150);e.hp=100;d.step(320,[e]);eq(e.hp,101.5)});
test('heal cannot exceed maximum HP',()=>{const e=enemy({hp:149.8}),d=base();hit(d,e);eq(e.hp,150);eq(e.vampireHeals[0].amount,.2)});
test('dead vampire cannot attack or revive',()=>{const e=enemy({hp:0}),d=base();hit(d,e);eq(e.hp,0);eq(d.snapshot().hp,1000)});
test('non-E013 attack path unchanged',()=>{const e=enemy({template:atk(15,1000,'E012')}),d=base();hit(d,e);eq(d.snapshot().hp,985);eq(e.hp,100);assert.equal(e.vampireHeals,undefined)});
test('multiple attacks share rolling one-second budget',()=>{const e=enemy({template:atk(2,200)}),d=base();d.step(20,[e]);d.step(120,[e]);eq(e.hp,100.7);d.step(320,[e]);eq(e.hp,101.4);d.step(520,[e]);eq(e.hp,101.5);d.step(720,[e]);eq(e.hp,101.5);d.step(920,[e]);eq(e.hp,101.5);d.step(1120,[e]);eq(e.hp,102.2)});
test('1000ms boundary restores cap, 980ms does not',()=>{const e=enemy({template:atk(15,20)}),d=base();d.step(20,[e]);d.step(40,[e]);eq(e.hp,101.5);d.step(1020,[e]);eq(e.hp,101.5);d.step(1040,[e]);eq(e.hp,103)});
test('per-vampire cap independent',()=>{const a=enemy(),b=enemy({id:2}),d=base();d.step(20,[a,b]);d.step(520,[a,b]);eq(a.hp,101.5);eq(b.hp,101.5)});
test('stunned enemy does not attack or heal',()=>{const e=enemy({stunUntil:600}),d=base();hit(d,e);eq(e.hp,100);eq(d.snapshot().hp,1000)});
test('real knight ward absorbs all',()=>{const e=enemy({x:50}),g=knight(placement('CHR002'),slots);g.intercept([e]);const d=defense(g);d.castShield(0);hit(d,e);eq(e.hp,100);eq(d.snapshot().knightHP,250);assert(d.snapshot().ward<75)});
test('real knight defense and HP damage',()=>{const e=enemy({x:50,template:atk(2)}),g=knight(placement('CHR002'),slots);g.intercept([e]);const d=defense(g);hit(d,e);eq(e.hp,100+(250-d.snapshot().knightHP)*.35)});
test('real knight lethal overkill',()=>{const e=enemy({x:50}),g=knight(placement('CHR002'),slots);g.intercept([e]);const d=defense(g,{knightHP:1});hit(d,e);eq(e.hp,100.35);eq(d.snapshot().knightHP,0);assert(!g.snapshot().alive)});
for(const [name,id,ctor,i] of [['black','CHR014',reaper,5],['zombie','CHR017',zombie,7],['tiger','CHR022',tiger,8],['turtle','CHR023',turtle,9],['golem','CHR025',golem,12]]){
 test('real '+name+' mitigated HP damage',()=>{const e=enemy({x:50,template:atk(2)}),u=ctor(placement(id),slots);u.intercept([e]);assert(u.blocked(e.id));const d=defWith(i,u),before=u.snapshot().hp;hit(d,e);const loss=before-u.snapshot().hp;assert(loss>0);eq(e.hp,100+loss*.35)});
 test('real '+name+' overkill clamped to remaining HP',()=>{const e=enemy({x:50,template:atk(10000)}),u=ctor(placement(id),slots,{g:()=>.004});u.intercept([e]);const d=defWith(i,u),before=u.snapshot().hp;hit(d,e);eq(u.snapshot().hp,0);eq(e.hp,100+before*.35)});
}
test('real golem shield: no life steal',()=>{const e=enemy({x:50}),u=golem(placement('CHR025'),slots);u.intercept([e]);u.cast(0);const d=defWith(12,u);hit(d,e);eq(u.snapshot().hp,260);eq(e.hp,100);assert(u.snapshot().shield<52)});
test('real barrier durability damage',()=>{const e=enemy({x:50,template:atk(2)}),u=barrier(placement('FAC07'),slots);u.intercept(20,[e],null,new Map([[1,51]]));const d=defWith(3,u);hit(d,e);eq(e.hp,100+(180-u.snapshot().hp)*.35)});
test('real barrier destruction clamps overkill',()=>{const e=enemy({x:50,template:atk(1000)}),u=barrier(placement('FAC07'),slots,{g:()=>.01});u.intercept(20,[e],null,new Map([[1,51]]));const d=defWith(3,u);hit(d,e);eq(u.snapshot().hp,0);eq(e.hp,100+1.8*.35)});
test('real summoned guard mitigated damage',()=>{const e=enemy({x:50,template:atk(2)}),u=summons(placement('CHR024'),slots);assert(u.cast(0));u.intercept([e]);assert.equal(u.target(e),'summonGuard');const d=defWith(11,u);hit(d,e);eq(e.hp,100+(180-u.snapshot().units.find(x=>x.kind==='guard').hp)*.35)});
test('real summoned guard disappears on lethal hit',()=>{const e=enemy({x:50,template:atk(10000)}),u=summons(placement('CHR024'),slots,{g:()=>.01});u.cast(0);u.intercept([e]);const d=defWith(11,u);hit(d,e);assert(!u.snapshot().units.some(x=>x.kind==='guard'));eq(e.hp,100+1.8*.35)});
test('real summoned familiar cannot be targeted by ground vampire',()=>{const e=enemy({x:50}),u=summons(placement('CHR024'),slots);assert.equal(u.target(e),null)});
const config=JSON.parse(fs.readFileSync(new URL('../game/data/initial.json',import.meta.url))),data=JSON.parse(fs.readFileSync(new URL('../game/data/enemies.json',import.meta.url)));
const settings={wave:40,mp:100,gold:'10000',count:1,enemy:'E013',placement:{},levels:{}};
test('QA actual E013 battle: shield hits excluded, first HP hit heals exactly',()=>{const b=build(config,data,settings).battle;let prior=b.snapshot(),shieldHits=0,heal=null;for(let i=0;i<3000;i++){b.step();const s=b.snapshot(),e=s.enemies[0],p=prior.enemies[0];if(!e||!p)break;if(s.defense.shield<prior.defense.shield&&s.defense.hp===prior.defense.hp){shieldHits++;assert.equal(e.vampireHeals,undefined)}if(s.defense.hp<prior.defense.hp){const loss=prior.defense.hp-s.defense.hp;const expected=Math.min(loss*.35,e.maxHp*.01,e.maxHp-p.hp);assert(expected>0);eq(e.vampireHeals.at(-1).amount,expected);eq(e.hp-p.hp,expected);heal={time:s.time,loss,heal:expected,maxHp:e.maxHp,shieldHits};break}prior=s}assert(heal&&shieldHits>0);return heal});
test('QA actual E013 W40 two-instance state and new battle reset',()=>{const b=build(config,data,{...settings,count:2,placement:{3:'FAC02'},levels:{FAC02:1}}).battle;let found=false;for(let i=0;i<3000;i++){b.step();const s=b.snapshot();if(s.enemies.length===2&&s.enemies.every(e=>e.vampireHeals?.length)){found=true;assert.notEqual(s.enemies[0].vampireHeals,s.enemies[1].vampireHeals);break}}assert(found);const fresh=build(config,data,settings).battle.snapshot();assert.equal(fresh.enemies[0].vampireHeals,undefined);eq(fresh.enemies[0].hp,fresh.enemies[0].maxHp)});
test('QA actual E013: full-health second vampire does not gain HP or consume budget',()=>{const b=build(config,data,{...settings,count:2}).battle;let found=false;for(let i=0;i<3000;i++){b.step();const s=b.snapshot();if(s.enemies.length===2&&s.enemies[0].vampireHeals?.length){const e=s.enemies[1];eq(e.hp,e.maxHp);assert(!e.vampireHeals?.length);found=true;break}}assert(found)});
test('formal W50 upper bound unchanged',()=>{assert.throws(()=>build(config,data,{...settings,wave:51,enemy:'wave'}),/50/);assert.equal(build(config,data,{...settings,wave:50,enemy:'wave'}).plan.length,20)});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
