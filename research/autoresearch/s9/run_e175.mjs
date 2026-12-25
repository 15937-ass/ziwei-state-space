import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './lu_ma_e175.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E167_fixture.json'),get('E171_runs.json'),get('E167_runs.json'));
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,get('E175.json').summary);assert.deepEqual(x.fixture,get('E175_fixture.json'));assert.deepEqual({main:x.main,cost:x.cost},get('E175_runs.json'));assert.deepEqual({rows:x.rows,later:x.later,scores:x.scores,checks:x.checks},get('E175_controls.json'));assert.deepEqual(x.first,get('E175_first.json'));
}
console.log(JSON.stringify(x.summary));
