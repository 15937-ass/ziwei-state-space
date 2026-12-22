"""E013 frozen condition-only screen. E014 mode, E015 domain, E016 remove time cues.
Stop with <2 distinct clauses in a block. Score paired accuracy vs parent and wrong clause."""
from run import load,Path,json,split,re,TfidfVectorizer,LogisticRegression,Counter
from statistics import mean
rows=load()
r={x[0]:x for x in rows}
def read(p):return json.loads(Path(p+'.json').read_text())
a=read('E004_sources')['parents']
b,c=read('edges').values()
assert b==c and all(a[i]==b[i] for i in a.keys()&b.keys())
edges={**a,**b}
uf={i:i for i in r}
def root(i):
    while uf[i]!=i:i=uf[i]
    return i
for d in (edges,{i:x[2] for i,x in read('E004')['audit'].items()}):
    for i,ls in d.items():
        for j in ls:uf[root(i)]=root(j)
# Manual whitelist after reading conditions alone. No examples, occupational outcomes or advice.
keep=set('058 080 117 152 170 184 260 261 317 323 346 353 357 359 363 366 368 390 429 450 464 473 496 507 519 522 523 538 545 547 548 559 573 574 576 580 596 597 650 667 686 687 712 718 721 724 839 871'.split())
def classify(i):
    if r[i][2]=='前格':return 'empty'
    if i[-3:] not in keep:return 'outside'
    if len(edges[i])!=1:return 'multi'
    parent=r[edges[i][0]][2]
    if parent.startswith(('前格','前述')):return 'nested'
    return 'eligible'
audit={i:classify(i) for i in sorted(edges)}
assert sum(i[-3:] in keep for i in audit)==len(keep)
result={'audit':audit,'counts':dict(Counter(audit.values()))}
def norm(s):return re.sub(r'[\W_]+','',s)
def probe(k,no_time,strict=False):
    out=[]
    for left,tr,te in split(rows):
        ids=[rows[j][0] for j in te if audit.get(rows[j][0])=='eligible']
        if no_time:ids=[i for i in ids if not re.search('大运|流年',r[i][2])]
        if strict:ids=[i for i in ids if not re.search("喜|行业|从商|比较|兼视",r[edges[i][0]][2])]
        clauses=[r[i][2][2:] for i in ids]
        if len(set(clauses))<2:continue
        parents=[r[edges[i][0]][2] for i in ids]
        ban={root(rows[j][0]) for j in te}
        terms={norm(t) for t in parents+clauses+[p+s for p in parents for s in clauses]}
        train=[rows[j] for j in tr if root(rows[j][0]) not in ban and norm(rows[j][2]) not in terms and not rows[j][2].startswith(('前格','前述'))]
        assert not ban & {root(x[0]) for x in train}
        v=TfidfVectorizer(analyzer='char',ngram_range=(1,2),min_df=2,sublinear_tf=True)
        model=LogisticRegression(class_weight='balanced',max_iter=1000).fit(v.fit_transform([x[2] for x in train]),[x[k] for x in train])
        for i,p,s in zip(ids,parents,clauses):
            label=r[i][k]
            model_clause,base,correct,*wrong=model.predict(v.transform([s,p,p+' '+s]+[p+' '+t for t in clauses if t!=s]))
            out.append([i,left,label,base,correct,mean(int(y==label) for y in wrong),model_clause])
    metrics=[mean(x) for x in zip(*[(y==b,y==c,w,y==s) for i,l,y,b,c,w,s in out])]
    print(k,no_time,len(out),metrics)
    return dict(scores=metrics,rows=out)
print(result['counts'])
for k in (3,4):
    for t in (False,True):result[f'{k}_{t}']=probe(k,t)
for k in (3,4):result[f"{k}_strict"]=probe(k,True,True)
Path('E013_017.json').write_text(json.dumps(result,indent=1)+'\n')
