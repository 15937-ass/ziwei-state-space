import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreShared,compactShared} from './shared_hour.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreShared(read('E142_fixture.json')),result=compactShared(full);
if(process.argv.includes('--check')){assert(full.checks.every(c=>c.pass));assert.deepStrictEqual(result,read('E144.json'));}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');
else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');
else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(c=>!c.pass)},null,2));
