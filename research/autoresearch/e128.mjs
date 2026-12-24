// E128: source-clause observation order, not medical or predictive reasoning.
import {readFileSync,writeFileSync} from 'node:fs';
function run(f){
 const T="T",U="U",N="F",actions=f.actions,rs=f.rules,mod=x=>(x+12)%12;
 const evaluate=obs=>Object.fromEntries(rs.map(r=>{const vals=Object.entries(r.requires).map(([a,v])=>obs[a]==null||obs[a]==="U"?U:obs[a]===v?T:N);return [r.id,vals.includes(N)?N:vals.includes(U)?U:T]}));
 const permutations=a=>a.length===0?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(y=>[x,...y]));
 const policies=permutations(actions).map(order=>({id:order.join(""),order}));
 policies.push({id:"adaptive",order:null});
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), rows=[];
 const support=x=>Object.keys(x).filter(k=>x[k]===T);
 function pick(obs,remaining){
   // target-agnostic uncertainty reduction over remaining source paths, equal-weight possible replies, not hidden facts.
   const prev=evaluate(obs);
   const alph={C:["bright","dark"],S:["harmonious","isolated"],M:["fallen_ji","auspicious"]};
   return [...remaining].sort((a,b)=>{
    const score=k=>alph[k].reduce((n,v)=>n+Object.entries(evaluate({...obs,[k]:v})).filter(([id,z])=>prev[id]===U&&z!==U).length,0)/alph[k].length;
    return score(b)-score(a)||actions.indexOf(a)-actions.indexOf(b);
   })[0];
 }
 for(const p of f.probes){
  const truth=evaluate(p);
  for(const policy of policies){
   let obs={},remaining=[...actions],steps=[];
   for(let budget=0;budget<=3;budget++){
    const current=evaluate(obs),known=Object.keys(truth).filter(k=>truth[k]!==U),positive=support(truth);
    const pathMatches=known.filter(k=>current[k]===truth[k]).length;
    const unsupported=support(current).filter(k=>truth[k]!==T);
    const notRetained=positive.filter(k=>current[k]!==T);
    // No global conflict resolution; retain both source paths and flag coexistence.
    const conflict=(current.S===T||current.A===T)&&(current.T===T||current.M===T);
    steps.push({budget,obs:{...obs},current,known:known.length,pathMatches,positive:positive.length,positiveRecall:positive.length-notRetained.length,unsupported,conflict,baseResolved:current.B===T||current.D===T,qualifiedResolved:current.R===T||current.T===T});
    if(budget<3){const a=policy.order?policy.order[budget]:pick(obs,remaining);obs[a]=p[a];remaining=remaining.filter(k=>k!==a)}
   }
   rows.push({id:p.id,policy:policy.id,steps});
  }
 }
 const checks=f.manual.map(([id,k,want])=>({id,k,want,actual:evaluate(f.probes.find(p=>p.id===id))[k]}));
 const summaries=Object.fromEntries(policies.map(({id})=>[id,[0,1,2,3].map(b=>{
  const a=rows.filter(r=>r.policy===id).map(r=>r.steps[b]);return {budget:b,known:a.reduce((n,x)=>n+x.known,0),matches:a.reduce((n,x)=>n+x.pathMatches,0),positives:a.reduce((n,x)=>n+x.positive,0),recall:a.reduce((n,x)=>n+x.positiveRecall,0),unsupported:a.reduce((n,x)=>n+x.unsupported.length,0),base:a.filter(x=>x.baseResolved).length,qualified:a.filter(x=>x.qualifiedResolved).length,conflicts:a.filter(x=>x.conflict).length};
 })]));
 const controls=f.probes.map(p=>{const v=evaluate(p),d=evaluate({...p,C:p.C});return same(v,d)});
 const weak=f.probes.filter(p=>p.C==="dark").map(p=>({id:p.id,weakClaim:"机谋即手段",qualified:evaluate(p).T,contradictedBySourcePath:evaluate(p).R===T}));
 const a=f.case,ng=f.stems.indexOf(a.natalStem),dg=f.stems.indexOf(a.decadeStem),geometry={natalTarget:mod(a.natalRoot-a.role),decadeTarget:mod(a.decadeRoot-a.role),sunActual:a.sunActual,sunView:a.sunBorrowView,natalJi:f.mutagen[ng][3],natalYang:f.flow[ng][3],natalTuo:f.flow[ng][4],decadeTuo:f.flow[dg][4],decadeJi:f.mutagen[dg][3]};
 const geometryChecks=[geometry.natalTarget===a.jiSite,geometry.decadeTarget===a.sourceDecadeSite,mod(geometry.sunActual+6)===geometry.sunView,geometry.natalJi==="太阳",geometry.natalYang===a.natalYang,geometry.decadeJi==="天同",mod(geometry.natalTuo+6)===geometry.decadeTuo];
 const stats={probes:f.probes.length,sourceGroups:1,policies:policies.length,traces:rows.length,snapshots:rows.length*4,manualPass:checks.filter(x=>x.actual===x.want).length,manualTotal:checks.length,duplicateInvariant:controls.filter(Boolean).length,geometryPass:geometryChecks.filter(Boolean).length,geometryTotal:geometryChecks.length,wrongStrongClaims:weak.filter(x=>x.contradictedBySourcePath).length,weakPending:weak.filter(x=>x.qualified===U).length,scope:"source-path behavior only"};
 if(stats.manualPass!==12||stats.duplicateInvariant!==9||stats.geometryPass!==7||Object.values(summaries).some(a=>a[3].matches!==a[3].known||a.some(z=>z.unsupported)))throw Error(JSON.stringify(stats));
 return {experiment:"E128",input_commit:f.input_commit,stats,summaries,checks,rows,weak,geometry,caseStop:{C:"U",S:"U",M:"U",reason:"疾厄原页未给三组完整语义类别；不将坐命性质直接套疾厄。流陀表未位对丑而非同度，原陀丑与限陀未相冲。原文同度及冲起原陀未在本口径同闭合；保留歧义。无医学结论。"},limits:["manual contract, no independent gold","6 permutations include author order and stronger fixed baselines","cost one compound semantic query, not real retrieval","support-path coexistence is not net semantic classification","source example not used to predict medical or actual outcomes"]};
}
const f=JSON.parse(readFileSync(new URL('./E128_fixture.json',import.meta.url),'utf8'));const out=run(f);const p=new URL('./E128.json',import.meta.url);if(process.argv.includes('--check')){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(p,'utf8'))))throw Error('replay mismatch');console.log(out.stats)}else writeFileSync(p,JSON.stringify(out,null,2)+'\n');
