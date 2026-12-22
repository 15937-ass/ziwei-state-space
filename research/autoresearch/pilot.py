"""Offline recovery and integrity check. Run from research/autoresearch."""
from pathlib import Path
import json,sys,hashlib,subprocess
def resume():
    state=json.loads(Path('state.json').read_text())
    assert state['last']==state['completed'][-1] and len(set(state['completed']))==len(state['completed'])
    assert Path(state['latest_report']).read_text().strip() and state['next']
    for line in Path('baseline.sha256').read_text().splitlines():
        digest,path=line.split(maxsplit=1)
        if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=digest:
            raise ValueError(path)
    if '--replay' in sys.argv:
        for name in ('run.py','ablate.py','edges_check.py'):
            subprocess.run([sys.executable,name,'--check'],check=True,timeout=180)
    print('Verified initial fixture and checkpoint',state['last'],state['next'])
if __name__=='__main__': resume()
