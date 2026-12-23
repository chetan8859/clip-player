# sheets.py S NN FRAMES : FRAMES = the frames folder made by capture.mjs; crop the board from each still, drop unchanged ones, tile 2x2 with the time in seconds
import sys;from pathlib import Path
import numpy as np;from PIL import Image,ImageDraw,ImageFont
S=Path(sys.argv[1]);n=sys.argv[2];F=Path(sys.argv[3])/n
O=S/'sheets'/n;O.mkdir(parents=True,exist_ok=True)
for o in O.glob('*.jpg'):o.unlink()
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
keep=[];prev=None
fs=sorted(F.glob('*.jpg'))
for f in fs:
    im=Image.open(f).convert('RGB').crop((345,18,1280,614))
    g=np.asarray(im.convert('L').resize((234,149)),dtype=np.int16)[:,40:]
    if prev is not None and (np.abs(g-prev)>40).mean()<0.006: keep[-1]=(keep[-1][0],im,int(f.stem));prev=g;continue
    keep.append((int(f.stem),im,int(f.stem)));prev=g
for i in range(0,len(keep),4):
    q=keep[i:i+4];sh=Image.new('RGB',(1540,1040),'white');d=ImageDraw.Draw(sh)
    for j,(a,im,b) in enumerate(q):
        x,y=(j%2)*772,(j//2)*522
        sh.paste(im.resize((768,490),Image.LANCZOS),(x,y+28));d.text((x+4,y),f't={a}s'+(f' to {b}s' if b!=a else ''),fill='red',font=font)
    sh.save(O/f'{q[0][0]:05d}-{q[-1][2]:05d}.jpg',quality=82)
print(n,'stills',len(fs),'kept',len(keep),'sheets',len(list(O.glob('*.jpg'))))
