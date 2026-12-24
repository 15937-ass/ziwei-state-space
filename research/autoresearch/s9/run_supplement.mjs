import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {scoreSupplement} from './supplement.mjs';
import {compactSupplement} from './supplement_report.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreSupplement(read("E139_fixture.json"),read("s9/E137_rules.json"));
const result=compactSupplement(full);
if(process.argv.includes('--check')){
 assert(full.checks.every(x=>x.pass));
 assert.deepEqual(canonical(result),canonical(read("E139.json")));
}
if(process.argv.includes('--full')) process.stdout.write(JSON.stringify(full)+"\n");
else if(process.argv.includes('--emit')) process.stdout.write(JSON.stringify(result)+"\n");
else console.log(JSON.stringify({summary:result.summary,metrics:result.metrics,checks:result.checks.length,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
