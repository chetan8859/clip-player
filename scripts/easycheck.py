# easycheck.py S NN : validates out/NN.easy.jsonl
import json,sys,re;from pathlib import Path
S=Path(sys.argv[1]);n=sys.argv[2];R=[json.loads(l) for l in (S/'out'/f'{n}.jsonl').read_text().splitlines() if l.strip()]
want={r['id']:'c' for r in R if r['type']=='concept'}
for r in R:
    if r['type']=='question':
        for i,s in enumerate(r['steps'],1):
            for j,_ in enumerate(s.get('concepts',[]),1):want[f"{r['id']}.{i}.{j}"]='w'
got={};bad=[]
p=S/'out'/f'{n}.easy.jsonl'
for i,l in enumerate(p.read_text().splitlines() if p.exists() else [],1):
    if not l.strip():continue
    try:x=json.loads(l)
    except Exception as e:bad.append(f'line {i} not JSON');continue
    if x.get('key') in got:bad.append(f'duplicate {x.get("key")}')
    got[x.get('key')]=x
bad+=[f'unknown key {k}' for k in got if k not in want]
miss=[k for k in want if k not in got]
for k,x in got.items():
    if k not in want:continue
    lo,hi=(50,125) if want[k]=='c' else (15,75)
    for g in('en','hinglish','hi'):
        t=x.get(g,'')
        if not lo<=len(t.split())<=hi:bad.append(f'{k} {g}: {len(t.split())} words')
        m=re.findall(r'[₹%=×√σβ/\[\]{}<>()_*•#²]',t)
        if m:bad.append(f'{k} {g}: symbols {set(m)}')
    if re.search('[\u0900-\u097f]',x.get('hinglish','')+x.get('en','')):bad.append(f'{k}: Devanagari in en/hinglish')
    la=len(re.findall('[A-Za-z]{2,}',x.get('hi','')))
    if la>3:bad.append(f'{k} hi: {la} Latin words, write them in Devanagari')
print(f'{len(got)}/{len(want)} records; missing {len(miss)}: {miss[:8]}');print('\n'.join(bad[:60]) if bad else ('EASY OK' if not miss else 'NOT COMPLETE'))
