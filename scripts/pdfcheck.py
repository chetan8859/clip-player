# run inside the work folder: opens final/pdf/*.pdf and checks pages and links
import pymupdf,glob,sys,json,re,urllib.parse as u
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
K=set()
for f in glob.glob('out/*.easy.jsonl'):
    for l in open(f):K.add(json.loads(l)['key'])
def one(f):
    d=pymupdf.open(f);w=bad=0;blank=[]
    for p in d:
        L=p.get_links()
        if len(p.get_text('text').strip())<60:blank.append(p.number+1)
        for l in L:
            x=l.get('uri','')
            if x.startswith('https://chetan'):
                w+=1;q=u.parse_qs(x.split('?',1)[1])
                if not(re.fullmatch(r'[\w-]{11}',q['v'][0]) and int(q['e'][0])>int(q['s'][0])) or ('k' in q and q['k'][0] not in K) or len(x)>1900:bad+=1
    x=d[len(d)*2//3].get_pixmap(dpi=52);return f.split('/')[-1][:2],len(d),w,bad,blank,(x.width,x.height),x.samples
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:R=list(e.map(one,sorted(glob.glob('final/pdf/*.pdf'))))
    W,H=R[0][5];s=Image.new('RGB',(W*6,H*3),'white')
    for k,r in enumerate(R):print(*r[:5],flush=True);s.paste(Image.frombytes('RGB',r[5],r[6]),(k%6*W,k//6*H))
    s.save('try/img/all.jpg',quality=85);print('links',sum(r[2] for r in R),'bad',sum(r[3] for r in R),'pages',sum(r[1] for r in R))
