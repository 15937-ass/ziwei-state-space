import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,pack} from './fault_budget_e172.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=pack(experiment(get('E164_runs.json'),[get('E162_legal_mao.json'),get('E162_legal_you.json')]));
if(process.argv.includes('--check')){
 assert.deepEqual(JSON.parse(JSON.stringify(x.summary)),get('E172.json').summary);
 assert.deepEqual(x.certificates,get('E172_certificates.json'));
 assert.deepEqual(x.first,get('E172_first.json'));
 for(const s of x.files)assert.deepEqual(s,get('E172_'+s.root+'_'+s.mode+'.json'));
}
console.log(JSON.stringify(process.argv.includes('--emit')?x:x.summary));
