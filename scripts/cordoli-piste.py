# Binotto GT: i cordoli veri letti sulle foto aeree ufficiali (docs/binotto-gt.md, «Cordoli»). Scrive
# public/binotto-gt/cordoli-misure.js: di ogni cordolo lato, inizio, fine e larghezza. Le foto, tutte libere:
#   nurburgring e le due lunghe  DOP20, 20 cm        ©GeoBasis-DE / LVermGeoRP, dl-de/by-2-0
# Serve Python 3 con numpy, scipy, pyproj, rasterio, e node. Uso, dalla cartella del repo:
#   python scripts/cordoli-piste.py <cartella> <pista>...   (le foto restano nella cartella; quelle del Nürburgring le
#                                                             scarica scripts/nordschleife.py, cartella dop)
#   poi: npm run stamp
# Come: la foto si raddrizza lungo la pista del gioco, si ritrovano i due bordi veri della strada (la riga bianca), e lì
# accanto si cercano i blocchi rossi alternati a quelli chiari. Dove un albero o la sua ombra copre il bordo la misura non
# c'è: `buio` dice i tratti, e lì cordoli.js usa le regole.
import glob,json,os,re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
from scipy.ndimage import uniform_filter1d as u1, label, map_coordinates as mc, median_filter as mf, gaussian_filter1d as g1

RADICE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USCITA=os.path.join(RADICE,'public/binotto-gt/cordoli-misure.js')
IDS={'spa':'be-1925','suzuka':'jp-1962','barcellona':'es-1991','hockenheim':'de-1932','nurburgring':'de-1927','redbullring':'at-1969'}
LUNGHE=('nurburgring-intero','nordschleife')
EPSG={'nurburgring':25832,'nurburgring-intero':25832,'nordschleife':25832}
PER=4 # misure per punto della pista: una ogni mezzo metro
LATO=np.arange(-24,24.01,.1)


def nodo(codice,*a):
    return json.loads(subprocess.run(['node','--input-type=module','-e',codice,*a],capture_output=True,text=True,check=True).stdout)
def pista(id):
    return nodo("""
import { pathToFileURL } from 'node:url';
const { pistaDa } = await import(pathToFileURL(process.argv[1]).href);
const p = pistaDa(process.argv[2]);
process.stdout.write(JSON.stringify({ passo: p.passo, L: p.lunghezza, mappa: p.mappa && { x0: p.mappa.x0, z0: p.mappa.z0, ang: p.mappa.ang },
  P: p.punti.map(q => [q.x, q.z, q.sx, q.sz, q.mezza]) }));""",os.path.join(RADICE,'public/binotto-gt/circuiti.js'),id)


# dai metri del gioco alle coordinate della foto: per le lunghe si sa, per le altre la rotazione che fa combaciare la linea
# della mappa con quella del gioco (come luoghi-piste.py)
def ric(a,n):
    a=np.vstack([a,a[:1]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))];t=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(t,d,a[:,0]),np.interp(t,d,a[:,1])]
def posto(id,D):
    P=np.array(D['P'])[:,:2]
    if D.get('mappa'):
        m=D['mappa'];w=np.exp(1j*m['ang']);return lambda q:(lambda z:(354000+z.real,5578000-z.imag))(q*w+m['x0']+1j*m['z0'])
    if not os.path.exists('circuits.geojson'):
        with urlopen('https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson') as r: open('circuits.geojson','wb').write(r.read())
    from pyproj import Transformer
    c=np.array(next(f for f in json.load(open('circuits.geojson'))['features'] if f['properties']['id']==IDS[id])['geometry']['coordinates'])[:,:2]
    if np.allclose(c[0],c[-1]): c=c[:-1]
    e,n_=Transformer.from_crs(4326,EPSG[id],always_xy=True).transform(*c.T)
    n=600;A0=ric(np.c_[e,-n_],n)@[1,1j];b=ric(P,n)@[1,1j];meglio=None
    for v in(1,-1):
        for giro in range(n):
            a=np.roll(A0[::v],giro);am=a-a.mean();bm=b-b.mean();w=(bm.conj()@am)/(bm.conj()@bm);s=np.abs(bm*w-am).mean()
            if meglio is None or s<meglio[0]: meglio=(s,w,a.mean()-w*b.mean())
    s,w,t=meglio;print(id,'linea del gioco sulla mappa: scarto medio',round(s,1),'m, scala',round(abs(w),4))
    return lambda q:(lambda z:(z.real,-z.imag))(q*w+t)


