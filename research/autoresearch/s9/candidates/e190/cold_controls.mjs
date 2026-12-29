// Expected IDs and states are fixed explicitly, not computed by makeView or cold.
export function runControls(core,fixture,slots,layoutResolution){
 const {base,sourceCatalog,synthetic}=fixture,{chart,decade,A,B}=base,rows=base.rows,out=[];
 const ck=(name,actual,expected)=>out.push({name,actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)});
 const mk=(p=B,rs=rows,cat=sourceCatalog)=>core.makeView({chart,period:p,decade,rows:rs,registry:cat});
 const calc=(p=B,rs=rows,cat=sourceCatalog)=>{const v=mk(p,rs,cat);return {...core.cold(v.strategy,slots,layoutResolution),audit:v.audit};};
 const a=calc(A),b=calc(B),idsA=['04','05','06','07','08','09','13'],idsB=['04','05','06','07','10','14'],supportA=['04','05','06','07','08','09'],supportB=['04','05','06','07','10'];
 ck('A active',a.activeIds,idsA);ck('B active',b.activeIds,idsB);ck('A support excludes conflicted role',a.supportIds,supportA);ck('B support excludes U role and mentions',b.supportIds,supportB);
 ck('A conflicting role',a.roles[0].state,'C');ck('A rule root',a.roles[0].ruleSite,10);ck('B text unknown',b.roles[0].state,'U');ck('B rule health',b.roles[0].ruleSite,6);ck('B confirmed null',b.roles[0].confirmed,null);
 ck('conditional layout',b.layout.confirmedRoot,'午');ck('year chain A',a.audit.chronology,'U');ck('year chain B',b.audit.chronology,'T');ck('B mention pending',b.audit.pending.map(x=>x.id),['11','12','16','17','18','19','20']);ck('A-B-A direct return',calc(A),a);
 const v=mk();ck('strategy surface',Object.keys(v.strategy).sort(),['decade','period','rows','yearRoot']);ck('anonymous row fields',Object.keys(v.strategy.rows[0]).sort(),['id','kind','layer','period','role','site','star','value']);
 const mutations={token:'bogus',sourcePeriod:'bad',value:'F',basis:'other',site:12,layer:'X',period:'bad',chart:'other',observedPeriod:'bad',kind:'bogus',star:'bogus',role:'bogus'};
 for(const [p,want] of [[A,idsA],[B,idsB]])for(const id of want){
  const target=rows.find(r=>r.id===id),expected=want.filter(x=>x!==id);
  for(const [field,value] of Object.entries(mutations)){
   const altered=rows.map(r=>r.id===id?{...r,[field]:value}:r);
   ck(p+'/'+id+'/'+field,calc(p,altered).activeIds,expected);ck(p+'/'+id+'/'+field+'/restore',calc(p).activeIds,want);
  }
  ck(p+'/'+id+'/rename',calc(p,rows.map(r=>r.id===id?{...r,id:'new-'+id}:r)).activeIds,[...expected,'new-'+id].sort());
  ck(p+'/'+id+'/delete',calc(p,rows.filter(r=>r.id!==id)).activeIds,expected);ck(p+'/'+id+'/restore',calc(p).activeIds,want);ck(p+'/'+id+'/duplicate',calc(p,[...rows,target]).activeIds,want);
  ck(p+'/'+id+'/same token different ID',calc(p,[...rows,{...target,id:'alias-'+id}]).activeIds,expected);
 }
 ck('reverse order',calc(B,rows.slice().reverse()),b);
 const add=(r,p=B)=>calc(p,[...rows,r],[...sourceCatalog,r]);
 const neg=synthetic('n','star','P','fixed','天机',5,'F');
 ck('authorized opposite',add(neg).layout.status,'C');ck('authorized opposite no support',add(neg).supportIds,['06','07','10']);ck('authorized opposite recovery',b.layout.status,'T');
 const clash=synthetic('04','star','P','fixed','天机',5,'F',{token:'different'});ck('same ID two authenticated payloads',add(clash).audit.idConflicts,['04']);ck('same ID removed',add(clash).activeIds,idsB.filter(x=>x!=='04'));
 const cross=synthetic('04','ji','Y',B,'贪狼',null,'T',{token:'cross'});ck('same ID cross-layer conflict',add(cross).audit.idConflicts,['04']);ck('future row cannot perturb A',add(cross,A),a);
 const good=synthetic('p','role','Y',B,null,6,'T',{role:'health'}),bad=synthetic('q','role','Y',B,null,4,'T',{role:'health'});
 ck('matching role',add(good).roles[0].confirmed,6);
 const multi=calc(B,[...rows,good,bad],[...sourceCatalog,good,bad]);ck('competing role',multi.roles[0].state,'C');ck('competing role reverse',calc(B,[...rows,bad,good],[...sourceCatalog,bad,good]),multi);ck('competing role restoration',add(good).roles[0].state,'T');
 const falseRole=synthetic('f','role','Y',B,null,6,'F',{role:'health'});ck('negative role',add(falseRole).roles[0].state,'C');
 const wrongJi=synthetic('j','ji','Y',B,'文昌',7,'T'),wrongLiu=synthetic('l','liu','D',decade,'流羊',8,'T');
 ck('even authorized wrong stem',add(wrongJi).audit.rejected.some(x=>x[0]==='j'&&x[1]==='stem_carrier_mismatch'),true);ck('even authorized wrong liu site',add(wrongLiu).audit.rejected.some(x=>x[0]==='l'&&x[1]==='stem_position_mismatch'),true);ck('wrong ji never support',add(wrongJi).supportIds,supportB);
 ck('remove D anchor',calc(B,rows.filter(r=>r.id!=='01')).activeIds,['04','05','10','14']);ck('remove current anchor',calc(B,rows.filter(r=>r.id!=='03')).activeIds,['04','05','06','07']);ck('remove prior anchor',calc(B,rows.filter(r=>r.id!=='02')).audit.chronology,'U');ck('remove link',calc(B,rows.filter(r=>r.id!=='15')).audit.chronology,'U');
 const wrongLink=synthetic('z','link','Y',B,null,null,'T',{from:A,to:B,delta:2});ck('wrong direct year delta',add(wrongLink).audit.chronology,'C');ck('link restore',b.audit.chronology,'T');
 const wrongAnchor=synthetic('z','anchor','Y',B,null,11,'T',{stem:'壬',branch:'亥',cycle:59});ck('wrong stem anchor alone',calc(B,[...rows.filter(r=>r.id!=='03'),wrongAnchor],[...sourceCatalog,wrongAnchor]).activeIds,['04','05','06','07']);
 ck('registry conflicting token fail closed',calc(B,rows,[...sourceCatalog,{...sourceCatalog.find(r=>r.id==='04'),value:'F'}]).activeIds,idsB.filter(x=>x!=='04'));
 const continueOld=[...new Set([...a.activeIds,...b.activeIds])].sort(),clear=b.activeIds.filter(id=>mk().strategy.rows.find(r=>r.id===id).layer==='Y');
 ck('continue old leaks old period IDs',continueOld.filter(id=>!b.activeIds.includes(id)),['08','09','13']);ck('clear loses persistent IDs',b.activeIds.filter(id=>!clear.includes(id)),['04','05','06','07']);
 return {checks:out,initial:{A:a,B:b},baselines:{continueOld,clear,direct:b.activeIds},summary:{checks:out.length,passed:out.filter(x=>x.pass).length,sourceGroups:1,independentSemanticGroups:0,figureGridFacts:0}};
}
