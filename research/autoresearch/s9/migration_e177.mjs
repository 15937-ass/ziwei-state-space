// E177: separated source-bound reasons for the Wu-Po migration example.
const B='子丑寅卯辰巳午未申酉戌亥',S='甲乙丙丁戊己庚辛壬癸',LU=[2,3,5,6,5,6,8,9,11,0],mod=x=>(x%12+12)%12,four=x=>[x,mod(x+4),mod(x+6),mod(x+8)],roles=['life','siblings','spouse','children','finance','health','migration','friends','career','property','fortune','parents'],good=x=>typeof x==='string'&&x.trim().length>0,copy=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),site=x=>Number.isInteger(x)&&x>=0&&x<12;
const and=(...xs)=>xs.includes('C')?'C':xs.includes('F')?'F':xs.includes('U')?'U':'T';
const key=r=>JSON.stringify([r.chart,r.layer,r.period,r.name,r.site]);
const scope={P:'fixed',N:'N庚',D:'D戊寅-derived',Y:'Y甲子'};
export function layoutCandidates(layout,rows){
 return [...B].filter(z=>rows.every(r=>{const slot=layout.slots.find(s=>s.z===z&&s.p===B[r.site]);return (slot?.g?.split('+').includes(r.name)??false)===(r.value==='T');}));
}
export function fixture(layout,table){
 const chart='migration-example',anchors=[{chart,layer:'N',period:scope.N,root:11,stem:'庚',source:'上114原命'},{chart,layer:'D',period:scope.D,root:2,stem:'戊',source:'初31–32五虎遁；原页干字异文另存'},{chart,layer:'Y',period:scope.Y,root:0,stem:'甲',cycle:0,source:'上114甲子'}];
 const rows=[],put=(layer,name,s,source,basis='text')=>rows.push({chart,layer,period:scope[layer],name,site:s,source,basis,value:'T'});
 put('P','天相',11,'上114');put('P','武曲',5,'上114及上113');put('P','破军',5,'上114');
 const zs=layoutCandidates(layout,rows);if(!eq(zs,['酉']))throw Error('root not unique');
 const m=Object.fromEntries(layout.slots.filter(x=>x.z===zs[0]).flatMap(x=>(x.g||'').split('+').filter(Boolean).map(n=>[n,B.indexOf(x.p)])));
 for(const n of ['太阳','天机','太阴','天同'])put('P',n,m[n],'E047唯一布局与上114','layout');
 for(const [l,stem,kind] of [['N','庚','禄'],['N','庚','权'],['N','庚','忌'],['D','戊','忌'],['Y','甲','忌']]){
 const n=table.rows[S.indexOf(stem)][['禄','权','科','忌'].indexOf(kind)];
 if(!site(m[n]))throw Error('no physical carrier');put(l,n+'化'+kind,m[n],'初39及上114','table+text');
 }
 const nlu=LU[S.indexOf('庚')],dlu=LU[S.indexOf('戊')],ylu=LU[S.indexOf('甲')];
 put('P','禄存',nlu,'上114及初39');put('P','天马',8,'上114限迁同度');put('P','火星',8,'上114限迁同度');
 put('D','流羊',mod(dlu+1),'初39及上114太阳同度','table+text');put('D','流陀',mod(dlu-1),'初39及上114','table+text');
 put('Y','流羊',mod(ylu+1),'初39','table');put('Y','流陀',mod(ylu-1),'初39','table');
 put('P','空正曜',2,'E047酉局寅空','layout');
 // Text attests a fire/bell co-view but does not locate the bell. Do not create a physical bell row.
 return {chart,anchors,rows,question:{layer:'Y',period:scope.Y,role:'migration'},literalDecade:'戌寅（抽取文本；图像干字易混）',derivedDecade:'戊寅',layoutRoot:zs[0],birthCycle:'U',auxiliaryComplete:'U'};
}
function validAnchor(p,l){
 const a=p.anchors.find(x=>x.layer===l&&x.chart===p.chart&&x.period===scope[l]&&good(x.source));
 if(!a)return null;
 const n=p.anchors.find(x=>x.layer==='N'&&x.chart===p.chart&&x.period===scope.N&&good(x.source));
 if(l==='N')return a.root===11&&a.stem==='庚'?a:null;
 if(l==='D')return n?.stem==='庚'&&a.root===2&&a.stem==='戊'?a:null;
 return a.root===0&&a.stem==='甲'&&a.cycle===0?a:null;
}
function read(p,l,n,s){
 if(l!=='P'&&!validAnchor(p,l))return {state:'U',rows:[]};
 const rs=p.rows.filter(r=>r.chart===p.chart&&r.layer===l&&r.period===scope[l]&&r.name===n&&site(r.site)&&good(r.source)&&['T','F'].includes(r.value));
 const pos=rs.filter(r=>r.value==='T'),neg=rs.filter(r=>r.value==='F');
 if(pos.some(r=>r.site!==s)||pos.some(r=>neg.some(q=>q.site===r.site)))return {state:'C',rows:rs};
 if(pos.length)return {state:'T',rows:[pos[0]]};
 if(neg.some(r=>r.site===s))return {state:'F',rows:neg.filter(r=>r.site===s)};
 return {state:'U',rows:[]};
}
const specs={sun:['P','太阳',6],lu:['P','禄存',8],ma:['P','天马',8],solarLu:['N','太阳化禄',6],solarJi:['Y','太阳化忌',6],yang:['D','流羊',6],ji:['D','天机化忌',8],jiStar:['P','天机',8],yin:['P','太阴',8],empty:['P','空正曜',2],fire:['P','火星',8],ya:['Y','流羊',3],yd:['Y','流陀',1]};
export function evaluate(p){
 const q=p.question, y=validAnchor(p,'Y'),d=validAnchor(p,'D'),n=validAnchor(p,'N'),active=y&&q.layer==='Y'&&q.period===y.period;
 const center=active?mod(y.root-roles.indexOf(q.role)):null, supported=active&&q.role==='migration';
 const r=Object.fromEntries(Object.entries(specs).map(([k,[l,n,s]])=>[k,read(p,l,n,s)]));
 const edge=(r,view,anchor,role)=>({identity:key(r),physical:r.site,view,sourceLayer:r.layer,sourcePeriod:r.period,sourceRole:r.layer==='P'?(n?roles[mod(n.root-r.site)]:null):validAnchor(p,r.layer)?roles[mod(validAnchor(p,r.layer).root-r.site)]:null,targetLayer:anchor?.layer??null,targetPeriod:anchor?.period??null,targetRole:role,source:r.source,basis:r.basis});
 function claim(keys,view,anchor,role,enabled=supported){
  const state=enabled?and(...keys.map(k=>r[k].state)):'X',rows=enabled?keys.flatMap(k=>r[k].state==='T'?r[k].rows:[]):[];
  return {state,missing:enabled?keys.filter(k=>r[k].state!=='T').map(k=>({key:k,state:r[k].state})):[],evidence:rows.map(x=>edge(x,typeof view==='function'?view(x):view,anchor,role))};
 }
 // Source-specific opportunity is the annual LIFE four-direction support for a migration question.
 const luMa=claim(['lu','ma'],8,y,'life',supported&&four(y.root).includes(8));
 const natalSolar=claim(['sun','solarLu'],6,y,'migration',supported&&center===6);
 const annualJi=claim(['sun','solarJi'],6,y,'migration',supported&&center===6);
 const limitYang=claim(['sun','yang'],6,y,'migration',supported&&center===6);
 const directJi=claim(['jiStar','yin','ji'],8,d,'migration',supported&&!!d&&mod(d.root-6)===8);
 // Annual fortune is 寅; the physical group is 申. Separate donor view from direct physical trine.
 const fortune=active?mod(y.root-10):null;
 const borrowJi=claim(['empty','jiStar','yin','ji'],x=>x.name==='空正曜'?2:2,y,'fortune',supported&&fortune===2);
 const yearFlank=claim(['ya','yd'],x=>x.site,y,'fortune',supported&&fortune===2);
 const physicalFortune=claim(['jiStar','yin','ji'],8,y,'fortune',supported&&fortune===2&&four(fortune).includes(8));
 const fire=claim(['fire'],8,d,'migration',supported&&!!d);
 const claims={luMa,natalSolar,annualJi,limitYang,directJi,borrowJi,yearFlank,physicalFortune,fire};
 const main=['luMa','natalSolar','annualJi','limitYang','directJi','borrowJi','yearFlank','fire'];
 const states=Object.fromEntries(Object.entries(claims).map(([k,v])=>[k,v.state]));
 const next=[...new Set(main.flatMap(k=>claims[k].missing.map(x=>x.key)))];
 // Positive reasons and constraints coexist; no net or event verdict.
 const opportunity=supported?and(luMa.state,natalSolar.state):'X',risk=supported?(main.slice(2).some(k=>claims[k].state==='T')?'SUPPORTED':main.slice(2).some(k=>claims[k].state==='C')?'CONFLICT':'U'):'X';
 return {center,fortune,states,claims,opportunity,risk,next,overall:'U',event:'U',bellPosition:'U',fullGroup:'U',sourceDecade:'U',physicalReceipts:new Set(Object.values(claims).flatMap(v=>v.evidence.map(e=>e.identity))).size};
}
// Independent literal source expectations for clean and deletions (no candidate evaluator input).
const deps={luMa:['lu','ma'],natalSolar:['sun','solarLu'],annualJi:['sun','solarJi'],limitYang:['sun','yang'],directJi:['jiStar','yin','ji'],borrowJi:['empty','jiStar','yin','ji'],yearFlank:['ya','yd'],physicalFortune:['jiStar','yin','ji'],fire:['fire']};
export function experiment(layout,table){
 const f=fixture(layout,table),checks=[],trace=[],ck=(x,n)=>{checks.push({name:n,pass:!!x});if(!x)throw Error(n);};
 const run=(id,p,expected)=>{const a=evaluate(p);ck(eq(a.states,expected),id+' per-claim');ck(a.overall==='U'&&a.event==='U'&&a.bellPosition==='U'&&a.fullGroup==='U',id+' hard limits');ck(a.physicalReceipts===new Set(Object.values(a.claims).flatMap(x=>x.evidence.map(e=>e.identity))).size,id+' receipt dedup');trace.push({id,input:p,answer:a});return a;};
 const expect=(affected=[],state='U')=>Object.fromEntries(Object.entries(deps).map(([k,v])=>[k,v.some(x=>affected.includes(x))?state:'T']));
 const clean=run('clean',f,expect());
 ck(clean.center===6&&clean.fortune===2,'annual roles');ck(clean.opportunity==='T'&&clean.risk==='SUPPORTED','coexisting reasons');
 ck(clean.claims.borrowJi.evidence.some(e=>e.physical===8&&e.view===2)&&clean.claims.physicalFortune.evidence.some(e=>e.physical===8&&e.view===8),'two paths not two facts');
 // Prefix: reveal positives, then opposing evidence. Unobserved is not a negative.
 const seq=[['lu','ma'],['sun','solarLu'],['solarJi'],['yang'],['jiStar','yin','ji'],['empty'],['ya','yd','fire']];
 let visible=[];for(let i=0;i<seq.length;i++){visible.push(...seq[i]);const p=copy(f);p.rows=p.rows.filter(r=>Object.entries(specs).some(([k,[l,n,s]])=>visible.includes(k)&&r.layer===l&&r.name===n&&r.site===s));run('prefix '+i,p,expect(Object.keys(specs).filter(k=>!visible.includes(k))));}
 for(const [k,[l,n,s]] of Object.entries(specs)){
 for(const fault of ['delete','wrong-period','foreign','no-source','negate','conflict','move','duplicate','reverse','restore']){
 const p=copy(f),row=p.rows.find(r=>r.layer===l&&r.name===n&&r.site===s);
 if(fault==='delete')p.rows=p.rows.filter(r=>r!==row);
 if(fault==='wrong-period')row.period='OTHER';if(fault==='foreign')row.chart='OTHER';if(fault==='no-source')row.source='';
 if(fault==='negate')row.value='F';if(fault==='conflict')p.rows.push({...row,value:'F'});if(fault==='move')row.site=mod(row.site+1);
 if(fault==='duplicate')p.rows.push({...row});if(fault==='reverse')p.rows.reverse();if(fault==='restore'){const orig=row.source;row.source='';row.source=orig;}
 const a=run(k+' '+fault,p,['duplicate','reverse','restore'].includes(fault)?expect():expect([k],fault==='negate'?'F':['conflict','move'].includes(fault)?'C':'U'));
 if(k==='empty'&&fault==='delete')ck(a.states.borrowJi==='U'&&a.states.physicalFortune==='T'&&a.states.directJi==='T','borrow removal preserves physical');
 }
 }
 for(const role of ['life','career','finance','fortune','friends']){const p=copy(f);p.question.role=role;run('role '+role,p,Object.fromEntries(Object.keys(deps).map(k=>[k,'X'])));}
 // All 16 masks of the central four predicates; fixed physical sun retained.
 const central=['solarLu','solarJi','yang','empty'];
 for(let m=0;m<16;m++){const hidden=central.filter((k,i)=>!(m&(1<<i))),p=copy(f);p.rows=p.rows.filter(r=>!hidden.some(k=>{const [l,n,s]=specs[k];return r.layer===l&&r.name===n&&r.site===s;}));run('central mask '+m,p,expect(hidden));}
 const first=trace.find(x=>x.id==='prefix 1'),late=trace.find(x=>x.id==='prefix 2'),borrow=trace.find(x=>x.id==='empty delete');
 ck(first.answer.opportunity==='T'&&first.answer.risk==='U'&&late.answer.opportunity==='T'&&late.answer.risk==='SUPPORTED','same positive retained on new counterevidence');
 // Weak alternative treats any counterevidence as cancelling the positive; compare on co-present prefixes.
 const cases=trace.filter(x=>x.id.startsWith('prefix '));
 const stats={positiveOnlyUnsafe:cases.filter(x=>x.answer.opportunity==='T'&&x.answer.risk==='SUPPORTED').length,wholeFlipFalseRetraction:cases.filter(x=>x.answer.opportunity==='T'&&x.answer.risk==='SUPPORTED').length,scopedNetVerdicts:cases.filter(x=>x.answer.overall!=='U').length,positivePrefixes:cases.filter(x=>x.answer.opportunity==='T').length,oppositePrefixes:cases.filter(x=>x.answer.risk==='SUPPORTED').length};
 // A literal non-stem cannot yield an authorized decade; only the derived stem path is usable.
 const bad=copy(f);bad.anchors.find(x=>x.layer==='D').stem='戌';const b=evaluate(bad);ck(b.states.limitYang==='U'&&b.states.directJi==='X'&&b.states.natalSolar==='T','literal invalid decade local isolation');trace.push({id:'literal decade glyph',input:bad,answer:b});
 return {fixture:f,summary:{checks:checks.length,passed:checks.filter(x=>x.pass).length,traceCount:trace.length,sourceGroups:1,claimCount:Object.keys(deps).length,stats},trace,checks,first:{positive:first,increment:late,borrow}};
}
