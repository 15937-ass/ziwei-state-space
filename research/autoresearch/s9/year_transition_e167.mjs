export function fixture(){
 const chart="figure8",row=(name,site,layer="P",period="fixed")=>({chart,layer,period,name,site,value:"T",source:"figure8 text/diagram scoped observation"}),a=(layer,period,root,stem,extra={})=>({chart,layer,period,root,stem,source:"figure8 scoped epoch",...extra});
 return {chart,physical:[[11,"天机"],[5,"太阴"],[9,"太阳"],[9,"天梁"],[7,"天同"],[7,"巨门"],[6,"贪狼"],[8,"武曲"],[8,"天相"],[1,"文昌"],[1,"文曲"]].map(([s,n])=>row(n,s)),empty:[1,3].map(site=>({chart,site,value:"T",source:"figure8 empty major palace"})),stages:[
 {anchor:a("N","N8",11,"戊"),rows:[row("太阳化科",9,"N","N8"),row("太阴化权",5,"N","N8"),row("贪狼化禄",6,"N","N8"),row("天机化忌",11,"N","N8")]},
 {anchor:a("D","D甲寅",2,"甲"),rows:[row("太阳化忌",9,"D","D甲寅"),row("武曲化科",8,"D","D甲寅")]},
 {anchor:a("Y","Y1980",8,"庚",{cycle:56,branch:"申"}),rows:[row("武曲化权",8,"Y","Y1980")]},
 {anchor:a("Y","Y1981",9,"辛",{cycle:57,branch:"酉"}),rows:[row("文昌化忌",1,"Y","Y1981"),row("文曲化科",1,"Y","Y1981"),row("巨门化禄",7,"Y","Y1981")]}]};
}
export function experiment(deps,p,t,f){
 const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b),sort=x=>x.slice().sort((a,b)=>key(a).localeCompare(key(b))),unique=x=>[...new Map(x.map(v=>[key(v),v])).values()],S="甲乙丙丁戊己庚辛壬癸",B="子丑寅卯辰巳午未申酉戌亥",K=["禄","权","科","忌"],R=Array.from({length:12},(_,i)=>i),M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),mod=x=>(x+12)%12;
 const check=(b,m)=>{if(!b)throw Error(m);},controls=[],assert=(name,pass,detail)=>{controls.push({name,pass:!!pass,detail});check(pass,name+" "+key(detail));},phys=f.physical;
 const maps=R.map(z=>Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)])))),layouts=R.filter(z=>phys.filter(r=>M.includes(r.name)).every(r=>maps[z][r.name]===r.site));check(eq(layouts,[0]),"geometry "+key(layouts));
 const sym={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"},oracle=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"].map(x=>[...x].map(k=>sym[k]));
 const valid=a=>a&&a.chart===f.chart&&a.source&&a.period&&S.includes(a.stem)&&R.includes(a.root)&&(["N","D"].includes(a.layer)||a.layer==="Y"&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem===S[a.cycle%10]&&a.root===a.cycle%12&&a.branch===B[a.root]);
 const scoped=(a,rows)=>unique(rows.filter(r=>r.chart===f.chart&&r.layer===a.layer&&r.period===a.period&&r.source&&R.includes(r.site)&&["T","F"].includes(r.value)&&/化[禄权科忌]$/.test(r.name)));
 function marks(a,rows){
  const rs=scoped(a,rows).map(r=>({...r,carrier:r.name.slice(0,-2),kind:r.name.slice(-1)})),req=t.rows[S.indexOf(a.stem)].map((carrier,j)=>({binding:a,carrier,kind:K[j],source:"bounded period identity query"}));
  const q=deps.position.openPositionCompatibility({chart:f.chart,anchors:[a],physical:phys,rows:rs,requirements:req},{...t,version:"E051/初39"},"observed"),c=q.consume(q.answer);check(c.audit.pass,"position consumer");
  return c.answer.positionFacts.map(r=>({layer:a.layer,period:a.period,carrier:r.carrier,kind:r.kind,site:r.physical.knownSite,state:r.state}));
 }
 function direct(a,rows){
  const rs=scoped(a,rows),tab=oracle[S.indexOf(a.stem)],conflict=rs.some(r=>r.value==="T"&&r.name!==tab[K.indexOf(r.name.slice(-1))]+"化"+r.name.slice(-1));
  return tab.map((carrier,j)=>{const kind=K[j],site=phys.find(r=>r.name===carrier)?.site??null,own=rs.filter(r=>r.name===carrier+"化"+kind),pos=own.filter(r=>r.value==="T"),neg=own.filter(r=>r.value==="F");return {layer:a.layer,period:a.period,carrier,kind,site,state:conflict||pos.some(r=>site!==null&&r.site!==site)||pos.some(r=>neg.some(q=>q.site===r.site))?"C":site!==null&&neg.some(r=>r.site===site)?"C":site!==null&&pos.some(r=>r.site===site)?"T":"U"};});
 }
 function view(a){
  const cells={};for(const s of R){const rows=phys.filter(r=>r.site===s),occ=rows.some(r=>M.includes(r.name))?"occupied":f.empty.some(r=>r.site===s)?"empty":"unknown";cells[s]={chart:f.chart,site:s,occupancy:occ,payload:"partial",rows,...(occ==="unknown"?{}:{occupancySource:"figure8 scoped proof"})};}
  const i={chart:f.chart,question:{goal:"target",topic:"domain",center:a.root},observedSites:R,cells,anchors:{},links:[],overlays:[]},z=deps.borrow.scopedBorrow(i);check(deps.borrow.consumeScoped(i,z).audit.pass,"borrow audit");
  return sort(z.answer.views.flatMap(v=>v.native.concat(v.borrowed)).map(r=>({name:r.name,physical:r.site,view:r.viewSite,borrowed:r.borrowed})));
 }
 function directView(a){return sort([a.root,mod(a.root+4),mod(a.root+8),mod(a.root+6)].flatMap(v=>[v,...(f.empty.some(r=>r.site===v)&&phys.some(r=>r.site===mod(v+6)&&M.includes(r.name))?[mod(v+6)]:[])].flatMap(s=>phys.filter(r=>r.site===s).map(r=>({name:r.name,physical:s,view:v,borrowed:s!==v})))));}
 function fields(a,ms,v){
  const exists=(l,n,k)=>ms.some(r=>r.layer===l&&r.carrier===n&&r.kind===k&&r.state==="T"),at=(n,k,s)=>ms.some(r=>r.layer==="Y"&&r.period===a.period&&r.carrier===n&&r.kind===k&&r.site===s&&r.state==="T"),seen=(n,s)=>v.some(r=>r.name===n&&r.physical===s);
  return {gate:"OK",root:a.root,period:a.period,marks:ms,views:v,natalSolarKe:exists("N","太阳","科")?"T":"U",decadeSolarJi:exists("D","太阳","忌")?"T":"U",annualWuQuanAtLife:a.layer!=="Y"?"X":at("武曲","权",a.root)?"T":"U",annualChangQuAtOne:a.layer!=="Y"?"X":at("文昌","忌",1)&&at("文曲","科",1)&&seen("文昌",1)&&seen("文曲",1)?"T":"U",donorTongJu:a.layer!=="Y"?"X":["天同","巨门"].every(n=>v.some(r=>r.name===n&&r.physical===7&&r.view===1&&r.borrowed))?"T":"U",permission:"U",event:"U",wholeDonor:"U",birthCycle:"U"};
 }
 const active=h=>h.filter((z,j)=>valid(z.anchor)&&!h.slice(j+1).some(w=>w.anchor?.layer===z.anchor.layer));
 function cold(h){const a=h.at(-1).anchor;if(!valid(a))return {gate:"U",event:"U"};return fields(a,active(h).flatMap(z=>direct(z.anchor,h.flatMap(x=>x.rows))),directView(a));}
 function run(seq,label){
  let h=[],cache={},calls=0,out=[];for(const e of seq){h.push(cp(e));const a=e.anchor;let got;
   if(!valid(a))got={gate:"U",event:"U"};else{const ms=[];for(const z of active(h)){const b=z.anchor,rows=scoped(b,h.flatMap(x=>x.rows)),sig=key([b,rows]);if(cache[b.layer]?.sig!==sig){cache[b.layer]={sig,marks:marks(b,rows)};calls++;}ms.push(...cache[b.layer].marks);}got=fields(a,ms,view(a));}
   const expected=cold(h);check(eq(got,expected),"reference "+label+" "+key({got,expected}).slice(0,12000));out.push({input:e,actual:got,expected,calls});
  }return out;
 }
 const main=run(f.stages,"main"),n=f.stages[0].anchor,d=f.stages[1].anchor,prior=f.stages.slice(0,2).flatMap(z=>z.rows),ov=prior.map(r=>({...r,carrier:r.name.slice(0,-2),kind:r.name.slice(-1)})),ind=deps.induction.openInduction({chart:f.chart,anchors:{N:n,D:d},physical:phys,overlays:ov},{layer:"D",period:d.period,role:"life"},p,t,{hideMarks:["N","D"]});
 check(ind.consume(ind.answer).pass,"E160 audit");assert("E160 N/D marks",ind.answer.marks.filter(x=>x.carrier==="太阳"&&x.state==="T").length===2,ind.answer.marks.filter(x=>x.carrier==="太阳"));
 const gates=[];for(const y of f.stages.slice(2)){const i={chart:f.chart,anchors:{natal:n,decade:d,annual:y.anchor},question:{goal:"exam",role:"life",layer:"Y",period:y.anchor.period},rows:[...phys,...prior,...y.rows],empty:f.empty,borrow:[]},a=deps.natal.evaluate(i,p,t),b=deps.sw.solve(i,"reputation",p,t);gates.push({period:y.anchor.period,E161:a.gate,E162:b.gate,claims:[a.claimIds,b.claims]});assert("legacy refuses missing natal cycle",a.gate!=="OK"&&b.gate!=="OK"&&!a.claimIds.length&&!b.claims.length,gates.at(-1));}
 const b=main[2].actual,c=main[3].actual,last=f.stages[3],base=f.stages.slice(0,3);
 assert("withdraw old annual",b.annualWuQuanAtLife==="T"&&c.annualWuQuanAtLife==="U"&&!c.marks.some(x=>x.period==="Y1980"),[b.annualWuQuanAtLife,c.annualWuQuanAtLife]);
 assert("retain N/D marks",[b,c].every(x=>x.natalSolarKe==="T"&&x.decadeSolarJi==="T"),[b.natalSolarKe,c.natalSolarKe,b.decadeSolarJi,c.decadeSolarJi]);
 assert("new evidence",c.annualChangQuAtOne==="T"&&c.donorTongJu==="T",c);assert("unobserved solar Quan",c.marks.some(r=>r.layer==="Y"&&r.carrier==="太阳"&&r.kind==="权"&&r.state==="U"),c.marks);
 const variants=[
 ["bad cycle",{...last,anchor:{...last.anchor,stem:"庚",cycle:56,branch:"申"}},x=>x.gate==="U"],
 ["valid alternate epoch wrong rows",{...last,anchor:{...last.anchor,stem:"庚",root:8,cycle:56,branch:"申"}},x=>x.marks.filter(r=>r.layer==="Y").every(r=>r.state==="C")],
 ["missing anchor",{...last,anchor:null},x=>x.gate==="U"],
 ["wrong period",{...last,rows:[...last.rows,{...last.rows[0],period:"Y1980",value:"F"}]},x=>eq(x,c)],
 ["foreign chart",{...last,rows:[...last.rows,{...last.rows[0],chart:"foreign",value:"F"}]},x=>eq(x,c)],
 ["delete Chang",{...last,rows:last.rows.filter(r=>r.name!=="文昌化忌")},x=>x.annualChangQuAtOne==="U"],
 ["duplicate",{...last,rows:[...last.rows,...f.stages[0].rows]},x=>eq(x,c)]
 ],traces=[];
 for(const [name,v,test] of variants){let replay=run([...base,v],name),x=replay.at(-1);assert(name+" identical paid/visible prefix",eq(replay.slice(0,3),main.slice(0,3)),{prefix:replay.slice(0,3).map(q=>q.actual.period)});assert(name,test(x.actual),x.actual);const z=run([...base,last],name+" restore").at(-1);assert(name+" restore",eq(z.actual,c),z.actual);traces.push({name,x,z});}
 const fieldsToScore=["natalSolarKe","decadeSolarJi","annualWuQuanAtLife","annualChangQuAtOne","donorTongJu","period"],comparison=[];let latest=0,inherit=0,inc=0,total=0;
 for(let j=0;j<main.length;j++){const x=main[j].actual,drop=cp(x),all=cp(x),map=new Map();for(const m of x.marks.filter(r=>r.state==="T"))map.set(m.carrier,m);drop.natalSolarKe=map.get("太阳")?.layer==="N"?"T":"U";drop.decadeSolarJi=map.get("太阳")?.layer==="D"?"T":"U";if(j===3)all.annualWuQuanAtLife=b.annualWuQuanAtLife;for(const k of fieldsToScore){total++;latest+=Number(drop[k]===x[k]);inherit+=Number(all[k]===x[k]);inc+=Number(x[k]===main[j].expected[k]);}comparison.push({period:x.period,latest:fieldsToScore.map(k=>[k,drop[k]]),inherit:fieldsToScore.map(k=>[k,all[k]]),reference:fieldsToScore.map(k=>[k,x[k]])});}
 return {summary:{layouts,sourceGroups:1,stages:main.length,fields:total,latest,inherit,inc,controls:controls.length,passed:controls.filter(x=>x.pass).length,scopeCalls:main.at(-1).calls,coldCalls:9,gates},main,controls,traces,comparison,induction:{gate:ind.answer.gate,marks:ind.answer.marks.filter(x=>x.carrier==="太阳"),permission:ind.answer.semanticPermission}};
}
