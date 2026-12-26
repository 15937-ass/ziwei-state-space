import fs from 'node:fs';
import assert from 'node:assert/strict';
import {buildFixture,experiment,pack} from './cross_case_deletion_e182.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const fixture=buildFixture(get('E180_runs_0.json'),get('E180_runs_1.json'),get('E181_fixture.json'),get('E181_runs_0.json'),get('E181_runs_1.json'));
const x=experiment(fixture),again=experiment(fixture);
assert.deepEqual(x,again);
if(process.argv.includes('--check')){
 assert.deepEqual(fixture,get('E182_fixture.json'));
 assert.deepEqual(x.summary,get('E182.json').summary);
 assert.deepEqual(x.first,get('E182_first.json'));
 assert.deepEqual(x.checks,get('E182_checks.json'));
 for(const [n,v] of Object.entries(pack(x)))assert.deepEqual(v,get(n));
}
console.log(JSON.stringify(x.summary));
