import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './induction_e160.mjs';
import {canonical} from './core.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const z=experiment(get('E047.json'),get('E051_fixture.json')),m=get('E160.json');
if(process.argv.includes('--check')){
 for(const k of ['summary','inputs','runs','checks','control','faults','move'])assert.deepStrictEqual(canonical(z[k]),canonical(m[k]));
 assert.equal(z.summary.examples,2);assert.equal(z.summary.queries,12);assert.equal(z.summary.checks,z.summary.passed);
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(z.summary)+'\n');else console.log(JSON.stringify(z.summary,null,2));
