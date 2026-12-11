export function createController(config){
  const slots=config.slots;
  const units=config.units;
  const initial=Object.fromEntries(slots.filter(s=>s.wave===0).map(s=>[s.id,s.initial]));
  let state={mode:"manual",page:"home",gold:0n,wave:1n,highest:0n,rp:0,placement:{...initial},draft:null};
  const snapshot=()=>({...state,placement:{...state.placement},draft:state.draft?{...state.draft}:null});
  function dispatch(action){
    switch(action.type){
      case "settle":
        if(typeof action.gold!=="bigint"||action.gold<0n||action.wave!==state.wave)return false;
        state.gold+=action.gold;if(action.win&&state.wave>state.highest){state.highest=state.wave;if(state.highest===10n)state.rp=5;}return true;
      case "next":
        if(state.wave!==state.highest||state.highest>=10n)return false;state.wave=state.highest+1n;return true;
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
        const slot=slots.find(s=>s.id===action.slot&&s.wave===0);
        const unit=units.find(u=>u.id===action.unit);
        if(!slot|| (action.unit!==""&&(!unit||unit.kind!==slot.kind)))return false;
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
