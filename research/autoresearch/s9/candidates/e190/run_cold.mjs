import {readFileSync} from 'node:fs';
import * as core from './cold.mjs';
import * as fixture from './source_catalog.mjs';
import {layoutResolution} from './constraints.mjs';
import {runControls} from './cold_controls.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const science=runControls(core,fixture,JSON.parse(read('../../../E047.json')).slots,layoutResolution);
const serialized=JSON.stringify(science,null,2)+'\n';
if(process.argv.includes('--check')){
 const expected=read('../../../E190_correction_stage2_science.json');
 if(expected!==serialized)throw Error('E190 stage2 science archive mismatch');
}
process.stdout.write(serialized);
if(science.summary.checks!==science.summary.passed)process.exitCode=1;
