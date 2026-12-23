import fs from 'node:fs';
function run(g,f){
 const R=Array.from({length:12},(_,i)=>i),mod=(x,m=12)=>(x%m+m)%m,key=JSON.stringify;
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[i]:[]).join(",")));
 const T=Array.from({length:4},(_,t)=>{let m=new Map();for(const z of R)for(const p of R.filter(p=>p%4===t)){let a=C[z][p];if(!m.has(a))m.set(a,new Set());m.get(a).add(z);}return m});
 const sorted=x=>[...x].sort((a,b)=>a-b),inter=(a,b)=>a.filter(z=>b.has(z));
 const summary={packets:0,gainPredicted:0,gainAgreement:0,gainTraceAgreement:0,answerBranches:0,uniqueFirstBranches:0,ambiguousFirstBranches:0,emptyBranches:0,nonemptyAmbiguousBranches:0,actionChoiceAgreement:0,states:0,correct:0,firstStop:0,second:0,fixedTwoPairWitnesses:0,halfTurnCells:0,halfTurnSupports:0,halfTurnGainPairs:0,permutationGroups:0,orbits:0};
 const gainMap=new Map(g.gain.map(x=>[key(x.v),x])),rules=[],canonical=new Set(),orbits=new Set();
 for(const z of R)for(const p of R){if(C[z][p]!==C[mod(z+6)][mod(p+6)])throw Error("half turn");summary.halfTurnCells++;}
 for(let q=0;q<4;q++)for(const [a,s] of T[q]){if(key(sorted([...s].map(z=>mod(z+6))))!==key(sorted(T[(q+2)%4].get(a))))throw Error("support symmetry");summary.halfTurnSupports++;}
 for(const [v,w,fixed,adaptive] of g.results.TRINE_UNKNOWN){
  const q=v.map((x,i)=>mod(x+f.actions[i][2],4)),odd=q.find(x=>x%2),isGain=new Set(q).size===3&&q.includes(0)&&q.includes(2);
  summary.packets++;summary.gainPredicted+=Number(isGain);
  if(isGain!==(fixed===3&&adaptive===2))throw Error("gain shape "+key(v));summary.gainAgreement++;
  if(!isGain)continue;
  const gold=gainMap.get(key(v));if(!gold)throw Error("missing gain");
  const i=q.indexOf(mod(odd+1,4)),e=q.findIndex((x,j)=>j!==i&&x%2===0),o=q.indexOf(odd);
  const tree=gold.possibleFirst.find(x=>x.first===i);if(!tree||gold.possibleFirst.length!==1)throw Error("first");
  const branches=[];
  for(const [a,S] of T[q[i]]){
   const z=sorted(S),goldBranch=tree.choices.find(x=>x.reply===a);
   if(!goldBranch||key(z)!==key(goldBranch.anchors))throw Error("first support");
   const next=z.length===1?-1:a===""?o:e;
   if(!goldBranch.next.includes(next))throw Error("second choice");
   summary.answerBranches++;summary.actionChoiceAgreement++;
   if(next<0)summary.uniqueFirstBranches++;else{summary.ambiguousFirstBranches++;if(a==="")summary.emptyBranches++;else summary.nonemptyAmbiguousBranches++;}
   const outputs=next<0?[]:[...T[q[next]]].map(([b,S2])=>[b,inter(z,S2)]).filter(([,zs])=>zs.length);
   if(outputs.some(([,zs])=>zs.length!==1))throw Error("second collision");
   branches.push({a,z,next,outputs});
  }
  if(branches.length!==tree.choices.length)throw Error("branch count");summary.gainTraceAgreement++;
  const fixedWitnesses=[];
  for(const [j,k,m] of [[0,1,3],[0,2,5],[1,2,6]]){
   let max=0,wit=null;
   for(const [a,S] of T[q[j]])for(const [b,S2] of T[q[k]]){const z=inter(sorted(S),S2);if(z.length>max){max=z.length;wit={actions:[j,k],answers:[a,b],anchors:z}}}
   if(max!==w[m]||max<=1)throw Error("fixed pair");fixedWitnesses.push(wit);summary.fixedTwoPairWitnesses++;
  }
  for(const z of R)for(const n of R.filter(x=>x%4===v[0]))for(const d of R.filter(x=>x%4===v[1]))for(const y of R.filter(x=>x%4===v[2])){
   const p=[mod(n+2),mod(d+2),y],a=C[z][p[i]],b=branches.find(b=>b.a===a),out=b.next<0?b.z:b.outputs.find(([s])=>s===C[z][p[b.next]])[1];
   summary.states++;if(out.length!==1||out[0]!==z)throw Error("replay");summary.correct++;summary[b.next<0?"firstStop":"second"]++;
  }
  const shiftedQ=q.map(x=>(x+2)%4),shiftedV=shiftedQ.map((x,j)=>mod(x-f.actions[j][2],4));
  const partner=gainMap.get(key(shiftedV));if(!partner||key(partner.w)!==key(w))throw Error("partner");
  if(key(v)<key(shiftedV))summary.halfTurnGainPairs++;
  canonical.add(key(sorted(q)));orbits.add([key(sorted(q)),key(sorted(shiftedQ))].sort()[0]);
  rules.push({v,q,first:i,emptyNext:o,nonemptyNext:e,branches,halfTurnPartner:shiftedV,fixedPairWorst:[w[3],w[5],w[6]],fixedWitnesses});
 }
 summary.permutationGroups=canonical.size;summary.orbits=orbits.size;
 return {experiment:"E111",input_commit:"f71765a3a27e3128793d164b8f54d4ecfea4ca34",summary,supportTables:T.map(m=>[...m].map(([a,S])=>[a,sorted(S)])),rules};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E110.json'),read('./E108_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E111.json')))throw Error('result mismatch');console.log('E111 OK')}else console.log(JSON.stringify(r,null,2));
