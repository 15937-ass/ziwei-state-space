import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {scoreReplay} from './case_replay_regression.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result=scoreReplay(read("E136_fixture.json"));
const {snapshots,...summary}=result;
if(process.argv.includes("--check")){assert.deepEqual(canonical(summary),canonical(read("E136_working.json")));assert.deepEqual(canonical(snapshots),canonical(read("E136_evidence.json")));assert(result.checks.every(x=>x.pass));}
if(process.argv.includes("--emit"))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({summary:result.summary,checks:result.checks.length,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
