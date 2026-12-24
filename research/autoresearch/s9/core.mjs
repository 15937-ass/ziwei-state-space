export function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==="object")return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}

export function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));}

export function mod(x){return (x%12+12)%12;}

export function area(p){return p===null||p===undefined?[]:[p,mod(p+4),mod(p+6),mod(p+8)];}

export function normalize(rows){
 const m=new Map();for(const r of rows){if(!r.source||!r.layer||!r.period||!r.name||!Object.hasOwn(r,"site")||(r.site!==null&&(!Number.isInteger(r.site)||r.site<0||r.site>11))||!["T","F"].includes(r.value??"T"))throw Error("invalid row");const x={...r,value:r.value??"T"};const k=JSON.stringify([x.source,x.layer,x.period,x.name,x.site,x.value,x.kind??null]);if(!m.has(k))m.set(k,x);}
 return [...m.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>v);
}

export function within(rows,scope){return rows.filter(r=>r.layer===scope.layer&&r.period===scope.period);}

export function triAnd(xs){return xs.includes("F")?"F":xs.includes("C")?"C":xs.every(v=>v==="T")?"T":"U";}

export function triOr(xs){return xs.includes("T")?"T":xs.includes("C")?"C":xs.every(v=>v==="F")?"F":"U";}

export function atom(rows,scope,a,closed){
 const relevant=within(rows,scope).filter(r=>a.names.includes(r.name));
 const perName=a.names.map(name=>{
  const rs=relevant.filter(r=>r.name===name),yes=rs.filter(r=>r.value==="T"),no=rs.filter(r=>r.value==="F");
  const conflicting=new Set(yes.filter(r=>r.site!==null).map(r=>r.site)).size>1||yes.some(r=>no.some(q=>q.site===r.site));
  const hit=yes.some(r=>r.site!==null&&a.sites.includes(r.site));
  const ruledOut=a.sites.length>0&&a.sites.every(site=>no.some(r=>r.site===site));
  const v=conflicting?"C":hit?"T":yes.some(r=>r.site===null)?"U":ruledOut||closed?"F":"U";
  return {name,v,evidence:rs,conflicts:conflicting?rs:[]};
 });
 return {v:triOr(perName.map(x=>x.v)),evidence:relevant,conflicts:normalize(perName.flatMap(x=>x.conflicts)),alternatives:perName.map(({name,v})=>({name,v}))};
}

export function inspect(raw,scope,spec,closed=[]){
 const rows=normalize(raw);
 if(spec.constant!==undefined)return {v:spec.constant,evidence:[],conflicts:[],basis:"explicit scope/reading constant",inputCount:raw.length,uniqueCount:rows.length};
 if(spec.unknown)return {v:"U",evidence:[],conflicts:[],basis:"undefined predicate",inputCount:raw.length,uniqueCount:rows.length};
 if(spec.sitesUnknown)return {v:"U",evidence:[],conflicts:[],basis:"missing observation center",inputCount:raw.length,uniqueCount:rows.length};
 const active=within(rows,scope);
 const coverage=spec.coverageNames?.every(name=>{
  const proof=atom(rows,scope,{names:[name],sites:[0,1,2,3,4,5,6,7,8,9,10,11]},false);
  return proof.v==="T"&&!proof.conflicts.length;
 });
 const isClosed=closed.includes(spec.closure)||!!coverage;
 const branches=spec.dnf.map(g=>g.map(a=>atom(rows,scope,a,isClosed)));
 const branchStatus=branches.map(g=>triAnd(g.map(x=>x.v)));
 let v=triOr(branchStatus);
 if(spec.blockOnly)v=v==="T"?"F":v==="C"?"C":"U";
 return {v,evidence:normalize(branches.flat().flatMap(x=>x.evidence)),conflicts:normalize(branches.flat().flatMap(x=>x.conflicts)),branchStatus,basis:isClosed?"explicit closure or all named placements":"open world",inputCount:raw.length,uniqueCount:rows.length};
}

