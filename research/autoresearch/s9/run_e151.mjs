import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreCross} from './score_e151.mjs';
import {scoreQuery} from './query_e151.mjs';
import {scoreMinimal} from './minimal_e151.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const raw=read('E147_runs_1.json')[2].input,p=read('E047.json'),f=read('E051_fixture.json'),e100=read('E100.json');
const first=scoreCross(raw,p,f,e100),query=scoreQuery(raw,p,f,e100),minimal=scoreMinimal(raw,p,f,e100);
const result={experiment:"E151",sourceGroups:1,summary:{crossPeriod:first.summary,query:query.summary,minimal:minimal.summary,readbackRerun:{crossPeriod:equal(first,read('E151_first.json')),query:equal(query,read('E151_query.json')),minimal:equal(minimal,read('E151_minimal.json'))}},aggregate:query.aggregate,decision:{representation:"physical identity plus layer/period scoped attributes; no overwrite",query:"retain direct dependency order as development baseline; no demonstrated adaptive advantage; require counterproof review",next:"E152 exam package"},limits:["same-source public development","fixed local example-A contract","observed source relation and independently derived positions are distinct","no independent semantic supervision or reality validation","native Node CLI not executed during chat"]};
if(process.argv.includes('--check')){assert(first.checks.every(c=>c.pass)&&query.checks.every(c=>c.pass)&&minimal.checks.every(c=>c.pass));assert(minimal.summary.deletions===minimal.summary.deletionsPassed);assert.deepStrictEqual(first,read('E151_first.json'));assert.deepStrictEqual(query,read('E151_query.json'));assert.deepStrictEqual(minimal,read('E151_minimal.json'));assert.deepStrictEqual(result,read('E151.json'));}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({result,first,query,minimal})+'\n');else console.log(JSON.stringify(result,null,2));
