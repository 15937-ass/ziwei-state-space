import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './migration_e177.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E047.json'),get('E051_fixture.json'));
if(process.argv.includes('--check')){assert.deepEqual(x.summary,get('E177.json').summary);assert.deepEqual(x.fixture,get('E177_fixture.json'));assert.deepEqual(x.trace,get('E177_runs.json'));assert.deepEqual(x.checks,get('E177_checks.json'));assert.deepEqual(x.first,get('E177_first.json'));}
console.log(JSON.stringify(x.summary));