# ---- foto
def dop(X,Y):
    import rasterio
    S=np.zeros(X.shape+(3,),'u1')
    def uno(f,b):
        e,n=[int(v)*1000 for v in re.search(r'32_(\d+)_(\d+)_2',f).groups()];x,y=X[b],Y[b];m=(x>=e)&(x<e+2000)&(y>n)&(y<=n+2000)
        if not m.any(): return
        r,c=(x[m]-e)/.2,(n+2000-y[m])/.2;R=[(max(0,int(v.min())-2),min(10000,int(v.max())+3)) for v in(c,r)]
        with rasterio.open(f) as s: im=s.read([1,2,3],window=tuple(R))
        S[b][m]=np.stack([mc(im[k],[c-R[0][0]-.5,r-R[1][0]-.5],order=1,mode='nearest') for k in range(3)],-1)
    with ThreadPoolExecutor(4) as ex: list(ex.map(lambda a:uno(*a),[(f,slice(i,i+400)) for f in sorted(glob.glob('dop/*.jp2')) for i in range(0,len(X),400)]))
    return S
FOTO={k:dop for k in('nurburgring',)+LUNGHE}


# il mezzo e la mezza larghezza veri della strada nella foto (dal mezzo del gioco, a sinistra +): le due righe bianche con
# l'asfalto in mezzo, che lungo il giro si spostano piano (programmazione dinamica)
def bordi(S,mez):
    S=S[::2].astype('f4');n=len(S);L=u1(S.mean(-1),3,axis=0);L=u1(L,2,axis=1);z=len(LATO)//2
    som=S.sum(-1)+15;vivo=u1(np.abs(2*S[...,1]-S[...,0]-S[...,2])/som,5,axis=0)
    cs=np.cumsum(np.pad(L,((0,0),(1,0))),1);cv=np.cumsum(np.pad(vivo,((0,0),(1,0))),1)
    me=lambda C,a,b:(C[:,b]-C[:,a])/(b-a)
    k=np.arange(20,len(LATO)-21);riga=np.zeros((2,n,len(LATO)))
    for q,v in((0,1),(1,-1)): # riga chiara, asfalto grigio dentro
        dentro=(lambda C:me(C,k-14,k-3)) if v>0 else (lambda C:me(C,k+4,k+15))
        riga[q][:,k]=np.clip(np.log((me(cs,k-1,k+2)+10)/(dentro(cs)+10)),-.2,.7)*1.6-np.clip(dentro(cv),0,.15)*8
    C=np.arange(-8,8.01,.2);W=np.arange(4,8.61,.2);ia=np.round((C[:,None]+W)*10).astype(int)+z;ib=np.round((C[:,None]-W)*10).astype(int)+z
    D=np.zeros((len(C),len(W)));st=np.zeros((n,)+D.shape,'f4');m=np.interp(np.arange(n)*2/PER,np.arange(len(mez)),mez)
    def fetta(D,p):
        for i in range(1,len(D)): D[i]=np.minimum(D[i],D[i-1]+p)
        for i in range(len(D)-2,-1,-1): D[i]=np.minimum(D[i],D[i+1]+p)
        return D
    for i in range(n):
        D=fetta(fetta(D.copy(),.3).T,.5).T-riga[0][i][ia]-riga[1][i][ib]+.02*np.abs(C)[:,None]+.05*np.abs(W-m[i])[None];D-=D.min();st[i]=D
    a,b=np.unravel_index(D.argmin(),D.shape);c=np.zeros(n);w=np.zeros(n)
    for i in range(n-1,-1,-1):
        if i<n-1: a,b=np.unravel_index((st[i]+.3*np.abs(np.arange(len(C))-a)[:,None]+.5*np.abs(np.arange(len(W))-b)[None]).argmin(),D.shape)
        c[i],w[i]=C[a],W[b]
    f=lambda v:g1(np.repeat(mf(v,9,mode='wrap'),2),4,mode='wrap');return f(c),f(w)


