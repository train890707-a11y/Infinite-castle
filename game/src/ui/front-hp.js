// Presentation only: never create HP, change a snapshot, or infer a new combat target.
export function frontHP(snapshot, units) {
  if (!snapshot) return [];
  const types=[['guard','CHR002'],['black','CHR014'],['zombie','CHR017'],['tiger','CHR022'],['turtle','CHR023'],['golem','CHR025']];
  return types.flatMap(([key,id])=>{
    const u=snapshot[key];
    if (!u) return [];
    const hp=key==='guard'?snapshot.defense?.knightHP:u.hp;
    const max=key==='guard'?snapshot.defense?.maxKnight:u.max;
    if (!Number.isFinite(hp)||!Number.isFinite(max)||max<=0||!Number.isFinite(u.x)) return [];
    return [{slot:u.slot,id,name:units.find(v=>v.id===id)?.name??id,x:u.x,hp,max,alive:u.alive!==false&&hp>0,ratio:Math.max(0,Math.min(1,hp/max))}];
  }).sort((a,b)=>a.slot-b.slot);
}
export function frontHPText(rows){
  return rows.map(r=>`格 ${r.slot} ${r.name} HP ${Math.ceil(r.hp)} / ${Math.ceil(r.max)}${r.alive?'':'（失去戰力）'}`).join('｜');
}

// Reserved display-only rows: the x coordinate is still the actual battlefield x.
// A fixed vertical row per deployed independent-HP role prevents occlusion even
// when all six roles share a position. No gameplay y coordinate is introduced.
const HEADER=18, ROW=42, BAR=24;
export function frontLaneHeight(rows){return rows.length?HEADER+ROW*rows.length:0}
export function frontLaneLayout(rows,width,baseHeight,px){
  return [...rows].sort((a,b)=>a.slot-b.slot).map((r,i)=>{
    const x=px(r.x),top=baseHeight+HEADER+i*ROW;
    const barWidth=Math.min(BAR,Math.max(0,width-2));
    const barX=Math.max(1,Math.min(width-1-barWidth,x-barWidth/2));
    return {...r,screenX:x,top,markerY:top+18,barX,barY:top+30,barWidth};
  });
}
export function drawFrontLanes(ctx,rows,width,baseHeight,px,extras=()=>({})){
  if(!rows.length)return [];
  const lanes=frontLaneLayout(rows,width,baseHeight,px);
  ctx.save();
  ctx.fillStyle='#18283a';ctx.fillRect(0,baseHeight,width,frontLaneHeight(rows));
  ctx.font='11px system-ui';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle='#c8d7e7';
  ctx.fillText('前線角色｜位置對齊上方戰場',6,baseHeight+3,Math.max(1,width-12));
  for(const [i,lane] of lanes.entries()){
    const extra=extras(lane)||{};
    ctx.fillStyle=i%2?'#223449':'#1d2e41';ctx.fillRect(0,lane.top,width,ROW-1);
    const label=`格${lane.slot} ${lane.name}${lane.alive?'':'（失去戰力）'}${extra.label?'｜'+extra.label:''}`;
    const available=Math.max(1,width-12),labelWidth=Math.min(available,ctx.measureText(label).width);
    const labelX=Math.max(6+labelWidth/2,Math.min(width-6-labelWidth/2,lane.screenX));
    ctx.fillStyle='#edf4ff';ctx.textAlign='center';ctx.fillText(label,labelX,lane.top+2,available);
    ctx.fillStyle=!lane.alive?'#777':extra.hit?'#ee6666':'#75b5df';
    ctx.fillRect(lane.screenX-5,lane.markerY,10,10);
    ctx.fillStyle='#422c2c';ctx.fillRect(lane.barX,lane.barY,lane.barWidth,4);
    ctx.fillStyle='#67d391';ctx.fillRect(lane.barX,lane.barY,lane.barWidth*lane.ratio,4);
    if(Number.isFinite(extra.shieldRatio)&&extra.shieldRatio>0){
      ctx.fillStyle='#83d4ff';ctx.fillRect(lane.barX,lane.barY+6,lane.barWidth*Math.min(1,extra.shieldRatio),3);
    }
  }
  ctx.restore();return lanes;
}
