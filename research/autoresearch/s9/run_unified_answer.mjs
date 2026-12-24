import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreUnified} from './unified_answer_regression.mjs';
import {compactUnified} from './unified_answer_report.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const t=read('E128_fixture.json'),flow=read('E100.json'),table={stems:t.stems,mutagen:t.mutagen,mutagenSource:'E128 carrier table',flow:flow.flowRows,flowSource:'E100 CORR-001'};
const full=scoreUnified({fixture:read('E142_fixture.json'),old:read('E138.json'),criteria:read('E143_criteria.json'),book:read('s9/E143_rules.json'),rulebook:read('s9/E137_rules.json'),timebook:read('s9/E138_time_rules.json'),table,oldCriteria:read('E140_criteria.json')}),result=compactUnified(full);
if(process.argv.includes('--check')){assert(full.checks.every(x=>x.pass));assert.deepStrictEqual(result,read('E143.json'));}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
