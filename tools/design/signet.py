import math
GA=math.radians(137.50776)
A,B=0.42,0.85
def Rr(t,a=A,b=B): return (t**a)*((1-t)**b)
TM=A/(A+B); RM=Rr(TM)
def r(t): return Rr(t)/RM
f=lambda v: f"{v:.2f}".rstrip('0').rstrip('.')
BOX,TOP,BOT,HALF=64,3.5,57,17
CX=BOX/2
def Y(t): return BOT-t*(BOT-TOP)
def outline(n=80):
    pts=[(CX+HALF*r(i/n),Y(i/n)) for i in range(n+1)]
    pts+= [(2*CX-x,y) for x,y in reversed(pts)]
    return "M"+" L".join(f"{f(x)} {f(y)}" for x,y in pts)+"Z"
def helices(count, rate, phase=0.0, n=90):
    paths=[]
    for s in range(count):
        a0=phase+2*math.pi*s/count; seg=[]
        for i in range(n+1):
            t=0.02+0.96*i/n; a=a0+rate*t
            x=CX+HALF*r(t)*math.sin(a); d=math.cos(a)
            if d>0: seg.append((x,Y(t)))
            else:
                if len(seg)>1: paths.append(seg)
                seg=[]
        if len(seg)>1: paths.append(seg)
    return ["M"+" L".join(f"{f(x)} {f(y)}" for x,y in p) for p in paths]
def points(N=130):
    out=[]
    for i in range(N):
        t=0.025+0.95*(i+0.5)/N; a=i*GA
        x=CX+HALF*r(t)*math.sin(a); d=math.cos(a)
        if d<-0.3: continue
        k=(d+0.3)/1.3
        out.append((x,Y(t),0.4+0.85*k,0.3+0.7*k))
    return out
def layers(n=9,gapr=0.32,seg=None,minw=0.16):
    pitch=(BOT-TOP)/n; h=pitch*(1-gapr); out=[]
    for k in range(n):
        tc=(k+0.5)/n; w=2*HALF*max(r(tc),minw); y=BOT-(k+1)*pitch+(pitch-h)/2
        if not seg: out.append((CX-w/2,y,w,h)); continue
        # Schuppen: Segmente, Reihen versetzt
        g=1.3; off=(seg/2 if k%2 else 0)
        x0=CX-w/2; x1=CX+w/2
        xs=CX-off-seg*20
        while xs < x1:
            a=max(xs,x0); b=min(xs+seg-g,x1)
            if b-a>h*0.9: out.append((a,y,b-a,h))
            xs+=seg
    return out

def scales(n=9,gapr=0.30,seg=8.0,g=1.4):
    pitch=(BOT-TOP)/n; h=pitch*(1-gapr); out=[]
    for k in range(n):
        tc=(k+0.5)/n; w=2*HALF*r(tc); y=BOT-(k+1)*pitch+(pitch-h)/2
        want = 1 if k%2==0 else 0       # Paritaet wechselt je Reihe -> Schuppenversatz
        m=max(1,round(w/seg))
        if m%2!=want:
            m = m+1 if (m+1)*seg-w < w-(m-1)*seg or m==1 else m-1
        m=max(1,m)
        tot=m*seg-g; x=CX-tot/2
        for j in range(m): out.append((x+j*seg,y,seg-g,h,k))
    return out
