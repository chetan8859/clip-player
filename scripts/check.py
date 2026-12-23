# check.py NN : validates out/NN.jsonl
import json,sys;from pathlib import Path
S=Path(sys.argv[1]);n=sys.argv[2];L=[l for l in (S/'work'/f'{n}.txt').read_text().splitlines() if l]
end=int(L[-1].split()[0])+20;R=[];bad=[]
for i,l in enumerate((S/'out'/f'{n}.jsonl').read_text().splitlines(),1):
    if not l.strip():continue
    try:R.append(json.loads(l))
    except Exception as e:bad.append(f'line {i}: not JSON: {e}')
ids=[r.get('id') for r in R];C={r['id'] for r in R if r.get('type')=='concept'}
for x in {i for i in ids if ids.count(i)>1}:bad.append(f'duplicate id {x}')
CH='DER ACB SEC MNA BV MF IRR PM RSK FX SFP SCZ STF IFM GEN'.split()
for r in R:
    i=r.get('id')
    need=['type','id','chapter','topic','title','start','end']+(['theory','formulas','exam'] if r.get('type')=='concept' else ['given','asked','steps','answer'])
    for k in need:
        if k not in r:bad.append(f'{i}: missing {k}')
    if any(k not in r for k in need):continue
    if r['chapter'] not in CH:bad.append(f'{i}: chapter {r["chapter"]}')
    if not(isinstance(r['start'],int) and isinstance(r['end'],int) and 0<=r['start']<r['end']<=end+15):bad.append(f'{i}: times {r["start"]}-{r["end"]}')
    if r['type']=='concept' and r['end']-r['start']>900:bad.append(f'{i}: concept clip {r["end"]-r["start"]}s, split it (max 900)')
    if r['type']=='question':
        if not r['steps']:bad.append(f'{i}: no steps')
        for s in r['steps']:
            if not(isinstance(s.get('at'),int) and r['start']-5<=s['at']<=r['end']+5):bad.append(f'{i}: step time {s.get("at")} outside the question')
            W=s.get('why') or {}
            for c in s.get('concepts',[]):
                w=W.get(c,'')
                if not 12<=len(w.split())<=70:bad.append(f'{i}: step {s.get("at")} why for {c}: {len(w.split())} words (need 25-50)')
                elif any(x in w for x in '₹√σβ×²=[]{}<>'):bad.append(f'{i}: step {s.get("at")} why for {c} has symbols a voice misreads')
                if not c.startswith('EXT:') and c not in C:bad.append(f'{i}: unknown concept {c}')
        if not any(s.get('concepts') for s in r['steps']):bad.append(f'{i}: no concept linked in any step')
iv=sorted((r['start'],r['end'],r['id']) for r in R if isinstance(r.get('start'),int) and isinstance(r.get('end'),int));t=0;gaps=[]
for a,b,i in iv:
    if a-t>240:gaps.append(f'{t}-{a}')
    t=max(t,b)
if end-t>240:gaps.append(f'{t}-{end}')
print('concepts',len(C),'questions',sum(r.get('type')=='question' for r in R),'| uncovered stretches over 4 min (fine only if chat/admin):',gaps or 'none')
print('\n'.join(bad) if bad else 'FORMAT OK')
