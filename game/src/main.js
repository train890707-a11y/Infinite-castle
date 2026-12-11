import {createController} from './core/controller.js';
import {numbers} from './utils/numbers.js';
import {validate} from './core/validate.js';
import {selfTest} from './utils/self-test.js';
const $=id=>document.getElementById(id);
const config=await fetch('./data/initial.json').then(r=>{if(!r.ok)throw Error('設定載入失敗');return r.json()});
const numeric=numbers();
validate(config);
const passed=selfTest(numeric,config,validate);
const game=createController(config);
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
 ctx.fillStyle='#a5bfd7';ctx.fillRect(px(0)-9,h*.36,18,h*.37);
 const s=game.snapshot();for(const slot of config.slots.filter(a=>a.wave===0)){
 const id=(s.draft||s.placement)[slot.id],u=config.units.find(a=>a.id===id);
 const y=h*(slot.id===3?.38:.62);ctx.fillStyle=u?(u.kind==='facility'?'#e5b75f':'#75b5df'):'#607187';ctx.fillRect(px(slot.x)-8,y-8,16,16);
 ctx.fillStyle='#edf4ff';ctx.font='11px system-ui';ctx.fillText(u?u.name:'空格',px(slot.x),y+20);
 }
}
function act(a){if(!game.dispatch(a)){$('notice').textContent='操作不合法：請先移除重複單位，或確認格位資格。';return false}render();return true}
function button(text,fn,disabled=false){const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=fn;return b}
function render(){
 const s=game.snapshot();$('notice').textContent='';$('page').textContent=names[s.page];$('gold').textContent=numeric.format(s.gold);$('wave').textContent=s.wave.toString();
 const p=$('panel');p.replaceChildren();$('nav').hidden=s.page==='deploy';$('nav').style.display=s.page==='deploy'?'none':'flex';
 if(s.page==='home'){
  for(const [mode,label] of [['manual','手動'],['idle','完全放置']]){const b=button(label,()=>act({type:'mode',mode}));b.setAttribute('aria-pressed',String(s.mode===mode));p.append(b)}
  p.append(button('自動施法（3000金幣）',()=>{},true),button('1×',()=>{},true),button('開始戰鬥（引擎未實作）',()=>{},true));
 }else if(s.page==='deploy'){
  const grid=document.createElement('div');grid.className='slots';
  for(const slot of config.slots){
   const card=document.createElement('section');card.className='slot';const title=document.createElement('strong');title.textContent='格 '+slot.id+' · '+kind[slot.kind]+' · x='+slot.x;card.append(title);
   if(slot.wave){const t=document.createElement('p');t.textContent='鎖定：通關 W'+slot.wave+'／'+slot.cost+' 金幣';card.append(t)}
   else{const sel=document.createElement('select');sel.setAttribute('aria-label','部署格 '+slot.id);sel.add(new Option('空格',''));for(const u of config.units.filter(a=>a.kind===slot.kind))sel.add(new Option(u.name,u.id));sel.value=s.draft[slot.id];sel.onchange=()=>{if(!act({type:'place',slot:slot.id,unit:sel.value}))sel.value=game.snapshot().draft[slot.id]};card.append(sel)}
   grid.append(card);
  }
  p.append(grid,button('儲存配置（本次執行）',()=>act({type:'save'})),button('捨棄修改',()=>act({type:'discard'})));
 }else if(s.page==='characters'||s.page==='facilities'){
  for(const u of config.units.filter(a=>a.kind===(s.page==='characters'?'character':'facility'))){const t=document.createElement('p');t.textContent=u.name+' · Lv.1 · 已取得';p.append(t)}
  p.append(button('升級（尚未實作）',()=>{},true));
 }else if(s.page==='base'){p.append(document.createTextNode('普通民宅 · Lv.1 · 四項據點升級尚未實作'))}
 else{p.append(document.createTextNode('此功能尚未實作，正式解鎖規則未變更。'))}
 if(s.page!=='home'&&s.page!=='deploy')p.append(button('返回戰前',()=>act({type:'open',page:'home'})));
 draw();
}
for(const page of ['deploy','characters','facilities','equipment','base','more'])$('nav').append(button(names[page],()=>act({type:'open',page})));
window.addEventListener('resize',draw);render();$('boot').textContent='數值自檢 '+passed+' 項通過｜正式存檔尚未接入';
