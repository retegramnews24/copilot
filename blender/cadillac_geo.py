# curve e superfici della Cadillac: solo numpy, comune a chi misura e a chi costruisce
import numpy as np
def cardinali(K,x):  # spline naturale per i nodi K
    K=np.asarray(K,float);n=len(K);h=np.diff(K);A=np.eye(n);R=np.zeros((n,n))
    for i in range(1,n-1):
        A[i,i-1:i+2]=h[i-1],2*(h[i-1]+h[i]),h[i];R[i,i-1:i+2]=6/h[i-1],-6/h[i-1]-6/h[i],6/h[i]
    M=np.linalg.solve(A,R);x=np.clip(np.asarray(x,float),K[0],K[-1]);j=np.clip(np.searchsorted(K,x)-1,0,n-2);a=(K[j+1]-x)/h[j];b=1-a;r=np.arange(len(x))
    B=np.zeros((len(x),n));B[r,j]+=a;B[r,j+1]+=b;c=h[j]**2/6
    return B+((a**3-a)*c)[:,None]*M[j]+((b**3-b)*c)[:,None]*M[j+1]
def fitta(p,per=40):  # curva morbida per i punti, campionata fitta
    p=np.asarray(p,float)
    if len(p)==2: return p[0]+(p[1]-p[0])*np.linspace(0,1,per)[:,None]
    t=np.r_[0,np.cumsum(np.maximum(np.linalg.norm(np.diff(p,axis=0),axis=1),1e-7)**.5)];return cardinali(t,np.linspace(0,t[-1],max(200,per*len(p))))@p
def passi(f,passo):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(f,axis=0),axis=1))];n=max(1,round(s[-1]/passo));w=np.linspace(0,s[-1],n+1);return np.stack([np.interp(w,s,f[:,k]) for k in range(f.shape[1])],1)
def linea(P,angoli,passo=.012):  # P nodi 3D; angoli = posti degli spigoli vivi; passa per i nodi
    P=np.asarray(P,float);c=sorted({0,len(P)-1,*angoli});o=[passi(fitta(P[a:b+1]),passo) for a,b in zip(c[:-1],c[1:])]
    for q,a,b in zip(o,c[:-1],c[1:]): q[0],q[-1]=P[a],P[b]
    return np.vstack([q[:-1] for q in o]+[o[-1][-1:]])
def terna(N):  # assi della carta che guarda verso N
    N=np.asarray(N,float);N=N/np.linalg.norm(N);a=np.array([0,1.,0]) if abs(N[1])<.9 else np.array([1.,0,0]);u=a-N*(a@N);u/=np.linalg.norm(u);return np.stack([u,np.cross(N,u),N])
def base(t): return np.stack([(1-t)**3,3*t**3-6*t**2+4,-3*t**3+3*t**2+3*t+1,t**3],-1)/6
def dbase(t): return np.stack([-(1-t)**2,3*t**2-4*t,-3*t**2+2*t+1,t**2],-1)/2
def alta(S,p,derivate=False):  # quota della superficie nei punti p (u, v)
    c,o,h=S['c'],S['o'],S['h'];a=np.clip((p[:,0]-o[0])/h,0,c.shape[0]-3.0001);b=np.clip((p[:,1]-o[1])/h,0,c.shape[1]-3.0001);i,j=a.astype(int),b.astype(int);A,B=base(a-i),base(b-j)
    G=c[i[:,None,None]+np.arange(4)[None,:,None],j[:,None,None]+np.arange(4)[None,None,:]];z=np.einsum('nk,nkl,nl->n',A,G,B)
    if not derivate: return z
    return z,np.einsum('nk,nkl,nl->n',dbase(a-i),G,B)/h,np.einsum('nk,nkl,nl->n',A,G,dbase(b-j))/h
def dentro(p,segmenti):  # pari o dispari, segmenti (n,2,2)
    c=np.zeros(len(p),bool);a,b=segmenti[:,0],segmenti[:,1]
    for k in range(0,len(p),4000):
        q=p[k:k+4000];s=(a[None,:,1]>q[:,None,1])!=(b[None,:,1]>q[:,None,1]);d=b[:,1]-a[:,1];d=np.where(d==0,1e-15,d);x=(b[:,0]-a[:,0])*(q[:,None,1]-a[:,1])/d+a[:,0];c[k:k+4000]=((s&(q[:,None,0]<x)).sum(1)%2)==1
    return c
