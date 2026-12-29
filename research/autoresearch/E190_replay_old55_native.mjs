import fs from 'node:fs';
import {updater,cold,position} from './s9/e190_temporal_exports.mjs';
const f=JSON.parse(fs.readFileSync(new URL('./E190_fixture.json',import.meta.url),'utf8'));
const p='Y癸亥',base=f.facts;
const want=rs=>rs.filter(r=>r.period!=='Y壬戌'&&r.sourcePeriod===r.period).map(r=>r.id).sort().join('|');
const cases=[];
for(const t of ['sourcePeriod','restore','id','delete','order']){
 for(let i=0;i<base.length;i++){
  const a=structuredClone(base),b=structuredClone(base);
  if(t==='sourcePeriod')b[i].sourcePeriod='bad';
  if(t==='restore')a[i].sourcePeriod='bad';
  if(t==='id')b[i].id+='x';
  if(t==='delete')b.splice(i,1);
  if(t==='order')b.push(...b.splice(0,i));
  const x=updater(f,p,a).update(p,b),y=cold(f,p,b),w=want(b);
  cases.push({type:t,id:base[i].id,incrementalWrong:x.answer.activeFactIds.join('|')!==w,coldWrong:y.activeFactIds.join('|')!==w,dirty:x.dirty});
 }
}
const groups=Object.fromEntries([...new Set(cases.map(x=>x.type))].map(t=>{const a=cases.filter(x=>x.type===t);return[t,{n:a.length,incrementalWrong:a.filter(x=>x.incrementalWrong).length,coldWrong:a.filter(x=>x.coldWrong).length,first:a.find(x=>x.incrementalWrong)?.id??null}]}));
const g=structuredClone(f),h=structuredClone(f.positions[1]);h.site=5;h.branch='巳';g.positions.push(h);const forward=position(g,p);g.positions.reverse();const reverse=position(g,p);
console.log(JSON.stringify({runtime:process.version,cases,groups,positionConflict:{forward:forward.flowLifeSite,reverse:reverse.flowLifeSite}},null,2));