# i cordoli: [lato, da, a, largo, distanza dal bordo, metri di un rosso più un bianco]
def leggi(S,mez,sposta,ds,LAT0=-24.,dl=.1,dentro=-1.8,fuori=2.6):
    N=len(S);nl=S.shape[1];OFF=np.arange(dentro,fuori,.1);esce=[]
    for lato in(1,-1):
        l=(mez[:,None]+OFF)*lato+sposta[:,None];j=(l-LAT0)/dl;j0=np.clip(j.astype(int),0,nl-2);f=(j-j0)[...,None];r=np.arange(N)[:,None]
        Q=S[r,j0]*(1-f)+S[r,j0+1]*f;Q[np.abs(l)>-LAT0-.1]=0
        R,G,B=Q[...,0],Q[...,1],Q[...,2]
        forza=np.clip((R-np.maximum(G,B))/np.maximum(R,1)/.12,0,2)*(R>40)*((G-B)<.10*R)
        tinta=u1(forza,3,axis=1);dove=tinta.argmax(1);ros=tinta.max(1)>.75
        # il rosso deve essere stretto come un cordolo: niente macchie larghe (terra, tetti, gomme)
        ros&=(forza>.5).sum(1)*.1<2.4
        # quelli sbiaditi, o con l'erba finta accanto: il rosso è debole ma va e viene a passo regolare (3,5-7 m)
        ro=u1(R-np.maximum(G,B),3,axis=1);lento=u1(ro,int(14/ds),axis=0,mode='wrap');o=ro-lento;t_=np.arange(N)[:,None]*ds;forte=np.zeros(ro.shape,'f4')
        var=u1(o*o,int(18/ds),axis=0,mode='wrap')+1e-3
        for per in np.arange(3.5,7.1,.35):
            fase=np.exp(-2j*np.pi*t_/per);z=o*fase;amp=2*np.abs(u1(z.real,int(18/ds),axis=0,mode='wrap')+1j*u1(z.imag,int(18/ds),axis=0,mode='wrap'));forte=np.maximum(forte,np.where((amp**2/2/var>.33)&(amp>4.5),amp,0))
        fd=forte.argmax(1);fa=forte.max(1);ar=np.arange(N);deb=(fa>0)&(o[ar,fd]>.25*fa)&~ros;dove=np.where(deb,fd,dove);ros|=deb
        # il posto di traverso non salta: vale quello dei vicini
        q=np.where(ros,dove,np.nan)
        med=np.array([np.nanmedian(q[max(0,i-12):i+13]) if ros[max(0,i-12):i+13].any() else np.nan for i in range(N)])
        ros&=np.abs(dove-med)<=6
        chiaro=np.zeros(N,bool);ok=~np.isnan(med);k=np.where(ok,med,0).astype(int)
        L=Q.mean(-1);asf=np.median(L[:,:6],1)
        L3=u1(L,3,axis=1)
        chiaro[ok]=(L3[np.arange(N),k]>1.12*asf)[ok]&~ros[ok]
        w=int(round(10/ds));fr=u1(ros.astype('f4'),w,mode='wrap');fc=u1(chiaro.astype('f4'),w,mode='wrap')
        si=(fr>.2)&(fc>.12)
        # quante volte si alternano rosso e chiaro in 14 m: un cordolo almeno 2
        su=np.r_[0,(np.diff(ros.astype(int))==1)].astype('f4');alt=u1(su,int(round(14/ds)),mode='wrap')*round(14/ds)
        si&=alt>=1.5
        lab,n=label(si|(u1(si.astype('f4'),int(8/ds),mode='wrap')>.45))
        for h in range(1,n+1):
            i=np.flatnonzero(lab==h);a=max(0,i[0]-int(5/ds));b=min(N,i[-1]+1+int(5/ds))
            v=np.flatnonzero(ros[a:b]);
            if len(v)<3: continue
            # i blocchi: niente rossi isolati oltre 9 m
            g=np.split(v,np.flatnonzero(np.diff(v)*ds>9)+1);g=max(g,key=len);A,Z=a+g[0],a+g[-1]+1
            if (Z-A)*ds<6: continue
            t=np.arange(A,Z)[ros[A:Z]]
            if len(t)<3: continue
            # in testa e in coda ci può essere un blocco bianco
            while A>0 and chiaro[A-1] and t[0]-A<4/ds: A-=1
            while Z<N and chiaro[Z] and Z-t[-1]<4/ds: Z+=1
            netti=t[~deb[t]];larg=(forza[netti]>.4).sum(1)*.1 if len(netti)>4 else np.array([0.]);
            if not len(netti)>4 and (Z-A)*ds<18: continue # debole e corto: è un'ombra
            s=np.flatnonzero(np.diff(ros[A:Z].astype(int))==1)
            esce.append([lato,round(float(A*ds),1),round(float(Z*ds),1),round(float(np.percentile(larg,60)),2),round(float(OFF[dove[t]].mean()),2),round(float(np.median(np.diff(s))*ds),1) if len(s)>2 else 0])
        # due pezzi vicini, in mezzo un'ombra o l'erba finta: se lì il rosso c'è ancora, anche debole, è un cordolo solo
        mio=sorted([q for q in esce if q[0]==lato],key=lambda q:q[1]);esce=[q for q in esce if q[0]!=lato];u=[]
        for q in mio:
            if u and q[1]-u[-1][2]<1: u[-1][2]=max(u[-1][2],q[2]);continue
            if u and q[1]-u[-1][2]<130 and abs(q[4]-u[-1][4])<.7:
                a,b=int(u[-1][2]/ds),int(q[1]/ds);c=int(round((np.mean([q[4],u[-1][4]])-dentro)/.1));z=(R-np.maximum(G,B))[a:b,max(0,c-4):c+5].max(1)
                onda=z-u1(z,int(round(5/ds))) if b-a>10 else z*0+9
                giri=(np.diff((onda>0).astype(int))==1).sum()
                if (b-a)*ds<9 or (giri>=(b-a)*ds/7 and np.std(onda)>3.5): u[-1]=[lato,u[-1][1],q[2],max(q[3],u[-1][3]),round((q[4]+u[-1][4])/2,2),max(q[5],u[-1][5])];continue
            u.append(q)
        esce+=[q for q in u if q[4]<1.5 and (q[2]-q[1]>=10)]
    return sorted(esce,key=lambda q:q[1])

