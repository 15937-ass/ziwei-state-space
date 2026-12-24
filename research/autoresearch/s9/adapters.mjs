import {mod,area,normalize,within,inspect} from './core.mjs';
export function starRows(pairs,source){return pairs.map(([name,site])=>({name,site,source,layer:"N",period:"N",value:"T"}));}

export function makeSpecs(topic,p,mode,raw){
 const scope={layer:"N",period:"N"},s=area(p),opp=[mod(p+6)],left=[mod(p-1)],right=[mod(p+1)],at=(names,sites)=>({names:Array.isArray(names)?names:[names],sites}),any=(names,sites)=>[[at(names,sites)]],query=(closure,dnf,extra={})=>({closure,dnf,...extra}),constant=v=>({constant:v});
 if(topic==="career"){
  const groups=[["三台","八座"],["台辅","封诰"],["天官","天福"],["恩光","天贵"]],pair=groups.map(g=>g.map(n=>at(n,s))),goodNames=k=>["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天梁","七杀","破军","天相","文昌","文曲"].map(n=>n+k),good=["禄","权","科"].map(k=>at(goodNames(k),s)),mal=["铃星","火星","擎羊","陀罗"],bad=[...mal,"地空",...goodNames("忌")];
  return {scope,specs:{primary:query("primary",any("贪狼",[p])),ziwu:constant([0,6].includes(p)?"T":"F"),good:query("good",mode==="full"?[good]:good.map(a=>[a])),aux:query("aux",any(["左辅","右弼","天魁","天钺","文昌","文曲"],s)),pairs:mode==="full"?query("pairs",[pair.flat()]):query("pairAny",pair,{coverageNames:groups.flat()}),wu:query("wu",any("天巫",s)),clean:query(null,any(bad,s),{blockOnly:true}),purple:query("purple",any("紫微",s)),malefic:query("malefic",any(mal,s)),tanJi:query("tanJi",any("贪狼忌",[p])),purpleGate:mode==="full"?query(null,any(mal,s),{blockOnly:true}):constant("T")},base:["primary","ziwu","purpleGate"],derivations:[{any:["malefic","tanJi"],target:"clean"},...(mode==="full"?[{any:["malefic"],target:"purpleGate"}]:[])]};
 }
 if(topic==="finance"){
  return {scope,specs:{xiang:query("xiang",any("天相",[p])),liang:query("liang",any("天梁",[p])),sihai:constant([5,11].includes(p)?"T":"F"),opposite_wupo:query("opposite_wupo",[[at(["武曲","武曲科","武曲权","武曲禄","武曲忌"],opp),at(["破军","破军权","破军禄"],opp)]]),wu_trans:query("wu_trans",any(["武曲科","武曲权"],s)),auspicious:mode==="single_auspicious"?query(null,any(["天魁","天钺"],s)):{unknown:true},luma:query("luma",[[at("禄存",[p,...opp]),at("天马",[p,...opp])]]),opposite_tiantong:query("opposite_tiantong",any("天同",opp)),same_horse:query("same_horse",any("天马",[p])),firebell_flank:query("firebell_flank",[[at("火星",left),at("铃星",right)],[at("铃星",left),at("火星",right)]]),heavy_adverse:{unknown:true}},base:["xiang","liang","sihai"],derivations:[]};
 }
 throw Error("unknown topic");
}

export function queryReply(result){const {inputCount,uniqueCount,...visible}=result;return visible;}

export function openTopic(topic,c,mode,f,source,{legacyClosure=null}={}){
 const pairs=topic==="career"?["initial","positive","adverse","scopeCheck"].flatMap(k=>c[k]):c.rows,raw=starRows(pairs,source),initialRaw=starRows(topic==="career"?c.initial:c.rows.filter(([n,p])=>p===c.center&&n===c.main),source);
 const model=makeSpecs(topic,c.center,mode);
 // Legacy replay closure is an explicit fixture assertion; not inferred from missing rows in live input.
 const closed=legacyClosure===null?[]:topic==="career"?[...c.closed,"primary"]:legacyClosure?["xiang","liang","opposite_wupo","wu_trans","luma","opposite_tiantong","same_horse","firebell_flank"]:["xiang","liang"];
 const baseClosed=legacyClosure===null?[]:topic==="career"?["primary"]:["xiang","liang"];
 const ask=a=>queryReply(inspect(raw,model.scope,model.specs[a],closed));
 const initial=Object.fromEntries([...model.base,...f.actions].map(k=>[k,model.base.includes(k)?queryReply(inspect(initialRaw,model.scope,model.specs[k],baseClosed)):{v:"U",evidence:[],basis:"unasked"}]));
 return {raw,initialRaw,closed,model,initial,ask,config:{rules:f.rules,actions:f.actions,initial,derivations:model.derivations}};
}

