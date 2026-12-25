import {buildInput,openCross,baselineViews} from './cross_period_e151.mjs';
import {strictRecordEqual as eq} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),L=["N","D","Y"],S="甲乙丙丁戊己庚辛壬癸",B="子丑寅卯辰巳午未申酉戌亥",K=["禄","权","科","忌"];
const table=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],short={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
const state=a=>Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state]));
const sig=a=>({states:state(a),allowed:a.allowed,physical:a.physical,marks:a.marks.filter(m=>m.state==="T").map(({physicalId,name,layer,period,kind,site,basis})=>({physicalId,name,layer,period,kind,site,basis})),aux:Object.fromEntries(Object.entries(a.scoped).map(([l,v])=>[l,Object.fromEntries(Object.entries(v).map(([n,p])=>[n,{state:p.state,site:p.site,basis:p.basis}]))])),limits:a.limits});
const mk=(l,n,s,v="T",release=l,chart="A",period=l+"1")=>({chart,layer:l,period,name:n,site:s,value:v,source:"synthetic explicit observation",release});
const coreNames=["N_CHANG_KE","D_CHANG_JI","D_QU_KE","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI","Y_QU_JI","Y_FLOW_COLOCATION"];
// Direct comparison for all actual table-supported positive attributes; separate mnemonic, absolute branches.
// For known stems without conflicting explicit mark rows, all physically observed matching stars are enumerated.
function directClean(i,flow){
 const result=[];
 for(const [l,a] of Object.entries(i.anchors)){
 const j=S.indexOf(a.stem);if(j<0||a.stem?.length!==1)continue;
 for(let k=0;k<4;k++){const n=short[table[j][k]],rows=i.physical.filter(r=>r.name===n&&r.chart===i.chart),pos=[...new Set(rows.filter(r=>r.value==="T").map(r=>r.site))];
 if(pos.length!==1||rows.some(r=>r.site===pos[0]&&r.value==="F"))continue;
 const obs=i.rows.filter(r=>r.layer===l&&r.period===a.period&&r.chart===i.chart&&r.name.endsWith("化"+K[k]));
 if(obs.some(r=>r.value==="T"&&(r.name!==n+"化"+K[k]||r.site!==pos[0])||r.name===n+"化"+K[k]&&r.value==="F"&&r.site===pos[0]))continue;
 if(i.permission==="table"||obs.some(r=>r.value==="T"&&r.name===n+"化"+K[k]&&r.site===pos[0]))result.push([l,a.period,n,K[k],pos[0]]);
 }}
 return result.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
const tuples=a=>a.marks.filter(x=>x.state==="T").map(x=>[x.layer,x.period,x.name,x.kind,x.site]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
const compact=x=>Object.fromEntries(Object.entries(x).filter(([k])=>k!=="source"));
function sameSubset(a,b,keys){return keys.every(k=>a[k]===b[k]);}
export function scoreCross(raw,layouts,f,e100){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},flow=e100.flowRows,checks=[],runs=[],prefix=[],baseline=[],attacks=[];
 const check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 const baseExtras=[mk("N","文昌化科",5),mk("N","擎羊",6,"T","D"),mk("N","陀罗",4,"T","D"),mk("D","文曲化科",9)];
 const open=(r,l,p,e=[])=>{const i=buildInput(r,l,p,layouts,e),s=openCross(i,t,flow),a=s.answer,c=s.consume(a);return {i,a,audit:c.audit};};
 check("40 cells independent",eq(t.rows,table.map(x=>[...x].map(k=>short[k]))));
 for(const l of L)for(const p of ["observed","table"]){
 const z=open(raw,l,p),a=z.a,v=state(a),want=l==="N"?(p==="table"?["N_CHANG_KE"]:[]):l==="D"?(p==="table"?coreNames.slice(0,6):["D_CHANG_JI","D_OPPOSITE"]):(p==="table"?coreNames:["D_CHANG_JI","D_OPPOSITE","Y_QU_JI","Y_FLOW_COLOCATION"]);
 const pass=z.audit.pass&&eq(a.allowed,want)&&eq(tuples(a),directClean(z.i,flow))&&new Set(a.physical.map(x=>x.id)).size===a.physical.length&&Object.values(a.limits).every(x=>x==="U");
 runs.push({id:"base:"+l+":"+p,input:z.i,result:sig(a),pass});check("base:"+l+":"+p,pass,{actual:a.allowed,want,tuples:tuples(a),direct:directClean(z.i,flow)});
 const views=baselineViews(a),scoped=views.scoped;
 baseline.push({phase:l,permission:p,total:scoped.length,current:views.current.length,overwrite:views.overwrite.length,merged:views.merged.length,mergedRecoverScoped:0,views});
 }
 const z=open(raw,"Y","table"),v=state(z.a);
 check("same physical Chang, different scope",z.a.facts.SAME_CHANG_CROSS_PERIOD.state==="T"&&z.a.marks.filter(m=>m.name==="文昌"&&m.state==="T").every(m=>m.physicalId===JSON.stringify(["A","P","fixed",5,"文昌"])));
 check("natal clip exact positions, not annual/decade sheep",z.a.scoped.N.擎羊.site===6&&z.a.scoped.N.陀罗.site===4&&z.a.scoped.D.擎羊.site===10&&z.a.scoped.D.陀罗.site===8&&z.a.facts.N_CLIP_D_JI.state==="T");
 check("year Qu and flow Chang different identities",z.a.facts.Y_FLOW_COLOCATION.state==="T"&&z.a.scoped.Y.流昌.site===9&&z.a.scoped.Y.流昌.identity!==z.a.marks.find(m=>m.layer==="Y"&&m.name==="文曲"&&m.kind==="忌").physicalId);
 function probe(id,mut,extra,permission,want,phase="Y"){
 const r=cp(raw),es=cp(extra);mut(r,es);const z=open(r,phase,permission,es),actual=state(z.a),pass=z.audit.pass&&sameSubset(actual,want,Object.keys(want))&&Object.values(z.a.limits).every(x=>x==="U")&&new Set(z.a.physical.map(x=>x.id)).size===z.a.physical.length;
 runs.push({id,input:z.i,result:sig(z.a),expected:want,pass});check(id,pass,{actual,want});return z;
 }
 const noop=()=>{};
 probe("explicit synthetic all",noop,baseExtras,"observed",Object.fromEntries(coreNames.map(n=>[n,"T"])));
 for(const n of ["擎羊","陀罗"]){
 probe("withdraw natal "+n,(r,e)=>e.splice(e.findIndex(x=>x.name===n),1),baseExtras,"observed",{N_CLIP_D_JI:"U",D_OPPOSITE:"T",SAME_CHANG_CROSS_PERIOD:"T",Y_FLOW_COLOCATION:"T"});
 probe("counterproof natal "+n,(r,e)=>{const x=e.find(r=>r.name===n);e.push({...x,value:"F",source:"negative"});},baseExtras,"table",{N_CLIP_D_JI:"C",D_OPPOSITE:"T",Y_FLOW_COLOCATION:"T"});
 probe("restore natal "+n,(r,e)=>{const x=e.find(r=>r.name===n);e.push({...x,value:"F"});e.pop();},baseExtras,"observed",{N_CLIP_D_JI:"T",D_OPPOSITE:"T"});
 probe("wrong site natal "+n,(r,e)=>{e.find(x=>x.name===n).site=9;},baseExtras,"table",{N_CLIP_D_JI:"C",D_OPPOSITE:"T"});
 }
 probe("only D sheep cannot stand for N",(r,e)=>{},[mk("D","擎羊",10),mk("D","陀罗",8)],"observed",{N_CLIP_D_JI:"U",D_OPPOSITE:"T"});
 probe("D sheep wrong location isolated",noop,[...baseExtras,mk("D","擎羊",6),mk("D","陀罗",4)],"table",{N_CLIP_D_JI:"T",D_OPPOSITE:"T"});
 probe("foreign natal sheep ignored",noop,[mk("N","擎羊",6,"T","D","B"),mk("N","陀罗",4,"T","D","B")],"observed",{N_CLIP_D_JI:"U",D_OPPOSITE:"T"});
 probe("wrong natal period sheep ignored",noop,[mk("N","擎羊",6,"T","D","A","N2"),mk("N","陀罗",4,"T","D","A","N2")],"observed",{N_CLIP_D_JI:"U",D_OPPOSITE:"T"});
 probe("N Ke explicit contrary",noop,[...baseExtras,mk("N","文昌化科",5,"F")],"table",{N_CHANG_KE:"C",SAME_CHANG_CROSS_PERIOD:"C",D_CHANG_JI:"T",N_CLIP_D_JI:"T",Y_FLOW_COLOCATION:"T"});
 probe("N Ke wrong scope D",noop,[mk("D","文昌化科",5)],"table",{N_CHANG_KE:"T",D_QU_KE:"C",D_CHANG_JI:"T",Y_FLOW_COLOCATION:"T"});
 probe("D Ji wrong scope N",noop,[mk("N","文昌化忌",5)],"table",{N_CHANG_KE:"T",D_CHANG_JI:"T",Y_FLOW_COLOCATION:"T"});
 probe("D Ji explicit counterproof",(r,e)=>r.overlays.push({...r.overlays.find(x=>x.layer==="D"),value:"F",source:"counterproof"}),[],"table",{N_CHANG_KE:"T",D_CHANG_JI:"C",D_OPPOSITE:"C",N_CLIP_D_JI:"C",Y_FLOW_COLOCATION:"T"});
 probe("D Ji observation withdrawn",(r,e)=>r.overlays=r.overlays.filter(x=>x.layer!=="D"),[],"observed",{D_CHANG_JI:"U",D_OPPOSITE:"U",Y_FLOW_COLOCATION:"T"});
 probe("D Ji observation withdrawn table",(r,e)=>r.overlays=r.overlays.filter(x=>x.layer!=="D"),[],"table",{D_CHANG_JI:"T",D_OPPOSITE:"T",N_CHANG_KE:"T"});
 probe("annual flow counterproof",(r,e)=>r.overlays.push({...r.overlays.find(x=>x.name==="流昌"),value:"F",source:"counterproof"}),[],"table",{N_CHANG_KE:"T",D_CHANG_JI:"T",N_CLIP_D_JI:"T",Y_FLOW_COLOCATION:"C",Y_QU_JI:"T"});
 probe("annual Qu Ji contrary",(r,e)=>r.overlays.push({...r.overlays.find(x=>x.name==="文曲化忌"),value:"F",source:"counterproof"}),[],"table",{D_QU_KE:"T",N_CLIP_D_JI:"T",Y_QU_JI:"C",Y_FLOW_COLOCATION:"C"});
 probe("annual flow wrong period ignored",(r,e)=>r.overlays.find(x=>x.name==="流昌").period="Y2",[],"observed",{Y_FLOW_COLOCATION:"U",Y_QU_JI:"T",D_CHANG_JI:"T"});
 probe("physical Chang contradiction",(r,e)=>r.cells[5].rows.push({...r.cells[5].rows.find(x=>x.name==="文昌"),value:"F",source:"counterproof"}),[],"table",{N_CHANG_KE:"C",D_CHANG_JI:"C",N_CLIP_D_JI:"C",Y_FLOW_COLOCATION:"T"});
 probe("physical Qu missing",(r,e)=>r.cells[9].rows=r.cells[9].rows.filter(x=>x.name!=="文曲"),[],"table",{D_QU_KE:"U",Y_QU_JI:"U",Y_FLOW_COLOCATION:"U",N_CLIP_D_JI:"T"});
 probe("D target physical Tianji missing",(r,e)=>r.cells[11].rows=[],[],"table",{D_OPPOSITE:"U",N_CLIP_D_JI:"T",Y_FLOW_COLOCATION:"T"});
 probe("D center moved only relation changes",(r,e)=>r.anchors.decade.root=4,[],"table",{D_OPPOSITE:"F",N_CLIP_D_JI:"T",N_CHANG_KE:"T"});
 probe("borrow display site not physical",(r,e)=>r.links[0].view=5,[],"table",{Y_FLOW_COLOCATION:"T",N_CLIP_D_JI:"T"});
 probe("D stem changed remove old scoped observation",(r,e)=>{r.anchors.decade.stem="甲";r.overlays=r.overlays.filter(x=>x.layer!=="D");},[],"table",{N_CHANG_KE:"T",D_CHANG_JI:"F",SAME_CHANG_CROSS_PERIOD:"F",Y_FLOW_COLOCATION:"T"});
 probe("Y stem changed remove old scoped observations",(r,e)=>{r.anchors.annual.stem="辛";r.overlays=r.overlays.filter(x=>x.layer!=="Y");},[],"table",{N_CHANG_KE:"T",D_CHANG_JI:"T",D_QU_KE:"T",Y_QU_JI:"F",Y_FLOW_COLOCATION:"F"});
 probe("unknown natal stem",(r,e)=>delete r.anchors.natal.stem,[],"table",{N_CHANG_KE:"U",N_CLIP_D_JI:"U",D_CHANG_JI:"T",Y_FLOW_COLOCATION:"T"});
 probe("D missing stem but direct mark observed",(r,e)=>delete r.anchors.decade.stem,[],"observed",{D_CHANG_JI:"T",D_OPPOSITE:"T",N_CLIP_D_JI:"U"});
 for(const l of ["N","D"])for(const p of ["observed","table"]){
 const a=open(raw,l,p,baseExtras);
 for(const [id,mut] of [["replace Y",r=>{r.anchors.annual.stem="甲";r.cells[3].rows=[{chart:"A",layer:"P",period:"fixed",site:3,name:"武曲",value:"T",source:"future"}];}],["remove Y",r=>{delete r.anchors.annual;r.overlays=r.overlays.filter(x=>x.layer!=="Y");r.links=[];r.timeLinks=[];}],["contradict Y",r=>r.overlays.push({...r.overlays.find(x=>x.layer==="Y"),value:"F",source:"future"})]]){
 const r=cp(raw);mut(r);const b=open(r,l,p,[...baseExtras,mk("Y","流昌",9,"F")]),pass=eq(a.i,b.i)&&eq(a.a,b.a);
 prefix.push({phase:l,permission:p,id,pass});check("prefix:"+l+p+id,pass);
 }}
 const valid=openCross(z.i,t,flow),a=valid.answer;
 for(const [id,mut] of [["erase N scope",x=>x.marks=x.marks.filter(m=>m.layer!=="N")],["wrong clipping scope",x=>x.facts.N_CLIP_D_JI.deps[1].layer="D"],["physical duplicate",x=>x.physical.push(cp(x.physical[0]))],["wrong star site",x=>x.marks.find(m=>m.name==="文昌").site=3],["event overclaim",x=>x.limits.event="T"],["strength overclaim",x=>x.limits.strength="T"]]){
 const bad=cp(a);mut(bad);const c=valid.consume(bad),pass=!c.audit.pass&&c.answer===null;attacks.push({id,pass});check("attack:"+id,pass);
 }
 const good=valid.consume(a);let blocked=false;try{good.answer.marks[0].site=3;}catch(e){blocked=true;}check("freeze after consumption",blocked&&valid.consume(good.answer).audit.pass);
 return {summary:{runs:runs.length,runsPassed:runs.filter(x=>x.pass).length,prefix:prefix.length,prefixPassed:prefix.filter(x=>x.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(x=>x.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,sourceGroups:1},checks,runs,prefix,baseline,attacks};
}
