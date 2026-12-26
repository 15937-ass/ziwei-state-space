// E178: scoped source clauses; no event verdict, no answer labels in solver.
import {evaluate as figure,prefix} from './lu_ma_e175.mjs';
import {evaluate as migration} from './migration_e177.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mod=x=>(x%12+12)%12,good=x=>typeof x==='string'&&x.trim().length>0;
const roles=['life','siblings','spouse','children','finance','health','migration','friends','career','property','fortune','parents'];
export const topics=['opportunity','travel','career','friends','risk'];
const and=(...a)=>a.includes('C')?'C':a.includes('F')?'F':a.every(x=>x==='T')?'T':'U';
const not=a=>a==='T'?'F':a==='F'?'T':a;
const identity=r=>JSON.stringify([r.chart,r.layer,r.period,r.name??r.kind,r.site]);
const unique=a=>[...new Map(a.map(x=>[x.identity??identity(x),x])).values()];
const mk=(id,state,source,meaning,evidence=[])=>({id,state,source,meaning,evidence:unique(evidence),event:'U'});
const support=(x)=>x?.state??'U';
function edge(r,a,q,anchors){const n=anchors.find(x=>x.layer==='N'),origin=r.layer==='P'?n:anchors.find(x=>x.layer===r.layer&&x.period===r.period);return {identity:identity(r),physical:r.site,view:r.site,sourceLayer:r.layer,sourcePeriod:r.period,sourceRole:origin?roles[mod(origin.root-r.site)]:null,targetLayer:a.layer,targetPeriod:a.period,targetRole:q.role,source:r.source,basis:r.basis??'unit',value:r.value};}
function result(q,all,extra={}){const claims=all.filter(x=>x.state==='T');return {question:q,all,claims,needs:all.filter(x=>['U','C'].includes(x.state)).map(x=>({id:x.id,state:x.state})),physicalCount:new Set(claims.flatMap(x=>x.evidence.map(e=>e.identity))).size,event:'U',net:'U',...extra};}
// Separate source-clause scope from example attribution. Figure8 and migration consume actual prior evaluators.
export function solveExample(p,q){
 const a=p.anchors.find(x=>x.layer===q.layer&&x.period===q.period&&x.chart===p.chart&&good(x.source));
 if(!a||!roles.includes(q.role)||!topics.includes(q.topic))return result(q,[],{gate:'U'});
 const c=mod(a.root-roles.indexOf(q.role)),isFig=p.rows.some(r=>Object.hasOwn(r,'kind'))||p.target!==undefined,all=[];
 const add=(id,v,source,meaning,edges)=>all.push(mk(id,v,source,meaning,edges));
 if(isFig){
  const x=figure({...p,target:a});
  const v=q.layer==='D'?x.limit:q.layer==='Y'?x.annual:null;
  if(q.role==='life'&&['opportunity','travel'].includes(q.topic)&&v&&v.state!=='X')
    add(q.topic==='opportunity'?'examplePair':'pairTravelContext',v.state,'初218–219；上170',q.topic==='opportunity'?'例中分期禄马财源理由':'禄马的外埠变动语境；并非已出行或仅叠马',v.edges);
  // Explicit local original migration lu, not an inherited D receipt relabelled Y.
  if(q.role==='migration'&&q.topic==='opportunity'&&q.layer==='N'){
   const rs=p.rows.filter(r=>r.chart===p.chart&&r.layer==='P'&&r.period==='fixed'&&r.kind==='禄存'&&good(r.source)&&['T','F'].includes(r.value));
   const pos=rs.filter(r=>r.value==='T'),neg=rs.filter(r=>r.value==='F');
   const st=pos.some(r=>r.site!==c||neg.some(n=>n.site===r.site))?'C':pos.length?'T':neg.some(r=>r.site===c)?'F':'U';
   add('localLu',st,'上170；初218','迁移宫见禄的外埠财源依据，不须马',st==='T'?pos.map(r=>edge(r,a,q,p.anchors)):[]);
  }
 }else if(q.layer==='Y'&&q.role==='migration'){
  const x=migration({...p,question:{layer:q.layer,period:q.period,role:q.role}});
  if(q.topic==='opportunity'){
   add('examplePair',x.states.luMa,'上114；170','年命所会原禄马的外埠机会理由',x.claims.luMa.evidence);
   add('localLu',x.states.natalSolar,'上114；170','年迁太阳原化禄的独立外埠理由，不是禄存',x.claims.natalSolar.evidence);
  }
  if(q.topic==='travel')add('pairTravelContext',x.states.luMa,'上114；170','外埠变动语境，不等于出行无阻',x.claims.luMa.evidence);
  if(q.topic==='risk')for(const k of ['annualJi','limitYang','directJi','borrowJi','physicalFortune','yearFlank','fire'])
   add(k,x.states[k],'上114','具体原例限制理由；不作净判断',x.claims[k].evidence);
 }
 // Neither book example provides a demonstrated career/friend double-stack clause at that role.
 if((q.topic==='career'&&q.role==='career')||(q.topic==='friends'&&q.role==='friends'))
  add(q.topic==='career'?'careerChange':'subordinateChange','U','上170','缺该宫职互叠的完整许可',[]);
 return result(q,all,{gate:'OK',center:c,fullStack:'U'});
}
// Unit contracts are local atomic propositions, NOT full lawful charts. Explicit F is allowed.
const definitions={localLu:['opportunity',['migration'],['lu'],'上170','迁移本宫见禄：外埠财源依据'],pairOpportunity:['opportunity',['life','migration'],['lu','ma'],'上170','禄马配合的财源倾向，仍须本人努力'],pairTravelContext:['travel',['life','migration'],['lu','ma'],'上170','外埠变动语境，不保证出行'],stackWealth:['opportunity',['life','migration'],['stackLu','stackMa'],'上170','互叠增强财源倾向'],luOnly:['opportunity',['life','migration'],['stackLu','!stackMa'],'上170','仅叠禄利求财，不含出外意味'],maOnly:['travel',['life','migration'],['stackMa','!stackLu'],'上170','仅叠马主旅行或奔波，不含得财意味'],careerChange:['career',['career'],['stackLu','stackMa'],'上170','仅主事业吉利变动倾向'],subordinateChange:['friends',['friends'],['stackLu','stackMa'],'上170','仅主下属变动，不扩为所有交友关系'],travelBlocked:['risk',['migration'],['ma','tuo'],'上171','马陀同宫的出行受阻理由']};
export function unitSolve(p,q){
 const a=p.anchors.find(a=>a.layer===q.layer&&a.period===q.period&&a.chart===p.chart&&good(a.source));
 if(!a||!roles.includes(q.role)||!topics.includes(q.topic))return result(q,[],{gate:'U'});
 const c=mod(a.root-roles.indexOf(q.role));
 const raw=(name,layer,period)=>{
  const rr=p.rows.filter(r=>r.chart===p.chart&&r.name===name&&r.layer===layer&&r.period===period&&good(r.source)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&['T','F'].includes(r.value));
  const pos=rr.filter(r=>r.value==='T'),neg=rr.filter(r=>r.value==='F');
  const st=new Set(pos.map(r=>r.site)).size>1||pos.some(r=>neg.some(n=>n.site===r.site))?'C':pos.some(r=>r.site===c)?'T':neg.some(r=>r.site===c)?'F':pos.length?'F':'U';
  return {state:st,evidence:unique(rr.filter(r=>r.site===c||st==='C').map(r=>edge(r,a,q,p.anchors)))};
 };
 const n=p.anchors.find(x=>x.layer==='N'&&x.chart===p.chart&&good(x.source));
 const luP=raw('禄存','P','fixed'),luN=n?raw('太阳化禄','N',n.period):{state:'U',evidence:[]},sun=raw('太阳','P','fixed');
 // A transformation is not a physical Lu Cun. Its carrier must also be admitted.
 const mark={state:and(luN.state,sun.state),evidence:[...luN.evidence,...sun.evidence]};
 const or=(x,y)=>x==='T'||y==='T'?'T':x==='C'||y==='C'?'C':x==='F'&&y==='F'?'F':'U';
 const ls=or(luP.state,mark.state);const lu={state:ls,evidence:[luP,mark].filter(x=>ls!=='T'||x.state==='T').flatMap(x=>x.evidence)};
 const ma=raw('天马','P','fixed'),yl=raw('流禄',a.layer,a.period),ym=raw('流马',a.layer,a.period),tuo=raw('陀罗','P','fixed');
 const combine=(x,y)=>({state:and(x.state,y.state),evidence:[...x.evidence,...y.evidence]});
 const vals={lu,ma,stackLu:combine(lu,yl),stackMa:combine(ma,ym),tuo};
 const all=Object.entries(definitions).filter(([,d])=>d[0]===q.topic&&d[1].includes(q.role)).map(([id,d])=>{
  const pieces=d[2].map(k=>k[0]==='!'?{...vals[k.slice(1)],state:not(vals[k.slice(1)].state)}:vals[k]);
  return mk(id,and(...pieces.map(x=>x.state)),d[3],d[4],pieces.flatMap(x=>x.evidence));
 });
 return result(q,all,{gate:'OK',center:c,atomic:Object.fromEntries(Object.entries(vals).map(([k,v])=>[k,v.state])),physicalLu:luP.state,transformedLu:mark.state});
}
function unit(root,values={}){
 const chart='unit',a={chart,layer:'Y',period:'Y-unit',root,source:'explicit local contract'},n={chart,layer:'N',period:'N-unit',root,source:'explicit local contract'};
 const rows=[['P','fixed','禄存','T'],['N','N-unit','太阳化禄','F'],['P','fixed','太阳','T'],['P','fixed','天马','T'],['Y','Y-unit','流禄','T'],['Y','Y-unit','流马','T'],['P','fixed','陀罗','F']].map(([layer,period,name,value])=>({chart,layer,period,name,site:2,value:values[name]??value,source:'unit observed atom'})).filter(r=>r.value!=='U');
 return {chart,anchors:[n,a],rows};
}
const ids=a=>a.claims.map(x=>x.id).sort();
const want=(role,topic,lu,ma,dl,dm,tuo)=>{
 // Independent explicit direct source lookup: boolean positive conditions, no shared definitions.
 const bothL=lu==='T'&&dl==='T',bothM=ma==='T'&&dm==='T',noL=lu==='F'||dl==='F',noM=ma==='F'||dm==='F',out=[];
 if(topic==='opportunity'&&role==='migration'&&lu==='T')out.push('localLu');
 if(['life','migration'].includes(role)){
 if(topic==='opportunity'){if(lu==='T'&&ma==='T')out.push('pairOpportunity');if(bothL&&bothM)out.push('stackWealth');if(bothL&&noM)out.push('luOnly');}
 if(topic==='travel'){if(lu==='T'&&ma==='T')out.push('pairTravelContext');if(bothM&&noL)out.push('maOnly');}
 }
 if(topic==='career'&&role==='career'&&bothL&&bothM)out.push('careerChange');
 if(topic==='friends'&&role==='friends'&&bothL&&bothM)out.push('subordinateChange');
 if(topic==='risk'&&role==='migration'&&ma==='T'&&tuo==='T')out.push('travelBlocked');
 return out.sort();
};
export function experiment(f8,mig){
 const cases=[],checks=[],metrics={unit:{fields:0,exact:0,weakFalse:0,weakMiss:0},examples:{fields:0,exact:0,weakFalse:0,weakMiss:0}};
 const ck=(v,label)=>{checks.push({label,pass:!!v});if(!v)throw Error(label);};
 const test=(group,label,p,q,expected,solver)=>{
  const a=solver(p,q),got=ids(a);expected=expected.slice().sort();
  ck(eq(got,expected),label+' '+q.role+' '+q.topic+' direct');
  ck(a.event==='U'&&a.net==='U'&&a.claims.every(x=>x.event==='U'),label+' no event');
  ck(a.physicalCount===new Set(a.claims.flatMap(x=>x.evidence.map(e=>e.identity))).size,label+' unique');
  const rows=p.rows.filter(r=>r.value==='T'),names=rows.map(r=>r.name??r.kind),pair=names.some(n=>n.includes('禄'))&&names.some(n=>n.includes('马'));
  // Weak name-only dispatch: assigns the same combination to every asked topic (risk treated as no risk).
  const weak=pair?({opportunity:[group==='examples'?'examplePair':'pairOpportunity'],travel:['pairTravelContext'],career:['careerChange'],friends:['subordinateChange'],risk:[]}[q.topic]):[];
  const z=metrics[group];z.fields++;z.exact+=Number(eq(got,expected));z.weakFalse+=weak.filter(x=>!expected.includes(x)).length;z.weakMiss+=expected.filter(x=>!weak.includes(x)).length;
  cases.push({group,label,input:p,question:q,expected,weak,answer:a});return a;
 };
 const risk=['annualJi','limitYang','directJi','borrowJi','physicalFortune','yearFlank','fire'];
 const exp=(kind,role,topic,drop)=>{
  if(kind==='fig'&&role==='life'&&['opportunity','travel'].includes(topic)&&!drop)return [topic==='opportunity'?'examplePair':'pairTravelContext'];
  if(kind==='mig'&&role==='migration'){
   if(topic==='opportunity')return [...(drop==='lu'||drop==='ma'?[]:['examplePair']),...(drop==='solar'?[]:['localLu'])];
   if(topic==='travel')return drop==='lu'||drop==='ma'?[]:['pairTravelContext'];
   if(topic==='risk')return risk.filter(k=>!(drop==='empty'&&k==='borrowJi')&&!(drop==='ji'&&k==='annualJi'));
  }
  return [];
 };
 for(const j of [1,2,3]){
  const raw=prefix(f8,j);
  for(const drop of ['','lu','ma','duplicate','wrong-period','no-source','restore']){
   const p=cp(raw),a=p.target,kind=drop==='ma'?(j===1?'天马':'流马'):'流禄',row=p.rows.find(r=>r.kind===kind&&r.layer===(j===1&&drop==='ma'?'P':a.layer));
   if(row){if(['lu','ma'].includes(drop))p.rows=p.rows.filter(r=>r!==row);if(drop==='duplicate')p.rows.push({...row,view:mod(row.site+6)});if(drop==='wrong-period')row.period='OTHER';if(drop==='no-source')row.source='';if(drop==='restore'){const s=row.source;row.source='';row.source=s;}}
   for(const role of ['life','migration','career','friends'])for(const topic of topics){
    const expected=j===3?[]:exp('fig',role,topic,['lu','ma','wrong-period','no-source'].includes(drop));
    test('examples','figure stage '+j+' '+drop,p,{layer:a.layer,period:a.period,role,topic},expected,solveExample);
   }
  }
 }
 const n=prefix(f8,0);
 for(const drop of ['', 'lu','ma']){const p=cp(n);if(drop)p.rows=p.rows.filter(r=>r.kind!==(drop==='lu'?'禄存':'天马'));test('examples','figure natal '+drop,p,{layer:'N',period:n.target.period,role:'migration',topic:'opportunity'},drop==='lu'?[]:['localLu'],solveExample);}
 for(const drop of ['','lu','ma','solar','empty','ji','duplicate','substitute','restore']){
  const p=cp(mig),row=p.rows.find(r=>r.name==={lu:'禄存',ma:'天马',solar:'太阳化禄',empty:'空正曜',ji:'太阳化忌',duplicate:'禄存',substitute:'禄存',restore:'禄存'}[drop]);
  if(row){if(['lu','ma','solar','empty','ji'].includes(drop))p.rows=p.rows.filter(r=>r!==row);if(drop==='duplicate')p.rows.push({...row,view:2});if(drop==='substitute'){row.name='天机化禄';row.layer='N';row.period='N庚';row.source='unit counterproof: unsupported same-site transform, not physical Lu Cun';}if(drop==='restore'){const s=row.source;row.source='';row.source=s;}}
  for(const role of ['migration','life','career','friends'])for(const topic of topics)test('examples','migration '+drop,p,{layer:'Y',period:'Y甲子',role,topic},exp('mig',role,topic,drop==='substitute'?'lu':drop),solveExample);
 }
 // Cross product on explicit T/F/U conditions; never counted as independent cases.
 for(const role of ['life','migration','career','friends'])for(const l of ['T','F','U'])for(const m of ['T','F','U'])for(const dl of ['T','F','U'])for(const dm of ['T','F','U']){
  const root=mod(2+roles.indexOf(role)),p=unit(root,{'禄存':l,'天马':m,'流禄':dl,'流马':dm,'陀罗':'T'});
  // In these units the other type of lu is explicitly F, with carrier known.
  for(const topic of topics)test('unit','local truth '+[l,m,dl,dm].join(''),p,{layer:'Y',period:'Y-unit',role,topic},want(role,topic,l,m,dl,dm,'T'),unitSolve);
 }
 const role='migration',q={layer:'Y',period:'Y-unit',role,topic:'opportunity'},p=unit(8,{'禄存':'F','太阳化禄':'T'}),a=test('unit','legitimate transformed lu',p,q,want(role,q.topic,'T','T','T','T','F'),unitSolve);
 ck(a.physicalLu==='F'&&a.transformedLu==='T','transformed not physical');
 const missing=cp(p);missing.rows=missing.rows.filter(r=>r.name!=='太阳');const b=test('unit','missing transformation carrier',missing,q,[],unitSolve);ck(b.transformedLu==='U','carrier unknown');
 const dup=cp(p);dup.rows.push({...dup.rows.find(r=>r.name==='天马'),view:8});const d=test('unit','duplicate displayed ma',dup,q,ids(a),unitSolve);ck(d.physicalCount===a.physicalCount,'display cannot duplicate identity');
 const clean=unit(10),cq={layer:'Y',period:'Y-unit',role:'career',topic:'career'},ca=test('unit','career scope witness',clean,cq,['careerChange'],unitSolve);
 const fq={...cq,role:'friends',topic:'friends'},bad=test('unit','same input changed palace',clean,fq,[],unitSolve);
 const fp=unit(9),fr=test('unit','friend scope witness',fp,fq,['subordinateChange'],unitSolve);
 ck(eq(clean.rows,fp.rows)&&ca.claims[0].id!==fr.claims[0].id,'same physical reasons different role object; local contracts only');
 // Known absence and missing observation must not be conflated.
 const maQ={layer:'Y',period:'Y-unit',role:'migration',topic:'travel'};
 const noLu=unit(8,{'禄存':'F'}),hideLu=unit(8,{'禄存':'U'});
 const na=test('unit','explicit no lu',noLu,maQ,['maOnly'],unitSolve),ha=test('unit','hidden lu',hideLu,maQ,[],unitSolve);
 ck(na.all.find(c=>c.id==='maOnly').state==='T'&&ha.all.find(c=>c.id==='maOnly').state==='U','only requires explicit absence');
 const wrong=cp(p);wrong.rows.find(r=>r.name==='太阳化禄').period='OTHER';const wa=test('unit','wrong period transform',wrong,q,[],unitSolve);ck(wa.transformedLu==='U','wrong period unknown');
 const ns=cp(p);ns.rows.find(r=>r.name==='太阳化禄').source='';test('unit','no source transform',ns,q,[],unitSolve);
 const conflict=unit(8);conflict.rows.push({...conflict.rows.find(r=>r.name==='禄存'),value:'F'});const co=test('unit','local lu conflict',conflict,q,[],unitSolve);ck(co.physicalLu==='C'&&co.atomic.lu==='C','contradiction cannot certify lu');
 const rr=cp(conflict);rr.rows.pop();test('unit','conflict removal restores',rr,q,want(role,q.topic,'T','T','T','T','F'),unitSolve);
 const out={summary:{checks:checks.length,passed:checks.filter(x=>x.pass).length,cases:cases.length,sourceGroups:2,metrics},checks,cases,first:{nameOnly:cases.find(x=>x.group==='examples'&&x.weak.length&&!x.expected.length),rolePair:[{input:clean,answer:ca},{input:fp,answer:fr}],sameInputWrongRole:bad,transformation:[a,b,d]}};
 return out;
}

// Lossless shards: each case references an input and answer in local pools. No answer enters solve.
export function compact(cases,size=200){const out=[];for(let i=0;i<cases.length;i+=size){const pools={inputs:[],answers:[]},maps={inputs:new Map(),answers:new Map()};const put=(k,v)=>{const s=JSON.stringify(v);if(!maps[k].has(s)){maps[k].set(s,pools[k].length);pools[k].push(v);}return maps[k].get(s);};const rows=cases.slice(i,i+size).map(({input,answer,...r})=>({...r,input:put('inputs',input),answer:put('answers',answer)}));out.push({offset:i,rows,pools});}return out;}
