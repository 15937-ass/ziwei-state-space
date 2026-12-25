import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './physical_query_e164.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment([read('E162_legal_mao.json'),read('E162_legal_you.json')],read('E047.json'),read('E051_fixture.json'),read('E100.json'));
if(process.argv.includes('--check')){assert.deepEqual({groups:x.groups,runs:x.runs,tracePool:x.tracePool},read('E164_runs.json'));assert.deepEqual(x.certificates,read('E164_certificates.json'));assert.deepEqual(x.controls,read('E164_controls.json'));assert.deepEqual(x.firstFault,read('E164_first.json').binding);assert.deepEqual(x.totals,read('E164.json').summary.totals);}
if(process.argv.includes('--emit'))console.log(JSON.stringify(x));else console.log(JSON.stringify({counts:x.counts,totals:x.totals},null,2));
