export function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==="object")return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}

export function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));}

export function mod(x){return (x%12+12)%12;}

export function area(p){return p===null||p===undefined?[]:[p,mod(p+4),mod(p+6),mod(p+8)];}

export function normalize(rows){
 const m=new Map();for(const r of rows){if(!r.source||!r.layer||!r.period||!r.name||!Object.hasOwn(r,"site")||!["T","F"].includes(r.value??"T"))throw Error("invalid row");const x={...r,value:r.value??"T"};const k=JSON.stringify([x.source,x.layer,x.period,x.name,x.site,x.value]);if(!m.has(k))m.set(k,x);}
 return [...m.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>v);
}

export function within(rows,scope){return rows.filter(r=>r.layer===scope.layer&&r.period===scope.period);}

export function triAnd(xs){return xs.includes("F")?"F":xs.includes("C")?"C":xs.every(v=>v==="T")?"T":"U";}

export function triOr(xs){return xs.includes("T")?"T":xs.includes("C")?"C":xs.every(v=>v==="F")?"F":"U";}

export function atom(rows,scope,a,closed){
 const filtered=within(rows,scope).filter(r=>a.names.includes(r.name)),loc=r=>r.site!==null&&a.sites.includes(r.site);
 const byName=new Map();for(const r of filtered){if(!byName.has(r.name))byName.set(r.name,[]);byName.get(r.name).push(r);}
 const conflict=[...byName.values()].some(rs=>new Set(rs.filter(r=>r.value==="T"&&r.site!==null).map(r=>r.site)).size>1||rs.some(r=>r.value==="T"&&rs.some(q=>q.site===r.site&&q.value==="F")));
 const v=conflict?"C":filtered.some(r=>r.value==="T"&&loc(r))?"T":filtered.some(r=>r.value==="T"&&r.site===null)?"U":closed?"F":"U";
 return {v,evidence:filtered};
}

export function inspect(raw,scope,spec,closed=[]){
 const rows=normalize(raw);
 if(spec.constant!==undefined)return {v:spec.constant,evidence:[],basis:"explicit scope/reading constant",inputCount:raw.length,uniqueCount:rows.length};
 if(spec.unknown)return {v:"U",evidence:[],basis:"undefined predicate",inputCount:raw.length,uniqueCount:rows.length};
 if(spec.sitesUnknown)return {v:"U",evidence:[],basis:"missing observation center",inputCount:raw.length,uniqueCount:rows.length};
 const active=within(rows,scope);
 // A full set of named placements is another explicit coverage witness, not a case ID.
 const coverage=spec.coverageNames?.every(name=>active.some(r=>r.name===name&&r.value==="T"&&r.site!==null));
 const isClosed=closed.includes(spec.closure)||!!coverage;
 const branches=spec.dnf.map(g=>g.map(a=>atom(rows,scope,a,isClosed)));
 let v=triOr(branches.map(g=>triAnd(g.map(x=>x.v))));
 if(spec.blockOnly)v=v==="T"?"F":v==="C"?"C":"U";
 return {v,evidence:normalize(branches.flat(2).flatMap(x=>x.evidence)),basis:isClosed?"explicit closure or all named placements":"open world",inputCount:raw.length,uniqueCount:rows.length};
}

export function combine(a,b){
 if(!a)return b;if(a.v==="U")return b;if(b.v==="U")return a;
 return {v:a.v===b.v?a.v:"C",evidence:normalize([...(a.evidence??[]),...(b.evidence??[])]),basis:[a.basis,b.basis].filter(Boolean).join("; ")};
}

export function judge(rules,obs,targets){
 const status=Object.fromEntries(rules.map(r=>[r.id,triAnd(r.requires.map(k=>obs[k]?.v??"U"))]));
 const claims=Object.fromEntries(targets.map(n=>{const paths=rules.filter(r=>r.claims.includes(n));const support=paths.filter(r=>status[r.id]==="T").map(r=>r.id),pending=paths.filter(r=>status[r.id]==="U").map(r=>r.id),failed=paths.filter(r=>status[r.id]==="F").map(r=>r.id),conflicted=paths.filter(r=>status[r.id]==="C").map(r=>r.id);return [n,{state:support.length?"supported":conflicted.length?"conflicted":pending.length?"pending":"unsupported",support,pending,failed,conflicted,bases:Object.fromEntries(paths.map(r=>[r.id,{source:r.source,requires:Object.fromEntries(r.requires.map(k=>[k,obs[k]??{v:"U",evidence:[]}]))}]))}]}));
 return {status,claims};
}

export function addObservation(obs,a,reply,derivations){
 let n={...obs,[a]:combine(obs[a],reply)};
 for(const d of derivations)if(d.any.some(k=>n[k]?.v==="T")){const e=d.any.filter(k=>n[k]?.v==="T").flatMap(k=>n[k].evidence??[]);n[d.target]=combine(n[d.target],{v:"F",basis:"derived from "+d.any.join("/"),evidence:e});}
 return n;
}

export function solve({rules,targets,actions,initial,derivations=[],budget=8},ask,plan=null){
 let obs={...initial},asked=[],history=[];
 const snapshot=(action,reply)=>{const j=judge(rules,obs,targets);const legal=actions.filter(a=>!asked.includes(a)&&(obs[a]?.v??"U")==="U");return {action,reply,cost:history.length,legal,facts:Object.fromEntries(Object.entries(obs).map(([k,v])=>[k,v.v])),...j}};
 history.push(snapshot(null,null));
 for(let i=0;i<budget;i++){
  let a;
  if(plan){a=plan[i];if(a===undefined)break;}else{
   if(targets.every(k=>!["pending","conflicted"].includes(history.at(-1).claims[k].state)))break;
   a=history.at(-1).legal.find(k=>rules.some(r=>r.claims.some(t=>targets.includes(t))&&r.requires.includes(k)&&history.at(-1).status[r.id]==="U"));
   if(!a)break;
  }
  if(a==="repeat_primary"){if(!plan)throw Error("repeat reserved");history.push(snapshot(a,null));continue;}
  if(!actions.includes(a))throw Error("illegal action "+a);
  asked.push(a);const reply=ask(a);obs=addObservation(obs,a,reply,derivations);history.push(snapshot(a,reply));
 }
 const last=history.at(-1);return {history,stop:targets.every(k=>!["pending","conflicted"].includes(last.claims[k].state))?"all_catalogue_paths_resolved":last.cost>=budget?"budget":last.legal.length===0?"no_more_checks":"no_relevant_checks_or_replay_end"};
}
