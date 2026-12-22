"""Exploratory paired sign flips over pages assuming symmetric independent differences."""
from itertools import product
from statistics import mean
import json
for line in open('E011.jsonl'):
    k,n,b,_,delta,_,_,groups=json.loads(line)
    z=[mean(y-x for i,x,y in rows) for rows in groups.values()]
    assert abs(mean(z)-delta)<1e-10
    extreme=sum(abs(sum(s*v for s,v in zip(sign,z)))>=abs(sum(z))-1e-10 for sign in product([-1,1],repeat=b))
    print(k,extreme,2**b,extreme/2**b)
