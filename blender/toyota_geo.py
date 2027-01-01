# curve e superfici: solo numpy, comune a chi riduce le quote e a chi costruisce
import numpy as np
def cardinali(K,x):  # spline naturale per i nodi K: matrice (len(x), len(K))
    K=np.asarray(K,float);n=len(K);h=np.diff(K);A=np.eye(n);R=np.zeros((n,n))
    for i in range(1,n-1):
        A[i,i-1:i+2]=h[i-1],2*(h[i-1]+h[i]),h[i];R[i,i-1:i+2]=6/h[i-1],-6/h[i-1]-6/h[i],6/h[i]
    M=np.linalg.solve(A,R);x=np.clip(np.asarray(x,float),K[0],K[-1]);j=np.clip(np.searchsorted(K,x)-1,0,n-2);a=(K[j+1]-x)/h[j];b=1-a;r=np.arange(len(x))
    B=np.zeros((len(x),n));B[r,j]+=a;B[r,j+1]+=b;c=h[j]**2/6
    return B+((a**3-a)*c)[:,None]*M[j]+((b**3-b)*c)[:,None]*M[j+1]
def tesa(p,passo):  # curva morbida fra due angoli, passa per i punti
    p=np.asarray(p,float)
    if len(p)==2: n=max(1,round(np.linalg.norm(p[1]-p[0])/passo));return p[0]+(p[1]-p[0])*np.linspace(0,1,n+1)[:,None]
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)**.5)];u=np.linspace(0,t[-1],400);f=cardinali(t,u)@p
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(f,axis=0),axis=1))];n=max(1,round(s[-1]/passo));w=np.linspace(0,s[-1],n+1);return np.stack([np.interp(w,s,f[:,k]) for k in range(f.shape[1])],1)
def linea(P,passo=.012):  # aperta, spezzata agli angoli vivi
    c=[0]+[i for i in range(1,len(P)-1) if len(P[i])>2]+[len(P)-1];q=[tuple(a[:2]) for a in P];o=[tesa(q[a:b+1],passo) for a,b in zip(c[:-1],c[1:])]
    return np.vstack([a[:-1] for a in o]+[o[-1][-1:]])
def chiuso(P,passo=.012):
    v=[i for i,a in enumerate(P) if len(a)>2]
    if v: P=P[v[0]:]+P[:v[0]+1];return linea(P,passo)[:-1]
    n=len(P);k=min(4,n);q=[tuple(a[:2]) for a in P];Q=np.array(q[-k:]+q+q[:k+1]);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1)**.5)]
    u=np.linspace(t[k],t[k+n],800);f=cardinali(t,u)@Q;s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(f,axis=0),axis=1))];m=max(6,round(s[-1]/passo));w=np.linspace(0,s[-1],m+1)[:-1]
    return np.c_[np.interp(w,s,f[:,0]),np.interp(w,s,f[:,1])]
def giro(P,linee):  # contorno con dentro le linee in comune (gia' campionate); torna i punti e da quale linea vengono
    pezzi=[];libero=[]
    def svuota():
        if libero: pezzi.append(('',list(libero)));libero.clear()
    for a in P:
        if isinstance(a,str): svuota();L=linee[a.lstrip('-')];pezzi.append((a.lstrip('-'),L[::-1] if a[0]=='-' else L))
        else: libero.append(a)
    svuota()
    if len(pezzi)==1 and not pezzi[0][0]: return chiuso(pezzi[0][1]),np.full(len(chiuso(pezzi[0][1])),'',object)
    out,nomi=[],[];n=len(pezzi)
    if not pezzi[0][0]: pezzi=pezzi[1:]+pezzi[:1]  # si parte da una linea
    for i,(nome,L) in enumerate(pezzi):
        if nome: q=np.asarray(L,float)
        else:
            a=tuple(np.asarray(pezzi[i-1][1])[-1][:2])+(1,);b=tuple(np.asarray(pezzi[(i+1)%n][1])[0][:2])+(1,);q=linea([a]+L+[b])
        q=q.copy();out.append(q);nomi+= [nome]*len(q)
    q=np.vstack(out);nomi=np.array(nomi,object);tieni=np.ones(len(q),bool)
    for i in range(len(q)):  # via i doppioni, tenendo quello della linea
        j=(i+1)%len(q)
        if np.linalg.norm(q[i]-q[j])<1e-6: tieni[i if nomi[j] else j]=False
    return q[tieni],nomi[tieni]
def dentro(p,giri):
    c=np.zeros(len(p),bool)
    for g in giri:
        for (x0,y0),(x1,y1) in zip(g,np.roll(g,-1,0)):
            s=(y0>p[:,1])!=(y1>p[:,1]);c^=s&(p[:,0]<(x1-x0)*(p[:,1]-y0)/(y1-y0+1e-15)+x0)
    return c
COL={'xy':(1,0,2),'yz':(1,2,0),'xz':(0,2,1)}  # colonne di (a, b, quota) nello spazio (x, y, z)
def quota(P,T,p): return ((cardinali(P['KU'],p[:,0])@T)*cardinali(P['KV'],p[:,1])).sum(1)
def spazio(P,T,p):
    C=np.zeros((len(p),3));a,b,c=COL[P['p']];C[:,a]=p[:,0];C[:,b]=p[:,1];C[:,c]=quota(P,T,p);return C
def bordi(LINEE,PELLE,Q):  # (pezzo, linea) -> punti nello spazio; Q = tabelle in metri, anche solo alcune
    B,S={},[]
    for n,(piano,capo,altri,salto,pt) in LINEE.items():
        if capo not in Q: continue
        p=linea(pt);A=spazio(PELLE[capo],Q[capo],p);B[capo,n]=A
        for o in altri:
            B[o,n]=A
            if salto and o in Q:
                C=spazio(PELLE[o],Q[o],A[:,COL[PELLE[o]['p']][:2]]);k=COL[PELLE[o]['p']][2];u=np.clip((.007-np.abs(A-C)[:,k])/.004,0,1)[:,None]
                B[o,n]=C+(A-C)*u
                if (u<1).any(): S.append((capo,A,B[o,n]))
    return B,S
def contorno(n,PELLE,B):
    P=PELLE[n];c=COL[P['p']][:2];L={k[1]:v[:,c] for k,v in B.items() if k[0]==n};g,nomi=giro(P['giro'],L)
    return g,nomi,[g]+[giro(f,L)[0] for f in P.get('fori',[])],L
