import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as position from './position_compatibility_e153.mjs';
import * as borrow from './scoped_borrow.mjs';
import * as induction from './induction_e160.mjs';
import * as natal from './natal_ke_e161.mjs';
import * as sw from './question_switch_e162.mjs';
import {fixture,experiment} from './year_transition_e167.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const f=get('E167_fixture.json'),out=experiment({position,borrow,induction,natal,sw},get('E047.json'),get('E051_fixture.json'),f);
if(process.argv.includes('--check')){assert.deepEqual(fixture(),f);assert.deepEqual(out,get('E167_runs.json'));assert.deepEqual(out.summary,get('E167.json').summary);}
console.log(JSON.stringify(process.argv.includes('--emit')?out:out.summary));
