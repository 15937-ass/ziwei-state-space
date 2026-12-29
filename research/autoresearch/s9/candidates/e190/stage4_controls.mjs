import {sample,syntheticCatalog} from './stage4_fixture.mjs';
// Independent expected values are specified by scenario, not by candidate output.
export function stage4(candidate,fixture,slots,old){
 const {base,sourceCatalog}=fixture,{chart,decade,A,B,rows}=base;
 const {evaluate,evaluateSynthetic,ruleCatalog}=candidate,checks=[],first=[];
 const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b)),sort=xs=>[...new Set(xs)].sort();
 const ck=(name,actual,expected)=>checks.push({name,actual,expected,pass:eq(actual,expected)});
 const input=(period=B,rs=rows,registry=sourceCatalog,rules=ruleCatalog)=>({chart,decade,period,rows:rs,registry,rules});
 const run=(names=[],rules=ruleCatalog,reverse=false)=>{const rr=[...rows,...names.map(n=>sample[n])],cc=[...sourceCatalog,...syntheticCatalog.filter(r=>names.some(n=>sample[n].token===r.token))];const {testOnly,...out}=evaluateSynthetic(input(B,reverse?rr.reverse():rr,reverse?cc.reverse():cc,rules),slots);if(testOnly!==true)throw Error('unmarked synthetic path');return out;};
 const cleanA=evaluate(input(A),slots),cleanB=evaluate(input(),slots);
 const names=['04','05','06','07','10','14'],support=['04','05','06','07','10'];
 const snap=x=>({active:x.activeIds,support:x.supportIds,blocked:x.blockedIds,roles:x.roles,layout:x.layout,chronology:x.audit.chronology,linkEvidence:x.audit.linkEvidence,carrier:x.carrierPosition,anchorStatus:x.anchorStatus});
 const baseRole={role:'health',state:'U',textSites:[],ruleSite:6,confirmed:null,ids:['14']};
 const baseLayout={status:'T',candidates:['午'],confirmedRoot:'午',evidenceIds:['04','05'],conflictIds:[],rejected:[]};
 const baseAnchors=[{period:decade,state:'T',ids:['01'],conflictIds:[]},{period:A,state:'T',ids:['02'],conflictIds:[]},{period:B,state:'T',ids:['03'],conflictIds:[]}];
 const baseCarrier=[{id:'10',site:null,state:'U'}];
 const baseline={active:names,support,blocked:['14'],roles:[baseRole],layout:baseLayout,chronology:'T',linkEvidence:['15'],carrier:baseCarrier,anchorStatus:baseAnchors};
 const expectedRole=(ids,state,sites,confirmed=null,ruleSite=6)=>[{role:'health',state,textSites:sites,ruleSite,confirmed,ids:sort(ids)}];
 const E=(patch={})=>({...baseline,...patch});
 const add=(...ids)=>sort([...names,...ids]),sup=(...ids)=>sort([...support,...ids]),block=(...ids)=>sort(['14',...ids]);
 ck('clean B independent fields',snap(cleanB),baseline);
 for(const [p,x] of [[A,cleanA],[B,cleanB]]){
  const {rules,anchorStatus,carrierPosition,...legacy}=x;
  ck(p+'/full clean regression',legacy,old.fixedCold(input(p),slots));
 }
 const cases=[
  ['matching role',['goodRole'],E({active:add('21'),support:sup('21'),blocked:[],roles:expectedRole(['14','21'],'T',[6],6)})],
  ['wrong role',['wrongRole'],E({active:add('22'),blocked:block('22'),roles:expectedRole(['14','22'],'C',[4])})],
  ['two positions',['goodRole','wrongRole'],E({active:add('21','22'),blocked:block('21','22'),roles:expectedRole(['14','21','22'],'C',[])})],
  ['negative role',['noHealth'],E({active:add('23'),blocked:block('23'),roles:expectedRole(['14','23'],'C',[])})],
  ['negative other position',['notChen'],E({active:add('24'),blocked:block('24'),roles:expectedRole(['14','24'],'U',[])})],
  ['opposite star',['noTianji'],E({active:add('25'),support:['06','07','10'],blocked:block('04','05','25'),layout:{status:'C',candidates:[],confirmedRoot:null,evidenceIds:['04','05','25'],conflictIds:['04','05','25'],rejected:[]}})],
  ['two star positions',['otherTianji'],E({active:add('26'),support:['06','07','10'],blocked:block('04','05','26'),layout:{status:'C',candidates:[],confirmedRoot:null,evidenceIds:['04','05','26'],conflictIds:['04','05','26'],rejected:[]}})],
  ['correct carrier position',['rightCarrier'],E({active:add('27'),support:sup('27'),carrier:[...baseCarrier,{id:'27',site:0,state:'T'}]})],
  ['wrong carrier position',['wrongCarrier'],E({active:add('28'),blocked:block('28'),carrier:[...baseCarrier,{id:'28',site:6,state:'C'}]})],
  ['competing carrier positions',['rightCarrier','wrongCarrier'],E({active:add('27','28'),support:support.filter(x=>x!=='10'),blocked:block('10','27','28'),carrier:[...baseCarrier,{id:'27',site:0,state:'T'},{id:'28',site:6,state:'C'}]})],
  ['wrong carrier stem',['wrongStem'],baseline],['wrong flowing malefic',['wrongLiu'],baseline],
  ['contradictory anchor',['noAnchor'],E({active:['04','05','06','07'],support:['04','05','06','07'],blocked:[],roles:[],chronology:'U',linkEvidence:[],carrier:[],anchorStatus:[...baseAnchors.slice(0,2),{period:B,state:'C',ids:['03','31'],conflictIds:['03','31']}]})],
  ['malformed anchor',['malformedAnchor'],baseline],
  ['equivalent anchor',['duplicateAnchor'],E({anchorStatus:[...baseAnchors.slice(0,2),{period:B,state:'T',ids:['03','33'],conflictIds:[]}]})],
  ['negative link',['noLink'],E({chronology:'C',linkEvidence:['15','34']})],
  ['wrong delta',['wrongDelta'],E({chronology:'C',linkEvidence:['15','35']})]
 ];
 for(const [label,ns,want] of cases){
  const x=run(ns);ck(label+'/semantic fields',snap(x),want);
  ck(label+'/reverse',run(ns,ruleCatalog,true),x);ck(label+'/restore',run(),cleanB);
  const oldInput=input(B,[...rows,...ns.map(n=>sample[n])],[...sourceCatalog,...syntheticCatalog.filter(r=>ns.some(n=>sample[n].token===r.token))]);
  const raw=old.makeView(oldInput),prior={...old.cold(raw.strategy,slots,old.layoutResolution),audit:raw.audit};
  if(label==='wrong carrier position'||label==='contradictory anchor'||label==='equivalent anchor')first.push({label,old:{support:prior.supportIds,anchorIds:prior.audit.anchorIds,chronology:prior.audit.chronology},corrected:{support:x.supportIds,anchors:x.anchorStatus,chronology:x.audit.chronology}});
  if(label==='wrong carrier stem')ck('wrong stem rejection',x.audit.rejected,[['29','stem_carrier_mismatch']]);
  if(label==='wrong flowing malefic')ck('wrong liu rejection',x.audit.rejected,[['30','stem_position_mismatch']]);
  if(label==='malformed anchor')ck('invalid anchor rejection',x.audit.rejected,[['32','invalid_anchor']]);
 }
 const drop=id=>ruleCatalog.filter(r=>r.id!==id);
 const noLayout={status:'U',candidates:[],confirmedRoot:null,evidenceIds:[],conflictIds:[],rejected:[],reason:'rule_not_authorized'};
 const noAnchors=baseAnchors.map(r=>({...r,state:'U',ids:[]}));
 const perms={
  anchor:E({active:['04','05'],support:['04','05'],blocked:[],roles:[],chronology:'U',linkEvidence:[],carrier:[],anchorStatus:noAnchors}),
  role:E({roles:expectedRole(['14'],'U',[],null,null)}),
  ji:E({active:names.filter(x=>x!=='10'),support:support.filter(x=>x!=='10'),carrier:[]}),
  liu:E({active:names.filter(x=>!['06','07'].includes(x)),support:support.filter(x=>!['06','07'].includes(x))}),
  chronology:E({chronology:'U',linkEvidence:[]}),
  layout:E({support:['06','07','10'],blocked:block('04','05'),layout:noLayout})
 };
 for(const [id,want] of Object.entries(perms)){
  const x=evaluate(input(B,rows,sourceCatalog,drop(id)),slots);
  ck('withdraw '+id,snap(x),want);
  const tampered=evaluate(input(B,rows,sourceCatalog,ruleCatalog.map(r=>r.id===id?{...r,anchor:'forged'}:r)),slots);
  ck('tamper grant '+id,snap(tampered),want);ck('grant denied '+id,tampered.rules.denied,[id]);
  ck('restore '+id,evaluate(input(),slots),cleanB);
 }
 const none=evaluate(input(B,rows,sourceCatalog,[]),slots);
 ck('all rules withheld',snap(none),E({active:['04','05'],support:[],blocked:['04','05'],roles:[],layout:noLayout,chronology:'U',linkEvidence:[],carrier:[],anchorStatus:noAnchors}));
 ck('no role grant on matching role',run(['goodRole'],drop('role')).roles,expectedRole(['14','21'],'U',[6],null,null));
 ck('no layout grant on known carrier',run(['rightCarrier'],drop('layout')).carrierPosition,[...baseCarrier,{id:'27',site:0,state:'U'}]);
 ck('no layout grant blocks known carrier',run(['rightCarrier'],drop('layout')).supportIds,['06','07','10']);
 ck('no chronology grant on contradiction',run(['wrongDelta'],drop('chronology')).audit.chronology,'U');
 const rejected=evaluate(input(B,[...rows,sample.goodRole],[...sourceCatalog,syntheticCatalog[0]]),slots);
 ck('real authority rejects synthetic token',snap(rejected),baseline);
 ck('real authority denied token',rejected.authority.denied,['r21']);
 ck('role conflict group',run(['goodRole','wrongRole']).groups.find(g=>g.name.endsWith('/health')),{name:'Y/Y癸亥/role/health',state:'C',sites:[],ids:['14','21','22'],support:[],negative:[],conflict:['21','22']});
 ck('star conflict group',run(['noTianji']).groups.find(g=>g.name.endsWith('/天机')),{name:'P/fixed/star/天机',state:'C',sites:[],ids:['04','25'],support:[],negative:['25'],conflict:['04','25']});
 ck('carrier conflict group',run(['rightCarrier','wrongCarrier']).groups.find(g=>g.name.endsWith('/贪狼')),{name:'Y/Y癸亥/ji/贪狼',state:'C',sites:[],ids:['10','27','28'],support:[],negative:[],conflict:['10','27','28']});
 return {summary:{checks:checks.length,passed:checks.filter(c=>c.pass).length,syntheticCases:cases.length,ruleKinds:ruleCatalog.length,sourceGroups:1,independentSemanticGroups:0,figureGridFacts:0},checks,first,cleanA,cleanB};
}
