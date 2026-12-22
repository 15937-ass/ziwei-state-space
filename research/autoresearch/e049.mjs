// E049 source-constrained borrowed view; not a product adapter.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const gitBlob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
function run(prior,fixture){
 const B=[..."子丑寅卯辰巳午未申酉戌亥"],mod=x=>(x%12+12)%12,opp=p=>B[mod(B.indexOf(p)+6)],four=p=>[0,4,8,6].map(d=>B[mod(B.indexOf(p)+d)]),req=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Data records are immutable by convention. Source identity preserves physical site.
 function own(c,p){
   if(!c||!Array.isArray(c.major))return {state:"UNKNOWN",records:[]};
   const records=c.major.map(name=>({id:p+"|"+name,source:p,name,kind:"major",mutagens:(c.mutagens||[]).filter(a=>a[0]===name).map(a=>a.slice(1))}));
   if(Array.isArray(c.other))for(const name of c.other)records.push({id:p+"|"+name,source:p,name,kind:"other",mutagens:(c.mutagens||[]).filter(a=>a[0]===name).map(a=>a.slice(1))});
   return {state:c.major.length?"PRESENT":"EMPTY",records};
 }
 function view(cells,p,mode){
   const a=own(cells[p],p),b=own(cells[opp(p)],opp(p));
   if(a.state==="UNKNOWN")return {site:p,state:a.state,borrowStatus:"UNKNOWN_LOCAL",native:a.records,borrowed:[]};
   if(a.state==="PRESENT")return {site:p,state:a.state,borrowStatus:"NOT_APPLICABLE",native:a.records,borrowed:[]};
   if(b.state!=="PRESENT")return {site:p,state:a.state,borrowStatus:"UNKNOWN_OR_CONFLICT_DONOR",native:a.records,borrowed:[]};
   const records=b.records.filter(x=>mode!=="major"||x.kind==="major").map(x=>({...x,viewSite:p}));
   return {site:p,state:a.state,borrowStatus:Array.isArray(cells[opp(p)].other)?"DISPLAYED_PAYLOAD":"PARTIAL_DONOR",native:a.records,borrowed:records};
 }
 function neighborhood(cells,p,mode){
   const vs=four(p).map(q=>mode==="none"||mode==="center_only"&&q!==p?{site:q,native:own(cells[q],q).records,borrowed:[]}:view(cells,q,mode==="major_all"?"major":"all"));
   const flat=vs.flatMap(v=>[...v.native.map(x=>({...x,viewSite:v.site})),...v.borrowed]);
   return {views:vs,occurrences:flat.length,unique:[...new Set(flat.map(x=>x.id))].sort(),flat};
 }
 const geom={centers:0,any_empty:0,center_empty:0,other_empty:0,external_source_added:0,center_only_misses:0,duplicate_source_views:0,duplicate_occurrences:0,source_geometry_ok:0,unchanged:0,unknown_local:0,unknown_donor:0,partial_donor:0,nonempty_no_borrow:0};
 const rows=[];
 for(const z of B){
   const cells=Object.fromEntries(prior.slots.filter(x=>x.z===z).map(x=>[x.p,{major:x.g?x.g.split("+"):[],other:[]}]));
   req(Object.keys(cells).length===12,"layout incomplete");const before=JSON.stringify(cells);
   for(const p of B){
     const baseline=neighborhood(cells,p,"none"),center=neighborhood(cells,p,"center_only"),all=neighborhood(cells,p,"all");
     const empty=four(p).filter(q=>cells[q].major.length===0),outside=all.unique.filter(id=>!baseline.unique.includes(id));
     geom.centers++;if(empty.length)geom.any_empty++;if(empty.includes(p))geom.center_empty++;if(empty.some(q=>q!==p))geom.other_empty++;
     if(outside.length)geom.external_source_added++;if(!eq(center.unique,all.unique))geom.center_only_misses++;
     if(all.occurrences>all.unique.length)geom.duplicate_source_views++;geom.duplicate_occurrences+=all.occurrences-all.unique.length;
     req(all.views.every(v=>v.borrowed.every(x=>x.source===opp(v.site)&&x.viewSite===v.site&&x.id===x.source+"|"+x.name)),"source mismatch");geom.source_geometry_ok++;
     req(JSON.stringify(cells)===before,"native modified");geom.unchanged++;
     const masked={...cells,[p]:{other:["synthetic_aux"]}};req(view(masked,p,"all").borrowStatus==="UNKNOWN_LOCAL","masked local forced");geom.unknown_local++;
     if(!cells[p].major.length){
       const donor=opp(p),m={...cells,[donor]:{other:[]}};req(view(m,p,"all").borrowStatus==="UNKNOWN_OR_CONFLICT_DONOR","masked donor forced");geom.unknown_donor++;
       const n={...cells,[donor]:{major:cells[donor].major}};req(view(n,p,"all").borrowStatus==="PARTIAL_DONOR","partial donor concealed");geom.partial_donor++;
     }else{req(view(cells,p,"all").borrowed.length===0,"nonempty forced");geom.nonempty_no_borrow++;}
     rows.push({anchor:z,center:p,empty,base_unique:baseline.unique.length,center_only_unique:center.unique.length,all_unique:all.unique.length,all_occurrences:all.occurrences,added_source_ids:outside});
   }
 }
 const c=fixture.cells,p=fixture.center;
 const modes=Object.fromEntries(["none","center_only","major_all","all"].map(mode=>[mode,neighborhood(c,p,mode)]));
 const test=Object.fromEntries(Object.entries(modes).map(([k,v])=>[k,{unique_sources:v.unique.length,occurrences:v.occurrences,malefics:[...new Set(v.flat.filter(x=>["火星","铃星","擎羊","陀罗"].includes(x.name)).map(x=>x.name))].sort(),borrowed:v.views.flatMap(w=>w.borrowed),unique_ids:v.unique}]));
 req(eq(test.all.malefics,["擎羊","火星","铃星","陀罗"].sort()),"figure 5 four malefics");
 req(test.major_all.malefics.length===2&&test.center_only.malefics.length===2,"negative controls failed");
 req(test.all.borrowed.some(x=>x.name==="天机"&&x.mutagens.some(a=>a[0]==="忌"&&a[1]==="UNSPECIFIED_SOURCE_LAYER")),"mutagen provenance lost");
 req(modes.all.views.find(x=>x.site==="子").native.some(x=>x.name==="文曲"),"local auxiliary overwritten");
 return {experiment:"E049",input_commit:"fe269e19f39942f54e9f87dfbc87dd5594dfcae2",scope:"source-constrained structural research; no event or strength claims",geometry:geom,figure5:test,rows,source_variant:fixture.variant};
}
const prior=read("./E047.json");
if(gitBlob(prior)!=="b94b27ab48dbee697d176c508e3445142670520a")throw Error("frozen input mismatch");
const out=run(JSON.parse(prior),JSON.parse(read("./E049_fixture.json")));
if(process.argv.includes("--check")){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(read("./E049.json"))))throw Error("E049 mismatch");console.log("E049 OK")}else console.log(JSON.stringify(out,null,2));
