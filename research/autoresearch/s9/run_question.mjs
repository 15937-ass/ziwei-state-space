import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {scoreQuestion} from './question_regression.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result=scoreQuestion(read("E137_fixture.json"),read("s9/E137_rules.json"),read("E136_fixture.json"));
if(process.argv.includes("--check")){assert.deepEqual(canonical(result),canonical(read("E137_working.json")));assert(result.checks.every(x=>x.pass));}
if(process.argv.includes("--emit"))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({summary:result.summary,checks:result.checks.length,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
