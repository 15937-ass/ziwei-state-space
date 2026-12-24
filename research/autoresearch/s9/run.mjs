import fs from 'node:fs';
import assert from 'node:assert/strict';
import {score} from './regression.mjs';
import {canonical} from './core.mjs';
const names=["E120_fixture.json","E121_fixture.json","E122_fixture.json","E124_fixture.json","E120.json","E121.json","E122.json","E124.json"];
const input=Object.fromEntries(names.map(n=>[n,JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'))]));
const result=score(input);
if(process.argv.includes('--check')) assert.deepEqual(canonical(result),canonical(JSON.parse(fs.readFileSync(new URL('./E131_working.json',import.meta.url),'utf8'))));
console.log(JSON.stringify({stats:result.stats,checks:result.checks,temporal:result.temporal},null,2));
