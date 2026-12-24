import fs from 'node:fs';
import assert from 'node:assert/strict';
import {canonical} from './core.mjs';
import {temporalScore} from './temporal_regression.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result=temporalScore({f122:read("E122_fixture.json"),f123:read("E123_fixture.json"),f124:read("E124_fixture.json"),f125:read("E125_fixture.json"),e100:read("E100.json"),old124:read("E124.json"),old125:read("E125.json")});
if(process.argv.includes("--check")){assert.deepEqual(canonical(result),canonical(read("E134_working.json")));assert(result.checks.every(x=>x.pass));}
if(process.argv.includes("--emit"))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({stats:result.stats,failures:result.checks.filter(x=>!x.pass),oldVariantDiffs:result.oldVariantDiffs,pairVariantDiffs:result.pairVariantDiffs},null,2));
