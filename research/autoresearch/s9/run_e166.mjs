import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as ref from './conflict_reference_e158.mjs';
import {experiment} from './review_e166.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const index=get('E166.json'),out=experiment(ref,get('E047.json'),get('E051_fixture.json'),index.sourceFiles.map(get));
if(process.argv.includes('--check')){assert.deepEqual(out.summary,index.summary);assert.deepEqual(out.first,index.first);for(const p of index.files){const x=get(p),tag=x.cases[0].tag;assert.deepEqual(out.cases.filter(c=>c.tag[0]===tag[0]&&c.tag[1]===tag[1]),x.cases);assert.deepEqual(out.controls.filter(c=>c.detail.tag[0]===tag[0]&&c.detail.tag[1]===tag[1]),x.controls);}}
console.log(JSON.stringify(process.argv.includes('--emit')?out:out.summary));
