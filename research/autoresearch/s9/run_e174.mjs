import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './test_e174.mjs';
import {revisions} from './revision_e174.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E164_runs.json'),get('E047.json'),get('E051_fixture.json'));
const rev=revisions(get('E164_runs.json'));
if(process.argv.includes('--check')){
 assert.deepEqual(rev,get('E174_revisions.json'));
 assert.deepEqual(x.clean,get('E174_clean.json'));assert.deepEqual({cases:x.cases,sequences:x.sequences},get('E174_controls.json'));assert.deepEqual(x.first,get('E174_first.json'));const i=get('E174.json');assert.deepEqual(x.summary,i.summary);assert.deepEqual(x.cross,i.cross);assert.equal(x.checks,i.checks);
}
console.log(JSON.stringify({summary:x.summary,checks:x.checks,revisionChecks:rev.checks,cross:x.cross,counts:{clean:x.clean.length,controls:x.cases.length,sequences:x.sequences.length}}));
