# voice.py S SITE NN [RATE] : RATE = audio rate, 32k if left out; easy.jsonl -> a/NN.json, a/NN.hi.m4a, a/NN.en.m4a (cached per text, resumable)
import asyncio,json,sys,hashlib,subprocess,edge_tts
from pathlib import Path
S=Path(sys.argv[1]);A=Path(sys.argv[2])/'a';n=sys.argv[3];A.mkdir(parents=True,exist_ok=True)
V={'hi':('hi-IN-SwaraNeural','-4%'),'en':('en-IN-NeerjaNeural','-4%')};K=S/'voice'/'cache';K.mkdir(parents=True,exist_ok=True)
R=[json.loads(l) for l in (S/'out'/f'{n}.easy.jsonl').read_text().splitlines() if l.strip()]
P=lambda g,t:K/(hashlib.sha1((str(V[g])+t).encode()).hexdigest()+'.mp3')
async def one(sem,g,t):
    p=P(g,t)
    if p.exists() and p.stat().st_size>2000:return
    async with sem:
        for k in range(6):
            try:
                await edge_tts.Communicate(t,V[g][0],rate=V[g][1]).save(str(p)+'.tmp');Path(str(p)+'.tmp').rename(p);return
            except Exception as e:err=e;await asyncio.sleep(2*(k+1))
        raise SystemExit(f'voice failed: {err}')
async def main():
    sem=asyncio.Semaphore(12);await asyncio.gather(*(one(sem,g,r[g]) for r in R for g in V))
asyncio.run(main())
B={r['key']:{'en':r['en'],'hinglish':r['hinglish'],'t':{}} for r in R};RATE=24000
from concurrent.futures import ThreadPoolExecutor
dec=lambda p:subprocess.run(['ffmpeg','-v','error','-threads','1','-i',p,'-f','s16le','-ac','1','-ar',str(RATE),'-'],capture_output=True,check=True).stdout
for g in V:
    raw=bytearray()
    with ThreadPoolExecutor(4) as x:pcms=list(x.map(dec,[P(g,r[g]) for r in R]))
    for r,pcm in zip(R,pcms):
        a=len(raw)/2/RATE;raw+=pcm;B[r['key']]['t'][g]=[round(a+.02,2),round(len(raw)/2/RATE,2)];raw+=b'\0'*RATE   # 0.5 s gap
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ac','1','-ar',str(RATE),'-i','-','-c:a','aac','-b:a',sys.argv[4] if len(sys.argv)>4 else '32k','-movflags','+faststart',A/f'{n}.{g}.m4a'],input=bytes(raw),check=True)
    print(n,g,len(R),'clips',round(len(raw)/2/RATE/60,1),'min',(A/f'{n}.{g}.m4a').stat().st_size//1024,'KB')
(A/f'{n}.json').write_text(json.dumps(B,ensure_ascii=False,separators=(',',':')))
