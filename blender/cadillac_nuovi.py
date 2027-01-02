# Cadillac V-Series.R: i pezzi cambiati nel 2026 (ala, paratie, pinna, coda, prese sopra le ruote posteriori), misurati dalle foto. Solo numpy.
# Metri, muso verso -Y; x > 0: paratie, coda e prese si specchiano.
import numpy as np
def liscia(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def orecchie(P):  # triangoli di un poligono semplice
    P=np.asarray(P,float);n=len(P);A=sum(P[i,0]*P[(i+1)%n,1]-P[(i+1)%n,0]*P[i,1] for i in range(n));I=list(range(n)) if A>0 else list(range(n))[::-1];T=[]
    cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    while len(I)>3:
        for k in range(len(I)):
            a,b,c=I[k-1],I[k],I[(k+1)%len(I)]
            if cr(P[a],P[b],P[c])<=1e-12: continue
            if any(cr(P[a],P[b],P[q])>-1e-12 and cr(P[b],P[c],P[q])>-1e-12 and cr(P[c],P[a],P[q])>-1e-12 for q in I if q not in(a,b,c)): continue
            T.append((a,b,c));I.pop(k);break
        else: break
    T.append(tuple(I));return T
def arrotonda(P,r,n=6):  # angoli tondi: r per ogni vertice
    P=np.asarray(P,float);O=[]
    for i,p in enumerate(P):
        q=r[i]
        if not q: O.append(p);continue
        a,b=P[i-1]-p,P[(i+1)%len(P)]-p;la,lb=np.linalg.norm(a),np.linalg.norm(b);a/=la;b/=lb;h=np.arccos(np.clip(a@b,-1,1))/2;t=min(q/np.tan(h),.45*la,.45*lb);R=t*np.tan(h);c=p+(a+b)/np.linalg.norm(a+b)*(R/np.sin(h));u,v=p+a*t-c,p+b*t-c;w=np.arccos(np.clip(u@v/R/R,-1,1))
        for s in np.linspace(0,1,n+1): O.append(c+(np.sin((1-s)*w)*u+np.sin(s*w)*v)/max(np.sin(w),1e-9))
    return np.array(O)
def dentro_di(P,d):  # contorno spostato verso l'interno
    P=np.asarray(P,float);n=len(P);A=sum(P[i,0]*P[(i+1)%n,1]-P[(i+1)%n,0]*P[i,1] for i in range(n));s=1 if A>0 else -1;e=np.roll(P,-1,0)-P;e/=np.maximum(np.linalg.norm(e,axis=1),1e-9)[:,None];N=np.c_[-e[:,1],e[:,0]]*s;m=N+np.roll(N,1,0);m/=np.maximum((m*N).sum(1),.3)[:,None];return P+m*d
def lastra(P,xa,xb,b=.003):  # piastra nel piano y-z fra xa e xb (numeri o funzioni di (y,z)), bordi smussati
    P=np.asarray(P,float);n=len(P);Q=dentro_di(P,b);f=lambda x,R:np.array([x(*q) if callable(x) else x for q in R]);s=1
    R=[np.c_[f(xa,Q),Q],np.c_[f(xa,P)+b,P],np.c_[f(xb,P)-b,P],np.c_[f(xb,Q),Q]];V=np.vstack(R);F=[]
    for k in range(3):
        for i in range(n): j=(i+1)%n;a,c,d,e=k*n+i,k*n+j,k*n+n+j,k*n+n+i;F+=[(a,c,d),(a,d,e)]
    T=orecchie(Q);F+=[t[::-1] for t in T]+[tuple(q+3*n for q in t) for t in T];return orienta(V,np.array(F))
def orienta(V,F):  # solido chiuso: facce verso fuori
    q=V[F];v=np.einsum('ij,ij->i',q[:,0],np.cross(q[:,1],q[:,2])).sum();return V,(F if v>0 else F[:,::-1])
def profilo(c,sp,curva,n=14):  # profilo d'ala: corda c, spessore sp, curvatura (ventre in giu'); coordinate (avanti->dietro, alto)
    t=(1-np.cos(np.linspace(0,np.pi,n)))/2;h=sp*5*(.2969*np.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.0936*t**4)+.0008*t;m=-curva*4*t*(1-t);return np.vstack([np.c_[t*c,m+h*c][::-1],np.c_[t*c,m-h*c][1:]])
def ala():
    X=np.r_[np.linspace(0,.26,4)[:-1],np.linspace(.26,.72,16),[.8,.893]];X=np.r_[-X[:0:-1],X];O=[]
    for quale in(0,1):
        S=[]
        for x in X:
            k=liscia(.33,.66,abs(x));dav=2.245-.037*liscia(.30,.60,abs(x));die=2.462+.046*k;c=die-dav;sotto=.846-.006*k;su=.893+.037*k
            if quale==0: p=profilo(.40*c,.115,.006);a=np.radians(3);o=(dav,sotto+.001)
            else:
                o=(dav+.315*c,sotto+.0095);l=np.hypot(die-o[0],su-o[1]);a=np.arctan2(su-o[1],die-o[0]);p=profilo(l,.085,.008+.004*k)
            S.append(np.c_[np.full(len(p),x),o[0]+p[:,0]*np.cos(a)-p[:,1]*np.sin(a),o[1]+p[:,0]*np.sin(a)+p[:,1]*np.cos(a)])
        n=len(S[0]);V=np.vstack(S);F=[]
        for i in range(len(S)-1):
            for j in range(n): q=(j+1)%n;a,b,c,d=i*n+j,i*n+q,i*n+n+q,i*n+n+j;F+=[(a,b,c),(a,c,d)]
        O.append(orienta_g(V,np.array(F)))
    return O
def orienta_g(V,F):
    q=V[F];c=V.mean(0);N=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);return V,(F if (N*(q.mean(1)-c)*[0,1,1]).sum()>0 else F[:,::-1])