# tratti in cui il bordo è coperto da alberi o ombre fitte: [lato, da, a]
def buio(S,mez,c,ds):
    esce=[];N=len(S)
    for lato in(1,-1):
        j=np.clip(np.round((lato*(mez[:,None]+np.arange(-.4,1.3,.2))+c[:,None]+24)*10).astype(int),0,S.shape[1]-1)
        s=u1((S[np.arange(N)[:,None],j].max(-1).mean(1)<62).astype('f4'),int(6/ds),mode='wrap')>.5;lab,n=label(s)
        for h in range(1,n+1):
            i=np.flatnonzero(lab==h)
            if len(i)*ds>8: esce.append([lato,int(i[0]*ds),int(i[-1]*ds)+1])
    return sorted(esce,key=lambda q:q[1])


# interno, uscita o entrata: guarda come piega la strada (il segno della curva lì e nei 60 m prima e dopo)
def dove(P,passo,q):
    n=len(P);t=np.unwrap(np.arctan2(P[:,2],P[:,3]));k=lambda a,b:(lambda i:(lambda d:np.arctan2(np.sin(d),np.cos(d)))(t[i[-1]%n]-t[i[0]%n]))(np.arange(int(a/passo),int(b/passo)+2))
    if k(q[1],q[2])*q[0]>.03: return 0
    return 1 if abs(k(q[1]-40,q[1]+5))>=abs(k(q[2]-5,q[2]+40)) else 2


