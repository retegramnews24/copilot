# dalla scheda delle quote alla maglia: linee comuni + superfici lisce (serve mathutils)
import bpy  # noqa: F401
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.kdtree import KDTree
from cadillac_geo import alta,dentro,linea,passi
class KD:  # come quello di scipy, che in Blender non c'e'
    def __init__(s,P):
        s.t=KDTree(len(P));s.n=P.shape[1]
        for i,p in enumerate(P): s.t.insert((*p,0) if s.n==2 else p,i)
        s.t.balance()
    def query(s,Q,k=1):
        z=(0,) if s.n==2 else ()
        if k==1: r=[s.t.find((*p,*z)) for p in Q];return np.array([a[2] for a in r]),np.array([a[1] for a in r],int)
        r=[s.t.find_n((*p,*z),k) for p in Q];return np.array([[a[2] for a in q] for q in r]),np.array([[a[1] for a in q] for q in r],int)
def campiona(LIN,passo=.012):
    R=[]
    for l in LIN:
        P=l['P'];R.append(passi(P,.05) if len(P)==2 else linea(P,l['ang'],passo))
    return R
def curva(S,p,e):
    def N(q): z,a,b=alta(S,q,True);n=np.c_[-a,-b,np.ones(len(a))];return n/np.linalg.norm(n,axis=1)[:,None]
    m=N(p);return np.max([1-(N(p+np.array(d)*e)*m).sum(1) for d in((1,0),(-1,0),(0,1),(0,-1))],0)
def rete(lo,hi,h):
    A,B=np.meshgrid(np.arange(lo[0]-h/2,hi[0]+h,h*.866),np.arange(lo[1]-h/2,hi[1]+h,h),indexing='ij');return np.c_[A.ravel(),(B+(np.arange(len(A))%2)[:,None]*h/2).ravel()]
def maglia(k,S,T,LIN,CAMP,grosso=.05,fine=.014):
    su=[(CAMP[i],l['k'][0]!=l['k'][1]) for i,l in enumerate(LIN) if k in l['k']];L=[q for q,_ in su]
    if not L: return None
    V=np.vstack(L);E=[];s=0;orlo=[]
    for q,o in su: E+=[(s+i,s+i+1) for i in range(len(q)-1)];orlo+=[o]*(len(q)-1);s+=len(q)
    _,i,j=np.unique((V*1e5).round().astype('i8'),axis=0,return_index=True,return_inverse=True);V=V[i];j=j.ravel();EO=sorted({(min(j[a],j[b]),max(j[a],j[b])) for (a,b),o in zip(E,orlo) if j[a]!=j[b] and o});E=sorted({(min(j[a],j[b]),max(j[a],j[b])) for a,b in E if j[a]!=j[b]})
    if not EO: return None
    Q=V@T.T;p=Q[:,:2];seg=p[np.array(EO)];lo,hi=p.min(0),p.max(0);lar=(hi-lo)
    I=np.zeros((0,2))
    if lar.min()>.005:
        r=rete(lo,hi,max(lar.min()/12,np.sqrt(lar[0]*lar[1])/70));ar=dentro(r,seg).mean()*np.prod(lar+max(lar.min()/12,np.sqrt(lar[0]*lar[1])/70)) if len(r) else 0;larga=2*ar/np.linalg.norm(seg[:,1]-seg[:,0],axis=1).sum();f=min(fine,max(larga*.55,.0035));g=rete(lo,hi,f);g=g[dentro(g,seg)];d=KD(p).query(g)[0] if len(g) else np.zeros(0);g=g[d>f*.62]
        if len(g):
            c=curva(S,g,f);forte=c>1-np.cos(np.radians(2.2));vic=d[d>f*.62]<f*1.7;G=g[forte|vic*(c>1-np.cos(np.radians(.8)))];I=G
            if f>.006:  # vicino ai bordi, dove la pelle gira stretta, punti piu' fitti
                h=f/2.6;g2=rete(lo,hi,h);d2=KD(p).query(g2)[0];g2=g2[(d2>h*.7)&(d2<f*1.3)];g2=g2[dentro(g2,seg)] if len(g2) else g2
                if len(g2):
                    g2=g2[curva(S,g2,h)>1-np.cos(np.radians(6))]
                    if len(g2): G=G[KD(g2).query(G)[0]>h*.8] if len(G) else G;G=np.vstack([G,g2]);I=G
            if grosso>f*1.5:
                r=rete(lo,hi,grosso);r=r[dentro(r,seg)];
                if len(r): r=r[KD(np.vstack([p,G]) ).query(r)[0]>grosso*.45];I=np.vstack([G,r])
    RI=S.get('r',np.zeros((0,3)))
    if len(RI): RI=RI[dentro(RI[:,:2],seg)]
    if len(RI): RI=RI[KD(p).query(RI[:,:2])[0]>.002]
    if len(RI) and len(I): I=I[KD(RI[:,:2]).query(I)[0]>.0105]
    nI=len(p)+len(I);I=np.vstack([I,RI[:,:2]]);t=np.vstack([p,I]);v,_,F,da,_,_=delaunay_2d_cdt([Vector(x) for x in t],E,[],0,1e-7)
    v=np.array([x[:] for x in v]);F=np.array(F)
    if not len(F): return None
    F=F[dentro(v[F].mean(1),seg)]
    z,a,b=alta(S,v,True);C=np.c_[v,z];n=np.c_[-a,-b,np.ones(len(v))];n/=np.linalg.norm(n,axis=1)[:,None]
    dz=Q[:,2]-alta(S,p);fermo={};quot={}
    for i,o in enumerate(da):
        for q in o:
            if q<len(p): fermo[i]=q
            elif q>=nI: quot[i]=q-nI
    lib=np.array([i for i in range(len(v)) if i not in fermo],int)
    if len(lib):  # il bordo comanda: la differenza si spegne in tre centimetri
        m=min(4,len(p));dd,jj=KD(p).query(v[lib],k=m);dd,jj=dd.reshape(len(lib),-1),jj.reshape(len(lib),-1);w=1/(dd+1e-4);s=np.clip(1-dd[:,0]/.03,0,1);C[lib,2]+=(dz[jj]*w).sum(1)/w.sum(1)*s*s*(3-2*s)
    for i,q in quot.items(): C[i,2]=RI[q,2]
    for i,q in fermo.items(): C[i,2]=Q[q,2]
    q=C[F];w=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);F=np.where((w[:,2]<0)[:,None],F[:,::-1],F)
    if quot:  # li' la direzione si prende dalla maglia
        q=C[F];w=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);M=np.zeros_like(C)
        for j in range(3): np.add.at(M,F[:,j],w)
        M/=np.maximum(np.linalg.norm(M,axis=1),1e-12)[:,None];
        ab=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);ab=np.vstack([ab,ab[:,::-1]]);M0=M.copy()
        for _ in range(7):  # lisciata, senza scavalcare gli spigoli
            s_=((M[ab[:,0]]*M0[ab[:,1]]).sum(1)>.94)[:,None];Y=M.copy();np.add.at(Y,ab[:,0],M[ab[:,1]]*s_*.5);M=Y/np.maximum(np.linalg.norm(Y,axis=1),1e-12)[:,None]
        di_=KD(RI[:,:2]).query(v)[0];m_=np.clip((.014-di_)/.008,0,1)[:,None];n=M*m_+n*(1-m_);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    X=C@T
    for i,q in fermo.items(): X[i]=V[q]
    return X,F,n@T,len(fermo)
