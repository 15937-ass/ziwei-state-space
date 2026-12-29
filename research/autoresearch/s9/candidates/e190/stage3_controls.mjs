// Fixed-case oracle: explicit dependencies, no call to candidate admission or grouping.
export function stage3(core,gate,fixture,slots,layoutResolution){
 const {base,sourceCatalog}=fixture,{chart,decade,A,B,rows}=base;
 const checks=[],first=[],objects=[],seen=new Map();
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b);
 const ref=x=>{const k=key(x);if(!seen.has(k)){seen.set(k,objects.length);objects.push(canon(x));}return seen.get(k);};
 const ck=(name,actual,expected)=>checks.push({name,actual:ref(actual),expected:ref(expected),pass:eq(actual,expected)});
 const input=(period,rs=rows,registry=sourceCatalog)=>({chart,decade,period,rows:rs,registry});
 const old=(p,rs=rows,c=sourceCatalog)=>{const v=core.makeView(input(p,rs,c));return {...core.cold(v.strategy,slots,layoutResolution),audit:v.audit};};
 const actual=(p,rs=rows,c=sourceCatalog)=>gate.fixedCold(input(p,rs,c),slots);
 const without=(xs,id)=>xs.filter(x=>x.id!==id);
 const update=(xs,id,fn)=>xs.map(r=>r.id===id?fn(r):r);
 const baseline={};
 const names={'04':'P/fixed/star/天机','05':'P/fixed/star/七杀','06':'D/D辛酉/liu/流羊','07':'D/D辛酉/liu/流陀','08':'Y/Y壬戌/ji/武曲','09':'Y/Y壬戌/liu/流陀','10':'Y/Y癸亥/ji/贪狼','13':'Y/Y壬戌/role/life','14':'Y/Y癸亥/role/health'};
 const sites={'04':5,'05':4,'06':10,'07':8,'08':2,'09':10,'10':null,'13':5,'14':null};
 const pendingInfo={'11':['mention','文昌',7,B,null],'12':['mention','天机',5,B,null],'16':['disputed','廉贞',5,'fixed','fixed'],'17':['disputed','天府',5,'fixed','fixed'],'18':['disputed','紫微',null,'fixed','fixed'],'19':['mention','擎羊',null,B,null],'20':['mention','天刑',null,B,null]};
 function oracle(p,removed){
  const has=id=>id!==removed,y=p===A?'02':'03',rid=p===A?'13':'14';
  const ids=['04','05',...(has('01')?['06','07']:[]),...(has(y)?p===A?['08','09','13']:['10','14']:[])].filter(has).sort();
  const groups=ids.map(id=>({name:names[id],state:id==='14'?'U':'T',sites:sites[id]===null?[]:[sites[id]],ids:[id],support:id==='14'?[]:[id],negative:[],conflict:[]})).sort((a,b)=>a.name.localeCompare(b.name));
  const stars=ids.filter(x=>x==='04'||x==='05');
  const all=[...new Set(slots.map(s=>s.z))];
  const candidates=all.filter(z=>(!stars.includes('04')||slots.some(s=>s.z===z&&s.p==='巳'&&s.g.split('+').includes('天机')))&&(!stars.includes('05')||slots.some(s=>s.z===z&&s.p==='辰'&&s.g.split('+').includes('七杀')))).sort();
  const layout={status:candidates.length===1?'T':'U',candidates,confirmedRoot:candidates.length===1?candidates[0]:null,evidenceIds:stars,conflictIds:[],rejected:[]};
  const roles=ids.includes(rid)?[{role:p===A?'life':'health',state:p===A?'C':'U',textSites:p===A?[5]:[],ruleSite:p===A?10:6,confirmed:null,ids:[rid]}]:[];
  const pending=(p===A?['16','17','18']:['11','12','16','17','18','19','20']).filter(has).map(id=>{const [kind,star,site,period,sourcePeriod]=pendingInfo[id];return {id,kind,star,role:null,site,value:'U',period,sourcePeriod};});
  const chain=p===B&&has('02')&&has('03')&&has('15');
  return {groups,layout,roles,activeIds:ids,supportIds:ids.filter(id=>id!==rid),blockedIds:ids.filter(id=>id===rid),pending,anchorIds:['01',y].filter(has),chronology:chain?'T':'U',linkEvidence:chain?['15']:[],idConflicts:[],duplicateTokens:[]};
 }
 function projection(x){const {audit,authority,...rest}=x;const {rejected,...a}=audit;return {...rest,...a};}
 for(const p of [A,B]){
  baseline[p]=actual(p);
  ck(p+'/clean oracle',projection(baseline[p]),oracle(p,null));
  const {authority,...newClean}=baseline[p];ck(p+'/clean old unchanged',newClean,old(p));
  for(const r of rows){
   const id=r.id,want=oracle(p,id);
   ck(p+'/'+id+'/row withdraw',projection(actual(p,without(rows,id))),want);
   ck(p+'/'+id+'/authority withdraw',projection(actual(p,rows,without(sourceCatalog,id))),want);
   ck(p+'/'+id+'/restore',actual(p),baseline[p]);
  }
  for(const r of sourceCatalog){
   const visible=r.layer!=='Y'||r.period===p||p===B&&r.id==='02';
   if(!visible)continue;
   for(const [k,val] of [['anchor',''],['grade','forged'],['book','other'],['pdfSha256','bad']]){
    const c=update(sourceCatalog,r.id,t=>({...t,source:{...t.source,[k]:val}}));
    const before=old(p,rows,c),oldBase=old(p);
    first.push({period:p,id:r.id,field:k,oldUnchanged:eq(before,oldBase)});
    const x=actual(p,rows,c);
    ck(p+'/'+r.id+'/metadata/'+k,projection(x),oracle(p,r.id));
    ck(p+'/'+r.id+'/metadata rejected/'+k,x.authority.denied,[r.token]);
    ck(p+'/'+r.id+'/metadata restore/'+k,actual(p),baseline[p]);
   }
  }
  ck(p+'/row and registry reverse',actual(p,rows.slice().reverse(),sourceCatalog.slice().reverse()),baseline[p]);
 }
 const f={...sourceCatalog.find(r=>r.id==='10'),token:'r04'};
 const oldFuture=old(A,rows,[...sourceCatalog,f]);
 ck('old future collision reproduced',oldFuture.activeIds.includes('04'),false);
 ck('new future registry isolated',actual(A,rows,[...sourceCatalog,f]),baseline[A]);
 ck('new future collision when visible fails closed',actual(B,rows,[...sourceCatalog,f]).activeIds.includes('04'),false);
 const change=r=>({...r,site:6});
 ck('joint payload mutation denied',projection(actual(B,update(rows,'04',change),update(sourceCatalog,'04',change))),oracle(B,'04'));
 ck('joint payload restore',actual(B),baseline[B]);
 for(const field of ['stem','branch','cycle','site','value','sourcePeriod','observedPeriod','token','basis','kind','from','to','delta','role']){
  for(const id of ['01','02','03','13','14','15']){
   const altered=update(rows,id,r=>({...r,[field]:'invalid'}));
   ck('B/'+id+'/field/'+field,projection(actual(B,altered)),oracle(B,id));
   ck('B/'+id+'/field restore/'+field,actual(B),baseline[B]);
  }
 }
 let outside=false;try{gate.fixedCold({...input(B),period:'Y甲子'},slots)}catch(e){outside=e.message.includes('outside fixed')}
 ck('outside chronology domain rejected',outside,true);
 ck('A B A cold return',actual(A),baseline[A]);
 return {checks,objects,first,baseline,summary:{checks:checks.length,passed:checks.filter(x=>x.pass).length,oldMetadataUnchanged:first.filter(x=>x.oldUnchanged).length,oldMetadataTrials:first.length,sourceGroups:1,independentSemanticGroups:0,figureGridFacts:0}};
}
