import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreExam,compactExam} from './exam_conditions.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreExam(read('E051_fixture.json'),read('E047.json'),read('E142_fixture.json')),result=compactExam(full);
const {runs,probes,...main}=result;
if(process.argv.includes('--check')){
 assert(full.checks.every(c=>c.pass));
 assert.deepStrictEqual(main,read('E146.json'));
 assert.deepStrictEqual(runs,read('E146_runs.json'));
 assert.deepStrictEqual(probes,read('E146_probes.json'));
}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');
else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');
else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(c=>!c.pass)},null,2));
