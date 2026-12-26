import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,compact} from './scope_luma_e178.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E175_fixture.json'),get('E177_fixture.json'));
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,get('E178.json').summary);
 assert.deepEqual(x.checks,get('E178_checks.json'));
 assert.deepEqual(x.first,get('E178_first.json'));
 for(const [i,s] of compact(x.cases).entries())assert.deepEqual(s,get('E178_runs_'+String(i).padStart(2,'0')+'.json'));
}
console.log(JSON.stringify(x.summary));
