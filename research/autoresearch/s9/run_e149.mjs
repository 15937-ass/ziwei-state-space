import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreExtended} from './score_e149_core.mjs';
import {scoreE149Live} from './score_e149_live.mjs';
import {scoreCompatibility} from './score_compatibility.mjs';
import {scoreFinance} from './finance_across.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const f=read('E051_fixture.json'),p=read('E047.json'),e147=read('E147.json'),e148=read('E148.json'),f125=read('E125_fixture.json'),e100=read('E100.json');
const core=scoreExtended(f,p,e147,e148),live=scoreE149Live(read('E147_runs_1.json')[2].input,f125,e100,f);
const {generic,...main}=scoreCompatibility(f,p,e147);
const {runs,...fm}=scoreFinance(read('E141_fixture.json'),f125,e100);
const archives={E148:[equal(main,e148),...[1,2,3,4].map((n,k)=>equal(generic.slice(k*539,k*539+539),read('E148_generic_'+n+'.json')))],E147:[equal(fm,e147),...[1,2,3,4].map((n,k)=>equal(runs.slice(k*8,k*8+8),read('E147_runs_'+n+'.json')))]};
const result={experiment:"E149",summary:{checks:core.summary.checks+live.summary.checks,passed:core.summary.passed+live.summary.passed,core:core.summary,live:live.summary},archives,artifacts:{core:"E149_core.json",live:"E149_live.json",firstFault:"s9/e149_working.mjs"},limits:["same-source development","JSON contract","no independent semantic supervision","native Node CLI not executed during chat","no reality prediction"]};
if(process.argv.includes('--check')){
 assert(core.checks.every(c=>c.pass)&&live.checks.every(c=>c.pass)&&Object.values(archives).flat().every(Boolean));
 assert.deepStrictEqual(core,read('E149_core.json'));assert.deepStrictEqual(live,read('E149_live.json'));assert.deepStrictEqual(result,read('E149.json'));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({result,core,live})+'\n');
else console.log(JSON.stringify(result,null,2));
