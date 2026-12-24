import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
function run(f){
 const mod=x=>((x%12)+12)%12, ring=Array.from({length:12},(_,i)=>i), eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), assert=(v,m)=>{if(!v)throw Error(m)}, rel=(p,c)=>p.map(s=>mod(s-c)), role=(m,p)=>mod(m-p), site=(m,r)=>mod(m-r);
 // Independent implementation by walking clockwise for relation, counterclockwise for role; no modular difference.
 const walk=(start,end,step)=>{let p=start,n=0;while(p!==end){p+=step;if(p===12)p=0;if(p===-1)p=11;n++;if(n>11)throw Error("walk")}return n};
 const siteWalk=(m,r)=>{let p=m;for(let i=0;i<r;i++){p--;if(p===-1)p=11}return p}, vis=d=>d.filter(x=>[0,4,6,8].includes(x)).length;
 let rows=[],unknown=[],flow=[],checks=0;
 for(const c of f.cases)for(const [i,j] of [[0,1],[1,2],[0,2]])for(const r of f.roles){
  const a=site(c.roots[i],r), b=site(c.roots[j],r), newRole=role(c.roots[j],a), oldD=rel(c.p,a), fixedD=rel(c.p,a), movedD=rel(c.p,b);
  assert(a===siteWalk(c.roots[i],r)&&b===siteWalk(c.roots[j],r)&&newRole===walk(c.roots[j],a,-1),"identity");
  for(const [center,d] of [[a,oldD],[b,movedD]]){assert(eq(d,c.p.map(p=>walk(center,p,1))),"geometry");const e=f.e118_rows.find(x=>x.pair===c.pair&&eq(x.p,c.p)&&x.c===center);assert(e&&eq(e.d,d),"E118");}
  assert(eq(oldD,fixedD)&&!eq(oldD,movedD)&&newRole!==r,"invariance");
  rows.push({case:c.id,from:f.layers[i],to:f.layers[j],role:r,sourceSites:c.p,centerBefore:a,fixedBranch:{center:a,role:newRole,d:fixedD},fixedRole:{center:b,role:r,d:movedD},before:oldD,visible:[vis(oldD),vis(movedD)]});checks++;
 }
 const B=f.cases[1];
 for(const r of f.roles){
  const p=site(B.roots[1],r), roots=f.B_open.natalCandidates, roles=roots.map(m=>role(m,p)).sort((a,b)=>a-b), centers=roots.map(m=>site(m,r)).sort((a,b)=>a-b);
  const pairs=centers.map(c=>rel(B.p,c));
  assert(eq(roles,ring)&&eq(centers,ring)&&new Set(pairs.map(JSON.stringify)).size===12,"unknown");
  assert(eq(pairs,centers.map(c=>B.p.map(s=>walk(c,s,1)))),"unknown walk");
  unknown.push({role:r,fixedBranch:p,sourceTypedConditional:{relation:rel(B.p,p),natalRoleCandidates:roles},fixedNatalRole:{centerCandidates:centers,relationCandidates:pairs},sourceUntyped:{status:"UNKNOWN_SOURCE",natalGeometryClaim:null},missingLayer:{status:"UNKNOWN_LAYER",notEmpty:true}});checks++;
 }
 for(const r of f.roles){
  const cD=site(B.roots[1],r),cY=site(B.roots[2],r),sd=f.B_open.stems.D,sy=f.B_open.stems.Y,pD=f.flow.table.map(t=>t[sd]),pY=f.flow.table.map(t=>t[sy]);
  assert(eq(pD,f.flow.diagram.map(t=>t[sd]))&&eq(pY,f.flow.diagram.map(t=>t[sy])),"table diagram");
  const cells=[["D",cD,pD],["Y_at_D_center",cD,pY],["Y",cY,pY],["D_at_Y_center",cY,pD]];
  const d=cells.map(([label,c,p])=>({label,center:c,p,d:rel(p,c)}));
  for(const x of d)assert(eq(x.d,x.p.map(s=>walk(x.center,s,1))),"flow");
  flow.push({role:r,stemD:sd,stemY:sy,rows:d,sourceChangeAtFixedCenter:!eq(d[0].d,d[1].d),centerChangeAtFixedSource:!eq(d[1].d,d[2].d),natalSitesUnchanged:B.p});checks++;
 }
 // A physical source is identified by origin layer+period+star, not displayed location or display layer.
 const id=x=>JSON.stringify([x.layer,x.period,x.star]), dedup=xs=>[...new Map(xs.map(x=>[id(x),x])).values()];
 const b=f.borrow,L={layer:"N",period:"natal",star:"左辅",site:b.left},R={layer:"N",period:"natal",star:"右弼",site:b.donor};
 const views=[{...L,view:b.left},{...R,view:b.donor},{...R,view:b.view,borrowed:true},{...R,view:b.view,borrowed:true}];
 const sources=dedup(views);assert(sources.length===2&&sources.find(x=>x.star==="右弼").site===b.donor,"borrow dedup");
 const borrowed={rawViews:views.length,uniqueSources:sources.length,originRelation:rel([L.site,R.site],b.view),displayRelation:rel([b.left,b.view],b.view),wrongSourceRelation:rel([b.left,b.view],b.view),donorPreserved:true,referenceE117:"误作本有会使条件反查错误唯一子；本轮只测几何，不重复反查"};
 // A deliberately matched position under two stem tokens (丙/戊) does not equate distinct periods.
 const collision=f.flow.table.map(t=>[t[2],t[4]]);assert(collision.every(([a,b])=>a===b),"E100 collision");
 const distinct=f.flow.names.flatMap((star,k)=>[{layer:"D",period:"abstract-D",star,site:collision[k][0]},{layer:"Y",period:"abstract-Y",star,site:collision[k][1]}]);
 const mixed=[...distinct,...distinct,{layer:"N",period:"natal",star:"文昌",site:8}];
 const sourceCounts={raw:mixed.length,typed:dedup(mixed).length,pooledNameSite:new Set(mixed.map(x=>JSON.stringify([x.star,x.site]))).size};
 assert(sourceCounts.typed===5&&sourceCounts.pooledNameSite===2,"typed collision");
 return {experiment:"E119",input_commit:f.input_commit,stats:{identityRelationRows:rows.length,fixedBranchPreserved:rows.filter(x=>eq(x.before,x.fixedBranch.d)).length,fixedRoleChanged:rows.filter(x=>!eq(x.before,x.fixedRole.d)).length,visibleCountUnchangedDespiteChangedRelation:rows.filter(x=>x.visible[0]===x.visible[1]).length,missingLayerRows:unknown.length,flowRows:flow.length,sourceChangeAtFixedCenter:flow.filter(x=>x.sourceChangeAtFixedCenter).length,centerChangeAtFixedSource:flow.filter(x=>x.centerChangeAtFixedSource).length,dualRouteChecks:checks},rows,unknown,flow,borrowed,collision:{stems:["丙","戊"],sites:collision,sourceCounts,scope:"abstract distinct periods, not calendar claim"},limits:["B original natal source conditional; untyped source remains unknown","fixed branch relation independent of missing role only if source and branch known","no official chart/calendar/semantic labels/model/Lean; same-source geometry checks"]};
}
const f=JSON.parse(fs.readFileSync(new URL('E119_fixture.json',dir),'utf8'));
const out=JSON.stringify(run(f),null,2)+'\n';
if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E119.json',dir),'utf8'))throw Error('result mismatch');console.log('E119 check passed')}else process.stdout.write(out);
