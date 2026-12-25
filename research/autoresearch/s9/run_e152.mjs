import fs from 'node:fs';
import assert from 'node:assert/strict';
import {cross96,scoreMain,compactMain,scoreUnifiedReplay} from './score_e152.mjs';
import {scorePairs,scoreMainQueries} from './pairs_e152.mjs';
import {groupVisible} from './group_e152.mjs';
import {directQueries,checkAllConsumers} from './direct_query_e152.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const json=x=>JSON.parse(JSON.stringify(x));
const f=read('E142_fixture.json'),p=read('E047.json'),t=read('E051_fixture.json'),b=read('s9/E143_rules.json'),c=read('E143_criteria.json'),n=read('E152_negative_ke_first.json'),r=read('E146_runs.json'),pr=read('E146_probes.json'),u=read('E143.json').runs;
const cross=json(cross96(f,p,t,b)),main=json(compactMain(scoreMain(r,pr,p,t))),unified=json(scoreUnifiedReplay(u,p,t,b,c)),pairs=json(scorePairs(f,t,p,b,c,n)),query=json(scoreMainQueries(r,t,p,b,c)),groups=json(groupVisible(cross,main,unified)),direct=json({direct:directQueries(r,t,p,b,c),consumer:checkAllConsumers(r,pr,u,t,p,b,c)});
const archives={cross:'E152_cross_first.json',main:'E152_main_first.json',unified:'E152_unified_first.json',pairs:'E152_pairs_first.json',query:'E152_queries.json',groups:'E152_groups.json',direct:'E152_direct.json'},objects={cross,main,unified,pairs,query,groups,direct};
const readbackRerun=Object.fromEntries(Object.entries(archives).map(([k,p])=>[k,equal(objects[k],read(p))]));
const aggregate={};for(const x of pairs.counts){const z=aggregate[x.method]??={pairs:0,bothCorrect:0,binaryPairs:0,failedToWithdraw:0,wrongWithdrawal:0,extra:0,validAnswer:0,missing:0};for(const k of Object.keys(z))z[k]+=x[k];}
const manifest={experiment:"E152",sourceGroups:1,summary:{cross:cross.summary,main:main.summary,unified:unified.summary,pairs:pairs.summary,query:query.summary,groups:groups.summary,direct:direct.direct.summary,consumer:direct.consumer.summary,readbackRerun},pairAggregate:aggregate,decision:{permissions:"explicit observation or allowed same-hour derivation; explicit scoped positive Ke required in both",baseline:"direct twelve-hour intersection equivalent on tested contracts; no learning or ranking",next:"E153 limit-year package"},limits:["same-source public development","annual route remains E143, not a general extension of natal rules","main binary old metric non-discriminating","native Node CLI and whole-repo CI not executed","JSON contract; source authenticity and independent semantic/reality gates not established"]};
if(process.argv.includes('--check')){for(const a of [cross,main,unified,pairs,query,direct.direct,direct.consumer])assert(a.checks.every(x=>x.pass));assert(groups.summary.failedGroups===0);assert(Object.values(readbackRerun).every(Boolean));assert.deepStrictEqual(manifest,read('E152.json'));}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({manifest,...objects})+'\n');else console.log(JSON.stringify(manifest,null,2));
