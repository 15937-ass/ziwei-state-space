import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {scoreYears} from './year_regression.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const t=read("E128_fixture.json"),e=read("E100.json"),table={stems:t.stems,mutagen:t.mutagen,mutagenSource:"E128 carrier table",flow:e.flowRows,flowSource:"E100 CORR-001"};
const result=scoreYears(read("E138_fixture.json"),read("s9/E138_time_rules.json"),read("s9/E137_rules.json"),table);
if(process.argv.includes("--check")){assert.deepEqual(canonical(result),canonical(read("E138_working.json")));assert(result.checks.every(x=>x.pass));}
if(process.argv.includes("--emit"))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({summary:result.summary,checks:result.checks.length,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
