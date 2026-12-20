# Generira PNG ikone (samo standardni Python). Pokreće se pri objavi na GitHub Pages.
import zlib, struct, math, sys
BLUE=(0x2E,0x5E,0x8C); CREAM=(0xF5,0xF0,0xE6)
def make(size, pad):
    S=3; N=size*S; inner=N*(1-2*pad); x0=N*pad; lw=inner*0.075/2
    waves=[]
    for yy in (0.38,0.54,0.70):
        y=N*pad+inner*yy; amp=inner*0.06
        pts=[(x0+inner*(0.12+0.76*t/200), y-amp*math.sin(t/200*2*math.pi*1.5)) for t in range(201)]
        waves.append(pts)
    cov=[[0]*size for _ in range(size)]
    for pts in waves:
        xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
        for py in range(int(min(ys)-lw-1),int(max(ys)+lw+2)):
            for px in range(int(min(xs)-lw-1),int(max(xs)+lw+2)):
                cx,cy=px+.5,py+.5; best=1e9
                i=max(0,min(200,int((cx-xs[0])/(xs[-1]-xs[0])*200)))
                for j in range(max(0,i-8),min(201,i+9)):
                    d=(pts[j][0]-cx)**2+(pts[j][1]-cy)**2
                    if d<best: best=d
                if best<=lw*lw:
                    X,Y=px//S,py//S
                    if 0<=X<size and 0<=Y<size: cov[Y][X]+=1
    raw=bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            a=min(1,cov[y][x]/(S*S)); raw+=bytes(round(BLUE[k]*(1-a)+CREAM[k]*a) for k in range(3))
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b'')
out=sys.argv[1] if len(sys.argv)>1 else '.'
for name,size,pad in (('icon-192.png',192,.06),('icon-512.png',512,.06),('icon-maskable-512.png',512,.16)):
    open(f'{out}/{name}','wb').write(make(size,pad))
