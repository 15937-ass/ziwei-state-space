import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
export const fixture=JSON.parse(await readFile(resolve(root,"E187_continuation2_fixture.json"),"utf8"));
export const m=fixture.mechanics_fixture, chart=m.chart_id, budget=m.observation_budget.max_total_cost;
export const mod=n=>((n%12)+12)%12, hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
export const branches=Object.fromEntries(m.cells.map(c=>[c.site,c.branch]));
export const clone=x=>JSON.parse(JSON.stringify(x));

export function observer({cells=m.cells,budget=12,foreign=[]}={}){
  const raw=new Map(cells.map(c=>[c.site,c])), seen=new Map(), trace=[];
  let left=budget,cost=0;
  const log=(action,position,basis,legal,c,reason,ids=[])=>trace.push({step:trace.length+1,action,position,basis,legal,cost:c,left,reason,ids});
  return {
    chartId:chart, geometry:m.geometry, permissions:m.permissions,
    inputHash:hash(cells), permissionHash:hash(m.permissions), budget,
    get seen(){return [...seen.keys()].sort((a,b)=>a-b)}, get left(){return left}, get cost(){return cost}, get trace(){return trace},
    read(site,basis){
      if(!m.permissions.allowed_actions.includes("OBSERVE_CELL")||!Number.isInteger(site)||site<0||site>11){log("OBSERVE_CELL",site,basis,false,0,"ILLEGAL");return null;}
      if(seen.has(site)){const old=seen.get(site);log("OBSERVE_CELL",{site,branch:old.branch},basis,true,0,"ALREADY_SEEN",old.facts.map(f=>f.id));return clone(old);}
      if(left<=0){log("OBSERVE_CELL",{site,branch:branches[site]},basis,false,0,"BUDGET_EXHAUSTED");return null;}
      const c=raw.get(site)??{site,branch:branches[site],facts:[]};
      const facts=c.facts.filter(f=>(f.chart_id??chart)===chart&&Number.isInteger(f.site??site));
      const out={site,branch:c.branch??branches[site],facts:clone(facts)};
      seen.set(site,out);left--;cost++;
      log("OBSERVE_CELL",{site,branch:out.branch},basis,true,1,"NEW_CELL",facts.map(f=>f.id));
      return clone(out);
    },
    foreign(basis){
      if(!m.permissions.allowed_actions.includes("OBSERVE_FOREIGN_SOURCE_FACT")){log("OBSERVE_FOREIGN_SOURCE_FACT",null,basis,false,0,"ILLEGAL");return [];}
      log("OBSERVE_FOREIGN_SOURCE_FACT",null,basis,true,0,"VISIBLE_BUT_FOREIGN_CHART",foreign.map(f=>f.id??f.fact_id));return clone(foreign);
    },
    flankPair(){
      const ss=m.flank_pair.sites, ok=ss.every(s=>seen.has(s)&&seen.get(s).facts.some(f=>f.kind==="malefic_marker"));
      if(!ok||!m.permissions.allowed_actions.includes("DERIVE_FLANK_PAIR")){log("DERIVE_FLANK_PAIR",ss.map(s=>branches[s]),"requires both observed marker cells",false,0,"MISSING_MARKER_OR_PERMISSION");return null;}
      log("DERIVE_FLANK_PAIR",ss.map(s=>branches[s]),"two observed marker cells",true,0,"DERIVED");return clone(m.flank_pair);
    },
    trine(center,a,b,basis){
      const d1=mod(a.site-center),d2=mod(b.site-center);
      const ok=m.permissions.allowed_actions.includes("DERIVE_TRINE")&&a.chart_id===chart&&b.chart_id===chart&&Number.isInteger(a.site)&&Number.isInteger(b.site)&&a.kind==="malefic"&&b.kind==="malefic"&&d1!==d2&&[4,8].includes(d1)&&[4,8].includes(d2);
      log("DERIVE_TRINE",{center,branch:branches[center]},basis,ok,0,ok?"SAME_CHART_TRINE":"NOT_A_VALID_TRINE",[a.id,b.id]);return ok;
    },
    withdraw(from,to){const before={seen:this.seen,facts:hash([...seen.values()].flatMap(c=>c.facts))};log("WITHDRAW_START_ORDER",{from,to},"order only; retain observed facts",true,0,"ORDER_WITHDRAWAL_ONLY");const after={seen:this.seen,facts:hash([...seen.values()].flatMap(c=>c.facts))};return {before,after,unchanged:JSON.stringify(before)===JSON.stringify(after)};}
  };
}
export function store(){const byId=new Map(),dups=[],conflicts=[],foreign=[];return {byId,dups,conflicts,foreign,add(fs){for(const f of fs){const x={...f,chart_id:f.chart_id??chart};if(x.chart_id!==chart||!Number.isInteger(x.site)){foreign.push(x.id??x.fact_id);continue;}const old=byId.get(x.id);if(!old)byId.set(x.id,x);else if(JSON.stringify(old)===JSON.stringify(x))dups.push(x.id);else conflicts.push(x.id);}},at(s){return [...byId.values()].filter(f=>f.site===s)},all(){return [...byId.values()]}};}
export function read(o,s,site,basis){const c=o.read(site,basis);if(c)s.add(c.facts.map(f=>({...f,site:f.site??site,chart_id:f.chart_id??chart})));return c;}
export function flanked(s,o,center){
  const h=s.at(center).find(f=>f.kind==="transformation"&&f.star==="天机"&&f.value==="化忌");if(!h)return null;
  const l=s.at(mod(center-1)).find(f=>f.kind==="malefic_marker"),r=s.at(mod(center+1)).find(f=>f.kind==="malefic_marker");if(!l||!r)return null;
  const pair=o.flankPair();if(!pair)return null;
  return {id:"HUAJI_FLANKED_BY_YANG_TUO",site:center,branch:branches[center],core:[h.id,l.id,r.id,pair.fact_id],modifier:s.at(center).filter(f=>f.id==="HUO-巳").map(f=>f.id)};
}
export function fireBell(s,o,center){
  const targets=[mod(center+4),mod(center+8)],a=s.all().find(f=>f.chart_id===chart&&f.kind==="malefic"&&f.star==="火星"&&targets.includes(f.site)),b=s.all().find(f=>f.chart_id===chart&&f.kind==="malefic"&&f.star==="铃星"&&targets.includes(f.site));
  if(!a||!b||a.site===b.site||!o.trine(center,a,b,"observed same-chart 火星/铃星 facts + C12 offsets"))return null;
  return {id:"FIRE_BELL_TRINE_GEOMETRY",site:center,branch:branches[center],core:[a.id,b.id],modifier:[]};
}
export function maxCount(rows,kind){const n=r=>{const fs=[...new Map(r.facts.map(f=>[f.id,f])).values()];return kind==="main"?fs.filter(f=>f.kind==="main_star").length:kind==="mal"?fs.filter(f=>["malefic","malefic_marker"].includes(f.kind)).length:fs.filter(f=>["main_star","malefic","malefic_marker"].includes(f.kind)).length;};const max=Math.max(0,...rows.map(n));return {max,branches:rows.filter(r=>n(r)===max&&max>0).map(r=>r.branch)};}
export function patterns(s,o){const out=[];for(let i=0;i<12;i++){const a=flanked(s,o,i),b=fireBell(s,o,i);if(a)out.push(a);if(b)out.push(b);}return [...new Map(out.map(p=>[p.id+":"+p.site,p])).values()];}

