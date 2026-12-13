import {rebirthEquipmentProgression as progress,rebirthSupply,rebirthDropProgress as low,rebirthDropRate as rate} from '../src/equipment/rebirth-progression.js?v=02810';
import {shopCost} from '../src/equipment/shop.js?v=02670';
export function rebirthProgressionChecks(data,units){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const supply=(h,o={},xs=[])=>rebirthSupply(xs,data,units,{roundHighestCleared:h,kind:'shop',gold:'999999999999999999999999999999999999999999999999999999',stones:'100',quantity:'1',inBattle:false,...o});
 check('新輪初始穿戴掉落',()=>{const p=progress('0');eq(p.wear,true);eq(p.drop,true);for(const k of ['strengthen','dismantle','autoDismantle','shop','reroll','craft'])eq(p[k],false)});
 for(const [key,w] of [['strengthen',10],['dismantle',20],['autoDismantle',20],['shop',25],['reroll',50],['craft',50]])check(`本輪${key} W${w-1}/${w}`,()=>{eq(progress(String(w-1))[key],false);eq(progress(String(w))[key],true)});
 check('共享圖鑑不作養成解鎖',()=>{eq(Object.hasOwn(progress('50'),'specialCatalog'),false);eq(supply('0',{highestCleared:'9999',unlocked:true,discovered:['x']}).eligible,false)});
 check('主歷史W不污染本輪商店',()=>eq(supply('25',{highestCleared:'9999',wave:'9999',baseMultiplier:99}).unitGold,shopCost('25')));
 check('本輪商店W24/25',()=>{eq(supply('24').eligible,false);eq(supply('25').eligible,true)});
 check('本輪製作W49/50',()=>{eq(supply('49',{kind:'craft'}).eligible,false);eq(supply('50',{kind:'craft'}).eligible,true)});
 check('本輪MAX製作資源',()=>eq(supply('50',{kind:'craft',quantity:'MAX',stones:'59'}).quantity,'2'));
 check('戰鬥拒絕',()=>bad(()=>supply('50',{inBattle:true})));
 check('低進度各邊界',()=>{for(const [w,q] of [[50n,4],[49n,3],[25n,3],[24n,2],[10n,2],[9n,1]])eq(low(w,'100'),q)});
 check('新輪H0倍率',()=>eq(low(1n,'0'),4));
 check('低進度與重刷倍率',()=>{eq(rate('elite',10n,'100',false),250);eq(rate('elite',10n,'100',true),125)});
 check('本輪與主遊戲歷史分離',()=>{eq(low(25n,'50'),4);eq(low(25n,'10000'),1);eq(progress('0').shop,false)});
 check('超大H精確',()=>{const h='100000000000000000000000000000000000000';eq(progress(h).shopUnitGold,shopCost(h));eq(low(BigInt(h)/2n,h),4);eq(low(BigInt(h)/2n-1n,h),3)});
 check('非法H一致拒絕',()=>{for(const h of [undefined,null,50,'-1','01','2.5']){bad(()=>progress(h));bad(()=>supply(h));bad(()=>low(1n,h));bad(()=>rate('elite',1n,h,false))}});
 check('非法當前Wave及重刷旗標拒絕',()=>{bad(()=>low(0n,'50'));bad(()=>low(1,'50'));bad(()=>rate('elite',1n,'50',1));bad(()=>rate('unknown',1n,'50',false))});
 check('唯讀回傳獨立',()=>{const before=JSON.stringify(data);const p=progress('50');p.shop=false;eq(progress('50').shop,true);supply('50');eq(JSON.stringify(data),before)});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
