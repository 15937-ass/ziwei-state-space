import fs from 'node:fs';
import assert from 'node:assert/strict';
import {legalBatch,replayPending,firstFaultReplay,key} from './natal_ke_e161.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const p=get('E047.json'),t=get('E051_fixture.json'),e=get('E100.json'),m=get('E161.json'),z=[0,6].map(v=>legalBatch(p,t,e,v));
const eq=(a,b)=>assert.equal(key(a),key(b));
const pending=['D','Y'].map(l=>get('E161_pending_'+l+'.json').groups.map(v=>({file:v.file,...replayPending(get(v.file),p,t)})));
const first=firstFaultReplay(get('E161_first.json'),p,t,z[0].runs.find(r=>r.layer==='Y'&&r.h===1&&r.root===9).i);
if(process.argv.includes('--check')){
 for(let j=0;j<2;j++){const {program,...saved}=get('E161_legal_'+['zi','wu'][j]+'.json');eq(z[j],saved);}
 for(let j=0;j<2;j++)eq(pending[j],get('E161_pending_'+['D','Y'][j]+'.json').groups);
 eq(first,get('E161_recheck_zi.json').firstFault);
 assert.equal(z.reduce((n,x)=>n+x.summary.runs,0),312);assert.equal(z.reduce((n,x)=>n+x.summary.passed,0),696);
 assert.equal(pending.flat().reduce((n,x)=>n+x.summary.passed,0),416);
 assert.ok(first.pass);const r=z.flatMap(x=>x.runs).filter(r=>r.layer!=='N');
 assert.equal(r.filter(x=>x.answer.currentParticipation==='T').length,288);
 assert.equal(r.filter(x=>!x.answer.paths.some(y=>y.triggerLayer===x.layer&&y.paths.some(w=>!w.nBorrow&&!w.dBorrow))).length,48);
 assert.equal(r.filter(x=>x.answer.claimIds.includes('UPPER_PERIOD_PATTERN')).length,0);
 const a=Array.from({length:60},(_,j)=>[j%10,j%12]),d=Array.from({length:10},(_,n)=>Array.from({length:12},(_,r)=>[(2*(n%5)+2+(r+10)%12)%10,r])).flat();
 assert.equal(a.filter(([s,r])=>s===4&&[3,9].includes(r)).length,0);assert.equal(d.filter(([s,r])=>s===4&&[3,9].includes(r)).length,0);
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(m.summary)+'\n');else console.log(JSON.stringify(m.summary,null,2));
