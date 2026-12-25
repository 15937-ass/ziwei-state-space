import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,compact} from './complete_transfer_e169.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E147_runs_1.json')[2].input,get('E164_runs.json'),{...get('E051_fixture.json'),version:'E051/初39'},get('E100.json').flowRows);
if(process.argv.includes('--check')){
 assert.deepEqual(compact(x.aRuns),get('E169_A.json'));
 for(const m of ['observed','derived'])for(const r of [3,9])assert.deepEqual(compact(x.eRuns.filter(v=>v.mode===m&&v.root===r)),get('E169_exam_'+m+'_'+r+'.json'));
 assert.deepEqual(x.controls,get('E169_controls.json'));assert.deepEqual(x.first,get('E169_first.json'));assert.deepEqual(x.counts,get('E169.json').counts);assert.equal(x.prefixGroups,get('E169.json').examPrefixGroups);
}
console.log(JSON.stringify({counts:x.counts,checks:x.controls.length,passed:x.controls.filter(v=>v.pass).length},null,process.argv.includes('--emit')?0:2));
