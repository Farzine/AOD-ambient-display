import cv2,numpy as np,sys
from concurrent.futures import ProcessPoolExecutor
W,H=3840,2160
def hexc(h): return np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32)
def vgrad(stops,h=H,w=W):
    y=np.linspace(0,1,h); p=[s[0] for s in stops]; c=np.array([hexc(s[1]) for s in stops])
    return np.repeat(np.stack([np.interp(y,p,c[:,i]) for i in range(3)],-1)[:,None].astype(np.float32),w,1)
def fbm(h,w,seed,base,oct=6,g=.52):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1;t=0
    for k in range(oct):
        o+=a*cv2.resize(r.random((base[0]*2**k+2,base[1]*2**k+2),dtype=np.float32),(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=g
    return o/t
def ridge(seed,n,rough=.5,base=4,w=W):
    r=np.random.default_rng(seed); x=np.linspace(0,1,w); o=np.zeros(w); a=1;t=0
    for k in range(n):
        m=base*2**k+2; o+=a*np.interp(x*(m-1),np.arange(m),r.random(m)) if k>3 else a*cv2.resize(r.random((1,m)).astype(np.float32),(w,1),interpolation=cv2.INTER_CUBIC)[0]; t+=a; a*=rough
    return o/t
def layer(img,top,col,soft=1.2,shade=None):
    yy=np.arange(H,dtype=np.float32)[:,None]; a=np.clip((yy-top[None])/soft+.5,0,1)[...,None]
    c=hexc(col)[None,None] if isinstance(col,str) else col
    img*=1-a; img+=c*a
def glow(img,cx,cy,r,col,k=1.):
    s=8; y,x=np.mgrid[0:H//s,0:W//s].astype(np.float32); d=((x*s-cx)**2+(y*s-cy)**2)/r**2
    g=cv2.resize(np.exp(-d)*k,(W,H),interpolation=cv2.INTER_LINEAR)[...,None]; img+=(hexc(col)-img)*np.clip(g,0,1)
def disc(img,cx,cy,r,col):
    m=np.zeros((H,W),np.uint8); cv2.circle(m,(cx,cy),r,255,-1,cv2.LINE_AA); a=(m/255.).astype(np.float32)[...,None]; img*=1-a; img+=hexc(col)*a
def stars(img,seed,n,ymax,k=1):
    r=np.random.default_rng(seed); s=np.zeros((H,W),np.float32)
    for _ in range(n):
        a=r.random()**3; cv2.circle(s,(int(r.integers(0,W)),int(r.random()**1.3*ymax)),1 if a<.6 else 2,float(50+205*a),-1,cv2.LINE_AA)
    img+=cv2.GaussianBlur(s,(0,0),.9)[...,None]*k
def clouds(img,seed,yc,hh,col,k,base=(9,3),thr=.5,gain=4):
    c=np.clip((fbm(540,960,seed,base)-thr)*gain,0,1)*np.exp(-((np.linspace(0,1,540)[:,None]-yc)/hh)**2)
    a=cv2.resize(c.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)[...,None]*k; img+=(hexc(col)-img)*np.clip(a,0,1)
def water(img,y0,seed,tint,k=.35,rip=16):
    h=H-y0; yy=np.arange(h,dtype=np.float32)[:,None]; t=yy/h
    n=cv2.resize(np.random.default_rng(seed).random((h//5,60),dtype=np.float32)-.5,(W,h),interpolation=cv2.INTER_CUBIC)
    n2=cv2.resize(np.random.default_rng(seed+1).random((h//11,220),dtype=np.float32)-.5,(W,h),interpolation=cv2.INTER_CUBIC)
    mx=np.repeat(np.arange(W,dtype=np.float32)[None],h,0)+(n+n2)*rip*(1+5*t); my=np.clip(y0-1-yy*(1.0)+(n+n2)*rip*2.2*(.3+3*t),0,y0-1)
    src=img[:y0].copy(); r=cv2.remap(src,mx,my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    r=r*(1-k)+hexc(tint)*k; r*=(1-.35*t)[...,None]; r+=(n2*10*t)[...,None]; img[y0:]=r
def poly(img,pts,col,a=1.):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.float32).round().astype(np.int32)],255,cv2.LINE_AA); q=(m/255.*a).astype(np.float32)[...,None]; img*=1-q; img+=hexc(col)*q
def boat(img,x,y,s,col):
    t=np.linspace(-1,1,60); top=y-s*.26*np.abs(t)**2.6; bot=y+s*.16*(1-t**2)**.6
    poly(img,list(zip(x+t*s,top))+list(zip(x+t[::-1]*s,bot[::-1])),col)
    q=np.linspace(np.pi,0,30); poly(img,list(zip(x+np.cos(q)*s*.36,y-np.sin(q)*s*.24)),col)
    poly(img,[(x+s*.62,y-s*.02),(x+s*.66,y-s*.34),(x+s*.72,y-s*.34),(x+s*.72,y)],col); m=[x+s*.69,y-s*.38]
    disc(img,int(m[0]),int(m[1]),max(2,int(s*.035)),col); 
    cv2.line(img,(int(x+s*.6),int(y-s*.42)),(int(x+s*.93),int(y+s*.24)),tuple(float(v) for v in hexc(col)),max(2,int(s*.014)),cv2.LINE_AA)
def palm(img,x,y,h,col,seed,lean=.08):
    r=np.random.default_rng(seed); c=tuple(float(v) for v in hexc(col)); p=[]
    for i in range(30):
        t=i/29; p.append((x+lean*h*t**1.8,y-h*t)); 
    for i in range(29): cv2.line(img,tuple(map(int,p[i])),tuple(map(int,p[i+1])),c,max(3,int(h*.026*(1-.45*i/29))),cv2.LINE_AA)
    tx,ty=p[-1]
    for a in np.linspace(-.35,np.pi+.35,13):
        L=h*(.36+.1*r.random()); q=[]
        for i in range(16):
            t=i/15; q.append((tx+np.cos(a)*L*t,ty-np.sin(a)*L*t*.75+L*.62*t*t))
        for i in range(15): 
            cv2.line(img,tuple(map(int,q[i])),tuple(map(int,q[i+1])),c,max(2,int(h*.008)),cv2.LINE_AA)
            ln=L*.2*np.sin(np.pi*(.12+.85*i/15))
            for sgn in (-1,1): cv2.line(img,tuple(map(int,q[i])),(int(q[i][0]+np.cos(a)*ln*.6+sgn*ln*.25),int(q[i][1]+ln)),c,max(2,int(h*.006)),cv2.LINE_AA)
def out(img,name,seed=3,blur=0):
    n=np.random.default_rng(seed).normal(0,1.4,(H,W,1)).astype(np.float32)
    im=np.clip(img+n,0,255).astype(np.uint8); cv2.imwrite(f'{name}.jpg',im,[1,88]); cv2.imwrite(f'pv-{name}.jpg',cv2.resize(im,(960,540),interpolation=cv2.INTER_AREA))
def river():
    y0=1420; im=vgrad([(0,'#2b2350'),(.25,'#6b3a6e'),(.42,'#c65f5f'),(.55,'#f39a5b'),(.66,'#ffd08a'),(1,'#ffd08a')])
    clouds(im,5,.28,.2,'#ff9c7d',.75); clouds(im,8,.45,.12,'#ffd9a8',.7,(16,3)); glow(im,2650,1270,900,'#ffd98f',.75); glow(im,2650,1270,240,'#fff3cf',.9); disc(im,2650,1270,92,'#fff6dc')
    layer(im,y0-70-ridge(3,7)*110,'#8a4a55'); layer(im,y0-10-ridge(9,8,.6)*95,'#4a2a40')
    for i,(x,h) in enumerate([(330,420),(470,330),(210,300),(3420,360),(3560,460)]): palm(im,x,y0+4,h,'#35203a',i,.09*(-1)**i)
    water(im,y0,4,'#5a3358',.28); boat(im,1500,1660,250,'#1d1228'); boat(im,2280,1520,105,'#38203a'); boat(im,980,1500,75,'#452846'); out(im,'river-sunset')
def tea():
    im=vgrad([(0,'#6fa7a8'),(.3,'#b7d6c4'),(.45,'#eef0cf'),(1,'#eef0cf')]); glow(im,900,820,800,'#fff7d6',.85); clouds(im,2,.2,.18,'#ffffff',.55)
    cols=['#a9ccb8','#86b59c','#5f9a7e','#3f7f60','#276448','#174b33','#0c3322']; 
    for i,c in enumerate(cols):
        t=ridge(20+i,8,.42,3)*(330+30*i)+(560+i*215); layer(im,t,c,2)
        if i<6: m=np.clip(fbm(270,480,40+i,(5,3))*1.6-.45,0,1)*np.exp(-((np.linspace(0,1,270)[:,None]-(.46+i*.1))/.07)**2); im+=(hexc('#e9f3df')-im)*cv2.resize(m.astype(np.float32),(W,H))[...,None]*(.62-.07*i)
    t=ridge(26,8,.42,3)*510+1850
    yy,xx=np.mgrid[0:H//2,0:W//2].astype(np.float32); d=np.clip((yy*2-t[::2][None])/400,0,1); rows=np.sin(np.maximum(yy*2-t[::2][None],0)**.72*.62+np.sin(xx/260)*.8)
    tex=np.clip(rows,0,1)*d**.3*(yy*2>t[::2][None])*(.6+.8*fbm(H//2,W//2,77,(60,100),3)); im+=cv2.resize(tex.astype(np.float32),(W,H))[...,None]*np.array([22,58,30],np.float32); out(im,'tea-garden')
def bd():
    y0=1560; im=vgrad([(0,'#01140f'),(.35,'#03382a'),(.62,'#0a6a4b'),(.74,'#2b8a5e'),(1,'#2b8a5e')]); stars(im,4,420,1000,.8); clouds(im,6,.45,.2,'#0f7a58',.5)
    glow(im,1920,1230,900,'#c23b3f',.45); glow(im,1920,1230,440,'#f0484f',.7); disc(im,1920,1230,330,'#f42a41')
    layer(im,y0-30-ridge(31,8,.6)*70,'#05301f')
    cx=1920
    for k,(h,b) in enumerate([(640,60),(560,120),(470,190),(380,265),(290,345),(200,430),(120,520)]):
        c=['#02120c','#03170f','#041b12','#051f15','#062418','#07281b','#082c1e'][6-k]
        L=np.linspace(0,1,40); xs=b*(1-L)**2.1+7; poly(im,list(zip(cx-xs,y0-h*L))+list(zip(cx+xs[::-1],y0-h*L[::-1])),c)
    layer(im,np.full(W,y0-8.),'#02120c')
    for i,(x,h) in enumerate([(300,460),(480,340),(3500,480),(3330,330),(700,250)]): palm(im,x,y0,h,'#02100b',10+i,.08*(-1)**i)
    water(im,y0,9,'#02241a',.3,14); out(im,'bangladesh-night')
def mount():
    im=vgrad([(0,'#050716'),(.35,'#0d1a3e'),(.62,'#2c4a7c'),(.8,'#86a0b8'),(1,'#86a0b8')]); 
    y,x=np.mgrid[0:540,0:960].astype(np.float32); d=np.abs((y-(560-x*.62))/1.17); n=fbm(540,960,12,(6,8),7,.6); mw=np.exp(-(d/95)**2)*np.clip((n-.32)*2.6,0,1); im+=cv2.resize(mw,(W,H),interpolation=cv2.INTER_CUBIC)[...,None]*np.array([120,82,92],np.float32)*np.clip(1-np.linspace(0,1,H)[:,None,None]*1.25,0,1).astype(np.float32)
    stars(im,8,3800,1500)
    for i,(c,h) in enumerate([('#6f8cae','#8fa9c2'),('#3b587b','#7e9ab8'),('#213c5d','#4f6e90'),('#10253f','#2b4867'),('#050f22','#0c1d36')]):
        t=1960-ridge(60+i,10,.5,4)*(1150-190*i)+i*120-240
        k=np.clip((np.arange(H,dtype=np.float32)[:,None]-t[None])/520,0,1)[...,None]**.8
        layer(im,t,hexc(c)*(1-k)+hexc(h)*k,1.5)
    out(im,'milky-way')
def silk():
    im=np.zeros((H,W,3),np.float32)+hexc('#050608'); x=np.linspace(0,1,W)
    yy=np.arange(H,dtype=np.float32)[:,None]
    for i in range(7):
        t=(H*(.02+.17*i)+np.sin(x*(3.1+.5*i)+i*1.7)*230+np.sin(x*(6.3-.4*i)+i*.9)*70-x*330+260).astype(np.float32)
        d=np.clip((yy-t[None])/(520+40*i),0,1); a=np.clip((yy-t[None])/3+.5,0,1)[...,None]
        c=(hexc('#2a2e37')*((1-d)**3)[...,None]+hexc('#07080a')); im*=1-a; im+=c*a
    out(im,'black-silk')
def modern():
    y,x=np.mgrid[0:270,0:480].astype(np.float32); x/=480;y/=270; im=np.zeros((270,480,3),np.float32)+hexc('#1b1140')
    for cx,cy,r,c,k in [(.1,.15,.55,'#4f2bd6',.95),(.9,.1,.5,'#0ea5c6',.85),(.55,.55,.5,'#a21caf',.7),(.05,.95,.5,'#f2577a',.75),(.95,.95,.55,'#2447e8',.95),(.45,-.05,.35,'#6d5cff',.7)]:
        a=(np.exp(-((x-cx)**2*1.6+(y-cy)**2)/r**2*2.4)*k)[...,None]; im+=(hexc(c)-im)*a
    im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC); out(im*.86,'modern-gradient')
def moon():
    y0=1500; im=vgrad([(0,'#030a22'),(.3,'#0a2257'),(.55,'#1c4a94'),(.695,'#4f86c4'),(1,'#4f86c4')]); stars(im,21,1500,1150,.9)
    mx,my,R=3420,370,175; clouds(im,33,.17,.12,'#5f8fd6',.55,(10,3)); clouds(im,14,.42,.12,'#3f72bd',.5,(14,3)); glow(im,mx,my,1050,'#5a92e6',.42); glow(im,mx,my,330,'#cfe2ff',.5); disc(im,mx,my,R,'#f3f6ff')
    y,x=np.mgrid[0:2*R,0:2*R].astype(np.float32); d=np.hypot(x-R,y-R)/R; sea=np.clip((fbm(2*R,2*R,5,(4,4),5)-.5)*5,0,1)*(d<.97); lim=np.clip((d-.55)/.45,0,1)**2*(d<1)
    p=im[my-R:my+R,mx-R:mx+R]; p-=(sea*46+lim*34)[...,None]*np.array([.75,.95,1.1],np.float32)
    layer(im,y0-90-ridge(41,8,.5)*150,'#17396f'); layer(im,y0-26-ridge(47,9,.62)*110,'#0b2148')
    r=np.random.default_rng(3)
    for _ in range(46):
        a=int(r.integers(250,W-250)); b=y0-int(r.integers(10,42)); glow(im,a,b,int(r.integers(9,17)),'#ffc873',.6); cv2.circle(im,(a,b),3,(190,232,255),-1,cv2.LINE_AA)
    for i,(x,h) in enumerate([(150,540),(300,370),(3700,520)]): palm(im,x,y0+6,h,'#050f26',50+i,.09*(-1)**i)
    water(im,y0,17,'#081a40',.3,15); h=H-y0; yy=np.arange(h,dtype=np.float32)[:,None]
    rip=np.clip((cv2.resize(np.random.default_rng(6).random((h//7,W//70),dtype=np.float32),(W,h),interpolation=cv2.INTER_CUBIC)-.56)*4,0,1)*np.exp(-((np.arange(W,dtype=np.float32)[None]-mx)/(70+yy*.42))**2)*(1-yy/h*.55)
    im[y0:]+=(hexc('#dfeaff')-im[y0:])*rip[...,None]*.6; boat(im,690,1810,250,'#030a1c'); boat(im,2190,1600,120,'#071434'); glow(im,727,1784,42,'#ffbe62',.75); glow(im,2208,1586,20,'#ffbe62',.7); out(im,'moonlit-river')
if __name__=='__main__':
    fs=[moon,river,tea,bd,mount,silk,modern]; sel=sys.argv[1:]
    with ProcessPoolExecutor(3) as e:
        for f in [e.submit(f) for f in fs if not sel or f.__name__ in sel]: f.result()
