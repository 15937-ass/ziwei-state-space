"""Same eligible anchors for both definitions. Compare differences with equal page weights."""
import json
from statistics import mean
x=json.load(open('E008_010.json'))
for k in [3,4]:
    a,b=[x[f'E0{t:02}_{k}']['pages'] for t in (9,10)]
    gaps={}
    for page in sorted(a.keys()&b.keys()):
        d,e=[{i:u-v for i,u,v in q[page]} for q in (a,b)]
        for i in sorted(d.keys()&e.keys()): gaps.setdefault(page,[]).append([i,d[i],e[i]])
    assert len(gaps)>1
    m=[list(map(mean,list(zip(*v))[1:])) for v in gaps.values()]
    z=[v-u for u,v in m]
    omit=[mean(z[:j]+z[j+1:]) for j in range(len(z))]
    print(json.dumps([k,sum(map(len,gaps.values())),len(m),list(map(mean,zip(*m))),mean(z),min(omit),max(omit),gaps]))
