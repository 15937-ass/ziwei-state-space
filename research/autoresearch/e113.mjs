import fs from 'node:fs';
function run(g,f){
 const R=[...Array(12).keys()],B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b);
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[f.stars[i]]:[]).sort().join(",")));
 const T=R.map(()=>R.map(()=> ""));for(const l of f.csv.split("\n")){const [id,name]=l.split(",");for(const s of f.idx[id])T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort().join(",")}
 if(!eq(C,T))throw Error("table");
 const states=q=>R.flatMap(z=>q.roots[0].flatMap(n=>q.roots[1].flatMap(d=>q.roots[2].map(y=>[z,n,d,y]))));
 const truth=(table,x,r)=>table[x[0]][mod(x[1+r.layer]-r.role)];
 const sources=q=>[...new Set(q.records.map(r=>r.source))].sort();
 const diag=a=>a.length?a.join("+"):"NONE",uniq=a=>[...new Set(a)].sort(),sort=a=>a.sort((a,b)=>key(a.x).localeCompare(key(b.x)));
 function ref(q){return states(q).map(x=>({x,bad:uniq(q.records.filter(r=>truth(T,x,r)!==r.stars.join(",")).map(r=>r.source))}));}
 function solve(q){const ss=sources(q),out=[];for(const excluded of [null,...ss])for(const z of R){
  const roots=q.roots.map((rs,l)=>rs.filter(n=>q.records.every(r=>r.layer!==l||r.source===excluded||C[z][mod(n-r.role)]===r.stars.join(","))));
  for(const n of roots[0])for(const d of roots[1])for(const y of roots[2]){const x=[z,n,d,y],bad=uniq(q.records.filter(r=>truth(C,x,r)!==r.stars.join(",")).map(r=>r.source));if((excluded===null&&!bad.length)||(bad.length===1&&bad[0]===excluded))out.push({x,bad});}
 }return sort(out)}
 const ds=a=>uniq(a.map(x=>diag(x.bad)));
 const stats={n:0,excluded:0,uniquePackets:0,conflict:0,modelIncompatible:0,ambiguous:0,initialUnique:0,zeroCompatible:0,oneCompatible:0,reference:0,actionAgreement:0,strictVsFixed:0,strictVsVote:0,guaranteed:{fixed:0,vote:0,minimax:0},dedupChecks:0,actual:{}};
 for(const k of ["fixed","vote","minimax","stale","robust"])stats.actual[k]={within:0,none:0,one:0,two:0,unique:0,correct:0,wrong:0,unknown:0,noExplanation:0,queries:0,unnecessary:0,withinUnique:0,withinWrong:0,twoUnique:0,twoWrong:0,withinCorrect:0,withinQueries:0,withinUnnecessary:0};
 const rows=[],seen=new Set(),examples={};
 for(const item of g.details){const q=item.q;if(q.records.some(r=>r.kind!=="complete")||sources(q).some(s=>{const a=q.records.filter(r=>r.source===s);return a.some(r=>!eq(r,a[0]))})){stats.excluded++;continue}
 seen.add(key(q));stats.n++;
 const raw=ref(q),a=solve(q),b=sort(raw.filter(x=>x.bad.length<=1));if(!eq(a,b))throw Error("diag");
 stats.reference++;const labels=ds(a),ss=sources(q),actions=ss.map(s=>q.records.find(r=>r.source===s));
 if(!raw.some(x=>!x.bad.length))stats.conflict++;
 if(!a.length)stats.modelIncompatible++;else if(labels.length===1)stats.initialUnique++;else stats.ambiguous++;
 if(labels.includes("NONE"))stats.zeroCompatible++;if(labels.some(l=>l!=="NONE"))stats.oneCompatible++;
 function buckets(h,r,table){const m=new Map();for(const x of h){const v=truth(table,x.x,r);if(!m.has(v))m.set(v,[]);m.get(v).push(x)}return m}
 const W=actions.map(r=>Math.max(0,...[...buckets(a,r,C).values()].map(x=>ds(x).length)));
 const WR=actions.map(r=>Math.max(0,...uniq(b.map(x=>truth(T,x.x,r))).map(v=>ds(b.filter(x=>truth(T,x.x,r)===v)).length)));
 if(!eq(W,WR))throw Error("action");
 stats.actionAgreement++;
 if(q.records.length>ss.length){const dq={...q,records:actions};if(!eq(solve(dq),a))throw Error("dedup");stats.dedupChecks++;}
 const best=W.flatMap((w,i)=>w===Math.min(...W)?[i]:[]);
 const fixed=0,vote=ss.map(s=>q.records.filter(r=>r.source===s).length).reduce((i,n,j,arr)=>n<arr[i]?j:i,0),minimax=best[0];
 const skip=labels.length<=1;
 if(!skip){stats.strictVsFixed+=Number(W[minimax]<W[fixed]);stats.strictVsVote+=Number(W[minimax]<W[vote]);for(const [k,i] of Object.entries({fixed,vote,minimax}))stats.guaranteed[k]+=Number(W[i]===1);}
 const robust=raw.filter(x=>x.bad.length<=2);
 const choices={fixed,vote,minimax,stale:minimax,robust:minimax};
 for(const h of raw.filter(x=>x.bad.length<=2)){
  const actual=diag(h.bad);
  for(const [name,i] of Object.entries(choices)){
   const v=stats.actual[name],base=name==="robust"?robust:a,initial=ds(base),stop=name==="robust"?initial.length<=1:skip;
   const reply=stop?null:name==="stale"?actions[i].stars.join(","):truth(T,h.x,actions[i]);
   const post=stop||name==="stale"?initial:ds(base.filter(x=>truth(C,x.x,actions[i])===reply));
   const within=h.bad.length<=1;v.within+=Number(within);v[["none","one","two"][h.bad.length]]++;
   v.queries+=Number(!stop);v.unnecessary+=Number(!stop&&post.length===initial.length);v.withinQueries+=Number(within&&!stop);v.withinUnnecessary+=Number(within&&!stop&&post.length===initial.length);
   if(post.length===1){v.unique++;v.correct+=Number(post[0]===actual);v.wrong+=Number(post[0]!==actual);v.withinUnique+=Number(within);v.withinCorrect+=Number(within&&post[0]===actual);v.withinWrong+=Number(within&&post[0]!==actual);v.twoUnique+=Number(!within);v.twoWrong+=Number(!within&&post[0]!==actual);}
   else if(!post.length)v.noExplanation++;else v.unknown++;
   if(within&&name!=="robust"&&!post.includes(actual))throw Error("true lost");
   if(name==="robust"&&!post.includes(actual))throw Error("robust lost");
   if(name==="minimax"&&!within&&post.length===1&&post[0]!==actual&&!examples.doubleMislead)examples.doubleMislead={q,actual,state:h.x,action:stop?null:ss[i],reply,post};
  }
 }
 if(!skip&&W[minimax]<W[fixed]&&!examples.gain)examples.gain={q,labels,W,ss,best,explanations:a};
 if(!skip&&W[minimax]>1&&!examples.impossible) {const witnesses=actions.map((r,i)=>{for(const [reply,hs] of buckets(a,r,C))if(ds(hs).length>1)return {action:ss[i],reply,states:[hs[0],hs.find(x=>diag(x.bad)!==diag(hs[0].bad))]};throw Error("missing witness")});examples.impossible={q,labels,W,ss,witnesses};}
 rows.push({group:item.group,q,labels,W,best,explanations:a.length,statesByErrors:[0,1,2,3].map(n=>raw.filter(x=>x.bad.length===n).length)});
 }
 stats.uniquePackets=seen.size;
 return {experiment:"E113",input_commit:"0dd80b010b9b7270ec190c5adaf341576b618e40",stats,examples,rows};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E112.json'),read('./E112_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E113.json')))throw Error('result mismatch');console.log('E113 OK')}else console.log(JSON.stringify(r,null,2));
