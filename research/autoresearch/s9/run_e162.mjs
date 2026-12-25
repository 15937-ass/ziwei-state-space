import fs from 'node:fs';
import assert from 'node:assert/strict';
import {legal,compact,unit,replayFirst} from './question_switch_e162.mjs';
import {key} from './natal_ke_e161.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const p=get('E047.json'),t=get('E051_fixture.json'),e=get('E100.json'),m=get('E162.json'),z=[6,0].map(x=>legal(p,t,e,x)),u=unit(),f=replayFirst(get('E162_first_next.json'),p,t);
if(process.argv.includes('--check')){
 for(let j=0;j<2;j++){const {program,...saved}=get('E162_legal_'+['mao','you'][j]+'.json');assert.equal(key(compact(z[j])),key(saved));}
 const r=get('E162_recheck.json');assert.equal(key(u),key(r.unit));assert.equal(key(f),key(r.first));assert.ok(f.pass&&u.every(x=>x.pass));
 const rows=z.flatMap(g=>g.runs),ans=rows.flatMap(r=>r.answers);
 assert.equal(rows.length,648);assert.equal(ans.length,1944);assert.equal(z.reduce((n,x)=>n+x.summary.passed,0),1354);
 assert.equal(ans.reduce((n,a)=>n+a.claims.filter(c=>!a.policies.blanket.includes(c.id)).length,0),420);
 assert.equal(ans.reduce((n,a)=>n+a.claims.filter(c=>!a.policies.visibleBlanket.includes(c.id)).length,0),146);
 assert.ok(ans.every(a=>key(a.policies.direct)===key(a.policies.typed)&&a.event==='U'));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(m.summary)+'\n');else console.log(JSON.stringify(m.summary,null,2));
