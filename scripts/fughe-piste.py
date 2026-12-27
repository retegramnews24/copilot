# Binotto GT: vie di fuga vere attorno alle piste (docs/binotto-gt.md, «Erba, ghiaia e vie di fuga»). Scrive
# public/binotto-gt/fughe.js: dove ai lati c'è asfalto e dove ghiaia; tutto il resto è erba.
# Asfalto ed erba: foto dei satelliti Sentinel-2 di tutto il 2026 (Copernicus, 10 m a punto): l'erba in qualche mese è
# verde, l'asfalto mai. Ghiaia: le aree delle mappe (OpenStreetMap tramite Overture Maps, licenza ODbL).
# Serve Python 3 con numpy, shapely, pyarrow, rasterio e pyproj, e node; prima va fatto «scarica» di luoghi-piste.py
# nella stessa cartella. Uso, dalla cartella del repo:
#   python scripts/fughe-piste.py scarica <cartella>   (circa 1 minuto)
#   python scripts/fughe-piste.py scrivi <cartella>
#   (con un nome in fondo, per esempio lusail, solo quella pista: le altre righe restano)
#   poi, perché cambiano le barriere: python scripts/luoghi-piste.py scrivi <cartella> e npm run stamp
import json,os,re,sys,subprocess,urllib.request,warnings
warnings.filterwarnings('ignore')
import numpy as np,shapely as sh
from pyproj import Transformer
from concurrent.futures import ThreadPoolExecutor

ANNO=2026
SAT='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
ids={'spa':'be-1925','monza':'it-1922','imola':'it-1953','suzuka':'jp-1962','canada':'ca-1978','melbourne':'au-1953','barcellona':'es-1991','silverstone':'gb-1948','hockenheim':'de-1932','nurburgring':'de-1927','interlagos':'br-1940','redbullring':'at-1969','monaco':'mc-1929','lusail':'qa-2004'}
radice=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
azione,cartella=(sys.argv+['',''])[1:3]
if azione not in('scarica','scrivi') or not cartella: sys.exit('uso: python scripts/fughe-piste.py scarica|scrivi <cartella>')
os.chdir(cartella)
C={f['properties']['id']:f['geometry']['coordinates'] for f in json.load(open('circuits.geojson'))['features']}

