import {area,mod,normalize,within,solve,inspect} from './core.mjs';
import {makeSpecs,queryReply,temporalQuery} from './adapters.mjs';
import {buildConfig} from './lifecycle.mjs';
const allSites=Array.from({length:12},(_,i)=>i);
const scopeOf=(period,layer)=>({layer,period:layer==="N"?"N":period});
const finance=root=>root===null||root===undefined?null:mod(root-4);
const baseName={"流昌":"文昌","流曲":"文曲"};
function uniquePlacement(rows,name,kind){
 const rs=normalize(rows.filter(r=>r.name===name&&(!kind||r.kind===kind))),pos=rs.filter(r=>r.value==="T");
 const sites=[...new Set(pos.map(r=>r.site))];return {site:sites.length===1&&sites[0]!==null&&!pos.some(r=>rs.some(n=>n.value==="F"&&n.site===r.site))?sites[0]:null,evidence:rs};
}
export function buildTemporal({natal,epochs,period,roots,table}){
 // Observable records only: no case labels, manual answers, or outcomes.
 const rows=natal.map(r=>({...r,layer:"N",period:"N",value:r.value??"T"})),proofs={};
 for(const e of epochs){
  if(e.stem==null)continue;
  const j=table.stems.indexOf(e.stem);if(j<0)throw Error("unknown stem");
  const scope=scopeOf(period,e.layer),carrier=table.mutagen[j][3],position=uniquePlacement(rows.filter(r=>r.layer==="N"),carrier);
  const name=carrier+"忌",source=e.source;
  rows.push({...scope,name,site:position.site,source,kind:"ji",value:"T",origin:{stem:e.stem,table:table.mutagenSource,placement:position.evidence.map(r=>({name:r.name,site:r.site,source:r.source,value:r.value}))}});
  proofs[e.layer]={...scope,carrier:name,source,stem:e.stem,tableSource:table.mutagenSource};
  if(e.layer!=="N")for(const [flowName,col,kind] of [["流羊",3,"flowyang"],["流昌",5,"flowchang"],["流曲",6,"flowqu"]]){
   const flowPeriod=e.flowPeriods?.[flowName]??scope.period;
   const old=flowName==="流曲"&&e.flowQuOverride!==undefined,flowSite=old?e.flowQuOverride:table.flow[j][col];
   rows.push({layer:e.layer,period:flowPeriod,name:flowName,site:flowSite,source:source+":"+(old?"isolated-old-qu":table.flowSource),kind,value:"T",origin:{stem:e.stem,table:old?"isolated-old-qu":table.flowSource}});
  }
 }
 return {period,roots:{...roots},rows,proofs,inputCount:rows.length,uniqueCount:normalize(rows).length};
}
function scopeQuery(b,l,n,sites){return temporalQuery(b.rows,scopeOf(b.period,l),n,sites,{carrierProof:b.proofs[l]??null});}
function located(b,name,sites,pool=false){
 const r=b.rows.filter(x=>x.name===name&&x.value==="T");
 if(pool)return r.length?"T":"U";
 if(sites===null||!r.length)return "U";
 return r.some(x=>x.site!==null&&sites.includes(x.site))?"T":r.some(x=>x.site===null)?"U":"F";
}
export function natalJudgment(raw,rules,metadata){
 if(!raw.natalContext)return {scope:"N",claims:{},supported:[],history:[],stop:"no natal semantic input"};
 // Derive from current visible original records every time, never from the stored old judgment.
 const n=raw.natal.filter(r=>r.source===raw.natalContext.source).map(r=>({...r,layer:"N",period:"N",value:r.value??"T"})),caseFacts={center:finance(raw.roots.N),main:raw.natalContext.main,rows:n.map(r=>[r.name,r.site])};
 const model=makeSpecs("finance",caseFacts.center,"single_auspicious"),initialRaw=n.filter(r=>r.name===caseFacts.main&&r.site===caseFacts.center);
 const initial=Object.fromEntries([...model.base,...rules.actions].map(k=>[k,model.base.includes(k)?queryReply(inspect(initialRaw,model.scope,model.specs[k],[])):{v:"U",evidence:[],basis:"unasked"}]));
 const ask=a=>queryReply(inspect(n,model.scope,model.specs[a],[]));
 const cfg=buildConfig("finance",caseFacts,"single_auspicious",rules,metadata);
 const run=solve({rules:cfg.rules,targets:cfg.targets,actions:rules.actions,initial,derivations:model.derivations,budget:rules.actions.length},ask,rules.actions);
 const last=run.history.at(-1),compact=s=>Object.fromEntries(Object.entries(s.claims).map(([k,v])=>[k,{state:v.state,support:v.support,pending:v.pending,conflicted:v.conflicted}]));
 return {scope:"N",claims:compact(last),supported:Object.entries(last.claims).filter(([,v])=>v.state==="supported").map(([k])=>k),supportEvidence:Object.fromEntries(Object.entries(last.claims).filter(([,v])=>v.state==="supported").map(([k,v])=>[k,Object.fromEntries(v.support.map(id=>[id,v.bases[id]]))])),qualifiers:cfg.qualified,history:run.history.map(h=>({action:h.action,cost:h.cost,facts:h.facts,claims:compact(h)})),stop:run.stop};
}
function qsites(b,q){
 const center=finance(b.roots.Y);
 if(q.relation==="sameWu"){
  const w=uniquePlacement(within(normalize(b.rows),scopeOf(b.period,"N")),"武曲");
  return w.site===null?null:[w.site];
 }
 return center===null?null:area(center);
}
export function windowQuery(b,q){
 const sites=qsites(b,q),typed=scopeQuery(b,q.layer,q.name,sites);
 const referenceEvidence=q.relation==="sameWu"?uniquePlacement(within(normalize(b.rows),scopeOf(b.period,"N")),"武曲").evidence:[];
 return {question:{layer:q.layer,name:q.name,relation:q.relation},sites,referenceEvidence,typed,located:located(b,q.name,sites),pool:located(b,q.name,sites,true)};
}
function relation(a,b){if(a==null||b==null)return "unknown";const d=mod(a-b);return d===0?"same":d===6?"opposite":d===4||d===8?"trine":"outside";}
function pairShape(a,b,x,y,center){
 const r=relation(a,b),known=r!=="unknown",sameName=x===baseName[y];
 return {jiSite:a,flowSite:b,relation:r,inYearFinanceArea:center===null||b===null?"U":relation(center,b)==="outside"?"F":"T",sameNameMeeting:known?(sameName&&r!=="outside"?"T":"F"):"U",differentNameColocation:known?(!sameName&&r==="same"?"T":"F"):"U"};
}
// Stronger flat baseline: agree on a relation across all candidate positions, without pretending to know the layer or unique location.
function flatRelationSet(b,x,y){
 const pos=(name,kind)=>[...new Set(b.rows.filter(r=>r.name===name&&(!kind||r.kind===kind)&&r.value==="T").map(r=>r.site))];
 const left=pos(x+"忌","ji"),right=pos(y),possible=[...new Set(left.flatMap(a=>right.map(c=>relation(a,c))))].sort(),r=possible.length===1?possible[0]:"unknown",known=r!=="unknown",sameName=x===baseName[y];
 return {possible,relation:r,sameNameMeeting:known?(sameName&&r!=="outside"?"T":"F"):"U",differentNameColocation:known?(!sameName&&r==="same"?"T":"F"):"U"};
}
export function pairQuery(b,[a,x,c,y]){
 const j=scopeQuery(b,a,x+"忌",allSites),f=scopeQuery(b,c,y,allSites);
 const jsite=j.v==="T"?uniquePlacement(j.evidence,x+"忌","ji").site:null, fsite=f.v==="T"?uniquePlacement(f.evidence,y).site:null;
 const center=finance(b.roots.Y),typed=pairShape(jsite,fsite,x,y,center);
 const flatJ=uniquePlacement(b.rows,x+"忌","ji"),flatF=uniquePlacement(b.rows,y);
 // Unlicensed projection is only a comparison hypothesis; never materialize a Ji row.
 const jiPresent=j.evidence.some(r=>r.name===x+"忌"&&r.kind==="ji"&&r.value==="T"&&r.layer===a&&r.period===scopeOf(b.period,a).period);
 const flowPresent=f.evidence.some(r=>r.name===y&&r.value==="T"&&r.layer===c&&r.period===scopeOf(b.period,c).period);
 return {question:[a,x,c,y],typed:{...typed,unlicensedProjection:jiPresent&&flowPresent?(a==="D"&&c==="Y"&&x===baseName[y]?"T":"F"):"U",assignedToFlow:"not_assigned_by_table",semantic:"not_inferred",evidence:{ji:j,flow:f}},flat:pairShape(flatJ.site,flatF.site,x,y,center),flatRelation:flatRelationSet(b,x,y)};
}
export function answerWindow(raw,questions,pairs,rules,metadata){
 const natal=natalJudgment(raw,rules,metadata),b=buildTemporal(raw),trace=[];
 for(const q of questions)trace.push({action:{type:"query",layer:q.layer,name:q.name,relation:q.relation},reply:windowQuery(b,q)});
 for(const q of pairs)trace.push({action:{type:"pair",relation:q},reply:pairQuery(b,q)});
 for(let i=0;i<trace.length;i++)trace[i].next=trace[i+1]?.action??null;
 const unresolved=trace.filter(t=>t.reply.typed.v==="U"||t.reply.typed.v==="C"||t.reply.typed.relation==="unknown").map(t=>t.action);
 return {natal,roots:{...b.roots},finance:Object.fromEntries(Object.entries(b.roots).map(([k,v])=>[k,finance(v)])),records:normalize(b.rows),inputCount:b.inputCount,uniqueCount:b.uniqueCount,trace,unresolved,next:unresolved.length?{action:"obtain_missing_scoped_evidence",queries:unresolved}:null,stop:unresolved.length?"visible evidence exhausted; preserve unknown; no general semantic bridge":"structural questions complete; no general semantic bridge",boundary:{flowJiTransfer:"U",actualEvent:"U",noCarrierCopy:true}};
}