export function temporalRows(f,w){
 const r=Object.entries(f.natal).map(([name,site])=>({name,site,layer:"N",period:"N",source:"E124-natal"}));
 for(const [layer,stem] of [["N",f.natalStem],["D",w.decadeStem],["Y",w.yearStem]]){const j=f.stems.indexOf(stem),carrier=f.mutagen[j][3],period=layer==="N"?"N":w.id,source="E124-"+layer; r.push({name:carrier+"忌",site:f.natal[carrier]??null,layer,period,source,kind:"ji"});if(layer!=="N"){r.push({name:"流曲",site:f.flowRows[j][6],layer,period,source,kind:"flowqu"},{name:"流羊",site:f.flowRows[j][3],layer,period,source,kind:"flowyang"});}}
 return r;
}

function legacyTemporalQuery(raw,scope,name,sites){
 const rows=normalize(raw),active=within(rows,scope);if(sites===null)return {v:"U",evidence:[],basis:"missing center"};
 const candidates=active.filter(r=>r.name===name);
 const ji=active.filter(r=>r.kind==="ji"&&r.value==="T");
 if(name.endsWith("忌")&&new Set(ji.map(r=>r.name)).size>1)return {v:"C",evidence:ji,basis:"conflicting carriers"};
 // A present unique star or a present complete single-carrier Ji record permits exclusion.
 const closure=candidates.some(r=>r.value==="T"&&r.site!==null)||(name.endsWith("忌")&&ji.length>0&&!candidates.length);
 return inspect(raw,scope,{closure:"temporal",dnf:[[{names:[name],sites}]]},closure?["temporal"]:[]);
}

/** Open-world temporal query. Explicit legacy switch only for frozen E131 replay.
 * carrierProof is a source-specific table compiler attestation, not inferred from absence. */
export function temporalQuery(raw,scope,name,sites,{carrierProof=null,legacyClosure=false}={}){
 if(legacyClosure)return legacyTemporalQuery(raw,scope,name,sites);
 if(sites===null||sites===undefined)return {v:"U",evidence:[],conflicts:[],basis:"missing center"};
 const active=within(normalize(raw),scope),spec={closure:"temporal",dnf:[[{names:[name],sites}]]};
 const direct=inspect(raw,scope,spec,[]);
 const candidates=active.filter(r=>r.name===name),yes=candidates.filter(r=>r.value==="T"&&r.site!==null);
 const ji=active.filter(r=>r.kind==="ji"),pos=ji.filter(r=>r.value==="T"),carriers=[...new Set(pos.map(r=>r.name))];
 const carrierRows=normalize([...ji,...active.filter(r=>carriers.includes(r.name))]);
 const carrierConflict=carriers.length>1||carriers.some(n=>inspect(active,scope,{dnf:[[{names:[n],sites:[0,1,2,3,4,5,6,7,8,9,10,11]}]]},[]).v==="C");
 if(name.endsWith("忌")&&carrierConflict){
  if(carriers.includes(name))return {...direct,v:"C",branchStatus:["C"],evidence:carrierRows,conflicts:carrierRows,basis:"contradictory Ji carriers"};
  if(direct.v!=="U")return {...direct,conflicts:normalize([...direct.conflicts,...carrierRows]),basis:"independent direct evidence; other carrier conflict"};
  return {...direct,evidence:normalize([...direct.evidence,...carrierRows]),conflicts:carrierRows,basis:"conflicting carrier cannot exclude another"};
 }
 if(direct.v!=="U")return direct;
 if(yes.length&&new Set(yes.map(r=>r.site)).size===1&&!candidates.some(r=>r.value==="T"&&r.site===null)&&!direct.conflicts.length)
  return {...inspect(raw,scope,spec,["temporal"]),basis:"unique known placement",closureEvidence:yes};
 if(name.endsWith("忌")&&carrierProof&&carrierProof.layer===scope.layer&&carrierProof.period===scope.period&&carrierProof.tableSource&&carrierProof.stem&&carriers.length===1&&carrierProof.carrier===carriers[0]&&name!==carriers[0]&&pos.some(r=>r.source===carrierProof.source&&r.site!==null)&&!candidates.length)
  return {...direct,v:"F",branchStatus:["F"],evidence:carrierRows,basis:"explicit same-period complete unique Ji carrier",closureEvidence:{...carrierProof}};
 return direct;
}
