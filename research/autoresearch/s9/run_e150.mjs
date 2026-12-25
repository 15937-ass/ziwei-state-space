import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreWorking} from './score_e150_working.mjs';
import {scoreExtended} from './score_e150.mjs';
import {scoreFinance} from './finance_across.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const f=read('E051_fixture.json'),p=read('E047.json'),f125=read('E125_fixture.json'),e100=read('E100.json');
const {runs,...main}=scoreFinance(read('E141_fixture.json'),f125,e100);
const oldShards=[1,2,3,4].map(n=>read('E147_runs_'+n+'.json'));
const archiveEquality=[equal(main,read('E147.json')),...oldShards.map((s,k)=>equal(s,runs.slice(k*8,k*8+8)))];
const initial=scoreWorking(oldShards[0],p,f125,e100,f),final=scoreExtended(runs,p,f125,e100,f);
const result={experiment:"E150",summary:{initial:initial.summary,final:final.summary,E147Regression:{passed:main.summary.passed,checks:main.summary.checks,archiveEquality},readbackRerun:{initial:equal(initial,read('E150_working.json')),final:equal(final,read('E150_extended.json'))},sourceGroups:1},artifacts:{initial:"E150_working.json",final:"E150_extended.json",firstImplementation:"s9/example_a_e150_working.mjs",implementation:"s9/example_a_e150.mjs"},decision:{mao:"independent layout derivation possible; not an observed annual quotation fact",quotation:"separate trusted source receipt; no general strengthening or outcome",next:"E151 cross-period package"},limits:["same-source public development","case-specific release policy and JSON contract","source receipt authenticity is external to this research API","native Node CLI not executed during chat","no independent semantic or reality validation"]};
if(process.argv.includes('--check')){assert(initial.checks.every(c=>c.pass)&&final.checks.every(c=>c.pass)&&main.checks.every(c=>c.pass)&&archiveEquality.every(Boolean));assert.deepStrictEqual(initial,read('E150_working.json'));assert.deepStrictEqual(final,read('E150_extended.json'));assert.deepStrictEqual(result,read('E150.json'));}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({result,initial,final})+'\n');
else console.log(JSON.stringify(result,null,2));
