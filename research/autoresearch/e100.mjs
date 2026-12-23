// E100: source-table correction and typed finite comparison. Research only.
import {readFileSync} from "node:fs";
function run(f,tf,source50,prior,blobs){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),req=(c,m)=>{if(!c)throw Error(m)},N=Array.from({length:10},(_,i)=>i),mod=x=>(x+12)%12;
 const B=[..."子丑寅卯辰巳午未申酉戌亥"],S=[..."甲乙丙丁戊己庚辛壬癸"],L=f.scopes,F=["流魁","流钺","流禄","流羊","流陀","流昌","流曲"];
 // Independent transcriptions of printed p56 table and printed p57 figure.
 const tab=["巳午申酉申酉亥子寅卯","酉申午巳午巳卯寅子亥"].map(s=>[...s].map(x=>B.indexOf(x)));
 const diagrams=[{"巳":"甲","午":"乙","申":"丙戊","酉":"丁己","亥":"庚","子":"辛","寅":"壬","卯":"癸"},{"酉":"甲","申":"乙","午":"丙戊","巳":"丁己","卯":"庚","寅":"辛","子":"壬","亥":"癸"}];
 const fig=diagrams.map(o=>S.map(s=>B.indexOf(Object.keys(o).find(p=>o[p].includes(s)))));
 const index=[0,1,2,3,2,3,4,5,6,7];
 const walk=(p,n,d)=>{for(let i=0;i<n;i++){do{p=mod(p+d)}while([1,4,7,10].includes(p))}return p};
 const derived=[N.map(g=>walk(5,index[g],1)),N.map(g=>walk(9,index[g],-1))];
 const naive=[N.map(g=>walk(5,g,1)),N.map(g=>walk(9,g,-1))];
 req(eq(tab,fig)&&eq(tab,derived)&&eq(naive,[f.chang,f.qu]),"table/figure/historical discrepancy");
 req(eq(f.rows,tf.rows),"E051 mapping");
 const getarr=rx=>source50.match(rx)[1].split(",").map(Number);
 const k=getarr(/"天魁",\["g"\],x=>\[([0-9,]+)\]/),v=getarr(/"天钺",\["g"\],x=>\[([0-9,]+)\]/),lu=getarr(/lu=\[([0-9,]+)\]/);
 req(eq(k.map((x,i)=>[x,v[i]]),f.noble)&&eq(lu,f.lu),"E050 reuse");
 const V=N.map(g=>[k[g],v[g],lu[g],mod(lu[g]+1),mod(lu[g]-1),tab[0][g],tab[1][g]]);
 const O=V.map((r,g)=>r.slice(0,5).concat(naive[0][g],naive[1][g]));
 const delta=N.map(g=>({stem:S[g],old:[B[O[g][5]],B[O[g][6]]],corrected:[B[V[g][5]],B[V[g][6]]],changed:O[g].filter((x,i)=>x!==V[g][i]).length}));
 const group=(rs,fn)=>{let m=new Map();for(const r of rs){let key=JSON.stringify(fn(r));m.set(key,(m.get(key)||0)+1)}return m};
 const stats=m=>{const hist={};for(const n of m.values())hist[n]=(hist[n]||0)+1;return {classes:m.size,hist,max:Math.max(...m.values()),unique:[...m.values()].filter(x=>x===1).length}};
 const projections={changqu:stats(group(V,r=>r.slice(5))),noble:stats(group(V,r=>r.slice(0,2))),lu_neighbors:stats(group(V,r=>r.slice(2,5))),all_flow:stats(group(V,r=>r))};
 const mask={checks:0,unique:0,ambiguous:0,groupCount:0};
 for(let m=0;m<128;m++){const i=F.map((_,j)=>j).filter(j=>m&(1<<j)),groups=group(V,r=>i.map(j=>r[j]));mask.groupCount+=groups.size;for(const row of V){const n=groups.get(JSON.stringify(i.map(j=>row[j])));mask.checks++;mask[n===1?"unique":"ambiguous"]++}}
 let pair={n:0,oldRemoved:0,newRemoved:0,changedPairRemoved:0,changedPairRecords:0,oldEqualChangQu:0,newEqualChangQu:0};
 const same=(a,b)=>a.filter((x,i)=>x===b[i]).length;
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)for(const a of N)for(const b of N){
  const old=same(O[a],O[b]),now=same(V[a],V[b]);pair.n++;pair.oldRemoved+=old;pair.newRemoved+=now;pair.changedPairRemoved+=Number(old!==now);pair.changedPairRecords+=Number(!eq(O[a],V[a])||!eq(O[b],V[b]));pair.oldEqualChangQu+=Number(eq(O[a].slice(5),O[b].slice(5)));pair.newEqualChangQu+=Number(eq(V[a].slice(5),V[b].slice(5)));
 }
 const derive=(layer,period,input)=>{if(!L.includes(layer)||typeof period!=="string"||!period.length)return {status:"UNKNOWN_SCOPE_OR_PERIOD",records:[]};let g=input[f.sourceFields[layer]];if(g==null)return {status:"UNKNOWN_STEM",records:[]};if(!N.includes(g))return {status:"INVALID_STEM",records:[]};return {status:"RESEARCH_ONLY",records:[...F.map((name,i)=>({layer,period,type:"FLOW",name,site:V[g][i]})),...tf.kinds.map((name,i)=>({layer,period,type:"MUTAGEN",name,carrier:tf.rows[g][i],site:null}))]}};
 let controls={correct:0,missingStem:0,missingLayer:0,missingPeriod:0,invalidStem:0,wrongLayerRejected:0,wrongLayerValueSame:0,wrongPeriodRejected:0,natalUnchanged:0};
 const exact=(records,layer,period)=>records.filter(r=>r.layer===layer&&r.period===period);
 for(const l of L)for(const g of N)for(const o of N){
  const input=Object.fromEntries(L.map(x=>[f.sourceFields[x],o]));input[f.sourceFields[l]]=g;
  const a=derive(l,"A",input);req(a.records.length===11&&a.records[2].site===lu[g]&&a.records[7].carrier===tf.rows[g][0],"source select");controls.correct++;
  req(derive(l,"A",{...input,[f.sourceFields[l]]:null}).status==="UNKNOWN_STEM","missing");controls.missingStem++;
  req(derive(null,"A",input).records.length===0,"missing layer");controls.missingLayer++;
  req(derive(l,"",input).records.length===0,"missing period");controls.missingPeriod++;
  req(derive(l,"A",{...input,[f.sourceFields[l]]:10}).status==="INVALID_STEM","invalid");controls.invalidStem++;
  const b=derive(l,"B",input);req(exact(b.records,l,"A").length===0,"wrong period");controls.wrongPeriodRejected++;
  const natal={文昌:0,文曲:1};const before=JSON.stringify(natal);derive(l,"A",input);req(JSON.stringify(natal)===before,"natal");controls.natalUnchanged++;
  for(const other of L.filter(x=>x!==l)){const z=derive(other,"A",input);req(exact(z.records,l,"A").length===0,"wrong layer");controls.wrongLayerRejected++;if(g===o)controls.wrongLayerValueSame++}
 }
 const setMap=new Map(),multiMap=new Map(),pooledFlow=new Map();
 const add=(m,key)=>m.set(key,(m.get(key)||0)+1);
 const cache=new Map();let total=0,distinctTyped=0;
 function visit(a){if(a.length<5){for(const g of N)visit(a.concat(g));return}total++;
  const sorted=a.slice().sort((x,y)=>x-y),u=[...new Set(sorted)],sk=u.join(","),mk=sorted.join(",");
  add(setMap,sk);add(multiMap,mk);
  if(!cache.has(sk)){cache.set(sk,[...new Set(u.flatMap(g=>V[g].map((p,i)=>i+":"+p)))].sort().join(","))}
  add(pooledFlow,cache.get(sk));distinctTyped++;
 }
 visit([]);
 req(projections.all_flow.classes===10&&projections.changqu.classes===8&&total===100000&&setMap.size===637&&multiMap.size===2002,"counts");
 req(prior.joint.classes===96,"E099 anchor");
 return {experiment:"E100",input_commit:"ec478dd694e6da3aef2075de51df3dec92af747f",input_blobs:blobs,source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pdf_pages:[28,29],printed:"55–58",sections:[42,43,45,46],figure:31,inspection:"project text/images plus local sha256sum and pdftoppm 200dpi visual check of table and figure",sourceFields:f.sourceFields,notes:["第42诀仅称起巳/酉、顺/逆、去四墓，印刷56页十干表及57页图31均明确丙戊、丁己同位；采用表图一致读法，不另猜跳回原因。","第43诀列五动态层，七流曜与四化分开；第45诀年干非宫干，第46诀月干/日干与宫位分离。大限宫干、时干入口沿用E058已核来源，本轮不重核215/224页。","E058历史流昌曲表使用简单连续跳墓，戊至癸6干×2位置偏差；保留旧文件，E100修正研究口径，不自动改正式知识或引擎。"]},names:F,stems:S,table:tab,diagram:fig,compressed_steps:index,old:naive,delta,flowRows:V,projections,mask,pair,controls,overlay5:{n:total,typed:{classes:distinctTyped,unique:total,proof:"each full typed flow vector uniquely identifies its own stem in finite table"},untyped_stem_multiset:stats(multiMap),untyped_stem_set:stats(setMap),untyped_flow_name_site_set:stats(pooledFlow),note:"stem set and multiset are diagnostic oracle projections; a combined pooled flow+kind/carrier set recovers the stem set by unique 化禄 carrier per stem, not order"},limits:["five independent resolved stem tokens, not real co-occurring calendar periods; no official engine or real birth data","type/period gate toy only, not formal adapter validation; mark site null unless explicit carrier site available; no automatic official binding","E058 aggregate pair loss may remain identical despite row errors; all dependent historical results need impact audit before reuse","two JS executions same; local Python independently checked both tables' delta, projections, pair aggregate loss and stem set/multiset counts; Node CLI wrapper not independently executed","no independent model/semantic or Lean compilation; no training"]};
}
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const result=run(JSON.parse(read("E058_fixture.json")),JSON.parse(read("E051_fixture.json")),read("e050.mjs"),JSON.parse(read("E099.json")),{"E058_fixture.json":"df498f3bbad2f7c3cad96a2b87935ad07c9bd219","E051_fixture.json":"88154189cc2348e49ffdb7bce38751695e0957d7","e050.mjs":"f9765e2e87145938785b3691ed456b94b39dc1ab","E099.json":"cf2bd02db7bc4cef2647d8d4d4ecf33d90cd3231"});
if(process.argv.includes("--check")){if(JSON.stringify(result)!==JSON.stringify(JSON.parse(read("E100.json"))))throw Error("E100 mismatch");console.log("E100 OK")}else console.log(JSON.stringify(result,null,2));
