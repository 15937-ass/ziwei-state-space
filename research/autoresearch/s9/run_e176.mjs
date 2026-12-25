import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './natal_lu_e176.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E175_fixture.json'),get('E167_fixture.json'),get('E175_runs.json'));
if(process.argv.includes('--check')){assert.deepEqual(x.summary,get('E176.json').summary);assert.deepEqual(x.trace,get('E176_runs.json'));assert.deepEqual(x.checks,get('E176_checks.json'));assert.deepEqual(x.backup,get('E176_backup.json'));assert.deepEqual(x.first,get('E176_first.json'));}
console.log(JSON.stringify(x.summary));
