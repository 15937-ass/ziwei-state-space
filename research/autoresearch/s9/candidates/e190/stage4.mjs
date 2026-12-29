import {base,sourceCatalog} from './source_catalog.mjs';
import {makeView,cold} from './cold.mjs';
import {layoutResolution} from './constraints.mjs';
import {syntheticCatalog} from './stage4_fixture.mjs';
// Audit-side fixed-case contract; no strategy receives catalogs.
// Rule grants are versioned independently from observations.
const {chart,decade,A,B}=base;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const key=x=>JSON.stringify(canonical(x)),sort=xs=>[...new Set(xs)].sort(),eq=(a,b)=>key(a)===key(b);
const book='7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2';
const grants=[['anchor','初57–58 第45条及218年期'],['role','初57–58 第45条 宫职逆排'],['ji','初39干表'],['liu','初39–40禄羊陀'],['chronology','初218翌年及E138直接年序'],['layout','E047 十二局 b94b27ab48dbee697d176c508e3445142670520a']].map(([id,anchor])=>Object.freeze({id,anchor,version:book,scope:'E190-fixed-58-59'}));
const pinnedRules=new Map(grants.map(r=>[r.id,key(r)]));
export const ruleCatalog=Object.freeze(grants);
const payload=r=>{const {id,source,...x}=r;return x;};
const visible=(r,p)=>r.chart===chart&&(r.layer==='P'&&r.period==='fixed'||r.layer==='D'&&r.period===decade||r.layer==='Y'&&(r.period===p||p===B&&r.period===A&&r.kind==='anchor'));
const expectedAnchors={ [decade]:['D','辛','酉',9,null],[A]:['Y','壬','戌',10,58],[B]:['Y','癸','亥',11,59]};
const validAnchor=r=>{const t=expectedAnchors[r.period];return t&&eq([r.layer,r.stem,r.branch,r.site,r.cycle??null],t)&&r.sourcePeriod===r.period&&r.observedPeriod===(r.layer==='D'?'fixed':r.period)&&['T','F','U','C'].includes(r.value);};
function makeAuditEvaluator(catalog){
 const pinned=new Map(catalog.map(r=>[r.token,key(r)]));
 return function evaluate(input,slots){
  if(input.chart!==chart||input.decade!==decade||![A,B].includes(input.period))throw Error('outside fixed E190 domain');
  const period=input.period,ruleGroups=new Map();
  for(const r of input.rules??[]){if(!ruleGroups.has(r.id))ruleGroups.set(r.id,[]);ruleGroups.get(r.id).push(r);}
  const allowed=new Set(),badRules=[];
  for(const [id,rs] of ruleGroups){if(pinnedRules.has(id)&&rs.every(r=>key(r)===pinnedRules.get(id)))allowed.add(id);else badRules.push(id);}
  const regGroups=new Map();
  for(const r of input.registry.filter(r=>visible(r,period))){if(!regGroups.has(r.token))regGroups.set(r.token,[]);regGroups.get(r.token).push(r);}
  const approved=new Map(),denied=[];
  for(const [t,rs] of regGroups){if(pinned.has(t)&&rs.every(r=>key(r)===pinned.get(t)))approved.set(t,rs[0]);else denied.push(t);}
  const rawRejected=[],byId=new Map();
  for(const r of input.rows.filter(r=>visible(r,period))){
   if(typeof r.id!=='string'||!r.id||!approved.has(r.token)||!eq(payload(r),payload(approved.get(r.token)))){rawRejected.push([r.id??null,'unauthorized_payload']);continue;}
   if(!byId.has(r.id))byId.set(r.id,new Map());byId.get(r.id).set(key(r),r);
  }
  const idConflicts=[],unique=[];
  for(const [id,m] of byId){if(m.size!==1)idConflicts.push(id);else unique.push([...m.values()][0]);}
  const tokenCount=new Map();for(const r of unique)tokenCount.set(r.token,(tokenCount.get(r.token)??0)+1);
  const duplicateTokens=sort([...tokenCount].filter(([,n])=>n>1).map(([t])=>t));
  const admitted=unique.filter(r=>!duplicateTokens.includes(r.token)).sort((a,b)=>a.id.localeCompare(b.id));
  const withheld=[],anchorStatus=[],representatives=[];
  for(const t of [decade,...(period===B?[A,B]:[A])]){
   const rows=admitted.filter(r=>r.kind==='anchor'&&r.period===t);
   const valid=rows.filter(validAnchor),positive=valid.filter(r=>r.value==='T'),negative=valid.filter(r=>r.value==='F'||r.value==='C');
   for(const r of rows.filter(r=>!validAnchor(r)))rawRejected.push([r.id,'invalid_anchor']);
   if(!allowed.has('anchor')){withheld.push(...valid.map(r=>r.id));anchorStatus.push({period:t,state:'U',ids:[],conflictIds:[]});continue;}
   const conflict=valid.some(r=>r.value==='C')||positive.length>0&&negative.length>0;
   const state=conflict?'C':positive.length?'T':negative.length?'F':'U';
   anchorStatus.push({period:t,state,ids:valid.map(r=>r.id).sort(),conflictIds:conflict?sort([...positive,...negative].map(r=>r.id)):[]});
   if(state==='T')representatives.push(positive[0]);
  }
  const anchorT=t=>anchorStatus.some(r=>r.period===t&&r.state==='T');
  const kept=[...representatives];
  for(const r of admitted){
   if(r.kind==='anchor'||r.kind==='link')continue;
   if((r.kind==='ji'||r.kind==='liu')&&!allowed.has(r.kind)||!allowed.has('anchor')&&(r.layer==='D'||r.layer==='Y')&&!['mention','disputed'].includes(r.kind)){withheld.push(r.id);continue;}
   kept.push(r);
  }
  const v=makeView({chart,decade,period,rows:kept,registry:[...approved.values()]});
  const strategy={...v.strategy,yearRoot:allowed.has('role')?v.strategy.yearRoot:null};
  const noLayout=()=>({status:'U',candidates:[],confirmedRoot:null,evidenceIds:[],conflictIds:[],rejected:[],reason:'rule_not_authorized'});
  const out=cold(strategy,slots,allowed.has('layout')?layoutResolution:noLayout);
  // Group states are raw observations. Only supportIds licenses claims.
  // A stem identifies its carrier, but a supplied position needs layout evidence too.
  const carrierPosition=[],blocked=new Set(out.blockedIds);
  if(!allowed.has('layout'))for(const r of strategy.rows.filter(r=>r.kind==='star'))blocked.add(r.id);
  for(const r of strategy.rows.filter(r=>r.kind==='ji'&&r.value==='T')){
   let state='U';
   if(r.site!==null&&allowed.has('layout')&&out.layout.status!=='C'&&out.layout.candidates.length){
    const hits=out.layout.candidates.filter(z=>slots.some(s=>s.z===z&&s.p===[...'子丑寅卯辰巳午未申酉戌亥'][r.site]&&s.g.split('+').includes(r.star))).length;
    state=hits===0?'C':hits===out.layout.candidates.length?'T':'U';
   }
   carrierPosition.push({id:r.id,site:r.site,state});
   if(r.site!==null&&state!=='T')blocked.add(r.id);
  }
  let chronology='U',linkEvidence=[];
  const links=admitted.filter(r=>r.kind==='link');
  if(!allowed.has('chronology')||!allowed.has('anchor'))withheld.push(...links.map(r=>r.id));
  else if(period===B&&anchorT(A)&&anchorT(B)){
   const valid=links.filter(r=>r.layer==='Y'&&r.period===B&&r.sourcePeriod===B&&r.observedPeriod===B&&r.to===B&&['T','F','U','C'].includes(r.value));
   for(const r of links.filter(r=>!valid.includes(r)))rawRejected.push([r.id,'invalid_link']);
   linkEvidence=sort(valid.filter(r=>r.value!=='U').map(r=>r.id));
   chronology=valid.some(r=>r.value==='C'||r.value==='F'||r.value==='T'&&(r.from!==A||r.delta!==1))?'C':valid.some(r=>r.value==='T')?'T':'U';
  }
  const audit={...v.audit,rejected:[...v.audit.rejected,...rawRejected].sort((a,b)=>key(a).localeCompare(key(b))),idConflicts:sort(idConflicts),duplicateTokens,chronology,linkEvidence};
  return {...out,supportIds:out.supportIds.filter(id=>!blocked.has(id)),blockedIds:sort([...blocked]),audit,authority:{denied:sort(denied)},rules:{allowed:sort([...allowed]),denied:sort(badRules),withheld:sort(withheld)},anchorStatus,carrierPosition};
 };
}
export const evaluate=makeAuditEvaluator(sourceCatalog);
// Only this frozen test catalog is accepted here, no caller-supplied authority factory.
const test=makeAuditEvaluator([...sourceCatalog,...syntheticCatalog]);
export const evaluateSynthetic=(input,slots)=>({...test(input,slots),testOnly:true});
