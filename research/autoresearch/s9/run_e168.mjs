import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,compact} from './question_reuse_e168.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E164_runs.json'),['mao','you'].map(s=>get('E162_legal_'+s+'.json')));
if(process.argv.includes('--check')){
 for(const m of ['observed','derived'])for(const r of [3,9])assert.deepEqual(compact(x,m,r),get('E168_'+m+'_'+r+'.json'));
 assert.deepEqual(x.controls,get('E168_controls.json'));assert.deepEqual(x.firstFault,get('E168_first.json'));assert.deepEqual(x.totals,get('E168.json').totals);
 assert.equal(x.prefixes,get('E168.json').counts.distinctFirstPrefixes);assert.equal(x.oldSourceCases,144);
}
console.log(JSON.stringify({totals:x.totals,rows:x.rows.length,controls:x.controls.length,prefixes:x.prefixes},null,process.argv.includes('--emit')?0:2));
