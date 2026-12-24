import {same} from './core.mjs';
import {temporalQuery,openTopic} from './adapters.mjs';
import {rowEntry,createLedger,applyEvent,activeEvidence} from './lifecycle.mjs';
export function firstCounterexamples(f){
 const scope={layer:"Y",period:"I"},r={...scope,source:"source1",name:"武曲忌",site:0,kind:"ji",value:"T"},n={...r,source:"source2",value:"F"},proof={...scope,source:r.source,carrier:r.name,stem:"壬",tableSource:"E124_fixture:mutagen"};
 const q=(rows,name,opts={carrierProof:proof})=>temporalQuery(rows,scope,name,[0],opts);
 const before=[[],[r],[r,n],[n,r]].map(rows=>({rows,queries:["文曲忌","武曲忌"].map(name=>q(rows,name,{legacyClosure:true}))}));
 const after=[[],[r],[r,n],[n,r]].map(rows=>({rows,queries:["文曲忌","武曲忌"].map(name=>q(rows,name))}));
 const ncase=f.cases.find(x=>x.main==="天梁"),masked={...ncase,rows:ncase.rows.filter(([name])=>name!=="天同")};
 const e=rowEntry(r),book=applyEvent(createLedger(),{type:"add",records:[e]});e.row.site=1;
 const alias={site:activeEvidence(book,scope).rows[0].site,identity:book.entries[0].record.id===rowEntry(book.entries[0].record.row).id};
 const missing=openTopic("finance",masked,"single_auspicious",f,"original").ask("opposite_tiantong").v;
 const controls=[
 ["empty unknown",after[0].queries.every(x=>x.v==="U")],
 ["clean exclusion cited",after[1].queries[0].v==="F"&&after[1].queries[0].evidence.length===1&&!!after[1].queries[0].closureEvidence],
 ["direct T",after[1].queries[1].v==="T"],
 ["conflicting carrier cannot exclude",after[2].queries[0].v==="U"&&after[2].queries[0].conflicts.length===2],
 ["direct carrier C",after[2].queries[1].v==="C"&&after[2].queries[1].conflicts.length===2],
 ["reverse conflict",same(after[2].queries,after[3].queries)],
 ["no proof",q([r],"文曲忌",{}).v==="U"],
 ["wrong proof period",q([r],"文曲忌",{carrierProof:{...proof,period:"II"}}).v==="U"],
 ["negative without kind",q([r,{...n,kind:undefined}],"文曲忌").v==="U"],
 ["withdraw conflict restores cited F",q([r],"文曲忌").v==="F"],
 ["ledger alias fixed",alias.site===0&&alias.identity],
 ["default open",missing==="U"],
 ["explicit historical closure",openTopic("finance",masked,"single_auspicious",f,"original",{legacyClosure:true}).ask("opposite_tiantong").v==="F"],
 ["missing main not implicitly excluded",openTopic("finance",{...ncase,rows:[]}, "single_auspicious",f,"original").initial.liang.v==="U"]
 ].map(([id,pass])=>({id,pass}));
 return {before,after,alias,missing,controls};
}
