"""Read projected source fields and run the fixed-classifier E004 probe."""
from run import load, split, pages, Path, json, sys, re, Counter, np, LogisticRegression, TfidfVectorizer
from collections import defaultdict

def read(path):
    return json.loads(Path(path).read_text())

def experiment():
    rows=load()
    by={r[0]:r for r in rows}
    s=read('E004_sources.json')
    old=read('E003.json')
    notes=read('E004_notes.json')
    focus=set(s['source'])
    assert focus=={i for i,r in by.items() if r[2]=='前格'}
    assert [p for p,_ in s['files']]==read('inputs.json')['paths']
    a,b=read('edges.json').values()
    assert a==b
    p=s['parents']
    assert all(set(a[i])==set(p[i]) for i in a.keys() & p.keys())
    edges={**a,**p}
    assert all(i in by and set(v)<=by.keys() and i not in v for i,v in edges.items())
    assert p['CA06-600']==['CA06-599'] and 'CA06-600' not in a
    assert set(notes)==focus-edges.keys()
    assert set(old['unlinked_in_two_inputs'])==focus-a.keys()
    audit={}
    for i in sorted(focus):
        m=re.search(r'(?:承接|继承)([0-9]{3})',notes.get(i,{}).get('note',''))
        candidate=[j for j in by if j.endswith('-'+m[1])] if m else []
        tag=('both' if i in p and i in a else 'E003_only' if i in a else
             'multi' if len(p.get(i,[]))>1 else 'single' if i in p else
             'note_candidate' if candidate else 'unresolved')
        audit[i]=[tag,edges.get(i,[]),candidate]
    assert audit['CA03-219'][2]==['CA03-217']
    # Purge entire undirected dependency components including note candidates.
    graph=defaultdict(set)
    for i,ls in {**edges,**{i:audit[i][2] for i in notes}}.items():
        for j in ls:
            graph[i].add(j)
            graph[j].add(i)
    def closure(ids):
        seen=set(ids)
        stack=list(ids)
        while stack:
            for j in graph[stack.pop()]-seen:
                seen.add(j)
                stack.append(j)
        return seen
    def norm(t):
        return re.sub(r'[\W_]+','',t)
    out={'audit':audit,'counts':dict(Counter(v[0] for v in audit.values())),'folds':[],'predictions':[]}
    for l,tr,te in split(rows):
        block=set(range(l,l+4))
        ids=[rows[i][0] for i in te if rows[i][0] in focus]
        # Only literal single-parent prompts, with informative parent inside the same test block.
        ids=[i for i in ids if len(edges.get(i,[]))==1 and
             pages(by[edges[i][0]][1])<=block and not by[edges[i][0]][2].startswith('前格')]
        parent=[by[edges[i][0]][2] for i in ids]
        if len(set(parent))<2:
            out['folds'].append([l,0,0])
            continue
        banned=closure([rows[i][0] for i in te])
        inputs={norm(t) for t in parent+['前格']}
        train=[rows[i] for i in tr if rows[i][0] not in banned and norm(rows[i][2]) not in inputs]
        assert not closure([r[0] for r in train]) & set(ids)
        vec=TfidfVectorizer(analyzer='char',ngram_range=(1,2),min_df=2,sublinear_tf=True)
        x=vec.fit_transform([r[2] for r in train])
        model=LogisticRegression(C=1,class_weight='balanced',max_iter=1000).fit(x,[r[3] for r in train])
        base,*pr=model.predict(vec.transform(['前格']+parent))
        out['folds'].append([l,len(train),len(ids)])
        for i,t,y in zip(ids,parent,pr):
            true=by[i][3]
            other=[pred for txt,pred in zip(parent,pr) if norm(txt)!=norm(t)]
            # Exact expectation of a uniform wrong-text row within this block.
            wrong=sum(int(j==true) for j in other)/len(other)
            out['predictions'].append([l,i,edges[i][0],true,base,y,wrong])
    def score(rows):
        return [len(rows)]+[round(float(np.mean(v)),6) for v in zip(*[(r[3]==r[4],r[3]==r[5],r[6]) for r in rows])]
    out['total']=score(out['predictions'])
    out['by_block']={str(l):score([r for r in out['predictions'] if r[0]==l]) for l,_,n in out['folds'] if n}
    assert out['total'][0]>0
    return out

if __name__=='__main__':
    result=experiment()
    path=Path('E004.json')
    if '--check' in sys.argv:
        assert read(path)==result
    else:
        path.write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
    print(result['counts'],result['total'],result['by_block'])
