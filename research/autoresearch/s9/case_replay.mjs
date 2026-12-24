import {mod,area,normalize,inspect,triAnd,judge} from './core.mjs';
const U=why=>({v:"U",evidence:[],conflicts:[],basis:why});
const rootOK=(x,l,p)=>x?.layer===l&&x.period===p&&Number.isInteger(x.root)&&x.root>=0&&x.root<12&&!!x.source;
const pairRules=[
 ["life_main",["life_tianfu","life_wu"],"p5 图六结构"],
 ["life_ke",["life_wu","life_year_ke"],"p5 年科"],
 ["life_lu",["life_decade_lu","life_fixed_lu"],"p5 运禄及会合禄存"],
 ["life_wen",["life_wenchang","life_wenqu"],"p5/p6 昌曲对星"],
 ["life_fu",["life_zuofu","life_youbi"],"p5/p6 辅弼对星"],
 ["life_pattern",["life_main","life_ke","life_lu","life_wen","life_fu"],"p5 组合前件，非语义结论"],
 ["life_pair",["life_xianchi","life_dahao"],"p6 通用同宫对星"],
 ["fortune_main",["fortune_tan","fortune_lian"],"p5 图六位置"],
 ["fortune_ji",["fortune_tan","fortune_decade_ji"],"p5 运忌"],
 ["fortune_lu",["fortune_year_lu"],"p5 年禄"],
 ["fortune_pair",["fortune_tianxi","fortune_hongluan"],"p6 通用相对对星"],
 ["fortune_wenfu",["fortune_wenchang","fortune_wenqu","fortune_zuofu","fortune_youbi"],"p5 位置/p6 对星名单"]
].map(([id,requires,source])=>({id,requires,source,claims:[id]}));
function proof(raw,scope,name,sites,mode){
 if(!scope||!sites.length)return U("missing permitted scope or site");
 if(mode==="mixed"){
  const hits=raw.filter(x=>x.name===name&&sites.includes(x.site)&&x.value==="T");
  return hits.length?{v:"T",evidence:hits,conflicts:[],basis:"untyped location existence"}:U("no visible location hit");
 }
 return inspect(raw,scope,{dnf:[[{names:[name],sites}]]},[]);
}
function delta(previous,states){
 const a=Object.keys(states).filter(k=>states[k]==="T"),b=Object.keys(previous?.states??{}).filter(k=>previous.states[k]==="T");
 return {retained:b.filter(k=>a.includes(k)),added:a.filter(k=>!b.includes(k)),removed:b.filter(k=>!a.includes(k)),semanticRevision:"not_identifiable"};
}
/** Only current rows and anchors, queried roles and generic source method; no answer or case identifier. */
export function replayVisible({question,method,anchors,rows,asked=[],previous=null,budget=2,policy="complete_current",mode="typed"}){
 const raw=normalize(rows),y=anchors.annual,d=anchors.decade,l=anchors.activeDecade;
 const root=rootOK(y,question.layer,question.period)?y.root:null,fortune=root===null?null:mod(root-10);
 const fixed={layer:"P",period:"fixed"},annual=root===null?null:{layer:question.layer,period:question.period};
 const linked=!!annual&&rootOK(d,"D",l?.decadePeriod)&&l?.annualPeriod===question.period&&!!l?.source;
 const decade=linked?{layer:"D",period:d.period}:null;
 const loc=(scope,name,sites)=>root===null?U("annual role anchor missing"):proof(raw,mode==="mixed"&&!scope?{layer:"D",period:"untyped"}:scope,name,sites,mode);
 const la=root===null?[]:area(root),fa=fortune===null?[]:area(fortune),one=x=>x===null?[]:[x],opp=x=>x===null?[]:[mod(x+6)];
 const f={
 life_tianfu:loc(fixed,"天府",one(root)),life_wu:loc(fixed,"武曲",one(root)),
 life_year_ke:loc(annual,"武曲化科",one(root)),life_decade_lu:loc(decade,"禄存",one(root)),life_fixed_lu:loc(fixed,"禄存",la.filter(x=>x!==root)),
 life_wenchang:loc(fixed,"文昌",la),life_wenqu:loc(fixed,"文曲",la),life_zuofu:loc(fixed,"左辅",la),life_youbi:loc(fixed,"右弼",la),
 life_xianchi:loc(fixed,"咸池",one(root)),life_dahao:loc(fixed,"大耗",one(root)),
 fortune_tan:loc(fixed,"贪狼",one(fortune)),fortune_lian:loc(fixed,"廉贞",opp(fortune)),fortune_decade_ji:loc(decade,"贪狼化忌",one(fortune)),fortune_year_lu:loc(annual,"禄存",one(fortune)),
 fortune_tianxi:loc(fixed,"天喜",one(fortune)),fortune_hongluan:loc(fixed,"红鸾",opp(fortune)),
 fortune_wenchang:loc(fixed,"文昌",fa),fortune_wenqu:loc(fixed,"文曲",fa),fortune_zuofu:loc(fixed,"左辅",fa),fortune_youbi:loc(fixed,"右弼",fa)};
 // Store each observed row once; proofs link by index. No claim strength from repeated rows.
 const rowKey=r=>JSON.stringify([r.source,r.layer,r.period,r.name,r.site,r.value,r.kind??null]);
 const index=new Map(raw.map((r,i)=>[rowKey(r),i]));
 const ids=rs=>[...new Set(rs.map(r=>index.get(rowKey(r))))].sort((a,b)=>a-b);
 const states={},evidence={};
 for(const r of pairRules){
  const parts=r.requires.map(k=>f[k]??U("missing prerequisite"));
  const x={v:triAnd(parts.map(z=>z.v)),evidence:normalize(parts.flatMap(z=>z.evidence)),conflicts:normalize(parts.flatMap(z=>z.conflicts)),basis:"conjunction"};
  states[r.id]=judge([r],f,r.claims).status[r.id];
  evidence[r.id]={state:x.v,source:r.source,requires:Object.fromEntries(r.requires.map((k,i)=>[k,{v:parts[i].v,rows:ids(parts[i].evidence),conflicts:ids(parts[i].conflicts),basis:parts[i].basis}])),rows:ids(x.evidence)};
  f[r.id]=x;
 }
 const coView=method.coView?.roles?.includes(0)&&method.coView?.roles?.includes(10);
 const legal=root===null?(asked.includes("annual_root")?[]:["annual_root"]):coView?["life","fortune"].filter(x=>!asked.includes(x)):[];
 const available=asked.length<budget?legal:[];
 const next=(policy==="companion_first"&&available.includes("fortune")?"fortune":available[0])??null;
 const nextReason=next==="annual_root"?"annual role anchor required":next==="fortune"?"general same-layer co-view rule; no case-specific trigger":next==="life"?"complete partial current role; companion also legal; engineering tie policy":null;
 const stop=next?null:root===null?"missing annual anchor; do not reconstruct natal or annual root from partial rows":asked.length>=budget&&legal.length?"budget exhausted":!coView?"no general co-observation rule":"available local observations exhausted; missing general semantic bridge";
 return {states,evidence,raw,signals:{life:Object.keys(states).filter(k=>k.startsWith("life_")&&states[k]==="T"),fortune:Object.keys(states).filter(k=>k.startsWith("fortune_")&&states[k]==="T")},semantic:{generalPerformance:"U",occasionInterference:"U",outcome:"U"},anchorState:{annualRoot:root,fortuneRoot:fortune,natalRoot:null,activeDecade:linked?d.period:null},anchorEvidence:{annual:root===null?null:y,decade:linked?d:null,activeLink:linked?l:null},revision:delta(previous,states),next,legal,nextReason,stop,cost:asked.length,firstSemanticGap:"No general independent semantic mapping from initial package to academic performance, or from later pair/fortune package to occasion interference.",orderStatus:"co-view justified; unique ordering not identified"};
}
