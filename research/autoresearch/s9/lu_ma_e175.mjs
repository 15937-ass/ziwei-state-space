// E175: printed-example attribution vs geometry-only candidate pairings.
const B='子丑寅卯辰巳午未申酉戌亥',S='甲乙丙丁戊己庚辛壬癸',LU=[2,3,5,6,5,6,8,9,11,0],MA=[2,11,8,5];
const cp=x=>JSON.parse(JSON.stringify(x)),good=x=>typeof x==='string'&&x.trim().length>0,mod=x=>(x+12)%12;
const id=r=>JSON.stringify([r.chart,r.layer,r.period,r.kind,r.site]),slot=r=>JSON.stringify([r.chart,r.layer,r.period,r.site]);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uniq=rs=>[...new Map(rs.map(r=>[JSON.stringify(r),r])).values()],sort=a=>a.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
export function fixture(f){
 const chart=f.chart,anchors=f.stages.map(x=>cp(x.anchor)),rows=[];
 const put=(layer,period,kind,site,source,basis)=>rows.push({chart,layer,period,kind,site,value:'T',source,basis});
 put('P','fixed','禄存',5,'初218文、图八巳格','observed');
 put('P','fixed','天马',2,'初219图八寅格','observed');
 const g=f.stages[0].rows.find(x=>x.name==='贪狼化禄');
 put(g.layer,g.period,g.name,g.site,'初218文、E167原行','observed');
 for(const a of anchors.slice(1)){
  const year=a.layer==='Y',first=a.period==='Y1980',p=a.period;
  put(a.layer,p,'流禄',LU[S.indexOf(a.stem)],year?(first?'初219庚申文、初39':'初219辛酉文、初39'):'初218甲寅文、初39',first||!year?'observed':'derived');
  put(a.layer,p,'流马',MA[a.root%4],first?'初219庚申迁移文、初44图十五':'初44图十五、初215流马法',first?'observed':'derived');
 }
 return {chart,anchors,rows};
}
export function prefix(f,j){
 const a=f.anchors.slice(0,j+1),active=a.filter((v,k)=>!a.slice(k+1).some(w=>w.layer===v.layer));
 return {chart:f.chart,anchors:cp(active),rows:cp(f.rows.filter(r=>r.layer==='P'||active.some(a=>a.layer===r.layer&&a.period===r.period))),target:cp(a.at(-1))};
}
function anchorOK(a,c){return a&&a.chart===c&&good(a.source)&&good(a.period)&&S.includes(a.stem)&&a.stem.length===1&&Number.isInteger(a.root)&&a.root>=0&&a.root<12&&(a.layer==='N'||a.layer==='D'||a.layer==='Y'&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.root===a.cycle%12&&a.stem===S[a.cycle%10]&&a.branch===B[a.root]);}
const blank=state=>({state,rows:[]});
function read(rows,kind,layer,period,expected,observed=false){
 const rs=rows.filter(r=>r.kind===kind&&r.layer===layer&&r.period===period),pos=rs.filter(r=>r.value==='T'),sites=[...new Set(pos.map(r=>r.site))];
 if(sites.length>1||pos.some(r=>rs.some(s=>s.site===r.site&&s.value==='F'))||sites.some(s=>s!==expected))return {state:'C',rows:rs};
 const hit=pos.filter(r=>!observed||r.basis==='observed');
 return hit.length?{state:'T',rows:hit}:rs.some(r=>r.site===expected&&r.value==='F')?{state:'F',rows:rs.filter(r=>r.site===expected&&r.value==='F')}:blank('U');
}
const roles=['life','sibling','spouse','children','finance','health','migration','friend','career','property','fortune','parents'];
const role=(a,s)=>roles[mod(a.root-s)];
const and=(x,y)=>[x,y].includes('C')?'C':[x,y].includes('F')?'F':x==='T'&&y==='T'?'T':'U';
function combine(a,l,m,kind,axis=true){
 if(!a)return {kind,state:'X',edges:[],missing:[],counterEvidence:[]};
 let state=and(l.state,m.state);
 if(state==='T'&&axis&&![l.rows[0].site,m.rows[0].site].every(s=>s===a.root||s===mod(a.root+6)))state='F';
 const edges=state==='T'?uniq([...l.rows,...m.rows]).map(r=>({identity:id(r),receipt:slot(r),physical:r.site,view:r.site,role:role(a,r.site),sourceLayer:r.layer,sourcePeriod:r.period,targetLayer:a.layer,targetPeriod:a.period,source:r.source,basis:r.basis,kind:r.kind})):[];
 return {kind,state,edges,missing:[...(l.state==='U'?['禄']:[]),...(m.state==='U'?['马']:[])],counterEvidence:['C','F'].includes(state)?uniq([...l.rows,...m.rows]):[]};
}
export function evaluate(p){
 const valid=p.anchors.filter(a=>anchorOK(a,p.chart)),n=valid.find(a=>a.layer==='N'),d=valid.find(a=>a.layer==='D'),y=valid.find(a=>a.layer==='Y'),current=valid.find(a=>eq(a,p.target));
 const admitted=uniq(p.rows.filter(r=>r.chart===p.chart&&good(r.source)&&['observed','derived'].includes(r.basis)&&['T','F'].includes(r.value)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&(r.layer==='P'&&r.period==='fixed'&&['禄存','天马'].includes(r.kind)||valid.some(a=>a.layer===r.layer&&a.period===r.period)&&(['流禄','流马'].includes(r.kind)&&r.layer!=='N'||r.kind==='贪狼化禄'&&r.layer==='N'))).map(({chart,layer,period,kind,site,value,source,basis})=>({chart,layer,period,kind,site,value,source,basis})));
 const nm=read(admitted,'天马','P','fixed',2,true),nl=read(admitted,'禄存','P','fixed',5,true);
 const at=(a,k,loc,obs)=>a?read(admitted,k,a.layer,a.period,loc,obs):blank('U');
 const dl=at(d,'流禄',LU[S.indexOf(d?.stem)],true),dm=at(d,'流马',MA[d?.root%4],false);
 const yl=at(y,'流禄',LU[S.indexOf(y?.stem)],y?.period==='Y1980'),ym=at(y,'流马',MA[y?.root%4],y?.period==='Y1980');
 const dScope=!!d&&d.period==='D甲寅'&&d.stem==='甲'&&d.root===2,yScope=!!y&&y.period==='Y1980'&&y.root===8&&y.stem==='庚'&&y.cycle===56;
 const limit=combine(d,dl,nm,'D_lu+original_ma'),annual=combine(y?.period==='Y1980'?y:null,yl,ym,'Y_lu+Y_ma');
 if(d&&(!dScope||!n||!current)){limit.state='U';limit.edges=[];limit.missing=['bound decade/natal epoch'];}
 if(y?.period==='Y1980'&&(!yScope||!n||!current)){annual.state='U';annual.edges=[];annual.missing=['bound annual/natal epoch'];}
 const generic=[];
 if(current&&n)for(const [a,l] of [[d,dl],[y,yl]])if(a&&l.state==='T'){
  for(const [tag,m] of [['P',nm],['D',dm],...(a.layer==='Y'?[['Y',ym]]:[])]){
   const z=combine(a,l,m,a.layer+'+'+tag);
   if(z.state==='T')generic.push({pair:z.kind,identities:[id(l.rows[0]),id(m.rows[0])],relation:l.rows[0].site===m.rows[0].site?'same':'opposite',edges:z.edges});
  }
 }
 const matchings=[];for(const a of generic.filter(x=>x.pair.startsWith('D+')))for(const b of generic.filter(x=>x.pair.startsWith('Y+')))if(new Set([...a.identities,...b.identities]).size===4)matchings.push([a.pair,b.pair]);
 const originalActivation=y?.period==='Y1981'?combine(y,yl,nl,'Y_lu+original_lu',false):combine(null,yl,nl,'Y_lu+original_lu');
 if(y?.period==='Y1981'&&(!current||!n||y.root!==9||y.stem!=='辛'||y.cycle!==57)){originalActivation.state='U';originalActivation.edges=[];originalActivation.missing=['bound annual/natal epoch'];}
 originalActivation.missing=originalActivation.missing.map(x=>x==='禄'?'annual lu':x==='马'?'original lu':x);
 if(originalActivation.state==='T'&&![0,4,6,8].includes(mod(yl.rows[0].site-nl.rows[0].site))){originalActivation.state='F';originalActivation.edges=[];}
 const gl=at(n,'贪狼化禄',6,true);
 const natalKeActivation=dScope?combine(d,dl,gl,'D_lu+original_transform_lu',false):combine(null,dl,gl,'D_lu+original_transform_lu');
 if(dScope&&(!current||!n)){natalKeActivation.state='U';natalKeActivation.edges=[];natalKeActivation.missing=['bound decade/natal epoch'];}
 natalKeActivation.missing=natalKeActivation.missing.map(x=>x==='禄'?'decade lu':x==='马'?'original transformation lu':x);
 if(natalKeActivation.state==='T'&&![0,4,6,8].includes(mod(dl.rows[0].site-gl.rows[0].site))){natalKeActivation.state='F';natalKeActivation.edges=[];}
 for(const z of [limit,annual,originalActivation,natalKeActivation,...generic])for(const e of z.edges){const a=e.sourceLayer==='P'?n:valid.find(a=>a.layer===e.sourceLayer&&a.period===e.sourcePeriod);e.sourceRole=a?role(a,e.physical):null;}
 const witness=[...limit.edges,...annual.edges];
 return {period:p.target.period,limit,annual,generic:sort(generic),matchings:sort(matchings),double:annual.state==='X'?'X':and(limit.state,annual.state),originalActivation,natalKeActivation,event:'U',semanticExpansion:'U',birthCycle:'U',uniqueReceipts:new Set(witness.map(e=>e.receipt)).size,uniqueFacts:new Set(witness.map(e=>e.identity)).size};
}
// Independent literal reference: addresses are transcribed from the example + stem/branch rules,
// no candidate matching or evaluate() output used as input.
export function reference(p){
 const present=(l,per,kind,site)=>{
  const r=p.rows.filter(x=>x.chart===p.chart&&good(x.source)&&x.layer===l&&x.period===per&&x.kind===kind&&Number.isInteger(x.site)&&x.site>=0&&x.site<12&&['observed','derived'].includes(x.basis)&&['T','F'].includes(x.value)),yes=r.filter(x=>x.value==='T'),no=r.filter(x=>x.value==='F');
  if(yes.some(x=>x.site!==site)||yes.some(x=>no.some(y=>x.site===y.site)))return 'C';
  return yes.some(x=>x.basis==='observed'&&x.site===site)?'T':no.some(x=>x.site===site)?'F':'U';
 };
 const a=p.anchors,d=a.find(x=>x.layer==='D'),y=a.find(x=>x.layer==='Y'),n=a.find(x=>x.layer==='N'),now=a.some(x=>eq(x,p.target));
 const D=!d?'X':d.chart!==p.chart||d.period!=='D甲寅'||d.root!==2||d.stem!=='甲'||!n||!now?'U':and(present('D','D甲寅','流禄',2),present('P','fixed','天马',2));
 const Y=y?.period!=='Y1980'?'X':y.chart!==p.chart||y.root!==8||y.stem!=='庚'||y.cycle!==56||y.branch!=='申'||!n||!now?'U':and(present('Y','Y1980','流禄',8),present('Y','Y1980','流马',2));
 return {D,Y,double:Y==='X'?'X':and(D,Y)};
}
export function experiment(f,oldBorrow,oldTransition){
 const fix=fixture(f),stages=[0,1,2,3].map(j=>prefix(fix,j)),checks=[],rows=[];
 const check=(ok,name)=>{checks.push({name,pass:!!ok});if(!ok)throw Error(name);};
 const proj=z=>[z.limit.state,z.annual.state,z.double];
 const test=(p,want,name)=>{const z=evaluate(p),r=reference(p);check(eq(proj(z),want),name+' expected');check(eq(proj(z),[r.D,r.Y,r.double]),name+' independent');check(z.event==='U'&&z.semanticExpansion==='U'&&z.birthCycle==='U',name+' hard');check(z.uniqueFacts===new Set([...z.limit.edges,...z.annual.edges].map(e=>e.identity)).size,name+' identities');return z;};
 const main=stages.map((p,j)=>({input:p,answer:test(p,[['X','X','X'],['T','X','X'],['T','T','T'],['T','X','X']][j],'stage '+j)}));
 const base=main[2].answer;
 check(base.matchings.length===4&&base.generic.length===5,'four disjoint relaxed assignments, five edges');
 check(base.uniqueReceipts===4&&base.uniqueFacts===4,'two text paths four distinct scoped receipts');
 check(main[3].answer.originalActivation.state==='T'&&main[3].answer.annual.state==='X','next year separate activation');
 check(main[1].answer.natalKeActivation.state==='T','decade flow lu and original transform distinct');
 check(oldBorrow.questions.every(q=>q.center===f.stages[3].anchor.root&&q.period===f.stages[3].anchor.period),'E171 actual shared epoch');
 check(oldTransition.main.map(x=>x.actual.period).join('/')===fix.anchors.map(x=>x.period).join('/'),'E167 actual released sequence');
 const raw=stages[2],variants=[
 ['delete D lu','D','流禄',['U','T','U']],['delete Y lu','Y','流禄',['T','U','U']],['delete Y ma','Y','流马',['T','U','U']],['delete original ma','P','天马',['U','T','U']],['delete D ma','D','流马',['T','T','T']],
 ['wrong period D lu','D','流禄',['U','T','U'],'period'],['wrong period Y ma','Y','流马',['T','U','U'],'period'],['foreign original ma','P','天马',['U','T','U'],'foreign'],['no source Y lu','Y','流禄',['T','U','U'],'source'],['duplicate original ma','P','天马',['T','T','T'],'duplicate'],['duplicate Y ma','Y','流马',['T','T','T'],'duplicate'],['opposite D lu','D','流禄',['C','T','C'],'negative'],['opposite Y ma','Y','流马',['T','C','C'],'negative'],['move Y lu','Y','流禄',['T','C','C'],'move'],['derived original ma','P','天马',['U','T','U'],'basis'],['wrong layer Y ma','Y','流马',['T','U','U'],'layer'],
 ['wrong D role',null,null,['U','T','U'],'droot'],['wrong Y role',null,null,['T','U','U'],'yroot'],['move original ma','P','天马',['C','T','C'],'move'],['explicit negative Y ma','Y','流马',['T','F','F'],'negativeOnly'],['duplicate display','P','天马',['T','T','T'],'display']
 ];
 for(const [name,layer,kind,want,op='delete'] of variants){
  const p=cp(raw),r=p.rows.find(r=>r.layer===layer&&r.kind===kind);
  if(op==='delete')p.rows=p.rows.filter(x=>x!==r);
  else if(op==='period')r.period='OTHER';else if(op==='foreign')r.chart='foreign';else if(op==='source')r.source=' ';else if(op==='duplicate')p.rows.push({...r});else if(op==='negative')p.rows.push({...r,value:'F',source:'synthetic counter-observation'});else if(op==='negativeOnly')r.value='F';else if(op==='move')r.site=mod(r.site+1);else if(op==='basis')r.basis='derived';else if(op==='layer')r.layer='D';else if(op==='display')p.rows.push({...r,view:8});else if(op==='droot')p.anchors.find(a=>a.layer==='D').root=4;else if(op==='yroot'){const a=p.anchors.find(a=>a.layer==='Y');Object.assign(a,{root:9,stem:'辛',cycle:57,branch:'酉'});p.target=cp(a);}
  const z=test(p,want,name),restore=test(raw,['T','T','T'],name+' restore');check(eq(restore,base),name+' exact restore');
  if(op==='duplicate'||op==='display')check(eq(z,base),name+' no new independent support or duplicate evidence edge');
  rows.push({name,input:p,answer:z});
 }
 const selected=[['D','流禄'],['P','天马'],['Y','流禄'],['Y','流马']];
 for(let mask=0;mask<16;mask++){const p=cp(raw);p.rows=p.rows.filter(r=>!selected.some(([l,k],j)=>(mask&(1<<j))&&r.layer===l&&r.kind===k));const D=mask&3?'U':'T',Y=mask&12?'U':'T';rows.push({name:'mask '+mask,input:p,answer:test(p,[D,Y,and(D,Y)],'mask '+mask)});}
 const last=stages[3],later=[];
 for(const [l,k] of [['P','禄存'],['Y','流禄'],['Y','流马']]){
  const p=cp(last);p.rows=p.rows.filter(r=>r.layer!==l||r.kind!==k);const z=test(p,['T','X','X'],'next year delete '+l+k);check(z.originalActivation.state===(k==='流马'?'T':'U'),'activation independently scoped '+k);later.push({name:'next year delete '+l+k,input:p,answer:z});
 }
 const stale=cp(last);stale.rows.push(...raw.rows.filter(r=>r.layer==='Y'));const cleanLast=main[3].answer,after=test(stale,['T','X','X'],'stale 1980 rows');check(eq(after,cleanLast),'retired annual rows ignored');later.push({name:'stale 1980',input:stale,answer:after});
 const methods={nameOnly:{exact:0,falsePositive:0,miss:0},sameOnly:{exact:0,falsePositive:0,miss:0},scoped:{exact:0,falsePositive:0,miss:0}},scores=[];
 for(const item of [main[1],main[2],...rows]){
  const p=item.input,z=item.answer,ans=[];
  for(const [a,expected] of [[p.anchors.find(x=>x.layer==='D'),z.limit.state],[p.anchors.find(x=>x.layer==='Y'),z.annual.state]]){
   if(!a||expected==='X')continue;const area=[a.root,mod(a.root+4),mod(a.root+6),mod(a.root+8)],vis=p.rows.filter(r=>r.value==='T'&&area.includes(r.site)),ls=vis.filter(r=>r.kind.includes('禄')),ms=vis.filter(r=>r.kind.includes('马'));
   const got=[ls.length&&ms.length?'T':'U',ls.some(l=>ms.some(m=>m.site===l.site))?'T':'U',expected];
   Object.keys(methods).forEach((k,i)=>{const t=methods[k],v=got[i];t.exact+=Number(v===expected);t.falsePositive+=Number(v==='T'&&expected!=='T');t.miss+=Number(v!=='T'&&expected==='T');});ans.push({target:a.period,expected,answers:got});
  }scores.push({name:item.name??p.target.period,answers:ans});
 }
 // Strong direct check: request only the four source-bound physical slots. No future answer or row labels supplied.
 const requests=[['D','D甲寅',2],['P','fixed',2],['Y','Y1980',8],['Y','Y1980',2]].map(([l,p,s])=>JSON.stringify([raw.chart,l,p,s]));
 const coldTrace=[],cacheTrace=[],cache=new Map();
 const readSlot=(key,p,cache)=>{if(cache.has(key))return {key,hit:true,rows:cp(cache.get(key))};const rows=p.rows.filter(r=>slot(r)===key);cache.set(key,cp(rows));return {key,hit:false,rows:cp(rows)};};
 for(const ids of [[0,1],[2,3],[0,1,2,3]]){
  coldTrace.push(ids.map(i=>readSlot(requests[i],raw,new Map())));
  cacheTrace.push(ids.map(i=>readSlot(requests[i],raw,cache)));
 }
 const paid=trace=>trace.flat().filter(x=>!x.hit).length;
 check(paid(coldTrace)===8&&paid(cacheTrace)===4,'exact-source reread cost');
 const readBack=cp(raw);readBack.rows=uniq(cacheTrace.flatMap(x=>x.flatMap(r=>r.rows)));check(eq(proj(evaluate(readBack)),['T','T','T']),'actual acquired rows sufficient');
 const necessity=selected.map(([l,k])=>{const p=cp(raw);p.rows=p.rows.filter(r=>r.layer!==l||r.kind!==k);return {layer:l,kind:k,projection:proj(evaluate(p)),genericAssignments:evaluate(p).matchings};});check(necessity.every(x=>x.projection[2]!=='T'),'four actual fact deletion witnesses');
 const narrowSame=base.annual.edges.every(e=>e.physical===base.annual.edges[0].physical);check(!narrowSame,'same palace misses actual annual opposite witness');
 const pairingAudit=[];
 for(const item of [{name:'clean',input:raw,answer:base},...rows.filter(x=>['delete original ma','delete Y ma','delete D ma','duplicate original ma','duplicate Y ma','duplicate display'].includes(x.name))]){
  const p=item.input,z=item.answer,D=z.generic.filter(x=>x.pair.startsWith('D+')),Y=z.generic.filter(x=>x.pair.startsWith('Y+')),all=D.flatMap(a=>Y.map(b=>({pairs:[a.pair,b.pair],distinct:new Set([...a.identities,...b.identities]).size}))),reuse=all.filter(x=>x.distinct<4),independent=all.filter(x=>x.distinct===4),missing=[...z.limit.missing.map(k=>['D',k]),...z.annual.missing.map(k=>['Y',k])],next=missing.map(([l,k])=>k==='禄'?(l==='D'?requests[0]:requests[2]):k==='马'?(l==='D'?requests[1]:requests[3]):null).filter(Boolean);
  check(eq(sort(independent.map(x=>x.pairs)),z.matchings),item.name+' independent match enumeration');
  const distinctEdges=z.generic.reduce((n,x)=>n+x.edges.length,0);const rawDisplay=p.rows.filter(r=>r.kind.includes('马')&&r.value==='T').length;
  pairingAudit.push({name:item.name,rawHorseDisplayRows:rawDisplay,distinctCandidateEdges:D.length+Y.length,expandedEvidenceEdges:distinctEdges,assignments:all,allowedShared:all.length,disjoint:independent.length,sharedFactAssignments:reuse.length,geometryOnlyMax:independent.length?2:(D.length||Y.length?1:0),explicitTextCount:Number(z.limit.state==='T')+Number(z.annual.state==='T'),next});
 }
 check(pairingAudit.find(x=>x.name==='delete original ma').disjoint>0&&pairingAudit.find(x=>x.name==='delete original ma').next.includes(requests[1]),'geometry does not repair original source gap');
 check(pairingAudit.find(x=>x.name==='delete Y ma').disjoint>0&&pairingAudit.find(x=>x.name==='delete Y ma').next.includes(requests[3]),'geometry does not repair annual source gap');
 check(pairingAudit[0].allowedShared===6&&pairingAudit[0].disjoint===4&&pairingAudit[0].sharedFactAssignments===2,'shared vs independent pair count');
 const first={nameOnly: scores.find(x=>x.answers.some(a=>a.expected!=='T'&&a.answers[0]==='T')),strictAuthorSame:{expected:'T',actual:narrowSame?'T':'U',annual:base.annual},deleteOriginalMa:rows.find(x=>x.name==='delete original ma'),deleteYearMa:rows.find(x=>x.name==='delete Y ma')};
 return {summary:{checks:checks.length,passed:checks.filter(x=>x.pass).length,stages:4,variants:variants.length,masks:16,nextYearControls:later.length,scoredFields:scores.reduce((s,x)=>s+x.answers.length,0),methods,cleanMatchings:base.matchings,cleanGeneric:base.generic.map(x=>[x.pair,x.relation]),uniqueTextReceipts:base.uniqueReceipts,pairingAuditCases:pairingAudit.length,cost:{cold:paid(coldTrace),shared:paid(cacheTrace)}},fixture:fix,main,rows,later,scores,checks,first,cost:{requests,coldTrace,cacheTrace,necessity,pairingAudit}};
}
