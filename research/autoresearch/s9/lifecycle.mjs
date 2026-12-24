import {same,inspect,deriveObservations,judge} from './core.mjs';
import {makeSpecs,queryReply} from './adapters.mjs';
export function evidenceRow(row){
 if(!row||!row.source||!row.layer||!row.period||!row.name||!Object.hasOwn(row,"site")||!["T","F"].includes(row.value??"T")||(row.site!==null&&(!Number.isInteger(row.site)||row.site<0||row.site>11)))throw Error("invalid evidence row");
 return {source:row.source,layer:row.layer,period:row.period,name:row.name,site:row.site,value:row.value??"T",...(row.kind?{kind:row.kind}:{})};
}

export function rowEntry(row){
 const r=evidenceRow(row),id="row:"+JSON.stringify([r.source,r.layer,r.period,r.name,r.site,r.value,r.kind??null]);
 return {id,type:"row",row:r};
}

export function closureEntry({source,layer,period,key,dependsOn=[]}){
 if(!source||!layer||!period||!key)throw Error("invalid closure");
 const id="closure:"+JSON.stringify([source,layer,period,key]);
 return {id,type:"closure",source,layer,period,key,dependsOn:[...new Set(dependsOn)].sort()};
}

export function createLedger(){return {entries:[]};}

export function applyEvent(ledger,event){
 const m=new Map(ledger.entries.map(r=>[r.record.id,r]));
 if(event.type==="add"){
  for(const r of event.records){
   const canonicalRecord=r.type==="row"?rowEntry(r.row):r.type==="closure"?closureEntry(r):null;
   if(!canonicalRecord||!same(r,canonicalRecord))throw Error("invalid record identity");
   const old=m.get(r.id);if(old){if(!same(old.record,r))throw Error("same evidence id changed");continue;}
   m.set(r.id,{record:canonicalRecord,active:true});
  }
  for(const {record:r} of m.values())if(r.type==="closure"&&r.dependsOn.some(id=>!m.has(id)||m.get(id).record.type!=="row"||m.get(id).record.row.layer!==r.layer||m.get(id).record.row.period!==r.period))throw Error("invalid closure dependency");
 }else if(event.type==="invalidate"||event.type==="restore"){
  for(const id of event.ids){
   if(!m.has(id))throw Error("unknown evidence id");
   const prev=m.get(id);m.set(id,{record:prev.record,active:event.type==="restore"});
  }
 }else throw Error("unknown evidence event");
 return {entries:[...m.values()].sort((a,b)=>a.record.id<b.record.id?-1:a.record.id>b.record.id?1:0)};
}

export function activeEvidence(ledger,scope){
 const active=new Map(ledger.entries.filter(e=>e.active).map(e=>[e.record.id,e.record]).sort(([a],[b])=>a<b?-1:a>b?1:0));
 const rowRecords=[...active.values()].filter(r=>r.type==="row"&&r.row.layer===scope.layer&&r.row.period===scope.period);
 const closureRecords=[...active.values()].filter(r=>r.type==="closure"&&r.layer===scope.layer&&r.period===scope.period&&r.dependsOn.every(id=>active.has(id)));
 return {rowRecords,closureRecords,rows:rowRecords.map(r=>r.row),closed:[...new Set(closureRecords.map(r=>r.key))]};
}

export function evaluateLedger(ledger,{model,rules,targets}){
 const a=activeEvidence(ledger,model.scope),direct=Object.fromEntries(Object.entries(model.specs).map(([k,v])=>[k,queryReply(inspect(a.rows,model.scope,v,a.closed))]));
 const obs=deriveObservations(direct,model.derivations),out=judge(rules,obs,targets);
 const roots=Object.fromEntries(Object.entries(obs).map(([k,o])=>{
  const ids=(o.evidence??[]).map(r=>rowEntry(r).id);
  const closures=a.closureRecords.filter(r=>r.key===model.specs[k]?.closure);
  return [k,[...new Set([...ids,...closures.flatMap(r=>[r.id,...r.dependsOn])])].sort()];
 }));
 return {facts:Object.fromEntries(Object.entries(obs).map(([k,v])=>[k,v.v])),observations:obs,roots,active:a.rowRecords.map(r=>r.id),activeClosures:a.closureRecords.map(r=>r.id),...out};
}

export function buildConfig(topic,c,mode,f,metadata){
 const model=makeSpecs(topic,c.center,mode);
 const extra=topic==="finance"?[{rule:"B2",claim:"early_middle_difficulty",meta:metadata.find(m=>m.path==="B2"&&m.time==="early_middle")},{rule:"X2",claim:"broken_seal_volatility",meta:metadata.find(m=>m.path==="X2")},{rule:"X3",claim:"eventual_savings",meta:metadata.find(m=>m.path==="X3"&&m.claim==="savings")}]:[];
 if(extra.some(x=>!x.meta))throw Error("missing qualifier metadata");
 const rules=f.rules.map(r=>({...r,claims:[...r.claims,...extra.filter(x=>x.rule===r.id).map(x=>x.claim)]}));
 return {model,rules,targets:[...f.claims,...extra.map(x=>x.claim)],qualified:extra};
}
