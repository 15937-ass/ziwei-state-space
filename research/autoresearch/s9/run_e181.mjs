import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,pack} from './finance_revision_e181.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E147_runs_1.json')[2].input);
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,get('E181.json').summary);
 assert.deepEqual(x.fixture,get('E181_fixture.json'));
 assert.deepEqual(x.first,get('E181_first.json'));
 for(const [n,v] of Object.entries(pack(x)))assert.deepEqual(v,get(n));
}
console.log(JSON.stringify(x.summary));
