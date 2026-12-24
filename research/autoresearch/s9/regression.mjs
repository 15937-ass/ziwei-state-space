import {same,mod,area,inspect,judge,solve} from './core.mjs';
import {starRows,makeSpecs,openTopic,temporalRows,temporalQuery,queryReply} from './adapters.mjs';
export function compact(s){return Object.fromEntries(Object.entries(s.claims).map(([k,v])=>[k,{state:v.state,support:v.support,pending:v.pending,failed:v.failed,conflicted:v.conflicted}]));}

export function score(input){
 const f120=input["E120_fixture.json"],f121=input["E121_fixture.json"],f122=input["E122_fixture.json"],f124=input["E124_fixture.json"],old120=input["E120.json"],old121=input["E121.json"],old122=input["E122.json"];
 const stats={stage120:{snapshots:0,total:0,match:0,diffs:[]},replay121:{snapshots:0,total:0,match:0,diffs:[]},replay122:{snapshots:0,total:0,match:0,diffs:[]}},stages=[],replays=[],autonomous=[],checks=[];
 function cmp(bucket,ctx,s,old){bucket.snapshots++;for(const [k,v] of Object.entries(old)){bucket.total++;const x=s.claims[k];const a={state:x.state,support:x.support,pending:x.pending,failed:x.failed};if(same(a,v))bucket.match++;else bucket.diffs.push({ctx,k,old:v,new:a});}}
 for(const record of old120.records.filter(r=>r.variant==="normal")){
  const c=f120.cases[record.case],m=record.mode,model=makeSpecs("career",c.center,m),raw=[];for(const stage of ["initial","positive","adverse","scopeCheck"]){raw.push(...starRows(c[stage],"career"));const closure=stage==="scopeCheck"?["primary",...c.closed]:["primary"];const obs=Object.fromEntries(Object.entries(model.specs).map(([k,v])=>[k,inspect(raw,model.scope,v,closure)]));const out=judge(f120.sourceRules,obs,f120.claims);cmp(stats.stage120,{case:record.case,mode:m,stage},out,record.trace.find(x=>x.stage===stage).outputs.direct);stages.push({case:record.case,mode:m,stage,claims:compact(out),facts:Object.fromEntries(Object.entries(obs).map(([k,v])=>[k,v.v]))});}
 }
 for(const [topic,f,old,bucket] of [["career",f121,old121,stats.replay121],["finance",f122,old122,stats.replay122]]){
  for(const r of old.records){const o=openTopic(topic,f.cases[r.case],r.mode,f,topic,{legacyClosure:true}),target=f.targets[r.goal],plan=r.history.slice(1).map(h=>h.action);const got=solve({...o.config,targets:target,budget:8},o.ask,plan);if(got.history.length!==r.history.length)throw Error("replay length");for(let i=0;i<got.history.length;i++)cmp(bucket,{case:r.case,mode:r.mode,goal:r.goal,policy:r.policy,step:i},got.history[i],r.history[i].claims);replays.push({topic,case:r.case,mode:r.mode,goal:r.goal,policy:r.policy,stop:got.stop,history:got.history.map(h=>({action:h.action,cost:h.cost,facts:h.facts,claims:compact(h)}))});}
  for(const [ci,c] of f.cases.entries())for(const mode of f.modes){const o=openTopic(topic,c,mode,f,topic,{legacyClosure:false}),target=f.targets.all,got=solve({...o.config,targets:target},o.ask);autonomous.push({topic,case:ci,mode,stop:got.stop,history:got.history});const full=judge(f.rules,Object.fromEntries(Object.keys(o.model.specs).map(k=>[k,o.ask(k)])),target);checks.push({id:"autonomous_support_"+topic+ci+mode,pass:Object.entries(got.history.at(-1).claims).every(([k,v])=>v.state!=="supported"||full.claims[k].state==="supported")});}
 }
 // Source-extracted old expressions, executed on raw disturbed inputs before any merge.
 const a=openTopic("career",f121.cases[0],"partial",f121,"career",{legacyClosure:true}),mask=a.raw.filter(r=>r.name!=="恩光"),pairSpec=a.model.specs.pairs,oldPair=pairSpec.dnf.some(g=>g.every(x=>mask.some(r=>x.names.includes(r.name)&&x.sites.includes(r.site))))?"T":f121.cases[0].center===0?"F":"U",newPair=inspect(mask,a.model.scope,pairSpec,a.closed.filter(k=>k!=="pairs"&&k!=="pairAny"));
 checks.push({id:"E121_open_pair",old:oldPair,new:newPair.v,pass:oldPair==="F"&&newPair.v==="U",rawBefore:a.raw.length,rawAfter:mask.length});
 const b=openTopic("finance",f122.cases[1],"single_auspicious",f122,"finance",{legacyClosure:true}),maskB=b.raw.filter(r=>r.name!=="天同"),oldTong=maskB.some(r=>r.name==="天同"&&r.site===mod(f122.cases[1].center+6))?"T":"F",newTong=inspect(maskB,b.model.scope,b.model.specs.opposite_tiantong,b.closed.filter(k=>k!=="opposite_tiantong"));
 const fullB=Object.fromEntries(Object.keys(b.model.specs).map(k=>[k,b.ask(k)])),maskedB={...fullB,opposite_tiantong:newTong},mb=judge(f122.rules,maskedB,f122.claims);
 checks.push({id:"E122_open_tiantong",old:oldTong,new:newTong.v,self_start:mb.claims.self_start.state,hard:mb.claims.hard_accumulation.state,pass:oldTong==="F"&&newTong.v==="U"&&mb.claims.self_start.state==="pending"&&mb.claims.hard_accumulation.state==="supported"});
 const temporal=[];for(const [i,w] of f124.windows.entries()){const raw=temporalRows(f124,w),scopeFor=l=>({layer:l,period:l==="N"?"N":w.id}),center=mod(w.yearRoot-4),q=f124.queries.map(([id,layer,name,rel],j)=>{const sites=rel==="sameWu"?[f124.natal.武曲]:area(center),v=temporalQuery(raw,scopeFor(layer),name,sites,{legacyClosure:true}).v;return{id,v,expected:f124.manual[i][j],pass:v===f124.manual[i][j]}});temporal.push({window:w.id,q});
  const wrong=raw.map(r=>r.layer==="Y"&&r.name==="流曲"?{...r,period:"other"}:r),old=id=>id==="year_flowqu"?"U":"F",evaluate=q=>temporalQuery(wrong,scopeFor(q.layer),q.name,[f124.natal.武曲],{legacyClosure:true}).v;const v=evaluate({id:"year_flowqu",layer:"Y",name:"流曲"}),renamed=evaluate({id:"rename",layer:"Y",name:"流曲"});checks.push({id:"E124_wrong_period_"+w.id,old:[old("year_flowqu"),old("rename")],new:[v,renamed],pass:v==="U"&&renamed==="U"});
 }
 for(const [topic,o,key] of [["career",a,"pairs"],["finance",b,"opposite_tiantong"]]){
  const spec=o.model.specs[key],base=inspect(o.raw,o.model.scope,spec,o.closed),dup=[...o.raw,...o.raw.map(r=>({...r}))],repeated=inspect(dup,o.model.scope,spec,o.closed),rev=inspect([...dup].reverse(),o.model.scope,spec,o.closed);checks.push({id:"actual_duplicate_"+topic,input:dup.length,unique:repeated.uniqueCount,pass:dup.length===2*o.raw.length&&repeated.uniqueCount===base.uniqueCount&&base.v===repeated.v&&same(repeated,rev)});
  const target=base.evidence.find(r=>r.value==="T");if(!target)throw Error("no conflict witness");const bad={...target,value:"F",source:"contradictory-reading"},conf=[...o.raw,bad],cr=inspect(conf,o.model.scope,spec,o.closed),cv=inspect([...conf].reverse(),o.model.scope,spec,o.closed);checks.push({id:"raw_conflict_"+topic,before:base.v,after:cr.v,evidence:cr.evidence,pass:cr.v===(topic==="career"?"T":"C")&&cr.conflicts.some(r=>r.name===target.name&&r.value==="T")&&cr.conflicts.some(r=>r.name===target.name&&r.value==="F")&&same(cr,cv)});
  if(topic==="career"){
   // Contradict an actually supporting member, not an irrelevant group.
   const yes=o.raw.find(r=>r.name==="恩光"),negative={...yes,value:"F",source:"contradictory-supporting-member"},badRaw=[...o.raw,negative],p=inspect(badRaw,o.model.scope,spec,o.closed);
   checks.push({id:"career_last_pair_conflict",before:base.v,after:p.v,conflicts:p.conflicts,pass:base.v==="T"&&p.v==="C"&&p.conflicts.some(r=>r.value==="T")&&p.conflicts.some(r=>r.value==="F")&&same(p,inspect([...badRaw].reverse(),o.model.scope,spec,o.closed))});
   const obs=Object.fromEntries(Object.keys(o.model.specs).map(k=>[k,o.ask(k)]));obs.pairs=queryReply(cr);const claim=judge(f121.rules,obs,["political_mediation"]).claims.political_mediation;
   checks.push({id:"supported_claim_retains_unrelated_conflict",state:claim.state,conflictCount:claim.conflicts.length,pass:claim.state==="supported"&&claim.conflicts.some(x=>x.condition==="pairs"&&x.rows.some(r=>r.value==="F"))});
  }
  const cfg={...o.config,targets:topic==="career"?f121.targets.all:f122.targets.all},first=solve({...cfg,budget:0},o.ask),altered=o.raw.map(r=>({...r,source:r.source+"-renamed"}));const ask2=k=>queryReply(inspect(altered,o.model.scope,o.model.specs[k],o.closed)),second=solve({...cfg,budget:0},ask2);const renamedCase=topic==="career"?{...f121.cases[0],id:"arbitrary"}:{...f122.cases[1],id:"arbitrary"},rr=openTopic(topic,renamedCase,topic==="career"?"partial":"single_auspicious",topic==="career"?f121:f122,topic,{legacyClosure:true});const orig=solve(cfg,o.ask),ren=solve({...rr.config,targets:cfg.targets},rr.ask);checks.push({id:"identity_and_hidden_"+topic,pass:same(first,second)&&same(orig,ren)});
 }

 // Identical visible starting state, but genuinely different hidden replies. Not an adaptive ranking test.
 for(const [topic,f,mode,removed] of [["career",f121,"partial","贪狼权"],["finance",f122,"single_auspicious","武曲科"]]){
  const o=openTopic(topic,f.cases[0],mode,f,topic,{legacyClosure:false}),cfg={...o.config,targets:f.targets.all},x=solve(cfg,o.ask),raw=o.raw.filter(r=>r.name!==removed);
  const y=solve(cfg,k=>queryReply(inspect(raw,o.model.scope,o.model.specs[k],[])));
  let firstDifferent=null,preEqual=true;
  for(let i=1;i<Math.min(x.history.length,y.history.length);i++){
   if(x.history[i].action!==y.history[i].action){preEqual=false;break;}
   if(x.history[i].reply?.v!==y.history[i].reply?.v||!same(x.history[i].reply?.evidence,y.history[i].reply?.evidence)){firstDifferent=i;break;}
   if(!same(x.history[i].facts,y.history[i].facts)){preEqual=false;break;}
  }
  const noCounts=[...x.history,...y.history].every(h=>!h.reply||!Object.hasOwn(h.reply,"inputCount")&&!Object.hasOwn(h.reply,"uniqueCount"));
  checks.push({id:"nonvacuous_hidden_change_"+topic,firstDifferent,firstAction:x.history[1]?.action,replyBefore:x.history[firstDifferent]?.reply?.v,replyAfter:y.history[firstDifferent]?.reply?.v,pass:preEqual&&firstDifferent!==null&&same(x.history[0],y.history[0])&&noCounts});
 }
 const scope={layer:"N",period:"N"},row={name:"test",site:0,layer:"N",period:"N",source:"one",value:"F"},single={closure:"x",dnf:[[{names:["test"],sites:[0]}]]},wide={closure:"x",dnf:[[{names:["test"],sites:[0,4]}]]};
 const a0=inspect([row],scope,single),a1=inspect([row],scope,wide),a2=inspect([{...row,layer:"Y",period:"I",value:"T"}],scope,single),a3=inspect([{...row,value:"T"},{...row,site:4,value:"T",source:"two"}],scope,single);
 checks.push({id:"explicit_negation_vs_missing_or_wrong_scope",values:[a0.v,a1.v,a2.v,a3.v],pass:[a0.v,a1.v,a2.v,a3.v].join()==="F,U,U,C"});
 checks.push({id:"outside_rule_scope",state:judge(f121.rules,{},["non_career_target"]).claims.non_career_target.state,pass:judge(f121.rules,{},["non_career_target"]).claims.non_career_target.state==="not_applicable"});
 return {stats,checks,temporal,stages,replays,autonomous};
}
