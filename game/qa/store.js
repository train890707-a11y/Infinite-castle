// Only the dedicated QA database is ever opened. No production storage import.
export const DB='InfiniteCastleDeveloperQA1';
export async function qaStore(factory=indexedDB){
 const db=await new Promise((resolve,reject)=>{const r=factory.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('settings');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('QA 資料庫被占用'))});
 function transact(mode,action){return new Promise((resolve,reject)=>{const tx=db.transaction('settings',mode),r=action(tx.objectStore('settings'));tx.oncomplete=()=>resolve(r.result??null);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('QA 交易取消'))})}
 return {load:()=>transact('readonly',s=>s.get('configuration')),save:settings=>transact('readwrite',s=>s.put(settings,'configuration')),reset:()=>transact('readwrite',s=>s.delete('configuration')),close:()=>db.close()};
}
