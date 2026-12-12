import {curseState} from "./battle/curse.js?v=02490";
import {forbiddenState} from "./battle/forbidden.js?v=02490";
import {precisionFocus} from "./battle/archer.js?v=02490";
import {golem} from './battle/golem.js?v=02490';
import {summons} from './battle/summons.js?v=02490';
import {turtle,protection} from './battle/turtle.js?v=02490';
import {tiger} from './battle/tiger.js?v=02490';
import {dragonField} from './battle/dragon.js?v=02490';
import {phoenix} from './battle/phoenix.js?v=02490';
import {zombie} from './battle/zombie.js?v=02490';
import {judgment} from './battle/judgment.js?v=02490';
import {souls} from './battle/souls.js?v=02490';
import {reaper} from './battle/reaper.js?v=02490';
import {wind} from './battle/wind.js?v=02490';
import {swordState} from './battle/sword.js?v=02490';
import {aura} from './battle/aura.js?v=02490';
import {barrier,barrierTest} from './battle/barrier.js?v=02490';
const barrierPassed=barrierTest(barrier);
import {integration} from './core/integration.js?v=02490';
import {createController} from './core/controller.js?v=02490';
import {numbers} from './utils/numbers.js?v=02490';
import {validate} from './core/validate.js?v=02490';
import {selfTest} from './utils/self-test.js?v=02490';
import {schedule,simulation,test} from './battle/spawn.js?v=02490';
import {attacks,attackTest} from './battle/attacks.js?v=02490';
import {knight,meleeTest} from './battle/knight.js?v=02490';
const meleePassed=meleeTest(knight);
import {defense,defenseTest} from './battle/defense.js?v=02490';
const defensePassed=defenseTest(defense);
import {skills,skillTest} from './battle/skills.js?v=02490';
const skillPassed=skillTest(skills);
const enemyData=await fetch('./data/enemies.json?v=02490').then(r=>{if(!r.ok)throw Error('敵人資料載入失敗');return r.json()});
const spawnPassed=test(enemyData,schedule,simulation);
const attackPassed=attackTest(attacks,simulation,schedule,enemyData);
let demo=null,phase='home',deadline=0,last=0,acc=0,frame=0,pausedFrom='';
const $=id=>document.getElementById(id);
const config=await fetch('./data/initial.json?v=02490').then(r=>{if(!r.ok)throw Error('設定載入失敗');return r.json()});
const numeric=numbers();
validate(config);
const passed=selfTest(numeric,config,validate);
import {rewards,outcome,rewardTest} from './battle/rewards.js?v=02490';
const rewardPassed=rewardTest(numeric,rewards,outcome);
import {upgrades,growth,upgradeTest} from './core/upgrades.js?v=02490';
const up=upgrades(numeric),upgradePassed=upgradeTest(numeric,upgrades,growth);import {codec,storage,saveTest} from './core/storage.js?v=02490';
const saveCodec=codec(config,up),savePassed=saveTest(saveCodec,createController,config,up);
let store=null,loaded=null,saveError='',saveNote='',writeQueue=Promise.resolve(),writeBusy=0;
try{store=await storage(saveCodec);loaded=await store.load();saveNote=loaded.note}catch(e){saveError=e.message;store=null}
let game=createController(config,up,loaded?.state);
function showSave(){const e=$('saveStatus');e.textContent=saveError?'存檔警告：'+saveError:writeBusy?'正在儲存…':saveNote||'存檔已就緒'}
function persist(){if(!store){showSave();return Promise.resolve(false)}const state=game.snapshot();writeBusy++;showSave();const job=writeQueue.then(async()=>{try{await store.save(state);saveError='';saveNote='已自動儲存';return true}catch(e){saveError=e.message;return false}finally{writeBusy--;showSave()}});writeQueue=job;return job}
if(game.snapshot().active){game.dispatch({type:'recoverBattle'});saveNote='上次戰鬥中斷，已保留最近成功儲存的擊殺金幣';await persist();if(!saveError)saveNote='上次戰鬥中斷，已保留最近成功儲存的擊殺金幣'}
else if(store&&!loaded?.state)await persist();
let lastCheckpoint=0,lastDead=0,importing=false;
async function exportSave(){await writeQueue;if(!store?.export()){alert('沒有有效存檔');return}const blob=new Blob([JSON.stringify(store.export(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='InfiniteCastle-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function importSave(){if(!store||writeBusy)return;const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const file=input.files[0];if(!file)return;if(file.size>1000000)throw Error('檔案過大');const state=await store.verify(JSON.parse(await file.text()));if(!confirm('匯入將覆蓋目前進度，確定？'))return;if(phase!=='home'||writeBusy)throw Error('目前不可匯入');importing=true;writeBusy++;showSave();try{const candidate=createController(config,up,state);if(candidate.snapshot().active)candidate.dispatch({type:'recoverBattle'});await store.save(candidate.snapshot());game=candidate;saveError='';saveNote='匯入成功';render()}finally{importing=false;writeBusy--;showSave()}}catch(e){alert('匯入失敗：'+e.message)}};input.click()}

function statsHome(){const v=growth(game.snapshot().levels);$('baseHP').textContent='HP '+Math.ceil(v.hp)+' / '+Math.ceil(v.hp);$('baseShield').textContent='結界 '+Math.ceil(v.shield)+' / '+Math.ceil(v.shield);$('knightHP').textContent='聖騎士 HP '+Math.ceil(v.knightHP)+' / '+Math.ceil(v.knightHP);$('mp').textContent='MP 容量 '+v.mp.toFixed(1)}
function upgradeCard(id,label,value){const s=game.snapshot(),l=s.levels[id],card=document.createElement('section');card.className='slot';const line=document.createElement('p');line.textContent=label+'｜Lv.'+l+'｜'+value;card.append(line);for(const count of [1,10]){const cost=up.cost(id,l,count);card.append(button('升級 ×'+count+'（'+cost+'金幣）',()=>act({type:'upgrade',id,count}),s.gold<cost||(id==='mp'&&l+BigInt(count)>5000n)))}if(id.startsWith('CHR')||id.startsWith('FAC'))card.append(button('重置（返還 '+(s.spent[id]*80n/100n)+'）',()=>{if(confirm('重置等級至 Lv.1？'))act({type:'resetLevel',id})},l===1n));return card}
let plan=[],receipt=null;const collectorLevel=g=>Object.values(g.placement).includes('FAC15')?g.levels.FAC15:0n;function finish(result){if(receipt)return;const s=demo.snapshot(),g=game.snapshot();const r=rewards(numeric,g.wave,plan,s.dead,result,g.wave>g.highest,collectorLevel(g),Object.values(g.placement).includes("CHR026"),s.bountyDead);receipt={...r,result,wave:g.wave};game.dispatch({type:'settle',id:g.active?.id,gold:r.kill+r.clear+r.first,wave:g.wave,win:result==='win'});persist();phase='finished';render();}
const names={home:'戰前',deploy:'部署',characters:'角色',facilities:'設施',equipment:'裝備',base:'據點',more:'更多'};
const kind={character:'角色',facility:'設施',any:'通用'};
function draw(){
 const cv=$('field'),ctx=cv.getContext('2d');if(!ctx)return;
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,3);cv.width=Math.round(w*d);cv.height=Math.round(h*d);ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);
 ctx.fillStyle='#203249';ctx.fillRect(0,0,w,h);
 const px=x=>w*(.05+.9*x/100);
 ctx.fillStyle='#344960';ctx.fillRect(0,h*.73,w,h*.27);
 ctx.font='12px system-ui';ctx.fillStyle='#dce8f5';ctx.textAlign='center';
 for(const [x,t] of [[10,'核心'],[30,'後衛'],[50,'前衛'],[80,'進場區']])ctx.fillText(t,px(x),15);
 ctx.fillStyle='#a5bfd7';ctx.fillRect(px(0)-9,h*.36,18,h*.37);const baseHit=demo?.snapshot().defense?.events.filter(e=>e.target==='base').at(-1);if(baseHit){ctx.fillStyle='#ee6666';ctx.fillText(baseHit.damage.toFixed(1),px(0)+12,h*.30)}
 const s=game.snapshot();for(const slot of config.slots.filter(a=>s.unlocked.includes(a.id))){
 const id=(s.draft||s.placement)[slot.id],u=config.units.find(a=>a.id===id);
 const gx=demo?.snapshot().guard;const xx=gx?.slot===slot.id?gx.x:slot.x;const y=h*(u?.kind==='facility'?.38:.62);ctx.fillStyle=gx?.slot===slot.id&&gx.alive===false?'#555':u?(u.kind==='facility'?'#e5b75f':'#75b5df'):'#607187';ctx.fillRect(px(xx)-8,y-8,16,16);
 ctx.fillStyle='#edf4ff';ctx.font='11px system-ui';ctx.fillText(u?u.name:'空格',px(xx),y+20);if(game.snapshot().placement[slot.id]==='CHR024'){for(const pet of demo?.snapshot().summons?.units??[]){ctx.fillStyle='#b7a0df';ctx.fillRect(px(pet.x)-5,y-35,10,10);ctx.fillStyle='#67d391';ctx.fillRect(px(pet.x)-10,y-40,20*pet.hp/pet.max,3)}}const rockInfo=demo?.snapshot().golem;if(rockInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(rockInfo.x)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(rockInfo.x)-12,y-15,24*rockInfo.hp/rockInfo.max,4);ctx.fillStyle='#83d4ff';ctx.fillRect(px(rockInfo.x)-12,y-20,24*rockInfo.shield/rockInfo.max,3);ctx.fillText('能量 '+rockInfo.energy,px(rockInfo.x),y-25)}const turtleInfo=demo?.snapshot().turtle;if(turtleInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(turtleInfo.x)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(turtleInfo.x)-12,y-15,24*turtleInfo.hp/turtleInfo.max,4)}const tigerInfo=demo?.snapshot().tiger;if(tigerInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(tigerInfo.x)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(tigerInfo.x)-12,y-15,24*tigerInfo.hp/tigerInfo.max,4)}const zombieInfo=demo?.snapshot().zombie;if(zombieInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(zombieInfo.x)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(zombieInfo.x)-12,y-15,24*zombieInfo.hp/zombieInfo.max,4)}const blackInfo=demo?.snapshot().black;if(blackInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(xx)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(xx)-12,y-15,24*blackInfo.hp/blackInfo.max,4)}const wallInfo=demo?.snapshot().barrier;if(wallInfo?.slot===slot.id){ctx.fillStyle='#422c2c';ctx.fillRect(px(xx)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(xx)-12,y-15,24*wallInfo.hp/wallInfo.max,4);if(!wallInfo.hp){ctx.fillStyle='#888';ctx.fillRect(px(xx)-8,y-8,16,16);ctx.fillText('重建 '+Math.ceil(Math.max(0,wallInfo.rebuildAt-demo.snapshot().time)/1000)+'s',px(xx),y-20)}}if(gx?.slot===slot.id&&demo?.snapshot().defense){const dd=demo.snapshot().defense;ctx.fillStyle='#422c2c';ctx.fillRect(px(xx)-12,y-15,24,4);ctx.fillStyle='#67d391';ctx.fillRect(px(xx)-12,y-15,24*dd.knightHP/dd.maxKnight,4);if(dd.ward>0){ctx.fillStyle='#83d4ff';ctx.fillRect(px(xx)-12,y-20,24*dd.ward/dd.maxWard,3)}if(dd.events.some(e=>e.target==='knight')){ctx.fillStyle='#ee6666';ctx.fillRect(px(xx)-8,y-8,16,16);ctx.fillText(dd.events.filter(e=>e.target==='knight').at(-1).damage.toFixed(1),px(xx),y-25)}}
 }
 if(demo){const snap=demo.snapshot();for(const e of snap.enemies){const y=h*(.40+(e.id%4)*.10);ctx.fillStyle=e.abyss?'#a58bd6':(e.burn||e.talismanBurn)?'#f08b42':'#df927b';ctx.beginPath();ctx.arc(px(e.x),y,e.template.boss?15:6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#422c2c';ctx.fillRect(px(e.x)-9,y-12,18,3);ctx.fillStyle='#67d391';ctx.fillRect(px(e.x)-9,y-12,18*e.hp/e.maxHp,3);}const boss=snap.enemies.find(e=>e.template.boss);if(boss){ctx.fillStyle='#422c2c';ctx.fillRect(w*.2,24,w*.6,8);ctx.fillStyle='#df7666';ctx.fillRect(w*.2,24,w*.6*boss.hp/boss.maxHp,8);ctx.fillStyle='#fff';ctx.fillText('窮奇 '+Math.ceil(boss.hp)+' / '+Math.ceil(boss.maxHp),w*.5,47)}for(const a of [...snap.events,...(snap.magic?.events||[]),...(snap.burnEvents||[])]){const y=h*(.40+(a.id%4)*.10);ctx.strokeStyle=a.burn?'#f08b42':'#e5cf83';ctx.beginPath();ctx.moveTo(px(a.x),h*(a.slot===3?.38:.62));ctx.lineTo(px(a.targetX),y);ctx.stroke();ctx.fillStyle=a.abyss?'#c6a6ff':a.burn?'#ff9b45':'#fff1a8';ctx.fillText(a.damage.toFixed(1),px(a.targetX),y-18-(a.slot%4)*10);}}
}
function act(a){if(phase!=='home'||importing)return false;if(!game.dispatch(a)){$('notice').textContent='操作不合法：請先移除重複單位，或確認格位資格。';return false}if(['save','mode','next','farm','upgrade','resetLevel','purchaseUnit','purchaseSlot'].includes(a.type))persist();render();return true}
function button(text,fn,disabled=false){const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=fn;return b}
function stop(){cancelAnimationFrame(frame);demo=null;receipt=null;phase='home';acc=0;$('mp').textContent='MP 容量 100';$('baseHP').textContent='HP 1000 / 1000';$('baseShield').textContent='結界 500 / 500';$('knightHP').textContent='聖騎士 HP 250 / 250';render()}
function start(){if(importing||phase!=='home'||game.snapshot().page!=='home')return;if(!game.dispatch({type:'beginBattle',id:crypto.randomUUID()}))return;persist();lastCheckpoint=0;lastDead=0;phase='countdown';deadline=performance.now()+3000;last=0;acc=0;render();frame=requestAnimationFrame(tick)}
function pause(){if(phase!=='running'&&phase!=='countdown')return;pausedFrom=phase;if(phase==='countdown')deadline=Math.max(0,deadline-performance.now());phase='paused';cancelAnimationFrame(frame);render()}
function resume(){if(phase!=='paused')return;phase=pausedFrom;if(phase==='countdown')deadline=performance.now()+deadline;last=0;render();frame=requestAnimationFrame(tick)}
function tick(t){try{if(phase==='countdown'){if(t>=deadline){const guard=knight(game.snapshot().placement,config.slots);const scale=growth(game.snapshot().levels);const wall=barrier(game.snapshot().placement,config.slots,scale);const black=reaper(game.snapshot().placement,config.slots,scale);const zom=zombie(game.snapshot().placement,config.slots,scale);const cat=tiger(game.snapshot().placement,config.slots,scale);const tort=turtle(game.snapshot().placement,config.slots,scale);const protect=protection(tort);const rock=golem(game.snapshot().placement,config.slots,scale);const field=aura(game.snapshot().placement,config.slots,guard,40,scale,black,zom,cat,tort,rock);const judge=judgment(Object.values(game.snapshot().placement).includes('CHR016'));const pets=summons(game.snapshot().placement,config.slots,scale);const def=defense(guard,scale,Object.values(game.snapshot().placement).includes('FAC06'),wall,field,black,judge,zom,cat,tort,protect,pets,rock,{baseId:config.base.id,wave:Number(game.snapshot().wave)});const sword=swordState();const fan=wind(guard,wall,black,zom,cat,tort,pets,rock);const soul=souls(Object.values(game.snapshot().placement).includes('CHR015'));const curse=curseState();const birdSlot=config.slots.find(s=>game.snapshot().placement[s.id]==='CHR020');const bird=birdSlot?phoenix(def,field,birdSlot.id,scale,curse):null;const dragon=Object.values(game.snapshot().placement).includes('CHR021')?dragonField():null;const focus=precisionFocus(),forbidden=forbiddenState();const magic=skills(game.snapshot().placement,config.slots,guard,def,game.snapshot().mode,scale,field,sword,fan,black,soul,judge,zom,bird,dragon,cat,tort,protect,pets,rock,null,focus,forbidden,curse);const w=Number(game.snapshot().wave),enemyGrowth=((w+19)/20)**1.5;plan=schedule(enemyData,w).map(p=>({...p,template:{...p.template,hp:p.template.hp*enemyGrowth,atk:p.template.atk*enemyGrowth}}));demo=simulation(plan,attacks(game.snapshot().placement,config.slots,guard,scale,def,field,sword,fan,black,judge,zom,cat,tort,rock,focus,forbidden,curse),guard,def,magic,wall,black,soul,zom,cat,tort,pets,rock);phase='running';last=t;render()}else $('battleStatus').textContent='準備 '+Math.ceil((deadline-t)/1000)+' 秒'}else if(phase==='running'){if(!last)last=t;acc+=Math.max(0,t-last);last=t;let budget=25;while(acc>=20&&budget--){demo.step();acc-=20}const s=demo.snapshot();$('battleStatus').textContent='時間 '+(s.time/1000).toFixed(1)+' / '+(s.limit/1000)+' 秒｜在場 '+s.enemies.length+'｜未生成 '+s.remaining+'｜擊殺 '+(s.dead.length)+'｜攔截 '+((s.guard?.held.length??0)+(s.barrier?.held.length??0)+(s.black?.held.length??0)+(s.zombie?.held.length??0)+(s.tiger?.held.length??0)+(s.turtle?.held.length??0)+(s.golem?.held.length??0)+(s.summons?.units.reduce((n,u)=>n+u.held.length,0)??0))+(s.barrier?'｜屏障 '+Math.ceil(s.barrier.hp)+'/'+Math.ceil(s.barrier.max):'')+(s.chilled?.length?'｜寒氣：格 '+s.chilled.map(u=>u.slot).join('、'):'')+(s.stopped?.length?'｜停運：格 '+s.stopped.map(u=>u.slot).join('、'):'')+(s.cursed?.length?'｜怨念：格 '+s.cursed.map(u=>u.slot).join('、'):'');$('baseHP').textContent='HP '+Math.ceil(s.defense.hp)+' / '+Math.ceil(s.defense.maxHP);$('baseShield').textContent='結界 '+Math.ceil(s.defense.shield)+' / '+Math.ceil(s.defense.maxShield);$('knightHP').textContent='聖騎士 HP '+Math.ceil(s.defense.knightHP)+' / '+Math.ceil(s.defense.maxKnight);$('mp').textContent='MP '+Math.floor(s.magic.mp)+' / '+s.magic.capacity.toFixed(1)+(Object.values(game.snapshot().placement).includes('CHR015')?'｜魂魄 '+s.magic.souls+'/20':'');for(const u of s.magic.buttons){const b=$('skill'+u.slot);if(b){b.disabled=!u.ready;b.textContent=u.name+' '+u.cost.toFixed(1)+'MP'+(u.cd?'｜'+Math.ceil(u.cd/1000)+'s':'')+(u.silencedUntil>s.time?'｜沉默 '+Math.ceil((u.silencedUntil-s.time)/1000)+'s':'')}}draw();if(s.done){finish(outcome(s)||'loss');return}if(s.dead.length!==lastDead||s.time-lastCheckpoint>=5000){lastDead=s.dead.length;lastCheckpoint=s.time;const g=game.snapshot();if(g.active&&game.dispatch({type:'checkpoint',id:g.active.id,earned:rewards(numeric,g.wave,plan,s.dead,'quit',false,collectorLevel(g),Object.values(g.placement).includes("CHR026"),s.bountyDead).kill}))persist()}}if(phase==='countdown'||phase==='running')frame=requestAnimationFrame(tick)}catch(error){console.error(error);cancelAnimationFrame(frame);demo=null;receipt=null;game.dispatch({type:'recoverBattle'});persist();phase='home';render();$('notice').textContent='戰鬥執行錯誤：'+error.message;}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(phase==='countdown'||phase==='running'))pause()});
function render(){
 const s=game.snapshot();if(phase==='home')statsHome();$('notice').textContent='';$('page').textContent=names[s.page];$('gold').textContent=numeric.format(s.gold);$('wave').textContent=s.wave.toString();$('rp').textContent='SP 0 / RP '+s.rp;
 const p=$('panel');p.replaceChildren();$('nav').hidden=s.page==='deploy';$('nav').style.display=s.page==='deploy'?'none':'flex';
 if(phase!=='home'){
  $('nav').style.display='none';$('page').textContent=phase==='paused'?'暫停':phase==='finished'?'戰鬥結算':'戰鬥中';
  const status=document.createElement('p');status.id='battleStatus';status.textContent=phase==='finished'?(receipt.result==='win'?'勝利！':receipt.result==='quit'?'已退出':'戰敗')+'｜擊殺 '+receipt.kill+'｜通關 '+receipt.clear+'｜首通 '+receipt.first:phase==='paused'?'已暫停':phase==='countdown'?'準備 3 秒':'敵人進場中';p.append(status);
  if(phase==='paused')p.append(button('繼續',resume));else if(phase!=='finished')p.append(button('暫停',pause));
  p.append(button(phase==='finished'?'返回戰前':'退出戰鬥',()=>{if(phase==='finished')stop();else if(confirm('退出本次戰鬥？')){if(demo)finish('quit');else{game.dispatch({type:'recoverBattle'});persist();stop()}}}));
  if(phase==='finished'&&receipt.result==='win'&&s.highest<50n)p.append(button('下一關',()=>{if(game.dispatch({type:'next'})){persist();stop()}}));
  if(phase==='running'&&s.mode==='manual'){for(const u of demo.snapshot().magic.buttons){const b=button(u.name+' '+u.cost+'MP',()=>{if(phase==='running'&&demo.cast(u.slot)){const a=demo.snapshot(),g=game.snapshot();if(a.dead.length!==lastDead&&g.active){lastDead=a.dead.length;lastCheckpoint=a.time;if(game.dispatch({type:'checkpoint',id:g.active.id,earned:rewards(numeric,g.wave,plan,a.dead,'quit',false,collectorLevel(g),Object.values(g.placement).includes("CHR026"),a.bountyDead).kill}))persist()}}},!u.ready);b.id='skill'+u.slot;p.append(b)}}
  draw();return;
 }
 if(s.page==='home'){
  for(const [mode,label] of [['manual','手動'],['idle','完全放置']]){const b=button(label,()=>act({type:'mode',mode}));b.setAttribute('aria-pressed',String(s.mode===mode));p.append(b)}
  p.append(button('自動施法（3000金幣）',()=>{},true),button('1×',()=>{},true),button('開始戰鬥',start),button('重刷最高已通關',()=>act({type:'farm'}),s.highest===0n),button('挑戰下一關',()=>act({type:'next'}),s.wave!==s.highest||s.highest>=50n));
 }else if(s.page==='deploy'){
  const grid=document.createElement('div');grid.className='slots';
  for(const slot of config.slots){
   const card=document.createElement('section');card.className='slot';const title=document.createElement('strong');title.textContent='格 '+slot.id+' · '+kind[slot.kind]+' · x='+slot.x;card.append(title);
   if(!s.unlocked.includes(slot.id)){const t=document.createElement('p');t.textContent='鎖定：通關 W'+slot.wave+'／'+slot.cost+' 金幣';card.append(t);card.append(button('購買格位',()=>act({type:'purchaseSlot',id:slot.id}),s.highest<BigInt(slot.wave)||s.gold<BigInt(slot.cost)))}
   else{const sel=document.createElement('select');sel.setAttribute('aria-label','部署格 '+slot.id);sel.add(new Option('空格',''));for(const u of config.units.filter(a=>s.owned.includes(a.id)&&(slot.kind==='any'||a.kind===slot.kind)&&(a.id!=='CHR028'||slot.x===30)))sel.add(new Option(u.name,u.id));sel.value=s.draft[slot.id];sel.onchange=()=>{if(!act({type:'place',slot:slot.id,unit:sel.value}))sel.value=game.snapshot().draft[slot.id]};card.append(sel)}
   grid.append(card);
  }
  p.append(grid,button('儲存配置',()=>act({type:'save'})),button('捨棄修改',()=>act({type:'discard'})));
 }else if(s.page==='characters'||s.page==='facilities'){
  const scale=growth(s.levels),atk={CHR001:10.5,CHR002:5.25,CHR003:5.25,CHR004:12.6,CHR005:15.75,CHR006:5.5,CHR007:19.8,CHR008:11,CHR009:8.8,CHR010:9.45,CHR011:11,CHR012:6.6,CHR013:11,CHR014:9.2,CHR015:6.9,CHR016:23,CHR017:15.4,CHR018:10.35,CHR019:19.2,CHR020:24,CHR021:18,CHR022:9.6,CHR023:14.4,CHR024:11.5,CHR025:13.2,CHR026:8.8,CHR027:11,CHR028:12,CHR029:22,CHR030:12,FAC05:12.6,FAC04:18.9,FAC02:10.5,FAC01:8.4};for(const u of config.units.filter(a=>a.kind===(s.page==='characters'?'character':'facility'))){if(!s.owned.includes(u.id)){p.append(button(u.challenge?u.name+'｜W'+u.wave+'｜'+u.challenge+'挑戰獎勵':u.name+'｜通關 W'+u.wave+'｜購買 '+u.cost+' 金幣',()=>act({type:'purchaseUnit',id:u.id}),!!u.challenge||s.highest<BigInt(u.wave)||s.gold<BigInt(u.cost)));continue}p.append(upgradeCard(u.id,u.name,u.id==='FAC18'?'普攻增傷 '+(12+8*scale.f(u.id,100)).toFixed(2)+'%':u.id==='FAC15'?'擊殺金幣 +'+(8+8*scale.f(u.id,100)).toFixed(2)+'%':u.id==='FAC16'?'擊退 '+(4+2*scale.f(u.id,100)).toFixed(2):u.id==='FAC09'?'定身 '+(1.5+.5*scale.f(u.id,100)).toFixed(2)+'秒':u.id==='FAC13'?'治療 '+(15*scale.g(u.id)).toFixed(2):u.id==='FAC07'?'耐久 '+Math.ceil(180*scale.g(u.id)):u.id==='FAC06'?'回盾 '+(15*scale.g(u.id)).toFixed(2)+' / 5秒':'ATK '+(atk[u.id]*scale.g(u.id)).toFixed(2)+(u.id==='CHR002'?'｜HP '+Math.ceil(scale.knightHP):u.id==='CHR017'?'｜HP '+Math.ceil(320*scale.g(u.id)):'')))}
 }else if(s.page==='base'){const v=growth(s.levels);for(const [id,label,value] of [['base','據點主等級','術式 '+v.baseAtk.toFixed(2)],['hp','生命','HP '+Math.ceil(v.hp)],['shield','結界','容量 '+Math.ceil(v.shield)],['mp','魔力','容量 '+v.mp.toFixed(2)]])p.append(upgradeCard(id,label,value));}
 else if(s.page==='more'){p.append(button('執行完整整合測試',()=>{try{const r=integration({numeric,up,growth,create:createController,codec,schedule,simulation,attacks,knight,defense,skills,rewards,outcome,data:enemyData,config});alert(r.count+' 項通過，Wave 1–10 全部勝利（測試資料不影響存檔）')}catch(e){alert('整合測試失敗：'+e.message)}}));p.append(button('匯出 JSON 存檔',exportSave,!store),button('匯入 JSON 存檔',importSave,!store),document.createTextNode('本機資料可能被瀏覽器清除，請定期匯出備份。'))}else{p.append(document.createTextNode('此功能尚未實作，正式解鎖規則未變更。'))}
 if(s.page!=='home'&&s.page!=='deploy')p.append(button('返回戰前',()=>act({type:'open',page:'home'})));
 draw();
}
for(const page of ['deploy','characters','facilities','equipment','base','more'])$('nav').append(button(names[page],()=>act({type:'open',page})));
window.addEventListener('resize',draw);render();$('boot').textContent='數值自檢 '+passed+' 項＋生成自檢 '+spawnPassed+' 項＋攻擊自檢 '+attackPassed+' 項＋攔截自檢 '+meleePassed+' 項＋防禦自檢 '+defensePassed+' 項＋技能自檢 '+skillPassed+' 項＋結算自檢 '+rewardPassed+' 項＋升級自檢 '+upgradePassed+' 項＋存檔自檢 '+savePassed+' 項＋屏障自檢 '+barrierPassed+' 項通過';showSave();
