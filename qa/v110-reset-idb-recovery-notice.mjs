import fs from 'node:fs';
import {resetIDBRecoveryNoticeChecks} from '../game/qa/reset-idb-recovery-notice-check.js';
import {createResetCheckpointAdapter} from '../game/src/equipment/reset-checkpoint-adapter.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
// Shared memory simulates reopening and closed handles, not native IndexedDB.
const fixture=async f=>{const store=createResetCheckpointAdapter();await f(async()=>{let closed=false;return {read:async()=>{if(closed)throw Error('closed fixture');return store.read()},compareAndSwap:async(...args)=>{if(closed)throw Error('closed fixture');return store.compareAndSwap(...args)},close:()=>{closed=true}}})};
const r=await resetIDBRecoveryNoticeChecks(read('../game/data/equipment.json'),read('../game/data/initial.json'),fixture);console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;
