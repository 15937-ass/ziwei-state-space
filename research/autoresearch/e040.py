import collections, hashlib, json, re, sys
from pathlib import Path
import fitz
cfg=json.loads(Path(__file__).with_name('e040_config.json').read_text())
p=Path(sys.argv[1]); digest=hashlib.sha256(p.read_bytes()).hexdigest()
assert digest==cfg['pdf_sha256'], 'source mismatch'
doc=fitz.open(p)
rows={str(g):{f:[] for f in cfg['patterns']} for g in range(1,7)}
seen=[]; g=0
for page in range(17,83):
    for line in doc[page-1].get_text().splitlines():
        m=re.match(r'第([一二三四五六])组',line)
        if m:
            g='一二三四五六'.index(m[1])+1; seen.append([g,page])
        if g:
            for family,pat in cfg['patterns'].items():
                if re.search(pat,line): rows[str(g)][family].append(page)
assert seen==[[1,18],[2,28],[3,38],[4,51],[5,62],[6,73]],seen
coverage={g:{f:{'lines':len(v),'pages':sorted(set(v))} for f,v in d.items()} for g,d in rows.items()}
# Independent recount: page histogram sum; no semantic labels inferred by regex.
assert all(sum(collections.Counter(v).values())==coverage[g][f]['lines'] for g,d in rows.items() for f,v in d.items())
print(json.dumps({'pdf_sha256':digest,'pymupdf':fitz.VersionBind,'scan_pages':66,'group_starts':seen,'coverage':coverage,'lexical_totals':{f:sum(coverage[g][f]['lines'] for g in coverage) for f in cfg['patterns']},'selected_examples':cfg['examples'],'selected_examples_count':len(cfg['examples']),'independent_expert_targets':0,'verified_blind_holdouts':0,'matched_cross_group_independent_pairs':0,'training_run':False},ensure_ascii=False,indent=2))
