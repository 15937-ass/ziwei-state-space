import fs from 'node:fs';
function run(g,f){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,uniq=a=>[...new Set(a)].sort(),key=JSON.stringify,eq=(a,b)=>key(a)===key(b);
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[f.stars[i]]:[]).sort().join(",")));
 const T=R.map(()=>R.map(()=>""));for(const l of f.csv.split("\n")){const [id,name]=l.split(",");for(const s of f.idx[id])T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort().join(",")}
 if(!eq(C,T))throw Error("tables");
 const states=q=>R.flatMap(z=>q.roots[0].flatMap(n=>q.roots[1].flatMap(d=>q.roots[2].map(y=>[z,n,d,y]))));
 const label=h=>h.bad.length?h.bad.join("+"):"NONE",labs=a=>uniq(a.map(label));
 const caps=[0,1,2,"all"],stats=Object.fromEntries(caps.map(k=>[k,{empty:0,unique:0,ambiguous:0,optimalSetAgreement:0,simpleOptimal:0,guaranteeSimple:0,guaranteeMinimax:0,staleUnique:0,actualByErrors:{}}]));
 const cross={initialOneUnique:0,initialOneUniqueFullUnique:0,postOneUnique:0,postOneUniqueFullUnique:0,postOneUniqueActualWrong:0,postOneUniqueWithQuery:0,postOneUniqueWithQueryFullAmbiguous:0,oneStaleQueries:0,oneStaleShrink:0,oneTrueQueries:0,oneTrueShrink:0};
 const witnesses={},rows=[];
 const save=(name,w)=>{if(!witnesses[name]||w.ss.length<witnesses[name].ss.length)witnesses[name]=w};
 for(const row of g.rows){
  const q=row.q,ss=uniq(q.records.map(r=>r.source)),act=ss.map(s=>q.records.find(r=>r.source===s)),obs=act.map(r=>r.stars.join(","));
  if(act.some((r,i)=>q.records.some(a=>a.source===ss[i]&&!eq(a,r))))throw Error("source");
  function raw(table){return states(q).map(x=>{const v=act.map(r=>table[x[0]][mod(x[1+r.layer]-r.role)]);return {x,v,bad:ss.filter((s,i)=>v[i]!==obs[i])}})}
  const ref=raw(T),sol=raw(C);if(!eq(ref,sol))throw Error("raw");
  const per={};
  for(const k of caps){
   const h=sol.filter(x=>k==="all"||x.bad.length<=k),hR=ref.filter(x=>k==="all"||x.bad.length<=k),L=labs(h),n=L.length,S=stats[k];
   S[n===0?"empty":n===1?"unique":"ambiguous"]++;
   const W=ss.map((_,i)=>{const m=new Map();for(const x of h){if(!m.has(x.v[i]))m.set(x.v[i],new Set());m.get(x.v[i]).add(label(x))}return Math.max(0,...[...m.values()].map(s=>s.size))});
   const WR=ss.map((_,i)=>Math.max(0,...uniq(hR.map(x=>x.v[i])).map(v=>labs(hR.filter(x=>x.v[i]===v)).length)));
   if(!eq(W,WR))throw Error("action");S.optimalSetAgreement++;
   const best=W.flatMap((w,i)=>w===Math.min(...W)?[i]:[]),suspects=ss.flatMap((s,i)=>h.some(x=>x.bad.includes(s))?[i]:[]),simple=suspects[0]??0,optimal=best[0];
   if(k===1){if(!eq(L,row.labels)||!eq(W,row.W)||!eq(best,row.best))throw Error("E113 drift");if(n>1&&(!eq(best,suspects)||W.some((w,i)=>w!==(suspects.includes(i)?n-1:n))))throw Error("single-error theorem");}
   if(n>1){S.simpleOptimal+=Number(best.includes(simple));S.guaranteeSimple+=Number(W[simple]===1);S.guaranteeMinimax+=Number(W[optimal]===1);if(!best.includes(simple))save("simpleSuboptimal"+k,{q,ss,L,W,best,suspects,examples:h});}
   if(n===1)S.staleUnique++;
   for(const x of ref){
    const b=x.bad.length,A=S.actualByErrors[b]??(S.actualByErrors[b]={n:0,initialUnique:0,staleUnique:0,simpleUnique:0,simpleWrong:0,minimaxUnique:0,minimaxWrong:0,minimaxEmpty:0,queries:0,noShrink:0});A.n++;
    A.initialUnique+=Number(n===1);A.staleUnique+=Number(n===1);A.queries+=Number(n>1);
    const post=i=>n<=1?L:labs(h.filter(y=>y.v[i]===x.v[i])),P=post(simple),M=post(optimal);
    for(const [nm,p] of [["simple",P],["minimax",M]]){A[nm+"Unique"]+=Number(p.length===1);A[nm+"Wrong"]+=Number(p.length===1&&p[0]!==label(x));if((k==="all"||b<=k)&&!p.includes(label(x)))throw Error("lost truth");}
    A.minimaxEmpty+=Number(!M.length);A.noShrink+=Number(n>1&&M.length===n);
    if(k===1){const F=n<=1?labs(ref):labs(ref.filter(y=>y.v[optimal]===x.v[optimal]));
     if(n===1){cross.initialOneUnique++;cross.initialOneUniqueFullUnique+=Number(F.length===1)}
     if(M.length===1){cross.postOneUnique++;cross.postOneUniqueFullUnique+=Number(F.length===1);cross.postOneUniqueActualWrong+=Number(M[0]!==label(x));if(n>1){cross.postOneUniqueWithQuery++;cross.postOneUniqueWithQueryFullAmbiguous+=Number(F.length>1);if(F.length>1){const a=ref.find(y=>y.v[optimal]===x.v[optimal]&&label(y)===M[0]),z=ref.find(y=>y.v[optimal]===x.v[optimal]&&label(y)!==M[0]);save("sameReplyDifferentCause",{q,ss,action:ss[optimal],reply:x.v[optimal],conditional:M,full:F,states:[a,z]})}}}
     if(n>1){cross.oneStaleQueries++;cross.oneTrueQueries++;cross.oneTrueShrink+=Number(M.length<n)}
    }
   }
   per[k]={labels:L,W,best,suspects};
  }
  rows.push({group:row.group,per});
 }
 return {experiment:"E114",input_commit:"11ef19bde2e613c7f6428004b98775f88b5e3f3e",packets:g.rows.length,stats,cross,witnesses,rows};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E113.json'),read('./E112_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E114.json')))throw Error('result mismatch');console.log('E114 OK')}else console.log(JSON.stringify(r,null,2));
