// Deterministic controls; source evidence is represented by anonymous receipts.
export function controls(api,slots,f,old){
 const clone=x=>JSON.parse(JSON.stringify(x)), results=[];
 const ck=(name,actual,expected)=>results.push({name,actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)});
 const p='Y癸亥', base=f.facts, want=rs=>rs.filter(r=>r.period!=='Y壬戌'&&r.sourcePeriod===r.period).map(r=>r.id).sort();
 const oldDiff=[];
 for(const t of ['sourcePeriod','restore','id','delete','order'])for(let i=0;i<base.length;i++){
  const a=clone(base),b=clone(base);if(t==='sourcePeriod')b[i].sourcePeriod='bad';if(t==='restore')a[i].sourcePeriod='bad';if(t==='id')b[i].id+='x';if(t==='delete')b.splice(i,1);if(t==='order')b.push(...b.splice(i,1));
  const u=old.updater(f,p,a).update(p,b),c=old.cold(f,p,b),expected=want(b);
  oldDiff.push({t,i,id:base[i].id,dirty:u.dirty,incremental:u.answer.activeFactIds,cold:c.activeFactIds,expected,incrementalPass:JSON.stringify(u.answer.activeFactIds)===JSON.stringify(expected),coldPass:JSON.stringify(c.activeFactIds)===JSON.stringify(expected)});
 }
 const g=clone(f);g.positions.push({...g.positions[1],id:'conflict',site:5,branch:'巳'});const oldOrder=[old.position(g,p),old.position({...g,positions:[...g.positions].reverse()},p)];
 const row=(id,star,branch,value='T')=>({id,star,branch,value,source:'receipt-'+id});
 const q=[row('a','天机','巳'),row('b','七杀','辰')];
 const lp=rs=>api.layoutResolution(slots,rs);
 ck('two text constraints',lp(q).confirmedRoot,'午');
 ck('with disputed 紫微辰',lp([...q,row('c','紫微','辰')]).status,'C');
 ck('with disputed 廉府巳',lp([row('d','廉贞','巳'),row('e','天府','巳')]).status,'C');
 ck('with conditional table-derived positions',lp([...q,row('c','紫微','午'),row('d','廉贞','戌'),row('e','天府','戌'),row('f','武曲','寅')]).confirmedRoot,'午');
 ck('all constraints missing',lp([]).candidates.length,12);
 ck('restore from conflict',lp(q).status,'T');
 ck('reversal',lp(q.slice().reverse()),lp(q));
 ck('duplicate',lp([...q,q[0]]),lp(q));
 ck('same id different value',lp([...q,{...q[0],value:'F'}]).status,'C');
 ck('negative observation',lp([...q,row('n','天机','巳','F')]).status,'C');
 ck('unknown observation not positive',lp([...q,row('u','紫微','辰','U')]).confirmedRoot,'午');
 ck('incomplete table',api.layoutResolution(slots.slice(1),q).status,'U');
 const c=f.chartToken, anchors=f.anchors.years;
 const obs=(id,period,role,site,branch,value='T')=>({id,chart:c,period,sourcePeriod:period,role,site,branch,value,layer:'Y',source:'receipt-'+id});
 const life=obs('x','Y壬戌','life',5,'巳'), unk=obs('y',p,'health',null,null),good=obs('z',p,'health',6,'午');
 const rr=(rows,role='health',period=p,as=anchors)=>api.roleResolution(c,period,as,rows,role);
 ck('text 丁巳 vs annual 戌 conflict',rr([life],'life','Y壬戌').status,'C');
 ck('壬戌 rule root independent',rr([life],'life','Y壬戌').ruleSite,10);
 ck('戊年 text unknown',rr([unk]).textState,'U');
 ck('癸亥 conditional rule result 午',rr([unk]).ruleSite,6);
 ck('unknown text cannot confirm rule as text',rr([unk]).confirmedSite,null);
 ck('synthetic matching observation',rr([good]).confirmedSite,6);
 ck('synthetic position conflict',rr([good,obs('w',p,'health',4,'辰')]).status,'C');
 ck('conflict reverse',rr([good,obs('w',p,'health',4,'辰')]),rr([obs('w',p,'health',4,'辰'),good]));
 ck('remove conflict',rr([good]).status,'T');
 ck('explicit denial of rule',rr([obs('w',p,'health',6,'午','F')]).status,'C');
 ck('wrong source period',rr([{...good,sourcePeriod:'Y壬戌'}]).confirmedSite,null);
 ck('wrong chart',rr([{...good,chart:'other'}]).confirmedSite,null);
 ck('wrong layer',rr([{...good,layer:'D'}]).confirmedSite,null);
 ck('empty receipt',rr([{...good,source:''}]).confirmedSite,null);
 ck('invalid site',rr([{...good,site:12}]).confirmedSite,null);
 ck('branch/site mismatch',rr([{...good,branch:'辰'}]).confirmedSite,null);
 ck('same ID conflicting value',rr([good,{...good,value:'F'}]).status,'C');
 ck('unknown site not guessed',rr([unk]).confirmedSite,null);
 ck('anchor missing',rr([good],'health',p,[]).ruleSite,null);
 ck('anchor stem mismatch',rr([good],'health',p,anchors.map(a=>a.period===p?{...a,stem:'壬'}:a)).ruleSite,null);
 ck('anchor restored',rr([good]).confirmedSite,6);
 return {oldDiff,oldOrder,oldChecks:old.runE190(f).checks.length,results,summary:{oldIncrementalErrors:oldDiff.filter(r=>!r.incrementalPass).length,oldColdErrors:oldDiff.filter(r=>!r.coldPass).length,oldCases:oldDiff.length,candidatePassed:results.filter(r=>r.pass).length,candidateChecks:results.length}};
}