export function combine(a,b){
 if(!a)return b;if(!b)return a;
 const v=a.v==="U"?b.v:b.v==="U"?a.v:a.v===b.v?a.v:"C";
 const evidence=normalize([...(a.evidence??[]),...(b.evidence??[])]);
 const conflicts=normalize([...(a.conflicts??[]),...(b.conflicts??[]),...(v==="C"&&a.v!==b.v&&a.v!=="U"&&b.v!=="U"?evidence:[])]);
 return {v,evidence,conflicts,basis:[...new Set([a.basis,b.basis].filter(Boolean))].sort().join("; ")};
}

export function judge(rules,obs,targets){
 const status=Object.fromEntries(rules.map(r=>[r.id,triAnd(r.requires.map(k=>obs[k]?.v??"U"))]));
 const claims=Object.fromEntries(targets.map(n=>{
  const paths=rules.filter(r=>r.claims.includes(n)),support=paths.filter(r=>status[r.id]==="T").map(r=>r.id),pending=paths.filter(r=>status[r.id]==="U").map(r=>r.id),failed=paths.filter(r=>status[r.id]==="F").map(r=>r.id),conflicted=paths.filter(r=>status[r.id]==="C").map(r=>r.id);
  const conflicts=paths.flatMap(r=>r.requires.filter(k=>obs[k]?.v==="C"||obs[k]?.conflicts?.length).map(k=>({path:r.id,condition:k,rows:obs[k].conflicts??[],evidence:obs[k].evidence??[]})));
  return [n,{state:!paths.length?"not_applicable":support.length?"supported":conflicted.length?"conflicted":pending.length?"pending":"unsupported",support,pending,failed,conflicted,conflicts,bases:Object.fromEntries(paths.map(r=>[r.id,{source:r.source,requires:Object.fromEntries(r.requires.map(k=>[k,obs[k]??{v:"U",evidence:[]}]))}]))}];
 }));
 return {status,claims};
}

export function deriveObservations(direct,derivations){
 const n={...direct};
 for(const d of derivations){
  const keys=d.any.filter(k=>direct[k]?.v==="T");
  if(keys.length)n[d.target]=combine(n[d.target],{v:"F",basis:"derived from "+keys.join("/"),evidence:keys.flatMap(k=>direct[k].evidence??[]),conflicts:keys.flatMap(k=>direct[k].conflicts??[])});
 }
 return n;
}

export function addObservation(obs,a,reply){
 return {...obs,[a]:combine(obs[a],reply)};
}

export function solve({rules,targets,actions,initial,derivations=[],budget=8},ask,plan=null){
 let direct={...initial},asked=[],history=[];
 const resolved=h=>targets.every(k=>!["pending","conflicted"].includes(h.claims[k].state));
 const snapshot=(action,reply)=>{
  const obs=deriveObservations(direct,derivations),j=judge(rules,obs,targets);
  const legal=actions.filter(a=>!asked.includes(a)&&["U","C"].includes(obs[a]?.v??"U"));
  return {action,reply,cost:history.length,legal,facts:Object.fromEntries(Object.entries(obs).map(([k,v])=>[k,v.v])),...j};
 };
 history.push(snapshot(null,null));
 for(let i=0;i<budget;i++){
  let a;
  if(plan){a=plan[i];if(a===undefined)break;}else{
   if(resolved(history.at(-1)))break;
   a=history.at(-1).legal.find(k=>rules.some(r=>r.claims.some(t=>targets.includes(t))&&r.requires.includes(k)&&["U","C"].includes(history.at(-1).status[r.id])));
   if(!a)break;
  }
  if(a==="repeat_primary"){if(!plan)throw Error("repeat reserved");history.push(snapshot(a,null));continue;}
  if(!actions.includes(a))throw Error("illegal action "+a);
  asked.push(a);const reply=ask(a);direct=addObservation(direct,a,reply);history.push(snapshot(a,reply));
 }
 const last=history.at(-1),conflicts=Object.values(last.claims).some(c=>c.conflicts.length);
 return {history,stop:resolved(last)?conflicts?"claims_resolved_with_conflicts":"all_requested_claim_states_resolved":last.cost>=budget?"budget":last.legal.length===0?"no_more_checks":"no_relevant_checks_or_replay_end",unresolvedPaths:Object.entries(last.status).filter(([k,v])=>["U","C"].includes(v)&&rules.some(r=>r.id===k&&r.claims.some(c=>targets.includes(c)))).map(([k])=>k)};
}

