import {readFileSync} from 'node:fs';
import {roleResolution,layoutResolution} from './constraints.mjs';
import {controls} from './controls.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const old=new Function('structuredClone',read('../../e190_temporal.mjs').replace('export function runE190','function runE190')+'\nreturn {updater,cold,position,runE190}')(structuredClone);
const out=controls({roleResolution,layoutResolution},JSON.parse(read('../../../E047.json')).slots,JSON.parse(read('../../../E190_fixture.json')),old);
console.log(JSON.stringify(out,null,2));
if(out.results.some(x=>!x.pass))process.exitCode=1;
