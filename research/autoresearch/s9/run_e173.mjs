import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment} from './consensus_e173.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const i=get('E173.json'),x=experiment(get('E047.json'),get('E051_fixture.json'),get('s9/E143_rules.json'),i.parts.map(get),i.e166Parts.map(get));
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,i.summary);assert.deepEqual(x.first,get('E173_first.json'));
 for(const n of i.files.filter(n=>n!=='E173_first.json')){const y=get(n),[base,m]=y.records[0].tag;
 assert.deepEqual(x.records.filter(r=>r.tag[0]===base&&r.tag[1]===m),y.records);
 assert.deepEqual(x.controls.filter(c=>c.tag[0]===base&&c.tag[1]===m),y.controls);}
}
console.log(JSON.stringify(process.argv.includes('--emit')?x:x.summary));