# le foto con meno nuvole, sparse nei mesi, ritagliate attorno alla pista
def scene(k):
    lon,lat=np.mean(np.array(C[ids[k]])[:,:2],0);z=int((lon+180)//6)+1;b='CDEFGHJKLMNPQRSTUVWX'[int((lat+80)//8)]
    x,y=Transformer.from_crs(4326,(32600 if lat>0 else 32700)+z,always_xy=True).transform(lon,lat)
    q='ABCDEFGHJKLMNPQRSTUVWXYZ'[(z-1)%3*8+int(x//1e5)-1]+'ABCDEFGHJKLMNPQRSTUV'[(int(y//1e5)+(5 if z%2==0 else 0))%20]
    leggi=lambda u:urllib.request.urlopen(u,timeout=30).read().decode()
    def nuvole(p):
        # (a Lusail un'orbita su due lascia vuoto quel pezzo di foto: prima quelle piene)
        try: v=json.loads(leggi(SAT+p+p.split('/')[-2]+'.json'))['properties'];return v.get('eo:cloud_cover',100)+(200 if v.get('sentinel:data_coverage',100)<70 else 0),p
        except Exception: return 999,p
    mesi=[]
    for m in range(1,12):
        r=re.findall(r'<Prefix>(sentinel[^<]*L2A/)</Prefix>',leggi(f'{SAT}?list-type=2&prefix=sentinel-s2-l2a-cogs/{z}/{b}/{q}/{ANNO}/{m}/&delimiter=/&max-keys=60'))
        with ThreadPoolExecutor(8) as t: mesi.append([p for c,p in sorted(t.map(nuvole,r)) if c<25])
    return [p for i in range(4) for m in mesi for p in m[i:i+1]]
def scarica(k):
    import rasterio
    from rasterio.windows import from_bounds
    L=np.array(C[ids[k]])[:,:2];out=[];meta=None
    def leggi(p,b):
        with rasterio.open(SAT+p+b+'.tif') as d:
            x,y=Transformer.from_crs(4326,d.crs,always_xy=True).transform(L[:,0],L[:,1]);q=10
            x0=(min(x)-300)//q*q;x1=(max(x)+300)//q*q;y0=(min(y)-300)//q*q;y1=(max(y)+300)//q*q
            return d.read(1,window=from_bounds(x0,y0,x1,y1,d.transform),boundless=True,fill_value=0,out_shape=(int((y1-y0)/q),int((x1-x0)/q))).astype('f4'),(x0,y1,d.crs.to_epsg())
    for p in scene(k):
        try:
            s,meta=leggi(p,'SCL')
            if (s==0).mean()>.02 or np.isin(s,[1,3,8,9,10,11]).mean()>.04: continue
            out.append(np.stack([leggi(p,b)[0] for b in('B04','B03','B02','B08')]))
        except Exception: continue
        if len(out)>=14: break
    np.savez_compressed(f'anno-{k}.npz',a=np.array(out),m=np.array(meta));print(k,len(out),'foto')
if azione=='scarica':
    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
    with ThreadPoolExecutor(7) as t: list(t.map(scarica,sys.argv[3:] or [k for k in ids if k!='monaco']))
    sys.exit()

import pyarrow.parquet as pq
# le piste del gioco
P=json.loads(subprocess.run(['node','--input-type=module','-e',"""
import { pathToFileURL } from 'node:url';
const { PISTE, pistaDa } = await import(pathToFileURL(process.argv[1]).href);
const o = {};
for (const { id } of PISTE.slice(1)) {
  const p = pistaDa(id);
  o[id] = { passo: p.passo, L: p.lunghezza, P: p.punti.map(q => [q.x, q.z, q.sx, q.sz, q.erbaSx, q.erbaDx, q.y]) };
}
process.stdout.write(JSON.stringify(o));
""",os.path.join(radice,'public/binotto-gt/circuiti.js')],capture_output=True,text=True,check=True).stdout)


# dalle coordinate geografiche ai metri della pista (come in luoghi-piste.py)
def ric(a,n):
    a=np.asarray(a,float);a=np.vstack([a,a[:1]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))];t=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(t,d,a[:,0]),np.interp(t,d,a[:,1])]
G={}
for k,v in ids.items():
    c=np.array(C[v])[:,:2];lat0=c[:,1].mean();lon0=c[:,0].mean();mx=111320*np.cos(np.radians(lat0));my=110950
    if np.allclose(c[0],c[-1]):c=c[:-1]
    g=np.c_[(c[:,0]-lon0)*mx,-(c[:,1]-lat0)*my]
    n=600;A0=ric(g,n);B=ric(np.array(P[k]['P'])[:,:2],n);b=B[:,0]+1j*B[:,1];best=None
    for r in(1,-1):
        for giro in range(n):
            A=np.roll(A0[::r],giro,0);a=A[:,0]+1j*A[:,1];am=a-a.mean();bm=b-b.mean();w=(am.conj()@bm)/(am.conj()@am);e=np.sqrt(np.mean(abs(am*w-bm)**2))
            if best is None or e<best[0]:best=(e,w,b.mean()-w*a.mean(),r,giro)
    e,w,t,r,giro=best;G[k]=dict(lon0=lon0,lat0=lat0,mx=mx,my=my,w=[w.real,w.imag],t=[t.real,t.imag]);print(k,'errore m',round(e,1),'scala',round(abs(w),4),'verso',r,'rot',round(np.degrees(np.angle(w))))


M=6;PASSI=4 # una misura ogni 4 punti della pista, 8 m
LAT=np.arange(1,44,2.) # metri dal bordo della strada
# curve con ghiaia che la mappa non ha, messe a mano da notizie e guide (Melbourne: curve 3, 6, 10, 11 e 12): da, a, lato
A_MANO={'melbourne':[(1074,1180,1),(1866,1950,1),(3448,3514,1),(4110,4188,1),(4370,4470,1)]}
# Lusail: strisce di ghiaia dietro il cordolo messe nel 2025 (uscita delle curve 6 e 16, esterno della 10) e letto della 14:
# da, a, lato, da quanti a quanti metri dal bordo. Le curve vengono dalle notizie, metri e larghezze sono a occhio
STRISCE={'lusail':[(1960,2060,-1,4,8),(2850,2990,-1,4,8),(3940,4060,1,4,14),(4760,4900,1,4,8)]}
# Lusail è nel deserto e le vie di fuga d'asfalto sono dipinte: non c'è verde da cercare, contano i colori della foto.
# Rende il fondo (0 sabbia, 1 asfalto) e la tinta: 3 rosso, 4 blu, 5 verde, 7 arancio, 8 viola scuro
def deserto(r,v,b,ir):
    l=(r+v+b)/3;t=np.zeros(r.shape,int)
    t[(b>1.12*r)&(b>v)]=4
    t[(v>1.35*r)&(v>1.2*b)]=5
    t[(r>1.35*v)&(b>.6*v)&(l>1050)]=3
    t[(r>1.45*v)&(b<.62*v)]=7
    t[(t==0)|(t==4)&(l<1100)]=np.where((l<1650)&(ir>1.9*l)&(b>v),8,t)[(t==0)|(t==4)&(l<1100)]
    q=np.ones(r.shape,int);q[(t==0)&(l>2500)&(r>1.12*b)]=0 # sabbia: chiara e gialla
    q[(t==0)&(ir>2.6*r)]=0 # le poche aiuole
    return q,t
def moda(a,k):
    b=np.stack([np.roll(a,j,0) for j in range(-k,k+1)]);return np.array([(b==v).sum(0) for v in range(4)]).argmax(0)
def fai(k):
    z=np.load(f'anno-{k}.npz');a=z['a'];x0,y1,e=[int(v) for v in z['m']];T=Transformer.from_crs(4326,e,always_xy=True)
    med=np.median(a,0);gv=np.percentile((a[:,3]-a[:,0])/(a[:,3]+a[:,0]+1),85,axis=0)
    utm=lambda g:sh.transform(sh.force_2d(g),lambda c:np.c_[T.transform(c[:,0],c[:,1])])
    g=G[k];w=complex(*g['w']);t=complex(*g['t'])
    gioco=lambda c:(lambda q:np.c_[q.real,q.imag])(((c[:,0]-g['lon0'])*g['mx']-1j*(c[:,1]-g['lat0'])*g['my'])*w+t)
    def indietro(x,y):
        q=(x+1j*y-t)/w;return T.transform(q.real/g['mx']+g['lon0'],-q.imag/g['my']+g['lat0'])
    R=sh.LineString(gioco(np.array(C[ids[k]])[:,:2])) # la linea vera, nelle coordinate del gioco
    pp=P[k]['P'][::PASSI];n=len(pp);A=np.array([p[:4] for p in pp])
    s=sh.line_locate_point(R,sh.points(A[:,:2]));c=sh.get_coordinates(sh.line_interpolate_point(R,s))
    d=sh.get_coordinates(sh.line_interpolate_point(R,np.minimum(s+7,R.length)))-sh.get_coordinates(sh.line_interpolate_point(R,np.maximum(s-7,0)))
    d/=np.hypot(*d.T)[:,None];no=np.c_[-d[:,1],d[:,0]];no*=np.sign((no*A[:,2:4]).sum(1))[:,None]
    pol=lambda ty,ok:[utm(v).buffer(0) for r in pq.read_table(f'dati/{k}-{ty}.parquet').to_pylist() for v in [sh.from_wkb(r['geometry'])] if ok(r) and 'Polygon' in v.geom_type]
    vicino=utm(sh.LineString(np.array(C[ids[k]])[:,:2])).buffer(110)
    Gh=sh.union_all([v for v in pol('land',lambda r:r['class'] in('sand','shingle')) if v.intersects(vicino)])
    Ca=sh.union_all([v for v in pol('building',lambda r:1) if v.intersects(vicino)])
    def leggi(im,x,y):
        u=np.clip((x-x0)/10-.5,0,im.shape[1]-1.01);v=np.clip((y1-y)/10-.5,0,im.shape[0]-1.01);i=u.astype(int);j=v.astype(int);p=u-i;q=v-j
        return (im[j,i]*(1-p)+im[j,i+1]*p)*(1-q)+(im[j+1,i]*(1-p)+im[j+1,i+1]*p)*q
    fasce=[];tot=np.zeros(4)
    for lato in(1,-1):
        l=LAT+M;x,y=indietro(c[:,:1]+no[:,:1]*lato*l,c[:,1:]+no[:,1:]*lato*l);pt=sh.points(x,y)
        # vicino alla strada la foto mescola anche l'asfalto della pista: vale quello che c'è a 13 m dal mezzo
        l2=np.maximum(l,13);X,Y=indietro(c[:,:1]+no[:,:1]*lato*l2,c[:,1:]+no[:,1:]*lato*l2)
        r,v,b,ir=[leggi(m,X,Y) for m in med];ve=leggi(gv,X,Y);q=np.zeros(x.shape,int)
        q[(ve<.27)&(r/np.maximum(b,1)<1.62)&~((ir<700)&(v>r))]=1 # niente verde tutto l'anno; via l'acqua e la terra nuda
        q[sh.contains(Gh,pt)&(leggi(gv,x,y)<.42)]=2 # (dove sulla ghiaia della mappa è cresciuta l'erba, erba)
        if k in STRISCE: q,colore=deserto(r,v,b,ir)
        q[sh.contains(Ca,pt)]=3
        for da,a_,la in A_MANO.get(k,[]):
            if la==lato: q[int(da/8):int(a_/8)+1,(LAT>3)&(LAT<17)]=2
        q=moda(q,1);tot+=[(q[:,:12]==i).sum() for i in range(4)]
        tinta=np.zeros(x.shape,int);ch=(r+v+b)/3
        tinta[(r>1.3*v)&(r>1.25*b)&(ch>1100)]=3;tinta[b>1.0*r]=4;tinta[(v>1.06*r)&(v>b)]=5
        if k in STRISCE: tinta=colore
        As=[None]*n;Gs=[None]*n;Co=np.ones(n,int)
        for i in range(n):
            tr=[];j=0
            while j<len(LAT):
                h=j
                while h+1<len(LAT) and q[i,h+1]==q[i,j]: h+=1
                tr.append((q[i,j],LAT[j]-1,LAT[h]+1));j=h+1
            for ty,da,a_ in tr:
                if ty==3: break # oltre un edificio non è più via di fuga
                if ty==2 and a_-da>=4 and da<26 and Gs[i] is None: Gs[i]=(max(2,da),a_)
                if ty==1 and a_-da>=4 and da<=6 and As[i] is None:
                    As[i]=(0 if da<=2 else da,a_);m=tinta[i,(LAT>da)&(LAT<a_)];Co[i]=max((1,3,4,5,7,8),key=lambda u:((m==u).sum() if u>1 else .5*len(m)))
            if As[i] and Gs[i]: # tra asfalto e ghiaia niente filo d'erba
                if Gs[i][0]>As[i][0] and Gs[i][0]-As[i][1]<6: As[i]=(As[i][0],Gs[i][0])
        Al=[None]*n # l'asfalto oltre una striscia di ghiaia
        for da,a_,la,g0,g1 in STRISCE.get(k,[]):
            for i in range(int(da/8),int(a_/8)+1) if la==lato else []:
                fine=As[i][1] if As[i] else 0
                As[i]=(0,g0);Gs[i]=(g0,g1)
                if fine>g1+4: Al[i]=(g1,fine)
        for ty,B in((1,As),(2,Gs),(1,Al)):
            for i in range(1,n-1): # un buco di una misura sola si chiude
                if B[i] is None and B[i-1] and B[i+1]: B[i]=tuple((u+v_)/2 for u,v_ in zip(B[i-1],B[i+1]))
            i=0
            while i<n:
                if B[i] is None: i+=1;continue
                h=i
                while h+1<n and B[h+1]: h+=1
                if h-i>=2:
                    v_=np.array(B[i:h+1]);o=v_.copy()
                    for u in range(1,len(v_)-1): o[u]=np.median(v_[u-1:u+2],0)
                    j=i
                    while j<=h: # a pezzi dello stesso colore (almeno 3 misure)
                        col=Co[j] if ty==1 else 2;f=j
                        while f<h and (ty==2 or Co[f+1]==col): f+=1
                        if ty==1 and f-j<2: col=1
                        fine=min(h,f+1)
                        fasce.append([lato,int(col),j*PASSI]+[int(round(u)) for u in o[j-i:fine-i+1].flatten()])
                        j=f+1
                i=h+1
    tot=tot[:3]/tot[:3].sum()*100
    print(f'{k:12} nei primi 24 m: erba {tot[0]:.0f}%  asfalto {tot[1]:.0f}%  ghiaia {tot[2]:.0f}%  fasce {len(fasce)}')
    return fasce
riga=lambda v:json.dumps(v,separators=(',',':'))
uscita=os.path.join(radice,'public/binotto-gt/fughe.js');sole=sys.argv[3:]
vecchie={r.split(':')[0].strip():json.loads(r.split(':',1)[1].rstrip(',')) for r in open(uscita,encoding='utf8') .read().split('\n') if r.startswith('  ')} if sole else {}
ris={k:fai(k) if not sole or k in sole else vecchie[k] for k in ids if k!='monaco'}
with open(uscita,'w',encoding='utf8',newline='\n') as f:
    f.write("""// Binotto GT, vie di fuga vere (docs/binotto-gt.md, «Erba, ghiaia e vie di fuga»): file scritto da
// scripts/fughe-piste.py, non si modifica a mano. Ogni fascia: [lato (1 sinistra, -1 destra), tipo, primo punto della
// pista, poi ogni 4 punti: da, a (metri dal bordo della strada)]. Tipo: 1 asfalto, 2 ghiaia, 3 4 5 asfalto dipinto di
// rosso, blu, verde; 7 e 8 arancio e viola scuro (Lusail). Dove non c'è niente è erba. Contiene dati Copernicus Sentinel 2026 modificati; ghiaia © OpenStreetMap
// contributors (ODbL), Overture Maps.
/* prettier-ignore */
export const FUGHE = {
"""+''.join(f'  {k}: {riga(v)},\n' for k,v in ris.items())+'};\n')
