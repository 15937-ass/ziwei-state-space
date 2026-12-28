const stable = x => {
  if (Array.isArray(x)) return x.map(stable);
  if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])]));
  return x;
};
const equal = (a,b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));
export function baseStarName(name) { return name.replace(/化(禄|权|科|忌)$/,""); }
export function canonicalFacts(obs) {
  const map=new Map();
  for (const f of obs.facts) {
    const t=[f.name,f.layer,f.period,f.site,f.value];
    map.set(JSON.stringify(t),t);
  }
  return [...map.values()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
function endpoint(f,withTime=true) {
  return JSON.stringify(withTime?[f.name,f.layer,f.period,f.site]:[f.name,f.layer,f.site]);
}
export function pairRelations(obs,mode="full") {
  const fs=canonicalFacts(obs).map(t=>({name:t[0],layer:t[1],period:t[2],site:t[3],value:t[4]}));
  const out=new Set();
  for(let i=0;i<fs.length;i++) for(let j=i+1;j<fs.length;j++) {
    const a=fs[i],b=fs[j],d=(a.site-b.site+12)%12;
    const ends=[endpoint(a,mode!=="no_time"),endpoint(b,mode!=="no_time")].sort();
    if(a.site===b.site) out.add("CO|"+ends.join("|"));
    if(d===6) out.add("OP|"+ends.join("|"));
    if(d===1||d===11) out.add("ADJ|"+ends.join("|"));
    if(mode!=="no_time" && baseStarName(a.name)===baseStarName(b.name) && (a.layer!==b.layer||a.period!==b.period)) {
      const cross=[baseStarName(a.name),JSON.stringify([a.layer,a.period]),JSON.stringify([b.layer,b.period])].sort();
      out.add("CROSS_TIME|"+cross.join("|"));
    }
  }
  return [...out].sort();
}
export function representationKey(obs,mode) {
  const facts=canonicalFacts(obs), stars=[...new Set(facts.map(x=>baseStarName(x[0])))].sort();
  if(mode==="star") return JSON.stringify(stars);
  if(mode==="role") return JSON.stringify(obs.role);
  if(mode==="star_role") return JSON.stringify({stars,role:obs.role});
  if(mode==="no_position") {
    const reduced=[...new Set(facts.map(x=>JSON.stringify([x[0],x[1],x[2],x[4]])))].sort();
    return JSON.stringify({stars,role:obs.role,currentPeriod:obs.currentPeriod,facts:reduced});
  }
  if(mode==="no_time") {
    const reduced=[...new Set(facts.map(x=>JSON.stringify([x[0],x[1],x[3],x[4]])))].sort();
    return JSON.stringify({stars,role:obs.role,facts:reduced,relations:pairRelations(obs,"no_time")});
  }
  if(mode==="no_derived") return JSON.stringify({stars,role:obs.role,currentPeriod:obs.currentPeriod,facts});
  if(mode==="full") return JSON.stringify({stars,role:obs.role,currentPeriod:obs.currentPeriod,facts,relations:pairRelations(obs,"full")});
  throw new Error("unknown representation mode: "+mode);
}
function atomState(fs,a) {
  const rows=fs.filter(f=>f.name===a.name&&f.layer===a.layer&&f.period===a.period&&f.site===a.site);
  if(!rows.length) return "U";
  const vals=new Set(rows.map(x=>x.value));
  if(vals.has("C")||(vals.has("T")&&vals.has("F"))) return "C";
  if(vals.has("F")) return "F";
  return vals.has("T")?"T":"U";
}
function relationOK(p) {
  if(p.type==="COLOCATED") return new Set((p.members||[]).map(x=>x.site)).size===1;
  if(p.type==="OPPOSITE") return (p.a.site-p.b.site+12)%12===6;
  if(p.type==="FLANKED") return (p.left.site-p.center.site+12)%12===11&&(p.right.site-p.center.site+12)%12===1;
  if(p.type==="PAIR_AROUND_SITE") return (p.left.site-p.centerSite+12)%12===11&&(p.right.site-p.centerSite+12)%12===1;
  return false;
}
export function evaluateClaim(cl,obs,kind) {
  if(cl.role!==obs.role) return "X";
  const states=cl.atoms.map(a=>atomState(obs.facts,a));
  if(states.includes("C")) return "C";
  if(states.includes("F")) return "F";
  if(states.includes("U")) return "U";
  if((cl.predicates||[]).some(p=>!relationOK(p))) return "C";
  if(kind==="structural") return "STRUCTURE_ONLY";
  if(kind==="fact") return "FACT_ONLY";
  if(kind==="condition") return "CONDITION_ONLY";
  if(kind==="candidate") return "U";
  return "T";
}
function profileFromLabels(labels,claimMap) {
  const kinds=Object.fromEntries(claimMap.map(x=>[x.reasonKey,x.correctedKind]));
  const counts={};
  for(const [k,v] of Object.entries(labels)) {
    if(v==="X") continue;
    const key=(kinds[k]||"unknown")+":"+v;
    counts[key]=(counts[key]||0)+1;
  }
  return Object.entries(counts).sort((a,b)=>a[0].localeCompare(b[0]));
}
function ceiling(samples,labels,profiles,mode,profileMode) {
  const buckets=new Map();
  for(const s of samples) {
    const k=representationKey(s.observation,mode);
    const v=profileMode?JSON.stringify(profiles[s.id]):JSON.stringify(stable(labels[s.id]));
    if(!buckets.has(k)) buckets.set(k,new Map());
    const m=buckets.get(k); m.set(v,(m.get(v)||0)+1);
  }
  let upper=0,collisionGroups=0,collisionSamples=0;
  for(const m of buckets.values()) {
    upper+=Math.max(...m.values());
    if(m.size>1) { collisionGroups++; collisionSamples+=[...m.values()].reduce((a,b)=>a+b,0); }
  }
  return {groups:buckets.size,upper,total:samples.length,errors:samples.length-upper,accuracy:upper/samples.length,collisionGroups,collisionSamples};
}
function leaveOneOut(samples,labels,profiles,audit,mode,caseHoldout,profileMode) {
  let covered=0,correct=0,ties=0; const byCase={};
  for(const s of samples) {
    const k=representationKey(s.observation,mode);
    const target=profileMode?JSON.stringify(profiles[s.id]):JSON.stringify(stable(labels[s.id]));
    const caseId=audit.sampleMeta[s.id].originalCase;
    const train=samples.filter(t=>t.id!==s.id&&representationKey(t.observation,mode)===k&&(!caseHoldout||audit.sampleMeta[t.id].originalCase!==caseId));
    if(!train.length) continue;
    const votes=new Map();
    for(const t of train) {
      const v=profileMode?JSON.stringify(profiles[t.id]):JSON.stringify(stable(labels[t.id]));
      votes.set(v,(votes.get(v)||0)+1);
    }
    const max=Math.max(...votes.values()), winners=[...votes.entries()].filter(x=>x[1]===max);
    if(winners.length!==1) { ties++; continue; }
    covered++; const hit=winners[0][0]===target; if(hit) correct++;
    byCase[caseId]??={covered:0,correct:0,total:0};
    byCase[caseId].covered++; byCase[caseId].correct+=Number(hit); byCase[caseId].total++;
  }
  return {covered,correct,total:samples.length,coverage:covered/samples.length,accuracy:covered?correct/covered:null,ties,byCase};
}
export function runE185(fixture,audit,source) {
  const claimMap=audit.claimMap;
  const mapByClaim=new Map(claimMap.map(x=>[x.originalCase+"|"+x.originalClaim,x]));
  const labels={},oracleDiffs=[]; let oracleCells=0;
  for(const sample of fixture.samples) {
    const originalCase=audit.sampleMeta[sample.id].originalCase;
    const sourceCase=source.cases.find(c=>c.id===originalCase);
    const out={};
    for(const cl of sourceCase.claims) {
      const m=mapByClaim.get(sourceCase.id+"|"+cl.id);
      out[m.reasonKey]=evaluateClaim(cl,sample.observation,m.correctedKind||cl.kind);
      oracleCells++;
    }
    labels[sample.id]=out;
    if(!equal(out,audit.labels[sample.id])) oracleDiffs.push({sample:sample.id,actual:out,expected:audit.labels[sample.id]});
  }
  const profiles=Object.fromEntries(fixture.samples.map(s=>[s.id,profileFromLabels(labels[s.id],claimMap)]));
  const modes=["star","role","star_role","full","no_position","no_time","no_derived"];
  const representationKeys={};
  for(const s of fixture.samples) representationKeys[s.id]=Object.fromEntries(modes.map(m=>[m,representationKey(s.observation,m)]));
  const ceilings={},loo={};
  for(const m of modes) {
    ceilings[m]={exact:ceiling(fixture.samples,labels,profiles,m,false),profile:ceiling(fixture.samples,labels,profiles,m,true)};
    loo[m]={
      groupExact:leaveOneOut(fixture.samples,labels,profiles,audit,m,false,false),
      groupProfile:leaveOneOut(fixture.samples,labels,profiles,audit,m,false,true),
      caseExact:leaveOneOut(fixture.samples,labels,profiles,audit,m,true,false),
      caseProfile:leaveOneOut(fixture.samples,labels,profiles,audit,m,true,true)
    };
  }
  const sourceRows=source.cases.flatMap(c=>c.facts.map(f=>({...f,sourceCase:c.id})));
  const physical=new Map();
  for(const f of sourceRows) physical.set(JSON.stringify([f.chart||f.sourceCase,f.name,f.layer,f.period,f.site,f.value]),f);
  const positionGroups=new Map();
  for(const f of sourceRows) {
    const k=JSON.stringify([f.name,f.layer,f.period,f.value]);
    if(!positionGroups.has(k)) positionGroups.set(k,[]);
    positionGroups.get(k).push(f);
  }
  const positionPairs=[];
  for(const [k,arr] of positionGroups) {
    const unique=arr.filter((x,i)=>arr.findIndex(y=>y.sourceCase===x.sourceCase&&y.site===x.site)===i);
    for(let i=0;i<unique.length;i++) for(let j=i+1;j<unique.length;j++) {
      if(unique[i].sourceCase!==unique[j].sourceCase&&unique[i].site!==unique[j].site) {
        positionPairs.push({identity:JSON.parse(k),a:{case:unique[i].sourceCase,site:unique[i].site},b:{case:unique[j].sourceCase,site:unique[j].site}});
      }
    }
  }
  const rolesByAtom=new Map();
  for(const c of source.cases) for(const cl of c.claims) for(const at of cl.atoms) {
    const k=JSON.stringify([at.name,at.layer,at.period,at.site]);
    if(!rolesByAtom.has(k)) rolesByAtom.set(k,new Set());
    rolesByAtom.get(k).add(cl.role);
  }
  const roleMatchedPositionPairs=[];
  for(const [k,arr] of positionGroups) {
    const unique=arr.filter((x,i)=>arr.findIndex(y=>y.sourceCase===x.sourceCase&&y.site===x.site)===i);
    for(let i=0;i<unique.length;i++) for(let j=i+1;j<unique.length;j++) {
      if(unique[i].sourceCase!==unique[j].sourceCase&&unique[i].site!==unique[j].site) {
        const ra=rolesByAtom.get(JSON.stringify([unique[i].name,unique[i].layer,unique[i].period,unique[i].site]))||new Set();
        const rb=rolesByAtom.get(JSON.stringify([unique[j].name,unique[j].layer,unique[j].period,unique[j].site]))||new Set();
        const shared=[...ra].filter(x=>rb.has(x));
        if(shared.length) roleMatchedPositionPairs.push({identity:JSON.parse(k),sharedRoles:shared});
      }
    }
  }
  const reversed=fixture.samples.filter(s=>equal(representationKey(s.observation,"full"),representationKey({...s.observation,facts:[...s.observation.facts].reverse()},"full"))).length;
  const duplicateKey=fixture.samples.filter(s=>{
    const fs=s.observation.facts;
    return equal(representationKey(s.observation,"full"),representationKey({...s.observation,facts:[...fs,fs[0]]},"full"));
  }).length;
  let duplicateLabels=0;
  for(const s of fixture.samples) {
    const originalCase=audit.sampleMeta[s.id].originalCase, c=source.cases.find(x=>x.id===originalCase);
    const o={...s.observation,facts:[...s.observation.facts,s.observation.facts[0]]}, out={};
    for(const cl of c.claims) { const m=mapByClaim.get(c.id+"|"+cl.id); out[m.reasonKey]=evaluateClaim(cl,o,m.correctedKind||cl.kind); }
    if(equal(out,labels[s.id])) duplicateLabels++;
  }
  const conflictSamples=fixture.samples.filter(s=>s.variant==="conflict");
  const conflict={
    samples:conflictSamples.length,
    retainedBoth:conflictSamples.filter(s=>{
      const a=audit.sampleMeta[s.id].changedAtom;
      const rows=canonicalFacts(s.observation).filter(t=>t[0]===a.name&&t[1]===a.layer&&t[2]===a.period&&t[3]===a.site);
      const vals=new Set(rows.map(t=>t[4]));
      return vals.has("T")&&vals.has("F");
    }).length,
    oracleC:conflictSamples.filter(s=>Object.values(labels[s.id]).includes("C")).length
  };
  const globalClaims=source.cases.flatMap(c=>c.claims.map(cl=>({caseId:c.id,claim:cl,meta:mapByClaim.get(c.id+"|"+cl.id)})));
  const globalBankForeignCandidates=[];
  for(const s of fixture.samples) {
    const expectedCase=audit.sampleMeta[s.id].originalCase;
    const foreign=globalClaims.filter(x=>x.claim.role===s.observation.role&&x.caseId!==expectedCase)
      .map(x=>({caseId:x.caseId,key:x.meta.reasonKey,state:evaluateClaim(x.claim,s.observation,x.meta.correctedKind||x.claim.kind)}))
      .filter(x=>x.state!=="X");
    if(foreign.length) globalBankForeignCandidates.push({sample:s.id,expectedCase,role:s.observation.role,foreignCandidates:foreign});
  }
  return {
    runs:{oracleLabels:labels,profiles,representationKeys,globalBankForeignCandidates,positionPairs},
    checks:{
      samples:fixture.samples.length,oracleCells,oracleDiffs,
      sourceFacts:{raw:sourceRows.length,uniquePhysical:physical.size,cases:source.cases.length},
      ceilings,loo,
      position:{crossCasePairs:positionPairs.length,distinctIdentities:new Set(positionPairs.map(x=>JSON.stringify(x.identity))).size,roleMatchedPairs:roleMatchedPositionPairs.length,examples:positionPairs},
      invariance:{reorderedKeys:reversed,total:fixture.samples.length,duplicateKeys:duplicateKey,duplicateStates:duplicateLabels,conflict},
      globalBankForeignCandidates,noFoldUsed:true,conditionalExecutor:true
    }
  };
}
