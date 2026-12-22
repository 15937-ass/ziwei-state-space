"""Fixed occurrence margins. Count repeated groups, rectangles and null frequencies."""
import random,json
from collections import defaultdict,Counter
from itertools import combinations
from math import comb
r={x[0]:x[2] for x in map(json.loads,open('p09.jsonl'))}
edges=json.load(open('E004_sources.json'))['parents']
edges.update(next(iter(json.load(open('edges.json')).values())))
ids=[i for i,v in json.load(open('E013_017.json'))['audit'].items() if v=='eligible']
assert len(ids)==47
def stats(a,b):
    g=defaultdict(set)
    for x,y in zip(a,b):g[x].add(y)
    pairs=Counter(pair for ys in g.values() for pair in combinations(sorted(ys),2))
    return sum(len(s)>1 for s in g.values()),sum(len({x for x in g if y in g[x]})>1 for y in set(b)),sum(comb(n,2) for n in pairs.values())
for scenario in ('parent_id','parent_text'):
    a=[edges[i][0] for i in ids]
    if scenario=='parent_text':a=list(map(r.get,a))
    b=[r[i][2:] for i in ids]
    rng=random.Random(983)
    freq=Counter(stats(a,rng.sample(b,len(b))) for _ in range(2000))
    print(scenario,len(set(a)),len(set(b)),stats(a,b),sorted(freq.items()))
assert stats([1,1,2,2],[1,2,1,2])==(2,2,1)
