# sync.py S SITE [NN ...] : checks that SITE/a/NN.json and the voice files match the easy texts
import json,subprocess,sys
from pathlib import Path
S=Path(sys.argv[1]);A=Path(sys.argv[2])/'a';bad=0
for n in (sys.argv[3:] or [f'{i:02d}' for i in range(1,19)]):
    if not (A/f'{n}.json').exists():print(n,'no json');continue
    B=json.loads((A/f'{n}.json').read_text());E={json.loads(l)['key']:json.loads(l) for l in open(S/'out'/f'{n}.easy.jsonl')}
    same=B.keys()==E.keys() and all(B[k]['en']==E[k]['en'] and B[k]['hinglish']==E[k]['hinglish'] for k in E);o=[]
    for g in('hi','en'):
        f=A/f'{n}.{g}.m4a';d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout or 0)
        o.append(round(d-max(v['t'][g][1] for v in B.values()),2))
    ok=same and all(.3<x<.8 for x in o);bad+=not ok;print(n,len(B),'texts same' if same else 'TEXTS DIFFER','audio minus timing (expect ~0.5):',o,'OK' if ok else 'BAD')
print('bad',bad)
