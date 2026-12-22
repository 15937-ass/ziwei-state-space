"""Closed subset diagnostic only. Never promote adjacency as a rule."""
import json,random
r={x[0]:x for x in map(json.loads,open('p09.jsonl'))}
a=json.load(open('E004.json'))['audit']
y={i:v[1][0] for i,v in a.items() if len(v[1])==1}
assert len(y)==87
for span in (1,2,3):
    for abstain in (True,False):
        rr=random.Random(983)
        hit=attempt=0
        expected=0
        errors=[]
        for i,j in sorted(y.items()):
            opts=[k for k in r if k[:4]==i[:4] and 0<int(i[-3:])-int(k[-3:])<=span and r[k][1]==r[i][1] and not r[k][2].startswith(('前格','前述'))]
            if not opts or (abstain and len(opts)!=1): continue
            attempt+=1
            hit+=max(opts)==j
            expected+=(j in opts)/len(opts)
            if max(opts)!=j:errors.append(i)
        print(span,abstain,attempt,hit,round(expected,2),errors)
