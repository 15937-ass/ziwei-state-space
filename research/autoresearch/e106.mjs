import fs from 'node:fs';
function run(f){
 const assert=(ok,m)=>{if(!ok)throw Error(m)},h=b=>f.horse[b%4],defined=(scope,b)=>["DECADE","YEAR"].includes(scope)&&Number.isInteger(b)&&b>=0&&b<12?h(b):null;
 let examples=f.examples.map(x=>({...x,computed:defined(x.layer,x.branch)}));assert(examples.every(x=>x.site===x.computed),"examples");
 let comparisons=[];
 for(const scope of f.scopes){
  let r={scope,n:0,distinct:{1:0,2:0,3:0},pairSame:[0,0,0],unknown:0,forcedConsensusRejected:0,firstDisagreement:null,firstConsensus:null};
  for(let y=0;y<12;y++)for(let b=0;b<12;b++)for(let p=0;p<12;p++){
   let sites=[h(y),h(b),h(p)],n=new Set(sites).size;r.n++;r.distinct[n]++;for(const [i,[u,v]] of [[0,[0,1]],[1,[0,2]],[2,[1,2]]])r.pairSame[i]+=Number(sites[u]===sites[v]);
   assert(defined(scope,b)===null,"unsupported anchor");r.unknown++;
   if(n===1){r.forcedConsensusRejected++;r.firstConsensus??={y,b,p,sites};}else r.firstDisagreement??={y,b,p,sites};
  }
  assert(r.distinct[1]===108&&r.distinct[2]===972&&r.distinct[3]===648&&r.pairSame.every(x=>x===432),"enumeration");
  comparisons.push(r);
 }
 let hao=f.explicitApplication.map(x=>({...x,application:"EXPLICIT",placement:"UNKNOWN",yearRingInheritance:"UNVERIFIED_CANDIDATE",newAnchor:"UNKNOWN"}));
 assert(hao.length===4&&hao.every(x=>x.placement==="UNKNOWN"),"application not placement");
 let dayExample={source:"初级印刷222图11",calendarBranch:10,palaceBranch:1,calendarHorseHypothesis:h(10),palaceHorseHypothesis:h(1),decision:"both hypothetical; source lists stem-derived examples, no explicit daily horse"};
 assert(dayExample.calendarHorseHypothesis!==dayExample.palaceHorseHypothesis,"counterexample");
 return {experiment:"E106",input_commit:f.input_commit,examples,comparisons,hao,dayExample,sourceSearch:f.search,limits:["Three anchor branches independently varied; not actual dates, no claim candidate rules exhaustive or authorized.","Only four source example checks; YEAR branch interpretation example-supported not an explicit separate universal formula.","Scope closure is evidence inventory for two fixed PDFs and search terms, not proof absence elsewhere. No real calendar, engine, independent model/semantics, training or Lean."]};
}
const f=JSON.parse(fs.readFileSync(new URL('./E106_fixture.json',import.meta.url),'utf8'));const r=run(f);if(process.argv.includes('--check')){const expected=JSON.parse(fs.readFileSync(new URL('./E106.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E106 OK')}else console.log(JSON.stringify(r,null,2));
