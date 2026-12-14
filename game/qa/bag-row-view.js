// Decision 368: reuse rows in a stable ordered projection. QA only.
// Membership/order changes are handled by the existing batch rebuild, not here.
const fields=['name','level','locked'];
function project(rows){
 if(!Array.isArray(rows))throw Error('invalid row projection');
 const ids=new Set();return rows.map(x=>{
  if(!x||typeof x.id!=='string'||!x.id.trim()||ids.has(x.id)||typeof x.name!=='string'||!x.name.trim()||typeof x.level!=='string'||!/^[1-9][0-9]*$/.test(x.level)||typeof x.locked!=='boolean')throw Error('invalid or duplicate row');
  ids.add(x.id);return {id:x.id,name:x.name,level:x.level,locked:x.locked};
 });
}
const text=(field,value)=>field==='level'?'Lv'+value:field==='locked'?(value?'已鎖定':'未鎖定'):value;
export function createBagRowView(root){
 const doc=root.ownerDocument,entries=[],ids=new Set();
 function clear(){root.replaceChildren();entries.length=0;ids.clear()}
 function append(rows){
  const next=project(rows);if(next.some(x=>ids.has(x.id)))throw Error('duplicate rendered row');
  if(!next.length)return;
  const fragment=doc.createDocumentFragment(),added=[];
  for(const row of next){
   const li=doc.createElement('li'),nodes={};li.dataset.itemId=row.id;
   for(const field of fields){const span=doc.createElement('span');span.dataset.field=field;span.textContent=text(field,row[field]);if(field!=='name')li.append(doc.createTextNode('｜'));li.append(span);nodes[field]=span}
   fragment.append(li);added.push({row,nodes});
  }
  root.append(fragment);for(const entry of added){entries.push(entry);ids.add(entry.row.id)}
 }
 function update(rows){
  const next=project(rows);
  if(next.length!==entries.length||next.some((x,i)=>x.id!==entries[i].row.id))throw Error('row membership/order changed; rebuild required');
  let changedRows=0,changedFields=0;
  for(let i=0;i<next.length;i++){
   const entry=entries[i],row=next[i];let changed=false;
   for(const field of fields)if(row[field]!==entry.row[field]){entry.nodes[field].textContent=text(field,row[field]);changedFields++;changed=true}
   if(changed)changedRows++;entry.row=row;
  }
  return {total:entries.length,changedRows,changedFields};
 }
 return {clear,append,update};
}
