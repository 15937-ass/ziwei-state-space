import {strictRecordEqual as equal} from './answer_audit.mjs';
const sort=x=>x.slice().sort(),unique=x=>[...new Set(x)],canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const sig=x=>JSON.stringify(canon(x));
function witness(r){return Array.isArray(r)?r.slice(0,5):[r.layer,r.period,r.name??"anchor",r.site??r.root,r.value??r.stem];}
const sortedUnique=x=>unique(x.map(sig)).sort();
function normalize(a){
 return {gate:a.gate,ids:a.ids,relative:a.relative,hours:a.hours,carrier:a.carrier?{name:a.carrier.name,state:a.carrier.state,physical:sortedUnique(a.carrier.physicalRows.map(witness)),marks:sortedUnique(a.carrier.markRows.map(witness))}:null,solar:a.solar,actions:a.actions,stop:a.stop,globalConclusion:a.globalConclusion,
 stars:a.stars?.map(s=>({name:s.name,sites:s.sites,state:s.state,basis:s.basis}))??null,
 claims:a.claims.map(c=>({id:c.id,meaning:c.meaning,source:c.source,limit:c.limit,scope:c.scope??null,strength:c.strength??null,factPeriod:c.factPeriod??null,appliesPeriod:c.appliesPeriod??null,evidence:sortedUnique(c.evidence.map(witness)),proof:c.proof?{permission:c.proof.permission,hours:c.proof.hours,stars:c.proof.stars,solar:c.proof.solar??null}:null,yearProof:c.yearProof??null})).sort((a,b)=>a.id.localeCompare(b.id))};
}
export function groupVisible(cross,main,unified){
 const all=[...cross.runs.map(r=>({group:"E144",id:r.base+":"+r.h+":"+r.mask,...r})),...main.runs.map(r=>({...r,group:r.group==="main"?"E146main":"E146probe"})),...unified.runs.map(r=>({...r,group:"E143"}))],groups=new Map();
 for(const r of all){if(!groups.has(r.visibleKey))groups.set(r.visibleKey,[]);groups.get(r.visibleKey).push(r);}
 const entries=[],failures=[];
 for(const [key,rs] of groups){const first=rs[0],diff=[];
 for(const p of ["observed","derived"]){const a=normalize(first[p]);for(const r of rs.slice(1)){const b=normalize(r[p]);if(!equal(a,b))diff.push({permission:p,base:first.group+":"+first.id,other:r.group+":"+r.id,fields:Object.keys(a).filter(k=>!equal(a[k],b[k]))});}}
 if(diff.length)failures.push({key,diff});
 entries.push({visibleKey:key,records:rs.map(r=>({group:r.group,id:r.id})),crossEntry:new Set(rs.map(r=>r.group)).size>1,pass:!diff.length});
 }
 return {summary:{total:all.length,unique:groups.size,duplicateRecords:all.length-groups.size,multiRecord:entries.filter(x=>x.records.length>1).length,crossEntry:entries.filter(x=>x.crossEntry).length,failedGroups:failures.length,sourceGroups:1},failures,entries};
}
