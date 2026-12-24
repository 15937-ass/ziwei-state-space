import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {scoreAnswer} from './answer_regression.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result=scoreAnswer(...["E135_fixture.json","E128_fixture.json","E122_fixture.json","E123_fixture.json"].map(read));
if(process.argv.includes("--check")){assert.deepEqual(canonical(result),canonical(read("E135_working.json")));assert(result.checks.every(x=>x.pass));}
if(process.argv.includes("--emit"))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({summary:result.summary,checks:result.checks.length,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
