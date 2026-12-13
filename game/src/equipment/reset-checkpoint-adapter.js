// Isolated in-memory adapter contract: atomic compare-and-swap of main/backup.
// Does not access IndexedDB, localStorage, or the live game.
export function createResetCheckpointAdapter(){
 let pair={main:null,backup:null};
 const read=async()=>({...pair});
 async function compareAndSwap(expected,next){
  if(!expected||!next||![expected.main,expected.backup,next.main,next.backup].every(v=>v===null||typeof v==='string'))throw Error('invalid checkpoint pair');
  if(pair.main!==expected.main||pair.backup!==expected.backup)throw Error('checkpoint conflict');
  if(typeof next.main!=='string'||next.backup!==pair.main)throw Error('invalid checkpoint rotation');
  pair={main:next.main,backup:next.backup};
  return {...pair};
 }
 return {read,compareAndSwap};
}
