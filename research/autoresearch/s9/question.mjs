import {area,normalize,inspect,triAnd,triOr} from './core.mjs';
const unknown=reason=>({v:"U",rows:[],reason});
const blocked=(reason,rows=[])=>({v:"F",rows,reason});
const yes=(reason,rows)=>({v:"T",rows,reason});
const positive=rows=>rows.filter(x=>x.value==="T");
const unique=x=>[...new Set(x)];
function rootContext(q,a,chart){
 if(!q.goal)return {error:"missing_question_target"};
 if(typeof chart!=="string"||!chart.trim())return {error:"missing selected chart identity"};
 if(q.layer!=="Y"||q.role!=="life")return {error:"requested layer/role outside this rule subset"};
 const y=a.annual;
 if(!y||y.layer!==q.layer||y.period!==q.period||y.chart!==chart||!y.source||!Number.isInteger(y.root)||y.root<0||y.root>11)return {error:"missing matching annual life anchor"};
 return {center:y.root,view:area(y.root),annual:y,fixed:{layer:"P",period:"fixed"},year:{layer:"Y",period:q.period}};
}
function one(raw,scope,name,sites){
 const x=inspect(raw,scope,{dnf:[[{names:[name],sites}]]},[]);
 const rows=x.evidence.filter(r=>r.name===name);
 if(x.v==="C")return {v:"C",rows,reason:"conflicting placement or explicit sign"};
 if(x.v==="T")return yes("visible placement",rows.filter(r=>sites.includes(r.site)&&r.value==="T"));
 if(x.v==="F")return blocked("explicit negative at all queried sites",rows);
 // Fixed chart and scoped transformations are each single-placement per carrier.
 const known=positive(rows).filter(r=>r.site!==null);
 if(known.length&&known.every(r=>!sites.includes(r.site)))return blocked("observed placement outside permitted sites; blocks this path only",known);
 return unknown("missing "+name+" at permitted site");
}
function conjunct(xs,reason){return {v:triAnd(xs.map(x=>x.v)),rows:normalize(xs.flatMap(x=>x.rows)),reason,parts:xs}}
function evaluate(c,raw,ctx,rulebook){
 const sites=c.where==="center"?[ctx.center]:ctx.view;
 if(c.op==="star")return one(raw,ctx.fixed,c.name,sites);
 if(c.op==="pair"){
  const tries=sites.map(site=>conjunct(c.names.map(n=>one(raw,ctx.fixed,n,[site])),"same site "+site));
  const v=triOr(tries.map(x=>x.v));
  return {v,rows:normalize(tries.filter(x=>x.v===v).flatMap(x=>x.rows)),reason:"same fixed palace; no decade/year Lu substitution",parts:tries};
 }
 if(c.op==="centerPair"){
  if(!c.sites.includes(ctx.center))return blocked("center outside specified branches");
  return conjunct(c.names.map(n=>one(raw,ctx.fixed,n,[ctx.center])),"co-located primary stars in annual life");
 }
 if(c.op==="carrier"){
  const stem=ctx.annual.stem,idx=rulebook.carrier.stems.indexOf(stem??"");
  const valid=typeof stem==="string"&&stem.length===1&&idx>=0;
  const stemProof=!valid?unknown("missing/invalid stem"):rulebook.carrier.ke[idx]===c.name?yes("stem table confirms Ke carrier",[]):blocked("stem table selects another Ke carrier");
  return conjunct([stemProof,one(raw,ctx.fixed,c.name,sites),one(raw,ctx.year,c.name+"化科",sites)],"carrier, fixed position, annual Ke and stem all required");
 }
 throw Error("unknown condition "+c.op);
}
function conciseClaim(r,x){
 return {id:r.id,claim:r.claim,scope:r.scope,strength:r.strength??"reason_limit_only",source:r.source,limit:r.limit,evidence:x.rows,conditions:x.conditions};
}
/** Query is neutral target/role/layer/period; no example id, expected answer, future observation, or outcome. */
export function answerQuestion({question={},anchors={},rows=[],chart,rulebook,budget=0}){
 const raw=typeof chart==="string"&&chart.trim()?normalize(rows.filter(r=>r.chart===chart).map(({chart,...r})=>r)):[];
 const ctx=rootContext(question,anchors,chart);
 const candidates=rulebook.rules.filter(r=>r.goals.includes(question.goal));
 const evaluated=candidates.map(r=>{
  if(ctx.error)return {id:r.id,v:"U",rows:[],conditions:[],reason:ctx.error};
  const conditions=r.conditions.map(c=>evaluate(c,raw,ctx,rulebook)),x=conjunct(conditions,"complete rule conditions");
  return {id:r.id,v:x.v,rows:x.rows,conditions,reason:x.v==="T"?"conditions supported":x.v==="F"?"this reason inapplicable, not a global negative":x.v==="C"?"conflicting input":"necessary observations missing"};
 });
 const lookup=id=>candidates.find(r=>r.id===id);
 const supported=evaluated.filter(x=>x.v==="T"&&lookup(x.id).kind!=="limit").map(x=>conciseClaim(lookup(x.id),x));
 const limits=evaluated.filter(x=>x.v==="T"&&lookup(x.id).kind==="limit").map(x=>conciseClaim(lookup(x.id),x));
 const unresolved=c=>c.v==="T"||c.v==="F"?[]:c.parts?.length?c.parts.flatMap(unresolved):[{v:c.v,reason:c.reason}];
 const missing=evaluated.filter(x=>["U","C"].includes(x.v)).map(x=>({id:x.id,reason:x.reason,conditions:x.conditions.flatMap(unresolved)}));
 const next=ctx.error==="missing_question_target"?"clarify_target":ctx.error==="missing selected chart identity"?"select_chart":budget>0&&ctx.error==="missing matching annual life anchor"?"annual_anchor":budget>0&&!ctx.error&&missing.length?{request:"resolve_or_observe",...missing[0]}:null;
 const stop=next?null:!candidates.length?"no authorized general clause for target; semantic bridge missing":ctx.error?ctx.error:supported.length?"bounded source-based answer; no outcome inference":limits.length?"reason boundary only; no positive answer to target":"no complete applicable source condition";
 return {target:question.goal??null,claims:supported,limits,evaluated,missing,next,stop,globalConclusion:"U",scopeAnchor:ctx.error?null:ctx.annual,rawCount:raw.length};
}
