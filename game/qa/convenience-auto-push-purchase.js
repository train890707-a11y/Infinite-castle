// Interface 018/020/023/131: isolated auto-push convenience purchase. No real battle or save.
const decimal=v=>typeof v==='string'&&/^(0|[1-9][0-9]*)$/.test(v);
export function autoPushPurchase(gold,owned,phase){
 if(!decimal(gold)||typeof owned!=='boolean'||!['prebattle','battle'].includes(phase))throw new TypeError('invalid supplied fixture');
 let balance=BigInt(gold),unlocked=owned;
 const snapshot=()=>({phase,gold:String(balance),unlocked,price:'3000',canBuy:phase==='prebattle'&&!unlocked&&balance>=3000n});
 return {snapshot,purchase(){if(snapshot().canBuy){balance-=3000n;unlocked=true;}return snapshot();}};
}
export function mountAutoPushPurchase(elements,gold,owned,phase){
 const {views}=elements,model=autoPushPurchase(gold,owned,phase);
 if(!Array.isArray(views)||views.length!==2)throw new TypeError('two synthetic views required');
 let disposed=false;
 function render(){const s=model.snapshot();for(const v of views){v.balance.textContent=s.gold;v.status.textContent=s.unlocked?'自動推關 已解鎖':'自動推關 未解鎖';v.buy.disabled=disposed||!s.canBuy;v.reason.textContent=s.unlocked?'已永久解鎖（測具）':s.phase==='battle'?'戰中不可購買':s.canBuy?'可購買':'金幣不足';v.output.textContent=JSON.stringify(s,null,2);}}
 const buy=()=>{if(!disposed){model.purchase();render();}};for(const v of views)v.buy.addEventListener('click',buy);render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;for(const v of views)v.buy.removeEventListener('click',buy);render();}};
}
