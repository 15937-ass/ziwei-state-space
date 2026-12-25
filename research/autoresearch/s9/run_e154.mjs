import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,counterproofBoundary,layoutDiagnostic} from './query_e154.mjs';
import {scorePairs} from './pairs_e152.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const f=get('E142_fixture.json'),t=get('E051_fixture.json'),p=get('E047.json'),b=get('s9/E143_rules.json'),c=get('E143_criteria.json'),a=get('E152_pairs_first.json'),negative=get('E152_negative_ke_first.json');
const expected=get('E154_repair.json'),result=experiment(f,t,p,b,c,a),boundary=counterproofBoundary(f,t,p,b,c),layout=layoutDiagnostic(f,t,p),replay=scorePairs(f,t,p,b,c,negative);
const readback={records:equal(result.records,expected.records),pairs:equal(result.pairs,expected.pairs),summary:equal(result.summary,expected.summary),boundary:equal(boundary,expected.boundary),E152:equal(JSON.parse(JSON.stringify(replay)),a)};
const report=get('E154.json');
if(process.argv.includes('--check')){
 assert(Object.values(readback).every(Boolean));
 assert(result.records.every(r=>r.pass&&equal(r.traces.direct.final,r.expected)));
 assert.equal(boundary.passed,boundary.total);
 assert.equal(layout.passed,20);
 assert(equal(layout,get('E154_layout.json')));
 assert(equal(report.summary,result.summary));
 assert(equal(report.regression.readback,readback));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({result,boundary,layout,readback})+'\n');else console.log(JSON.stringify({summary:result.summary,boundary:boundary.passed,layout:layout.passed,readback},null,2));
