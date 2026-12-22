"""Single-edge deletion, testing fail-closed retrieval under incomplete snapshots."""
from e021 import a,b,y,grade,Counter,Path,json
def decide(x,z):
    agree=x==z and bool(x)
    return {'union':x|z,'conflict_guard':set() if x and z and not agree else x|z,
            'agreement':x if agree else set()}
def run():
    rows=[]
    for i,truth in sorted(y.items()):
        for source,ls in [('a',a.get(i,[])),('b',b.get(i,[]))]:
            for edge in sorted(ls):
                x,z=set(a.get(i,[])),set(b.get(i,[]))
                (x if source=='a' else z).remove(edge)
                rows.append([i,source,edge,{k:grade(v,truth) for k,v in decide(x,z).items()}])
    counts={group:{k:dict(Counter(res[k] for i,s,j,res in rows if len(y[i])==n)) for k in decide(set(),set())} for group,n in [('single',1),('dual',2)]}
    assert len(rows)==sum(map(len,a.values()))+sum(map(len,b.values()))
    assert counts['dual']['agreement']=={'abstain':12}
    Path('E025.json').write_text(json.dumps(dict(counts=counts,rows=rows),sort_keys=True)+'\n')
    print(counts)
if __name__=='__main__':run()
