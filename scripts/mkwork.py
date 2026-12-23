# mkwork.py S : subtitles (hi.json, en.json) -> work/NN.txt and work/NN.hi.txt
import json,sys
from pathlib import Path
S=Path(sys.argv[1]);hi=json.load(open(S/'hi.json'));en=json.load(open(S/'en.json'))['en']
ids=[l.split('\t')[0] for l in (S/'titles.tsv').read_text().splitlines()]
for n,v in enumerate(ids,1):
    e=en[v];have={x[0] for x in e};last=e[-1][0]
    def pack(c,span):
        out=[];cur=[];t0=0
        for t,_,x in c:
            if cur and t-t0>=span: out.append((t0,' '.join(cur)));cur=[]
            if not cur:t0=t
            cur.append(x)
        if cur: out.append((t0,' '.join(cur)))
        return out
    # English cues; Hindi lines wherever English is missing (3+ line holes or the tail)
    merged=[(t,d,x) for t,d,x in e]+[(t,d,x) for t,d,x in hi[v] if t not in have and t>last]
    run=[]
    for c in hi[v]:
        if c[0]>last: break
        if c[0] in have:
            if len(run)>=3: merged+=[tuple(r) for r in run]
            run=[]
        else: run.append(c)
    merged.sort()
    L=pack(merged,14000)
    f=S/'work'/f'{n:02d}.txt'; f.write_text('\n'.join(f'{t//1000} {x}' for t,x in L)+'\n')
    (S/'work'/f'{n:02d}.hi.txt').write_text('\n'.join(f'{t//1000} {x}' for t,x in pack(hi[v],14000))+'\n')
    print(f'{n:02d}',v,'lines',len(L),'chars',f.stat().st_size,'hindi from',last//1000 if hi[v][-1][0]>last+5000 else '-')
