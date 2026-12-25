import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './gap_e165.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment([read('E161_legal_zi.json'),read('E161_legal_wu.json')],read('E047.json'),read('E051_fixture.json'),read('E164_certificates.json'));
if(process.argv.includes('--check')){assert.deepEqual({groups:x.groups,runs:x.runs},read('E165_runs.json'));assert.deepEqual(x.controls,read('E165_controls.json'));assert.deepEqual(x.first,read('E165_first.json').replays);const s=read('E165.json').summary;assert.deepEqual(x.stats,s.stats);assert.deepEqual(x.counts,s.counts);assert.deepEqual(x.fullStats,s.fullStats);assert.deepEqual(x.inherited,s.inherited);}
if(process.argv.includes('--emit'))console.log(JSON.stringify(x));else console.log(JSON.stringify({counts:x.counts,stats:x.stats,fullStats:x.fullStats},null,2));