SOPRA=arrotonda([(2.295,1.160),(2.530,1.160),(2.535,.787),(2.432,.755),(2.335,.735),(2.188,.720)],[.012,.012,.012,.02,0,0])
SOTTO=arrotonda([(2.335,.765),(2.432,.765),(2.432,.400),(2.402,.320),(2.335,.335)],[0,0,.02,.02,.006])
def paratia(): f=lambda y,z:.9045-.055*max(.765-z,0);return [lastra(SOPRA,.892,.905),lastra(SOTTO,lambda y,z:f(y,z)-.011,f)]
PINNA=arrotonda([(2.038,1.1535),(2.532,1.157),(2.537,.962),(2.392,.905),(2.382,.868),(2.302,.868),(2.298,.945),(2.236,.945),(2.222,.868),(2.172,.868),(2.128,.724),(2.225,.492),(1.836,.466)],[0,.012,.012,.006,0,0,.03,.03,0,.02,.012,0,0])
def pinna(): return lastra(PINNA,-.0095,.0095)
def piano(P,sp=.004):  # piastra con quattro angoli 3D, spessa in z
    P=np.asarray(P,float);V=np.vstack([P,P-[0,0,sp]]);return orienta(V,np.array([(0,1,2),(0,2,3),(4,6,5),(4,7,6)]+[t for i in range(4) for j in[(i+1)%4] for t in((i,i+4,j+4),(i,j+4,j))]))
def mensola(xa,xb,ya,yb,z,giu=.03,sp=.004,n=8):  # ripiano che davanti scende
    t=np.linspace(0,1,n);y=ya+(yb-ya)*t;zz=z-giu*(1-t)**2;V=[];F=[]
    for x in(xa,xb):
        for s in(0,sp): V+=[(x,a,b-s) for a,b in zip(y,zz)]
    V=np.array(V);I=lambda x,s,i:x*2*n+s*n+i
    for i in range(n-1):
        for s in(0,1): F+=[(I(0,s,i),I(1,s,i),I(1,s,i+1)),(I(0,s,i),I(1,s,i+1),I(0,s,i+1))] if s==0 else [(I(0,s,i),I(1,s,i+1),I(1,s,i)),(I(0,s,i),I(0,s,i+1),I(1,s,i+1))]
        for x in(0,1): F+=[(I(x,0,i),I(x,0,i+1),I(x,1,i+1)),(I(x,0,i),I(x,1,i+1),I(x,1,i))] if x==0 else [(I(x,0,i),I(x,1,i+1),I(x,0,i+1)),(I(x,0,i),I(x,1,i),I(x,1,i+1))]
    for i in(0,n-1): a=[(I(0,0,i),I(0,1,i),I(1,1,i)),(I(0,0,i),I(1,1,i),I(1,0,i))];F+=a if i==0 else [q[::-1] for q in a]
    return orienta(V,np.array(F))
def coda():
    O=[lastra([(2.12,.325),(2.408,.325),(2.408,.497),(2.35,.497),(2.30,.486),(2.25,.475),(2.20,.465),(2.12,.450)],.596,.600,.0012)]  # fiancata del vano
    O+=[mensola(.598,.938,2.14,2.406,.5015,.036),mensola(.598,.936,2.14,2.406,.401),mensola(.868,.934,2.15,2.392,.622)]
    V,F=lastra([(.600,.505),(.872,.505),(.872,.619),(.672,.619),(.648,.600),(.636,.545),(.622,.520),(.600,.514)],0,.004,.0008);O.append(orienta(np.c_[V[:,1],V[:,0]+2.356,V[:,2]],F))
    return O
