// E176: source-limited attention to natal lu, not a general four-transform law.
const mod=x=>(x%12+12)%12,good=x=>typeof x==='string'&&x.trim().length>0;
const S='甲乙丙丁戊己庚辛壬癸',LU=[2,3,5,6,5,6,8,9,11,0],sites=[...new Set(LU)].sort((a,b)=>a-b),roles=['life','sibling','spouse','children','finance','health','migration','friend','career','property','fortune','parents'];
const copy=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function relation(a,b){const d=mod(a-b);return d===0?'same':d===6?'opposite':[4,8].includes(d)?'trine':'none';}
const layers=['P','D','Y'],kind=l=>l==='P'?'禄存':'流禄';
const label=(pd,py)=>pd?(py?'MUST_REVIEW':'D_ONLY_UNRESOLVED'):(py?'MAY_PARTICIPATE':'OMIT_ALLOWED');
const anchor=(p,l)=>p.anchors.find(a=>a.layer===l&&a.period===p.periods[l]&&a.chart===p.chart&&good(a.source));
function read(p,l){
 const per=p.periods[l],a=l==='P'?null:anchor(p,l);
 if(l!=='P'&&(!a||!good(per)||a.stem!=null&&(!S.includes(a.stem)||a.stem.length!==1)||a.layer==='Y'&&a.cycle!=null&&(!Number.isInteger(a.cycle)||a.cycle<0||a.cycle>=60||a.root!==a.cycle%12||a.stem!==S[a.cycle%10])))return {state:'U',sites:sites.slice(),rows:[],reason:'anchor'};
 const rs=p.rows.filter(r=>r.chart===p.chart&&r.layer===l&&r.period===per&&r.kind===kind(l)&&sites.includes(r.site)&&good(r.source)&&['observed','derived'].includes(r.basis)&&['T','F'].includes(r.value));
 const yes=[...new Set(rs.filter(r=>r.value==='T').map(r=>r.site))],no=new Set(rs.filter(r=>r.value==='F').map(r=>r.site));
 if(yes.length>1||yes.some(x=>no.has(x))||a?.stem!=null&&yes.some(x=>x!==LU[S.indexOf(a.stem)]))return {state:'C',sites:[],rows:rs,reason:'contradiction'};
 if(yes.length===1)return {state:'T',sites:yes,rows:rs.filter(r=>r.value==='T'),reason:'scoped_receipt'};
 // no explicit table inference in this observation contract; missing is not no relation.
 const possible=sites.filter(s=>!no.has(s));
 return {state:possible.length?'U':'C',sites:possible,rows:rs,reason:'missing_positive_receipt'};
}
export function evaluate(p){
 const required=p.scope==='D'?['P','D']:layers,reads=Object.fromEntries(required.map(l=>[l,read(p,l)]));
 const pairs=p.scope==='D'?[['P','D']]:[['P','D'],['P','Y'],['D','Y']];
 const edges=pairs.map(([a,b])=>{
 const x=reads[a],y=reads[b],poss=[...new Set(x.sites.flatMap(i=>y.sites.map(j=>relation(i,j))))].sort();
 const role=(l,s)=>{const k=anchor(p,l==='P'?'N':l);return Number.isInteger(k?.root)?roles[mod(k.root-s)]:null;};
 const target=anchor(p,p.scope);
 const evidence=[a,b].flatMap(l=>reads[l].state==='T'?[reads[l].rows[0]].map(r=>({identity:[r.chart,r.layer,r.period,r.kind,r.site],receipt:[r.chart,r.layer,r.period,r.site],physical:r.site,view:r.site,sourceLayer:r.layer,sourcePeriod:r.period,targetLayer:p.scope,targetPeriod:p.periods[p.scope],sourceRole:role(l,r.site),targetRole:Number.isInteger(target?.root)?roles[mod(target.root-r.site)]:null,source:r.source,basis:r.basis})):[]);
 return {pair:a+b,relation:poss.length===1&&x.state==='T'&&y.state==='T'?poss[0]:poss.length?'U':'C',possible:poss,evidence};
 });
 let possible=[];
 if(!Object.values(reads).some(x=>x.state==='C'))for(const a of reads.P.sites)for(const b of reads.D.sites){
 if(p.scope==='D')possible.push(relation(a,b)==='none'?'D_LOW':'D_REINFORCED');
 else for(const c of reads.Y.sites)possible.push(label(relation(a,b)!=='none',relation(a,c)!=='none'));
 }
 possible=[...new Set(possible)].sort();
 // Exact claim requires positive scoped receipts; bounds can be retained without asserting a class.
 const state=!possible.length?'C':Object.values(reads).every(x=>x.state==='T')&&possible.length===1?possible[0]:'U';
 const next=required.filter(l=>reads[l].state!=='T').map(l=>({layer:l,period:p.periods[l],action:reads[l].state==='C'?'reconcile':'obtain_scoped_lu',why:'resolve incident edges before exact class'}));
 return {state,possible,edges,next,receiptCount:new Set(edges.flatMap(e=>e.evidence.map(v=>JSON.stringify(v.receipt)))).size,event:'U',numericStrength:'U',generalFourTransform:'U'};
}
// Figure rows are text/diagram transcriptions; root and real birth cycle absent for schematic figures.
export function build(f){
 const mk=(chart,scope,positions)=>{const periods={P:'fixed',D:'D-local',Y:'Y-local'},anchors=Object.keys(positions).filter(l=>l!=='P').map(layer=>({chart,layer,period:periods[layer],source:'初214图示及215–216说明'}));return {chart,scope,periods,anchors,rows:Object.entries(positions).map(([layer,site])=>({chart,layer,period:periods[layer],site,kind:kind(layer),value:'T',source:'初214图示及215–216说明',basis:'observed'}))};};
 const real=y=>({chart:f.chart,scope:'Y',periods:{P:'fixed',N:'N8',D:'D甲寅',Y:y},anchors:copy(f.anchors.filter(a=>a.layer!=='Y'||a.period===y)),rows:copy(f.rows.filter(r=>r.layer==='P'||r.layer==='D'||r.layer==='N'||r.period===y))});
 return [
 ['figure2',mk('fig2','D',{P:5,D:8}),'D_LOW',['none']],
 ['figure3',mk('fig3','D',{P:5,D:11}),'D_REINFORCED',['opposite']],
 ['figure4',mk('fig4','Y',{P:3,D:8,Y:2}),'OMIT_ALLOWED',['none','none','opposite']],
 ['figure5',mk('fig5','Y',{P:5,D:0,Y:11}),'MAY_PARTICIPATE',['none','opposite','none']],
 ['figure5 explicitly proposed alternative',mk('fig5-alt','Y',{P:5,D:9,Y:11}),'MUST_REVIEW',['trine','opposite','none']],
 ['figure8 1980',real('Y1980'),'OMIT_ALLOWED',['none','none','opposite']],
 ['figure8 1981',real('Y1981'),'MAY_PARTICIPATE',['none','trine','none']]
 ];
}
// Independently prelisted literal source expectations above; synthetic masks use an
// explicit membership table for all allowable lu sites, not evaluate/relation.
const memberships={0:[0,6,8],2:[2,6,8],3:[3,9,11],5:[5,9,11],6:[0,2,6],8:[0,2,8],9:[3,5,9],11:[3,5,11]};
// Actual four-direction sets for lu sites: membership table includes only sites in LU.
// 0 also? 0+4=4 excluded; 2+4=6,2+6=8,2+8=10 excluded.
function independent(p){
 const req=p.scope==='D'?['P','D']:layers;
 const possibilities=req.map(l=>{
 const a=p.anchors.find(x=>x.layer===l&&x.period===p.periods[l]&&x.chart===p.chart&&good(x.source));
 if(l!=='P'&&!a)return sites.slice();
 const rows=p.rows.filter(r=>r.layer===l&&r.period===p.periods[l]&&r.chart===p.chart&&r.kind===kind(l)&&good(r.source)&&sites.includes(r.site)&&['observed','derived'].includes(r.basis)&&['T','F'].includes(r.value));
 const plus=[...new Set(rows.filter(r=>r.value==='T').map(r=>r.site))],minus=rows.filter(r=>r.value==='F').map(r=>r.site);
 if(plus.length>1||plus.some(s=>minus.includes(s))||a?.stem&&plus.some(s=>s!==LU[S.indexOf(a.stem)]))return [];
 return plus.length?plus:sites.filter(s=>!minus.includes(s));
 });
 let out=[];
 for(const a of possibilities[0])for(const b of possibilities[1]){
 const d=memberships[a].includes(b);
 if(req.length===2)out.push(d?'D_REINFORCED':'D_LOW');
 else for(const c of possibilities[2]){const y=memberships[a].includes(c);out.push(!d&&!y?'OMIT_ALLOWED':!d&&y?'MAY_PARTICIPATE':d&&!y?'D_ONLY_UNRESOLVED':'MUST_REVIEW');}
 }
 return [...new Set(out)].sort();
}
export function experiment(f,transition,prior){
 const fixtures=build(f),trace=[],checks=[],baseline={limitYearOnly:{exact:0,n:0},anyAsMust:{exact:0,n:0},scoped:{exact:0,n:0}},backup=[];
 const ck=(ok,name)=>{checks.push({name,pass:!!ok});if(!ok)throw Error(name);};
 const run=(id,p,expect=null,rels=null)=>{
 const z=evaluate(p);ck(eq(z.possible,independent(p)),id+' independent bounds');if(expect!==null)ck(z.state===expect,id+' literal state');if(rels)ck(eq(z.edges.map(e=>e.relation),rels),id+' literal edges');
 ck(z.event==='U'&&z.numericStrength==='U'&&z.generalFourTransform==='U',id+' limits');ck(z.receiptCount===new Set(z.edges.flatMap(e=>e.evidence.map(v=>JSON.stringify(v.receipt)))).size,id+' dedup');
 trace.push({id,input:p,answer:z});return z;
 };
 ck(transition.stages.map(x=>x.anchor.period).join('/')===f.anchors.map(a=>a.period).join('/'),'E167 source epoch contract');
 ck(prior.main.find(x=>x.answer.period==='Y1981').answer.originalActivation.state==='T','E175 previously archived positive edge');
 for(const [id,p,w,rels] of fixtures){
 const clean=run(id,p,w,rels),required=p.scope==='D'?['P','D']:layers;
 if(p.scope==='Y'){
 const weak1='OMIT_ALLOWED',weak2=rels.slice(0,2).some(x=>x!=='none')?'MUST_REVIEW':'OMIT_ALLOWED';
 for(const [k,x] of [['limitYearOnly',weak1],['anyAsMust',weak2],['scoped',clean.state]]){baseline[k].n++;baseline[k].exact+=+(x===w);}
 }
 for(let m=0;m<2**required.length;m++){
 const q=copy(p),hidden=required.filter((l,i)=>!(m&(1<<i)));q.rows=q.rows.filter(r=>!hidden.includes(r.layer)||r.kind!==kind(r.layer));
 const a=run(id+' mask '+m,q,hidden.length?'U':w);
 ck(eq(a.next.map(x=>x.layer),hidden),id+' mask action '+m);
 if(hidden.length===1&&a.possible.length>1)backup.push({id,missing:hidden[0],possible:a.possible,next:a.next,otherEdges:a.edges.filter(e=>e.relation!=='U').map(e=>[e.pair,e.relation])});
 }
 for(const l of required)for(const fault of ['wrong-period','foreign','no-source','wrong-kind','same-site-negative','second-site','duplicate','reverse','restore']){
 const q=copy(p),r=q.rows.find(r=>r.layer===l&&r.period===q.periods[l]&&r.kind===kind(l));
 if(fault==='wrong-period')r.period='OTHER';if(fault==='foreign')r.chart='OTHER';if(fault==='no-source')r.source='';if(fault==='wrong-kind')r.kind='贪狼化禄';
 if(fault==='same-site-negative')q.rows.push({...r,value:'F'});if(fault==='second-site')q.rows.push({...r,site:sites.find(s=>s!==r.site)});
 if(fault==='duplicate')q.rows.push({...r});if(fault==='reverse')q.rows.reverse();if(fault==='restore'){const old=r.source;r.source='';r.source=old;}
 const ex=['duplicate','reverse','restore'].includes(fault)?w:['same-site-negative','second-site'].includes(fault)?'C':'U';
 const z=run(id+' '+l+' '+fault,q,ex);
 if(ex===w)ck(eq(z.edges.map(e=>e.relation),rels),id+' restored relations '+l+' '+fault);
 }
 }
 const first=trace.find(t=>t.id==='figure5'),late=trace.find(t=>t.id==='figure5 mask 5');
 ck(first.answer.state==='MAY_PARTICIPATE'&&late.answer.possible.includes('MUST_REVIEW')&&late.answer.next[0].layer==='D','minimal same prefix ambiguity');
 const control=trace.find(t=>t.id==='figure4');ck(control.answer.edges[2].relation==='opposite'&&control.answer.state==='OMIT_ALLOWED','strong irrelevant D-Y edge');
 const real=fixtures.at(-1)[1],old=fixtures.at(-2)[1],q=copy(real);q.rows=q.rows.filter(r=>!(r.layer==='Y'&&r.kind==='流禄'));q.rows.push(...old.rows.filter(r=>r.layer==='Y'&&r.kind==='流禄'));
 run('figure8 stale year only',q,'U');q.rows.push(...real.rows.filter(r=>r.layer==='Y'&&r.kind==='流禄'));run('figure8 stale plus restored current',q,'MAY_PARTICIPATE',['none','trine','none']);
 return {summary:{checks:checks.length,passed:checks.filter(c=>c.pass).length,sourceGroups:1,diagramAndExampleCases:7,annualCases:5,traceCount:trace.length,baseline,backupWitnesses:backup.length},trace,checks,backup,first:{binary:first,missing:late,strongIrrelevant:control}};
}
