import fs from 'node:fs';
import {equipmentChecks} from '../game/qa/equipment-check.js';
const data=JSON.parse(fs.readFileSync(new URL('../game/data/equipment.json',import.meta.url)));
const units=JSON.parse(fs.readFileSync(new URL('../game/data/initial.json',import.meta.url))).units;
const result=equipmentChecks(data,units);console.log(JSON.stringify(result,null,2));if(result.failed)process.exitCode=1;