def fondo(): return lastra([(2.285,.318),(2.29,.318),(2.29,.484),(2.285,.484)],0,.598,.0008)
# presa sopra la ruota posteriore: contorno in pianta (x, y); davanti al gradino della carrozzeria, dietro all'apertura della guida
PRESA=np.array([(.7060,.8150),(.8800,.8700),(.8985,.95),(.9000,1.30),(.8980,1.52),(.8880,1.66),(.8710,1.79),(.800,1.79),(.6395,1.68),(.6450,1.55),(.6560,1.40),(.6720,1.25),(.6900,1.05)])
def parete(P,giu,sp=.003):  # parete che scende dal bordo: P punti del bordo (x,y,z); giu = quanto scende (numero o lista)
    P=np.asarray(P,float);n=len(P);t=np.gradient(P[:,:2],axis=0);t/=np.linalg.norm(t,axis=1)[:,None];N=np.c_[t[:,1],-t[:,0],0*t[:,0]]*sp;B=P-np.c_[np.zeros((n,2)),np.broadcast_to(giu,n)];V=np.vstack([P,P+N,B,B+N]);F=[]
    for i in range(n-1):
        for a,b in((0,1),(3,2)): F+=[(a*n+i,b*n+i,b*n+i+1),(a*n+i,b*n+i+1,a*n+i+1)]
        for a,b in((2,0),(1,3)): F+=[(a*n+i,b*n+i,b*n+i+1),(a*n+i,b*n+i+1,a*n+i+1)]
    for i in(0,n-1): q=[(i,n+i,3*n+i),(i,3*n+i,2*n+i)];F+=q if i else [x[::-1] for x in q]
    return orienta(V,np.array(F))
def lamelle(): return [piano([(.897,1.69,.752),(.700,1.275,.738),(.702,1.215,.700),(.894,1.30,.708)]),piano([(.897,1.235,.744),(.703,1.085,.728),(.705,.985,.688),(.894,1.055,.700)])]
def imbocco():
    den=[(.7065,.813,.709),(.698,.9325,.7216),(.690,1.05,.7373),(.681,1.15,.7452),(.672,1.25,.7533),(.656,1.40,.763),(.645,1.55,.770),(.6415,1.61,.772),(.6395,1.68,.7735),(.638,1.72,.773),(.648,1.765,.772),(.668,1.795,.770)];fuo=[(.880,.872,.739),(.8975,.95,.763),(.899,1.125,.775),(.899,1.30,.778),(.8988,1.35,.7795),(.8985,1.40,.781),(.898,1.46,.783),(.897,1.52,.785),(.887,1.66,.788),(.871,1.79,.771)]
    gomma=lambda y:.376+np.sqrt(max(.358**2-(y-1.666)**2,0))  # sopra la gomma, con un po' d'aria
    g=lambda P:[max(.03,z-max(.74-.62*(y-.80),.50,gomma(y) if y>1.3 else 0)) for _,y,z in P]
    r=np.linspace(0,1,7);x0=np.array([(.7065,.8155,.708),(.75,.829,.700),(.80,.845,.694),(.85,.861,.716),(.8795,.871,.739)]);V=[];n=len(x0)
    for t in r: y=x0[:,1]+(1.285-x0[:,1])*t;V.append(np.c_[x0[:,0]+(np.linspace(.66,.897,n)-x0[:,0])*t,y,x0[:,2]+(.50-x0[:,2])*(t**.85)])
    V=np.vstack(V);V=np.vstack([V,V-[0,0,.003]]);m=len(r)*n;F=[]
    for i in range(len(r)-1):
        for j in range(n-1): a,b,c,d=i*n+j,i*n+j+1,i*n+n+j+1,i*n+n+j;F+=[(a,b,c),(a,c,d),(a+m,c+m,b+m),(a+m,d+m,c+m)]
    return [parete(den,g(den)),parete(fuo,g(fuo)),orienta(V,np.array(F))]
# pannello laterale del 2026: il contorno (x, y, z) del foro nella pelle, il bordo che rientra e il piano della rete
RETE=np.array([(0.9387,0.8351,0.2552),(0.9382,0.8367,0.2491),(0.9384,0.8411,0.2447),(0.9392,0.8472,0.2431),(0.9821,1.1362,0.2453),(0.9828,1.1416,0.2484),(0.9832,1.1447,0.2537),(0.9916,1.1469,0.4616),(0.9917,1.1453,0.4677),(0.9916,1.1407,0.4722),(0.9913,1.1346,0.4737),(0.9654,0.8456,0.4658),(0.9645,0.8403,0.4627),(0.9634,0.8373,0.4574)])
def rete(dentro=.009):
    n=len(RETE);c=RETE.mean(0);A=RETE-(RETE-c)*[0,.004,.006];B=A-[dentro,0,0];V=np.vstack([RETE,B,B.mean(0)[None]]);F=[]
    for i in range(n): j=(i+1)%n;F+=[(i,j,n+j),(i,n+j,n+i),(n+i,n+j,2*n)]
    F=np.array(F);q=V[F[2::3]];return V,(F if np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,0].sum()>0 else F[:,::-1])
