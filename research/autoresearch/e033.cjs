// node e033.cjs > E033.replay.json (research/autoresearch)
const fs=require("node:fs");
function experiment(c){
 const classes=["SINGLE","OR_SHARED","RESET","HOLD"];
 function marker(x){if(/^(若|倘|且|同时|必须|只须|故|唯|亦|或|但|前格)/.test(x.child))return "SINGLE";return "RESET"}
 function guarded(x){
   const a=x.prev.trim(),b=x.child.trim();if(!a||!b)return "HOLD";
   if(/另论|不承接前格/.test(b))return "RESET";
   // Compare explicit immediate negation only, not hidden category membership.
   if((/不见煞|无煞/.test(a)&&/见煞/.test(b)&&!/不见煞|无煞/.test(b))||(/见煞/.test(a)&&!/不见煞|无煞/.test(a)&&/不见煞|无煞/.test(b)))return "HOLD";
   const n=a.split(/[。；;]/).filter(v=>v.trim()).length;
   if(/^(唯|但|或)/.test(b))return "HOLD";
   if(/^亦以/.test(b)&&/^若[^；;]+[；;]若/.test(a))return "OR_SHARED";
   if(/^亦以/.test(b)&&n===1&&/或/.test(a))return "SINGLE";
   if(/^亦/.test(b))return "HOLD";
   // Only recognize explicit self-contained replacement for immediately incompatible carrier or a complete new subject after punctuation.
   const head=/^(?:若)?(天机|廉贞|贪狼|天相|武曲|太阳|巨门)(?:化[禄权科忌]|与)/;
   if(head.test(b)){
     const h=b.match(head)[1],m=b.match(/^(?:若)?(天机|廉贞|贪狼|天相|武曲|太阳|巨门)(化[禄权科忌])/);
     if(m&&a.includes(h+"化忌")&&m[2]!=="化忌")return "RESET";
     if(m&&b.startsWith("若"))return "HOLD";
     if(!b.startsWith("若")&&/。$/.test(a))return "RESET";
   }
   if(n!==1)return "HOLD";
   if(/^(前格且|若同时|倘|且|同时|必须|只须|故)/.test(b))return "SINGLE";
   return "HOLD";
 }
 const rows=c.cases.flatMap(q=>["marker","guarded"].map(method=>{const pred=(method==="marker"?marker:guarded)({prev:q.prev,child:q.child});return {id:q.id,split:q.split,group:q.page??"synthetic",expected:q.label,method,pred,correct:pred===q.label,wrongAssertion:pred!=="HOLD"&&pred!==q.label}}));
 const summary={};for(const split of ["old","new","syn","all"])for(const method of ["marker","guarded"]){
   const a=rows.filter(r=>(split==="all"||r.split===split)&&r.method===method);
   const per=Object.fromEntries(classes.map(k=>{const z=a.filter(r=>r.expected===k);return [k,{n:z.length,correct:z.filter(r=>r.correct).length,hold:z.filter(r=>r.pred==="HOLD").length,wrongAssertion:z.filter(r=>r.wrongAssertion).length}]}));
   summary[split+"_"+method]={n:a.length,correct:a.filter(r=>r.correct).length,wrongAssertion:a.filter(r=>r.wrongAssertion).length,abstain:a.filter(r=>r.pred==="HOLD").length,per};
 }
 // Contrast identical visible connectors; no case ID or hidden class enters prediction.
 const conn={};for(const q of c.cases){const k=q.child.match(/^(若同时|倘|唯|亦以|亦|故|若|但若|或|前格|同时|必须|只须|且)/)?.[0]||"other";(conn[k]??=[]).push(q.label)}
 const collisions=Object.entries(conn).filter(([k,v])=>new Set(v).size>1).map(([marker,v])=>({marker,n:v.length,labels:[...new Set(v)].sort()}));
 return {summary,rows,collisions};
}
console.log(JSON.stringify(experiment(JSON.parse(fs.readFileSync("E033_config.json","utf8"))),null,2));