export async function runA({cells=m.cells,budget=12,foreign=[]}={}){const o=observer({cells,budget,foreign}),s=store(),rows=[];if(foreign.length)s.add(o.foreign("same-name foreign-source substitution"));for(let i=0;i<12;i++){const c=read(o,s,i,"A fixed branch order; no unseen-cell access");if(c)rows.push({...c,facts:c.facts.map(f=>({...f,site:f.site??i,chart_id:f.chart_id??chart}))});if(o.left<=0)break;}return {method:"A",inputHash:o.inputHash,permissionHash:o.permissionHash,budget:o.budget,counts:{main:maxCount(rows,"main"),malefic:maxCount(rows,"mal"),direct_item_count:maxCount(rows,"direct")},observations:o.seen.length,cost:o.cost,left:o.left,trace:o.trace,duplicates:s.dups,foreign:s.foreign};}
export async function runB({cells=m.cells,budget=12,foreign=[]}={}){const o=observer({cells,budget,foreign}),s=store();if(foreign.length)s.add(o.foreign("same-name foreign-source substitution"));let found=[],first=null;for(let i=0;i<12;i++){const c=read(o,s,i,"B sequential scan; inspect next cell only");if(!c)break;const now=patterns(s,o);if(!first&&now.length)first={at:{site:i,branch:branches[i]},patterns:now.map(p=>p.id+"@"+p.branch)};found=now;if(found.some(p=>p.id==="HUAJI_FLANKED_BY_YANG_TUO")&&found.some(p=>p.id==="FIRE_BELL_TRINE_GEOMETRY"))break;}const refs=found.flatMap(p=>[...p.core,...p.modifier]),unique=[...new Map(refs.map(x=>[x,x])).values()];return {method:"B",inputHash:o.inputHash,permissionHash:o.permissionHash,budget:o.budget,patterns:found,first,observations:o.seen.length,cost:o.cost,left:o.left,trace:o.trace,duplicates:s.dups,foreign:s.foreign,support:{occurrences:refs.length,unique_ids:unique,unique_count:unique.length,shared:[...new Set(refs.filter((x,i)=>refs.indexOf(x)!==i))]}};}
export async function runC({cells=m.cells,budget=12,foreign=[]}={}){const o=observer({cells,budget,foreign}),s=store();if(foreign.length)s.add(o.foreign("same-name foreign-source substitution"));let start=null,first=null,second=null,affected=null;
  for(let i=0;i<12;i++){const c=read(o,s,i,"C R1: inspect next cell for transformed main star");if(!c)break;if(!c.facts.some(f=>f.kind==="transformation"&&f.star==="天机"&&f.value==="化忌"))continue;
    let last=null;for(const p of [mod(i-1),mod(i+1)])if(!o.seen.includes(p)){const x=read(o,s,p,"C R1: verify adjacent flank position");if(x)last={site:p,branch:branches[p]};}
    const st=flanked(s,o,i);if(!st)continue;start={site:i,branch:branches[i],pattern:st};
    for(const off of m.geometry.affected_order_offsets){const target=mod(i+off),p=fireBell(s,o,target);if(!p)continue;second=p;const trig=last??{site:i,branch:branches[i]};const ev=[...o.trace].reverse().find(t=>t.action==="OBSERVE_CELL"&&t.cost===1&&t.position.site===trig.site);first={trigger:trig,step:ev?.step,target:{site:target,branch:branches[target]},evidence:[...st.core,...p.core]};if(!o.seen.includes(target))read(o,s,target,"C R2: confirm first affected position");const te=[...o.trace].reverse().find(t=>t.action==="OBSERVE_CELL"&&t.cost===1&&t.position.site===target);affected={site:target,branch:branches[target],offset:off,step:te?.step};break;}
    if(!second)for(const off of m.geometry.affected_order_offsets){const target=mod(i+off);if(!o.seen.includes(target))read(o,s,target,"C R2: follow next affected position +"+off);const p=fireBell(s,o,target);if(p){second=p;first={trigger:{site:target,branch:branches[target]},target:{site:target,branch:branches[target]},offset:off,evidence:p.core};affected={site:target,branch:branches[target],offset:off};break;}}
    break;
  }
  const primaryCost=o.cost,before={seen:o.seen,facts:hash(s.all())};let withdrawal=null,reverse=null;if(start&&second){withdrawal=o.withdraw(branches[start.site],second.branch);for(const off of m.geometry.affected_order_offsets){const p=mod(second.site+off),x=flanked(s,o,p);if(x){reverse=x;break;}}}
  const refs=[...(start?.pattern.core??[]),...(start?.pattern.modifier??[]),...(second?.core??[]),...(reverse?.core??[])],unique=[...new Map(refs.map(x=>[x,x])).values()];
  return {method:"C",inputHash:o.inputHash,permissionHash:o.permissionHash,budget:o.budget,start,second,first_second_reason:first,first_affected_confirmation:affected,withdrawal,reverse,ranking:{bidirectional_reachability:Boolean(second&&reverse),priority_status:"UNRANKED",first_start_rank_discriminating_observation:null},withdrawal_preserved:withdrawal?.unchanged??null,observed_before_withdraw:before.seen,fact_hash_before_withdraw:before.facts,primary_cost:primaryCost,observations:o.seen.length,cost:o.cost,left:o.left,trace:o.trace,duplicates:s.dups,foreign:s.foreign,support:{occurrences:refs.length,unique_ids:unique,unique_count:unique.length}};
}
