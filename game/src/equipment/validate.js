// Independent structural slice only. No generation, combat, storage or transactions.
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const nonempty = x => typeof x === 'string' && x.trim().length > 0;
const unique = arr => new Set(arr).size === arr.length;
const positiveLevel = x => typeof x === 'string' && /^[1-9][0-9]*$/.test(x);
const inRatio = (x, [min,max]) => Number.isFinite(x) && x >= min && x <= max;
const has = (obj,key) => Object.hasOwn(obj,key);
function requireRule(ok, message){ if(!ok) throw new Error(message); }

export function validateCatalog(data, units){
  const req=requireRule;
  req(record(data)&&Array.isArray(units),'資料格式錯誤');
  req(data.bagCapacity===2000&&data.slotCapacity===112&&data.levelGap===20&&data.initialEquipmentCount===0,'容量或初始規則錯誤');
  req(JSON.stringify(data.characterSlots)==='["weapon","armor","accessory"]'&&JSON.stringify(data.facilitySlots)==='["core","module"]','欄位錯誤');
  const characters=units.filter(u=>u.kind==='character'),facilities=units.filter(u=>u.kind==='facility');
  req(characters.length===30&&facilities.length===11&&units.length===41&&unique(units.map(u=>u.id)),'單位圖鑑錯誤');
  req(characters.length*data.characterSlots.length+facilities.length*data.facilitySlots.length===112,'穿戴總欄位錯誤');
  req(JSON.stringify(data.coreRatio)==='[0.9,1.1]'&&JSON.stringify(data.extraRatio)==='[0.6,1.4]','倍率範圍錯誤');
  req(Array.isArray(data.qualities)&&data.qualities.length===6&&unique(data.qualities.map(q=>q.id))&&unique(data.qualities.map(q=>q.name)),'品質數或重複錯誤');
  const expectedQuality=[['normal',1,1,0],['fine',1.15,1,1],['rare',1.3,1.1,1],['epic',1.5,1.2,2],['legendary',1.75,1.3,3],['mythic',2,1.4,3]];
  req(expectedQuality.every(([id,f,p,n],i)=>{const q=data.qualities[i];return q.id===id&&q.fixedFactor===f&&q.percentFactor===p&&q.extraCount===n&&/^#[0-9a-f]{6}$/.test(q.color)}),'品質參數錯誤');
  req(Array.isArray(data.categories)&&data.categories.length===13&&unique(data.categories.map(c=>c.id)),'類別數或重複錯誤');
  const expectedCategories={weapon:['magic','art','melee','spirit','ranged'],armor:['light','medium','heavy'],accessory:['ring','necklace','talisman'],core:['facilityCore'],module:['facilityModule']};
  req(Object.entries(expectedCategories).every(([slot,ids])=>JSON.stringify(data.categories.filter(c=>c.slot===slot).map(c=>c.id))===JSON.stringify(ids)),'類別欄位錯誤');
  req(record(data.attributes)&&record(data.pools)&&Object.keys(data.pools).length===5,'詞條資料格式錯誤');
  for(const [slot,p] of Object.entries(data.pools)){
    req(has(expectedCategories,slot)&&Array.isArray(p.core)&&Array.isArray(p.extra)&&unique(p.core)&&unique(p.extra)&&p.extra.length>=3,'詞條池重複或格式錯誤');
    req(p.core.length===({weapon:5,armor:5,accessory:7,core:4,module:8})[slot],'核心池數量錯誤');
    req([...p.core,...p.extra].every(k=>has(data.attributes,k)),'未知詞條');
    req(p.extra.every(k=>data.attributes[k].unit!=='fixed'),'額外不可有固定值');
    req(Array.isArray(p.pendingElementGroups)&&unique(p.pendingElementGroups)&&p.pendingElementGroups.every(k=>has(data.elementGroupStandards,k)&&!p.extra.includes(k)),'未決元素不得接入');
  }
  req(Object.values(data.attributes).every(a=>['fixed','percent','pp'].includes(a.unit)&&Number.isFinite(a.base)&&a.base>0),'屬性標準錯誤');
  const templates=data.specialTemplates;
  req(Array.isArray(templates)&&templates.length===20&&unique(templates.map(s=>s.id))&&unique(templates.map(s=>s.name)),'特殊模板數或重複錯誤');
  req(templates.filter(s=>s.quality==='legendary').length===12&&templates.filter(s=>s.quality==='mythic').length===8,'特殊品質錯誤');
  req(templates.filter(s=>s.boss===null).length===14&&templates.filter(s=>s.exclusiveUnit!==null).length===5,'特殊池或專屬數錯誤');
  req(templates.filter(s=>s.boss!==null).map(s=>s.boss).sort().join(',')==='B001,B002,B003,B004,B005,B006','Boss 專屬池錯誤');
  req(templates.filter(s=>s.boss===null&&s.quality==='legendary').length===9,'共用品質分布錯誤');
  for(const s of templates){const c=data.categories.find(c=>c.id===s.category);req(c&&data.pools[c.slot].core.includes(s.core)&&nonempty(s.intrinsicText)&&nonempty(s.name),'特殊模板核心或文字錯誤');req(s.exclusiveUnit===null||(c.slot==='weapon'&&characters.some(u=>u.id===s.exclusiveUnit)),'特殊專屬單位錯誤');}
  return {qualities:6,categories:13,characterCount:30,facilityCount:11,slots:112,bagCapacity:2000,specialTemplates:20};
}

// Canonical sample record: arbitrary positive integer level stored as decimal text;
// acquiredAt is a nonnegative safe integer timestamp (ms); source is opaque metadata.
// The validation covers structural eligibility only, not ordinary weapon class permissions.
export function validateItem(item,data,units){
  const req=requireRule;
  req(record(item)&&nonempty(item.id)&&nonempty(item.name),'實體 ID／名稱錯誤');
  const q=data.qualities.find(q=>q.id===item.quality),c=data.categories.find(c=>c.id===item.category);
  req(q&&c,'未知品質或類別');
  req(positiveLevel(item.level),'等級需為正整數十進位字串');
  req(record(item.core)&&data.pools[c.slot].core.includes(item.core.kind)&&inRatio(item.core.ratio,data.coreRatio),'核心種類或倍率錯誤');
  req(Array.isArray(item.extras)&&item.extras.length===q.extraCount,'額外詞條數錯誤');
  req(item.extras.every(a=>record(a)&&data.pools[c.slot].extra.includes(a.kind)&&inRatio(a.ratio,data.extraRatio)),'額外種類或倍率錯誤（元素枚舉未接入）');
  req(unique(item.extras.map(a=>a.kind)),'額外詞條重複');
  req(typeof item.locked==='boolean'&&nonempty(item.source)&&Number.isSafeInteger(item.acquiredAt)&&item.acquiredAt>=0,'來源／時間／鎖定格式錯誤');
  let template=null;
  if(item.templateId===null){req(item.intrinsicText===null,'一般裝備無固有效果');}
  else {template=data.specialTemplates.find(s=>s.id===item.templateId);req(template&&template.quality===item.quality&&template.category===item.category&&template.core===item.core.kind&&template.name===item.name&&template.intrinsicText===item.intrinsicText,'特殊模板不吻合');}
  const loc=item.location;req(record(loc)&&['bag','equipped','overflow'].includes(loc.kind),'持有位置錯誤');
  if(loc.kind==='equipped'){
    const unit=units.find(u=>u.id===loc.unitId);
    req(unit&&loc.slot===c.slot&&(unit.kind==='character'?data.characterSlots:data.facilitySlots).includes(loc.slot),'穿戴欄位與單位種類不符');
    req(!template?.exclusiveUnit||template.exclusiveUnit===loc.unitId,'特殊武器專屬角色不符');
  }else req(!has(loc,'unitId')&&!has(loc,'slot'),'非穿戴位置不得帶穿戴欄位');
  return true;
}
export function validateInventory(items,data,units){
  requireRule(Array.isArray(items),'裝備清單錯誤');
  const ids=new Set(),slots=new Set();let bag=0,overflow=0;
  for(const item of items){validateItem(item,data,units);requireRule(!ids.has(item.id),'實體 ID 重複');ids.add(item.id);const l=item.location;
    if(l.kind==='bag')bag++;else if(l.kind==='overflow')overflow++;else{const key=l.unitId+':'+l.slot;requireRule(!slots.has(key),'穿戴欄位重複');slots.add(key);}}
  requireRule(bag<=data.bagCapacity,'背包容量超過2000');requireRule(slots.size<=data.slotCapacity,'穿戴欄位超過112');
  return {bag,equipped:slots.size,overflow,total:ids.size};
}
// Explicit pure numeric check, no transaction and no level maximum.
export function withinWearLevel(equipmentLevel,unitLevel){
  requireRule(positiveLevel(equipmentLevel)&&positiveLevel(unitLevel),'等級需為正整數十進位字串');
  return BigInt(equipmentLevel)<=BigInt(unitLevel)+20n;
}
