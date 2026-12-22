"""Rebuild from an unmodified checkout of the pinned source."""
from pathlib import Path
import json, hashlib, sys

def extract(root):
    records, files = [], []
    for p in json.loads(Path('inputs.json').read_text())['paths']:
        raw=(Path(root)/p).read_bytes()
        items=json.loads(raw)['mappings']
        files.append([p,hashlib.sha256(raw).hexdigest(),len(items)])
        for x in items:
            y=x['expected_projection']
            records.append([x['source_rule_id'],x['source_provenance']['source_location'].split('_p')[-1],
                            x['source_condition_text'],y['projection_mode'],y['projection_domain'],y['projection_target']])
    assert len(records)==len(set(x[0] for x in records))==888
    for name,rows in [('sources',files),('p09',sorted(records))]:
        Path(name+'.jsonl').write_text(''.join(json.dumps(row,ensure_ascii=False)+'\n' for row in rows))
if __name__=='__main__':
    extract(sys.argv[1] if len(sys.argv)>1 else '../..')
