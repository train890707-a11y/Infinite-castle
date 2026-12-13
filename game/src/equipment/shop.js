import {validateInventory} from './validate.js?v=02550';
const decimal=x=>typeof x==='string'&&/^(0|[1-9][0-9]*)$/.test(x);
function integer(x){if(!decimal(x))throw Error('invalid decimal');return BigInt(x)}
// Exact floor of 5000*((max(1,W)+19)/20)^(13/10).
export function shopCost(wave){const w=integer(wave),n=5000n**10n*((w>0n?w:1n)+19n)**13n/20n**13n;let lo=0n,hi=1n<<BigInt(Math.ceil(n.toString(2).length/10));while(hi-lo>1n){const mid=(hi+lo)/2n;if(mid**10n<=n)lo=mid;else hi=mid}return lo.toString()}
// Preview only: cap by resources and pre-operation free slots; no RNG or writes.
export function previewSupply(items,data,units,{kind,wave,gold,stones,quantity,inBattle}={}){
 if(!['shop','craft'].includes(kind)||inBattle!==false||!['1','10','100','1000','MAX'].includes(quantity))throw Error('invalid supply request');
 const w=integer(wave),g=integer(gold),s=integer(stones),counts=validateInventory(items,data,units);
 const price=kind==='shop'?BigInt(shopCost(wave)):20n,available=kind==='shop'?g:s,free=BigInt(data.bagCapacity-counts.bag),affordable=available/price;
 const unlocked=w>=(kind==='shop'?25n:50n),max=unlocked&&!counts.overflow?(free<affordable?free:affordable):0n;
 const requested=quantity==='MAX'?max:BigInt(quantity),eligible=unlocked&&!counts.overflow&&requested>0n&&requested<=max;
 return {kind,unlocked,blockedByOverflow:counts.overflow>0,freeSlots:free.toString(),maxQuantity:max.toString(),quantity:requested.toString(),eligible,unitGold:kind==='shop'?price.toString():'0',unitStones:kind==='craft'?'20':'0',totalGold:kind==='shop'?(price*requested).toString():'0',totalStones:kind==='craft'?(price*requested).toString():'0'};
}