def misura(id):
    D=pista(id);P=np.array(D['P']);n=len(P);N=n*PER;ds=D['passo']/PER;porta=posto(id,D)
    t=np.arange(N)/PER;I=lambda j:np.interp(t,np.arange(n+1),np.r_[P[:,j],P[0,j]])
    X,Y=porta(I(0)[:,None]+I(2)[:,None]*LATO+1j*(I(1)[:,None]+I(3)[:,None]*LATO));S=FOTO[id](X,Y)
    mez=I(4)
    if D.get('mappa'): c,w=np.zeros(N),mez
    else: c,w=bordi(S,P[:,4]);print(id,'strada nella foto: spostata di',np.percentile(np.abs(c),[50,95]).round(1),'m, larga',np.percentile(2*w,[5,50,95]).round(1))
    C=leggi(S.astype('f4'),w,c,ds);b=buio(S,w,c,ds);v=[q for q in C if q[5]]
    tipica=float(np.median([q[3] for q in C if q[3]>.6])) # dove il rosso è troppo debole per misurarne la larghezza
    for q in C: q[3]=round(q[3] if q[3]>.6 else tipica,2)
    print(id,len(C),'cordoli,',round(sum(q[2]-q[1] for q in C)),'m; lunghi',np.percentile([q[2]-q[1] for q in C],[5,50,95]).round(),'larghi',np.percentile([q[3] for q in C],[5,50,95]).round(2),'rosso più bianco',np.median([q[5] for q in v]),'m; al buio',sum(q[2]-q[1] for q in b),'m')
    if os.environ.get('VEDI'): # la foto raddrizzata con sopra le misure, per controllare a occhio
        im=S.copy()
        for q in C:
            for k in range(int(q[1]/ds),int(q[2]/ds)):
                for d in(-2,3):
                    j=int((q[0]*(w[k]+d)+c[k]+24)*10);im[k,j:j+3]=(0,60,255)
        np.save('vista-'+id+'.npy',im)
    return {'cordoli':[[q[0],q[1],q[2],q[3],dove(P,D['passo'],q)] for q in C],'buio':b,'colore':round(float(np.median([q[5] for q in v]))/2,2),'certa':bool(D.get('mappa'))}


if __name__=='__main__':
    cartella,*quali=sys.argv[1:] or ['']
    if not cartella or any(q not in FOTO for q in quali): sys.exit('uso: python scripts/cordoli-piste.py <cartella> <pista>...  piste: '+' '.join(FOTO))
    os.chdir(cartella)
    tutte=nodo("import { pathToFileURL } from 'node:url';process.stdout.write(JSON.stringify((await import(pathToFileURL(process.argv[1]).href)).MISURE));",USCITA)
    for id in quali or FOTO: tutte[id]=misura(id)
    riga=lambda v:json.dumps(v,separators=(',',':'))
    with open(USCITA,'w',newline='\n',encoding='utf8') as f:
        f.write("""// Binotto GT, i cordoli misurati sulle foto aeree (docs/binotto-gt.md, «Cordoli»): file scritto da
// scripts/cordoli-piste.py, non si modifica a mano. cordoli: [lato (1 sinistra), da, a (metri dal traguardo), larghezza in
// metri, 0 interno 1 uscita 2 entrata]; buio: [lato, da, a], tratti coperti da alberi; colore: metri di un blocco rosso;
// certa: la linea del gioco è quella della foto, quindi dove non si vede un cordolo non c'è.
// Foto: ©GeoBasis-DE / LVermGeoRP, dl-de/by-2-0 (www.lvermgeo.rlp.de), dati elaborati.
/* prettier-ignore */
export const MISURE = {
"""+''.join(f"  '{k}': {{ cordoli: {riga(v['cordoli'])}, buio: {riga(v['buio'])}, colore: {v['colore']}, certa: {str(v['certa']).lower()} }},\n" for k,v in tutte.items())+'};\n')
