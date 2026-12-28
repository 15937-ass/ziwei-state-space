import { retrieve as legacyRetrieve } from "./e184_retrieval.mjs";

const QUESTION = "回原页核对该解释是否有明确承接语句。";
const clone = x => JSON.parse(JSON.stringify(x));
function stable(x) {
  if (Array.isArray(x)) return x.map(stable);
  if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map(k => [k, stable(x[k])]));
  return x;
}
function equal(a,b) { return JSON.stringify(stable(a)) === JSON.stringify(stable(b)); }
function diff(a,b,path="$",out=[]) {
  if (equal(a,b)) return out;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    if (Array.isArray(a)) {
      if (a.length !== b.length) out.push({path:path+".length",actual:a.length,expected:b.length});
      for (let i=0;i<Math.min(a.length,b.length);i++) diff(a[i],b[i],path+"["+i+"]",out);
    } else {
      for (const k of new Set([...Object.keys(a),...Object.keys(b)])) {
        if (!(k in a) || !(k in b)) out.push({path:path+"."+k,actual:a[k],expected:b[k]});
        else diff(a[k],b[k],path+"."+k,out);
      }
    }
  } else out.push({path,actual:a,expected:b});
  return out;
}
function atomKey(a) { return [a.layer,a.period,a.name,a.site].join("|"); }
function factsFor(q,groups) { return q.visibleFacts || groups[q.group] || []; }
function scopeMatches(q,r) {
  if (r.group !== q.group || r.object !== q.object) return false;
  if (r.layer === q.layer) return r.period === q.period;
  return r.layer === "N" && Array.isArray(q.includeLayers) && q.includeLayers.includes("N");
}
function stateOf(rows,a) {
  const matches = rows.filter(x => x.receipt === true && atomKey(x) === atomKey(a));
  if (!matches.length) return "U";
  const vals = new Set(matches.map(x => x.value));
  if (vals.has("C") || (vals.has("T") && vals.has("F"))) return "C";
  if (vals.has("F")) return "F";
  return vals.has("T") ? "T" : "U";
}
function focusMatches(q,r) {
  if (!q.focusNames.every(n => r.requires.some(a => a.name === n))) return false;
  const relationOK = q.focusRelations.every(req =>
    r.predicates.some(p => p.type === req.type && req.names.every(n => p.names.includes(n)))
  );
  if (!relationOK) return false;
  const qw=q.focusWords||[], rw=r.focusWords||[];
  if (rw.length && !rw.every(w => qw.includes(w))) return false;
  if (qw.length && !qw.every(w => ((r.anchor||"")+" "+rw.join(" ")).includes(w))) return false;
  return true;
}
function relationState(rows,r,p) {
  const atoms=p.names.map(n => r.requires.find(a => a.name === n));
  if (atoms.some(a => !a)) return "U";
  const states=atoms.map(a => stateOf(rows,a));
  if (states.includes("C")) return "C";
  if (states.includes("F")) return "F";
  if (states.includes("U")) return "U";
  let ok=true;
  if (p.type==="CO") ok=new Set(atoms.map(a=>a.site)).size===1;
  if (p.type==="OP") ok=(atoms[0].site-atoms[1].site+12)%12===6;
  if (p.type==="FL") ok=(atoms[1].site-atoms[0].site+12)%12===11 && (atoms[2].site-atoms[0].site+12)%12===1;
  if (p.type==="PA") ok=(atoms[0].site-Number(p.centerSite)+12)%12===11 && (atoms[1].site-Number(p.centerSite)+12)%12===1;
  return ok ? "T" : "C";
}
function verifiedAnchor(r,registry) {
  const a=registry[r.key];
  return !!(a && a.authorized && a.anchorText===r.anchor && r.anchor && r.anchor.trim());
}
export function evaluateRuleV2(q,r,groups,registry) {
  if (!scopeMatches(q,r) || !focusMatches(q,r)) return {key:r.key,state:"X",reason:"SCOPE_OR_FOCUS_MISMATCH",needs:[]};
  const rows=factsFor(q,groups), states=r.requires.map(a=>stateOf(rows,a));
  if (states.includes("C")) return {key:r.key,state:"C",reason:"CONFLICTING_FACT",needs:[]};
  if (states.includes("F")) return {key:r.key,state:"F",reason:"EXPLICIT_NEGATIVE",needs:[]};
  const missing=r.requires.filter((a,i)=>states[i]==="U");
  const predicates=r.predicates.map(p=>relationState(rows,r,p));
  if (predicates.includes("C")) return {key:r.key,state:"C",reason:"RELATION_CONTRADICTION",needs:[]};
  if (predicates.includes("F")) return {key:r.key,state:"F",reason:"RELATION_NEGATED",needs:[]};
  if (missing.length || predicates.includes("U")) return {key:r.key,state:"U",reason:"MISSING_PREREQUISITE",needs:missing};
  if (r.kind==="structural") return {key:r.key,state:"STRUCTURE_ONLY",reason:"GEOMETRY_NO_SEMANTIC_LICENSE",needs:[]};
  if (r.kind==="fact") return {key:r.key,state:"FACT_ONLY",reason:"FACT_NOT_INTERPRETATION",needs:[]};
  if (!r.anchor || !r.anchor.trim()) {
    return {key:r.key,state:"U",reason:r.kind==="candidate"?"NO_INDEPENDENT_TEXT_ANCHOR":"MISSING_TEXT_ANCHOR",needs:[{type:"TEXT_ANCHOR",question:QUESTION}]};
  }
  if (!verifiedAnchor(r,registry)) return {key:r.key,state:"U",reason:"UNVERIFIED_TEXT_ANCHOR",needs:[{type:"TEXT_ANCHOR",question:QUESTION}]};
  if (r.kind==="condition") return {key:r.key,state:"CONDITION_ONLY",reason:"BORROWING_PRECONDITION_ONLY",needs:[]};
  return {key:r.key,state:"T",reason:"SCOPED_TEXT_AND_VISIBLE_FACTS",needs:[]};
}
export function retrieveV2(q,mode,rules,groups,registry) {
  if (mode!=="direct") return legacyRetrieve(q,mode,rules,groups);
  return rules.map(r=>evaluateRuleV2(q,r,groups,registry)).filter(x=>x.state!=="X").sort((a,b)=>a.key.localeCompare(b.key));
}
function focusSignature(q) {
  return JSON.stringify([q.group,q.object,q.layer,q.period,[...q.focusNames].sort(),q.focusRelations.map(stable).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),[...(q.focusWords||[])].sort()]);
}
function metric(runs,mode,expected) {
  let hit=0,total=0,falsePos=0,exactQueries=0,outputs=0;
  for (const x of runs) {
    const want=expected[x.query]||[], arr=x[mode], got=arr.filter(y=>y.state!=="U").map(y=>y.key);
    outputs+=arr.length; total+=want.length;
    for (const k of want) if (got.includes(k)) hit++;
    for (const k of got) if (!want.includes(k)) falsePos++;
    if (JSON.stringify([...got].sort())===JSON.stringify([...want].sort())) exactQueries++;
  }
  return {hit,total,falsePos,exactQueries,queries:runs.length,outputs};
}
export function runE184(fixture,audit,expectedRuns,registry,samePageQuote) {
  const legacyRuns=fixture.queries.map(q=>({
    query:q.key,
    sourceOnly:legacyRetrieve(q,"source_only",fixture.rules,fixture.groups),
    topicPeriod:legacyRetrieve(q,"topic_period",fixture.rules,fixture.groups),
    direct:legacyRetrieve(q,"direct",fixture.rules,fixture.groups)
  }));
  const legacyDiff=diff(legacyRuns,expectedRuns);
  const runs=fixture.queries.map(q=>({
    query:q.key,
    sourceOnly:legacyRetrieve(q,"source_only",fixture.rules,fixture.groups),
    topicPeriod:legacyRetrieve(q,"topic_period",fixture.rules,fixture.groups),
    direct:retrieveV2(q,"direct",fixture.rules,fixture.groups,registry)
  }));
  const patched=clone(expectedRuns), q9=patched.find(x=>x.query==="q_9x4");
  if (q9?.direct?.[0]?.needs?.[0] && !q9.direct[0].needs[0].question) q9.direct[0].needs[0].question=QUESTION;
  const strictDiff=diff(runs,patched);
  const perQuery=runs.map(x=>{
    const d=x.direct;
    return {query:x.query,candidate:d.length,supported:d.filter(y=>y.state==="T").length,fact:d.filter(y=>y.state==="FACT_ONLY").length,structure:d.filter(y=>y.state==="STRUCTURE_ONLY").length,condition:d.filter(y=>y.state==="CONDITION_ONLY").length,pending:d.filter(y=>y.state==="U").length,negative:d.filter(y=>y.state==="F").length,conflict:d.filter(y=>y.state==="C").length,excludedScopeOrFocus:fixture.rules.length-d.length};
  });
  const totals=perQuery.reduce((a,x)=>{for(const k of Object.keys(x))if(k!=="query")a[k]=(a[k]||0)+x[k];return a;},{});
  const candidateRows=fixture.queries.map(q=>({query:q.key,eligible:fixture.rules.filter(r=>scopeMatches(q,r)&&focusMatches(q,r)).map(r=>r.key)}));
  const focusMap=new Map();
  for (const q of fixture.queries) { const k=focusSignature(q); if(!focusMap.has(k)) focusMap.set(k,[]); focusMap.get(k).push(q.key); }
  const nonUniqueFocusGroups=[...focusMap.entries()].map(([signature,queries])=>({queries,candidates:candidateRows.find(x=>x.query===queries[0]).eligible})).filter(x=>x.candidates.length>1);
  const qmap=Object.fromEntries(fixture.queries.map(q=>[q.key,q]));
  const before=runs.find(x=>x.query==="q_5h2").direct.filter(x=>["r_p6f3","r_a9j5"].includes(x.key));
  const after=runs.find(x=>x.query==="q_6v3").direct.filter(x=>["r_p6f3","r_a9j5"].includes(x.key));
  const fakeRules=clone(fixture.rules), fakeRule=fakeRules.find(x=>x.key==="r_e4m1"); fakeRule.anchor="伪造：原位福德直接承接迁移解释。";
  const fakeAnchor=evaluateRuleV2(qmap.q_3n8,fakeRule,fixture.groups,registry);
  const samePageRules=clone(fixture.rules), samePageRule=samePageRules.find(x=>x.key==="r_a9j5"); samePageRule.anchor=samePageQuote;
  const samePage=evaluateRuleV2(qmap.q_6v3,samePageRule,fixture.groups,registry);
  const noReceiptGroups=clone(fixture.groups); (noReceiptGroups.g_02||[]).forEach(x=>x.receipt=false);
  const emptyReceipt=evaluateRuleV2(qmap.q_3n8,fixture.rules.find(x=>x.key==="r_e4m1"),noReceiptGroups,registry);
  const wrongRule=clone(fixture.rules.find(x=>x.key==="r_e4m1")); wrongRule.group="g_03";
  const wrongCase=evaluateRuleV2(qmap.q_3n8,wrongRule,fixture.groups,registry);
  const restoredE4=evaluateRuleV2(qmap.q_3n8,fixture.rules.find(x=>x.key==="r_e4m1"),fixture.groups,registry);
  const restoredA9=evaluateRuleV2(qmap.q_6v3,fixture.rules.find(x=>x.key==="r_a9j5"),fixture.groups,registry);
  const unlicensed=evaluateRuleV2(qmap.q_9x4,fixture.rules.find(x=>x.key==="r_h5q9"),fixture.groups,registry);
  const checks={
    legacyDiff,strictDiff,
    methodMetrics:{
      sourceOnly:metric(runs,"sourceOnly",audit.expected),
      topicPeriod:metric(runs,"topicPeriod",audit.expected),
      direct:metric(runs,"direct",audit.expected)
    },
    totals,perQuery,
    sameQuestionDifferentEvidence:{
      sameQuestion:qmap.q_5h2.question===qmap.q_6v3.question,
      sameScope:["group","object","layer","period"].every(k=>qmap.q_5h2[k]===qmap.q_6v3[k]),
      visibleFactCounts:[qmap.q_5h2.visibleFacts.length,qmap.q_6v3.visibleFacts.length],
      before,after
    },
    multiCandidateQueryCount:candidateRows.filter(x=>x.eligible.length>1).length,
    nonUniqueFocusGroups,
    controls:{
      fakeNonemptyAnchor:fakeAnchor,
      samePageRealUnrelatedSentence:samePage,
      emptyReceipt,wrongCase,
      restored:{e4m1:restoredE4,a9j5:restoredA9},
      unlicensedCandidate:unlicensed
    },
    anchorRegistryCount:Object.keys(registry).length
  };
  return {runs,checks};
}
