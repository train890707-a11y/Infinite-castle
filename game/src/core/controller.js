export function createController(config,up=null,restored=null){
  const slots=config.slots;
  const units=config.units;
  const initial=Object.fromEntries(slots.filter(s=>s.wave===0).map(s=>[s.id,s.initial]));
  let state={mode:"manual",page:"home",gold:0n,wave:1n,highest:0n,rp:0,levels:up?up.initial():{},spent:up?up.invested():{},placement:{...initial},draft:null,active:null,owned:units.filter(u=>!u.wave).map(u=>u.id),unlocked:slots.filter(s=>!s.wave).map(s=>s.id)};
  if(restored)state={...state,...restored};
  const snapshot=()=>({...state,owned:[...state.owned],unlocked:[...state.unlocked],active:state.active?{...state.active}:null,levels:{...state.levels},spent:{...state.spent},placement:{...state.placement},draft:state.draft?{...state.draft}:null});
  function dispatch(action){
    switch(action.type){
      case "purchaseUnit": {
        const u=units.find(u=>u.id===action.id);if(state.active||state.draft||state.page!==(u?.kind==="character"?"characters":"facilities")||!u?.wave||u.challenge||state.owned.includes(u.id)||state.highest<BigInt(u.wave)||state.gold<BigInt(u.cost))return false;
        state.gold-=BigInt(u.cost);state.owned.push(u.id);return true;
      }
      case "purchaseSlot": {
        const s=slots.find(s=>s.id===action.id);if(state.active||state.page!=="deploy"||!s?.wave||state.unlocked.includes(s.id)||state.highest<BigInt(s.wave)||state.gold<BigInt(s.cost))return false;
        state.gold-=BigInt(s.cost);state.unlocked.push(s.id);state.placement[s.id]="";state.draft[s.id]="";return true;
      }
      case "upgrade":
      case "resetLevel": {
        if(!up||state.draft||!["characters","facilities","base"].includes(state.page))return false;
        const id=action.id;if(state.page==="base"?!["base","hp","shield","mp"].includes(id):!units.some(u=>state.owned.includes(u.id)&&u.id===id&&u.kind===(state.page==="characters"?"character":"facility")))return false;
        const result=action.type==="upgrade"?up.buy(state.levels,state.spent,state.gold,id,action.count):up.reset(state.levels,state.spent,state.gold,id);if(!result)return false;Object.assign(state,result);return true;
      }
      case "beginBattle":
        if(state.active)return false;state.active={id:action.id,wave:String(state.wave),earned:"0"};return true;
      case "checkpoint":
        if(!state.active||state.active.id!==action.id||typeof action.earned!=="bigint"||action.earned<BigInt(state.active.earned))return false;state.active={...state.active,earned:String(action.earned)};return true;
      case "recoverBattle":
        if(!state.active)return false;state.gold+=BigInt(state.active.earned);state.active=null;return true;
      case "settle":
        if(typeof action.gold!=="bigint"||action.gold<0n||action.wave!==state.wave)return false;
        if(action.id!==undefined&&(!state.active||action.id!==state.active.id))return false;if(state.active&&action.id!==state.active.id)return false;state.active=null;state.gold+=action.gold;if(action.win&&state.wave>state.highest){state.highest=state.wave;if(state.highest===10n)state.rp=5;if(state.highest===25n)state.rp+=5;if(state.highest===50n)state.rp+=15;}return true;
      case "next":
        if(state.wave!==state.highest||state.highest>=50n)return false;state.wave=state.highest+1n;return true;
      case "farm":
        if(state.highest===0n)return false;state.wave=state.highest;return true;
      case "open":
        if(state.draft)return false;
        if(!["home","deploy","characters","facilities","equipment","base","more"].includes(action.page))return false;
        state.page=action.page;
        if(action.page==="deploy")state.draft={...state.placement};
        return true;
      case "mode":
        if(state.page!=="home"||!["manual","idle"].includes(action.mode))return false;
        state.mode=action.mode;return true;
      case "place":{
        if(!state.draft)return false;
        const slot=slots.find(s=>s.id===action.slot&&state.unlocked.includes(s.id));
        const unit=units.find(u=>u.id===action.unit);
        if(!slot|| (action.unit!==""&&(!unit||!state.owned.includes(unit.id)||(slot.kind!=='any'&&unit.kind!==slot.kind)||(unit.id==='CHR028'&&slot.x!==30))))return false;
        if(unit&&Object.entries(state.draft).some(([k,v])=>k!==String(slot.id)&&v===unit.id))return false;
        state.draft[slot.id]=action.unit;return true;
      }
      case "save":
        if(!state.draft)return false;
        state.placement={...state.draft};state.draft=null;state.page="home";return true;
      case "discard":
        if(!state.draft)return false;
        state.draft=null;state.page="home";return true;
      default:return false;
    }
  }
  return {snapshot,dispatch};
}
