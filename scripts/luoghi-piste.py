# Binotto GT: i luoghi veri attorno alle piste (docs/binotto-gt.md, «Luoghi veri»). Scrive public/binotto-gt/luoghi.js.
# Prende da Overture Maps (dati OpenStreetMap, licenza ODbL) edifici, acqua, boschi, strade e strutture, li porta nelle
# coordinate delle piste del gioco e tiene fuori tutto quello che cade dentro le barriere.
# Serve Python 3 con pyarrow, numpy e shapely (pip install pyarrow numpy shapely) e node. Uso, dalla cartella del repo:
#   python scripts/luoghi-piste.py scarica <cartella>   (circa 5 minuti, una volta sola)
#   python scripts/luoghi-piste.py scarica <cartella> infrastructure   (solo quel tema: basta a barriere-piste.py)
#   python scripts/luoghi-piste.py scarica <cartella> tutto fuji   (solo una pista)
#   python scripts/luoghi-piste.py scrivi <cartella>    (pochi secondi; da rifare se cambia una pista o una barriera)
#   python scripts/luoghi-piste.py scrivi <cartella> nordschleife   (rifà solo quella pista, le altre righe restano)
#   poi: npm run stamp
# Nürburgring intero e Nordschleife hanno un elenco solo, `nordschleife`, nelle coordinate comuni di nordschleife.js (est e
# nord del catasto): particolari.js lo gira come la pista. Tiene fuori quello che cade dentro le barriere di una delle due.
# Le Mans, `lemans`, è fatta allo stesso modo, nelle coordinate di lemans.js.
# Edizione dei dati: RILASCIO qui sotto (Overture tiene online solo le ultime: mettere quella nuova se non c'è più).
import json,os,sys,subprocess,time,warnings,re,math
warnings.filterwarnings('ignore')
import numpy as np,shapely as sh,shapely.ops,shapely.affinity
import pyarrow as pa,pyarrow.parquet as pq,pyarrow.fs as fs,pyarrow.compute as pc
from shapely.ops import transform
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlretrieve

RILASCIO='2026-12-16.0'
CIRCUITI='https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson'
TEMI=['base/water','base/land','base/land_use','base/infrastructure','transportation/segment','buildings/building']
ids={'spa':'be-1925','monza':'it-1922','imola':'it-1953','suzuka':'jp-1962','canada':'ca-1978','melbourne':'au-1953','barcellona':'es-1991','silverstone':'gb-1948','hockenheim':'de-1932','nurburgring':'de-1927','interlagos':'br-1940','redbullring':'at-1969','monaco':'mc-1929','lusail':'qa-2004','austin':'us-2012','fuji':'fuji','bahrain':'bh-2002','paulricard':'fr-1969','brandshatch':'brandshatch','misano':'misano','magnycours':'magnycours'}
radice=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
azione,cartella=(sys.argv+['',''])[1:3]
if azione not in('scarica','scrivi') or not cartella: sys.exit('uso: python scripts/luoghi-piste.py scarica|scrivi <cartella>')
uscita=os.path.join(radice,'public/binotto-gt/luoghi.js')
os.makedirs(os.path.join(cartella,'dati'),exist_ok=True);os.chdir(cartella)
if not os.path.exists('circuits.geojson'): urlretrieve(CIRCUITI,'circuits.geojson')
# le zone con coordinate loro: riquadro, sistema del catasto, origine (est, nord)
LUNGHE={'nordschleife':((6.918,50.3235,7.008,50.383),25832,354000,5578000),'lemans':((.175,47.890,.262,47.972),2154,492000,6763000)}
C={f['properties']['id']:f['geometry']['coordinates'] for f in json.load(open('circuits.geojson'))['features']}
# Fuji non è tra le piste di Formula 1: la linea è quella misurata sulle foto (scripts/fuji.py), con la partenza in queste
# coordinate del catasto giapponese (EPSG:6676)
def fuji(e0=39043.11,n0=-69382.04):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/fuji.js')).read())[1]);u=Transformer.from_crs(6676,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['fuji']=fuji()
# Bahrain: anche qui la linea misurata (scripts/bahrain.py), riportata sulla mappa; la partenza in EPSG:32639
def bahrain(e0=451017.67,n0=2879155.94):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/bahrain.js')).read())[1]);u=Transformer.from_crs(32639,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['bh-2002']=bahrain()
# Paul Ricard: la linea misurata (scripts/paulricard.py); quella della mappa va al contrario e ha la chicane sul Mistral. Partenza in EPSG:2154
def paulricard(e0=926916.4,n0=6243123.6):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/paulricard.js')).read())[1]);u=Transformer.from_crs(2154,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['fr-1969']=paulricard()
# Brands Hatch: la linea misurata (scripts/brandshatch.py); nell'elenco delle piste di Formula 1 non c'è. Traguardo in EPSG:27700
def brandshatch(e0=557467.3,n0=164784.0):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/brandshatch.js')).read())[1]);u=Transformer.from_crs(27700,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['brandshatch']=brandshatch()
# Misano: la linea misurata (scripts/misano.py). Traguardo in EPSG:7792
def misano(e0=314195.5,n0=4870244.1):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/misano.js')).read())[1]);u=Transformer.from_crs(7792,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['misano']=misano()
# Magny-Cours: la linea misurata (scripts/magnycours.py). Traguardo in Lambert 93, EPSG:2154
def magnycours(e0=712324.6,n0=6640329.8):
    from pyproj import Transformer
    q=json.loads(re.search(r"linea: (\[\[.*?\]\])",open(os.path.join(radice,'public/binotto-gt/magnycours.js')).read())[1]);u=Transformer.from_crs(2154,4326,always_xy=True)
    return [list(u.transform(e0+x,n0-z)) for x,z in q[::4]]
C['magnycours']=magnycours()

def scarica(tema):
    B={}
    for k,v in ids.items():
        x=[p[0] for p in C[v]];y=[p[1] for p in C[v]];B[k]=(min(x)-.012,min(y)-.008,max(x)+.012,max(y)+.008)
    for k,v in LUNGHE.items(): B[k]=v[0]
    if len(sys.argv)>4: B={k:v for k,v in B.items() if k==sys.argv[4]}
    px=os.environ.get('HTTPS_PROXY')
    S=fs.S3FileSystem(anonymous=True,region='us-west-2',**({'proxy_options':px} if px else {}),**({'tls_ca_file_path':os.environ['SSL_CERT_FILE']} if os.environ.get('SSL_CERT_FILE') else {}))
    R='overturemaps-us-west-2/release/'+RILASCIO+'/'
    th,ty=tema.split('/')
    base=R+f'theme={th}/type={ty}'
    files=[f.path for f in S.get_file_info(fs.FileSelector(base)) if f.path.endswith('.parquet')]
    print(ty,len(files),flush=True)
    def one(path):
        out=[]
        for t in range(4):
            try:
                f=pq.ParquetFile(S.open_input_file(path));md=f.metadata;break
            except Exception as e:
                if t==3: return ('ERR',path,str(e)[:200])
                time.sleep(1+t)
        names={md.row_group(0).column(i).path_in_schema:i for i in range(md.num_columns)} if md.num_row_groups else {}
        for g in range(md.num_row_groups):
            r=md.row_group(g)
            st={k:r.column(names['bbox.'+k]).statistics for k in('xmin','xmax','ymin','ymax')}
            hit=[k for k,b in B.items() if st['xmin'].min<=b[2] and st['xmax'].max>=b[0] and st['ymin'].min<=b[3] and st['ymax'].max>=b[1]]
            if not hit: continue
            t=f.read_row_group(g)
            bb=t['bbox'].combine_chunks()
            for k in hit:
                b=B[k];m=pc.and_(pc.and_(pc.less_equal(bb.field('xmin'),b[2]),pc.greater_equal(bb.field('xmax'),b[0])),pc.and_(pc.less_equal(bb.field('ymin'),b[3]),pc.greater_equal(bb.field('ymax'),b[1])))
                q=t.filter(m)
                if q.num_rows: out.append((k,q))
        return out
    res={k:[] for k in B}
    with ThreadPoolExecutor(12) as ex:
        for r in ex.map(one,files):
            if isinstance(r,tuple): print(r);continue
            for k,q in r: res[k].append(q)
    for k,v in res.items():
        if v: 
            t=pa.concat_tables(v,promote_options='default');pq.write_table(t,f'dati/{k}-{ty}.parquet');print(k,ty,t.num_rows)

if azione=='scarica':
    for tema in [t for t in TEMI if len(sys.argv)<4 or sys.argv[3]=='tutto' or t.endswith('/'+sys.argv[3])]: scarica(tema)
    sys.exit()

# le piste del gioco: punti, lati e barriere
P=json.loads(subprocess.run(['node','--input-type=module','-e',"""
import { pathToFileURL } from 'node:url';
const { PISTE, pistaDa } = await import(pathToFileURL(process.argv[1]).href);
const o = {};
for (const { id, lunga } of PISTE.slice(1)) {
  const p = pistaDa(id);
  if (lunga) {
    // nelle coordinate comuni, una dopo l'altra
    const { x0, z0, ang } = p.mappa, c = Math.cos(ang), s = Math.sin(ang), g = (x, z) => [x * c - z * s, x * s + z * c],
      P = p.punti.map(q => [x0 + g(q.x, q.z)[0], z0 + g(q.x, q.z)[1], ...g(q.sx, q.sz), q.erbaSx, q.erbaDx, q.y, q.mezza]);
    P.push(...P.slice(0, 3)); // il giro si chiude
    const k = p.mappa.luoghi;
    if (o[k]) o[k].P.push(...P);
    else o[k] = { passo: p.passo, L: p.lunghezza, P };
    continue;
  }
  o[id] = { passo: p.passo, L: p.lunghezza, P: p.punti.map(q => [q.x, q.z, q.sx, q.sz, q.erbaSx, q.erbaDx, q.y, q.mezza]) };
}
process.stdout.write(JSON.stringify(o));
""",os.path.join(radice,'public/binotto-gt/circuiti.js')],capture_output=True,text=True,check=True).stdout)

# dalle coordinate geografiche ai metri della pista: la rotazione che fa combaciare meglio le due linee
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

def tr(k):
    if k in LUNGHE:
        _,epsg,e0,n0=LUNGHE[k]
        from pyproj import Transformer
        u=Transformer.from_crs(4326,epsg,always_xy=True)
        def f(x,y,z=None):
            e,n=u.transform(np.asarray(x),np.asarray(y));return e-e0,n0-n
        return f
    g=G[k];w=complex(*g['w']);t=complex(*g['t'])
    def f(x,y,z=None):
        q=((np.asarray(x)-g['lon0'])*g['mx']-1j*(np.asarray(y)-g['lat0'])*g['my'])*w+t
        return q.real,q.imag
    return f
verso=tr # (dentro fai `tr` sono le tribune)
def carica(k,ty):
    t=pq.read_table(f'dati/{k}-{ty}.parquet');cols=t.column_names;R=[]
    f=tr(k)
    for r in t.to_pylist():
        r['g']=transform(f,sh.force_2d(sh.from_wkb(r['geometry'])));r['nome']=((r.get('names') or {}) or {}).get('primary');R.append(r)
    return R
def linea(k):
    # (le due piste lunghe stanno una dopo l'altra: si spezza dove finisce la prima)
    q=[(p[0],p[1]) for p in P[k]['P']];tagli=[0]+[i for i in range(1,len(q)) if math.dist(q[i],q[i-1])>8]+[len(q)]
    return sh.LinearRing(q) if len(tagli)==2 else sh.MultiLineString([q[a:b] for a,b in zip(tagli,tagli[1:])])

M=6
def I(v): return int(round(float(v)))
def corridoio(k,extra):
    # dove la barriera fa uno scalino conta il posto più largo lì attorno
    Q=[];q_=P[k]['P'];n=len(q_);pp=[q_[i][:4]+[(q_[i][7] if len(q_[i])>7 else M)-M+max(q_[(i+j)%n][l] for j in range(-4,5)) for l in(4,5)] for i in range(n)]
    for i in range(0,n,2):
        a=pp[i];b=pp[(i+2)%n]
        if math.dist(a[:2],b[:2])>30: continue
        l=lambda p:(p[0]+p[2]*(M+p[4]+extra),p[1]+p[3]*(M+p[4]+extra));r=lambda p:(p[0]-p[2]*(M+p[5]+extra),p[1]-p[3]*(M+p[5]+extra))
        Q.append(sh.MultiPoint([l(a),l(b),r(b),r(a)]).convex_hull)
    return sh.unary_union(Q)
def poli(g):
    return [x for x in getattr(g,'geoms',[g]) if x.geom_type=='Polygon' and not x.is_empty]
def piatto(g): 
    c=list(sh.geometry.polygon.orient(g,1).exterior.coords)[:-1];return [I(v) for q in c for v in q]
def piattoL(g): return [I(v) for q in g.coords for v in q]
MANO={'suzuka':[(134,1,70),(264,1,60),(494,1,60),(1182,-1,60),(2828,1,50),(3763,-1,60),(5005,1,60)],'canada':[(4280,-1,80),(294,-1,50),(442,1,50),(2632,1,60),(2804,1,60),(3806,1,60),(4042,-1,50)],'melbourne':[(98,1,80),(198,1,60),(422,-1,50),(1054,1,50),(1960,-1,50),(4094,1,50),(4780,1,50),(5162,1,60)],'monaco':[(2503,1,50),(2595,1,50),(2723,-1,40),(2887,1,36)],'interlagos':[(324,-1,60),(2158,1,50),(4123,1,60)]}
STR={'nordschleife':(230,520),'lemans':(230,520),'monaco':(320,520),'interlagos':(170,330),'melbourne':(330,330),'canada':(420,300)}
# Austin: sulla mappa i boschi non ci sono, letti a occhio sulla foto aerea di scripts/austin.py (metri del gioco)
BOSCHI={'austin':[[-1172,-501,-766,-776,-700,-688,-602,-701,-550,-571,-657,-490,-662,-334,-583,-86,-626,222],[-570,-924,-348,-954,-164,-955,-95,-884,-354,-719,-484,-728,-590,-787],[710,-1077,805,-1256,951,-1306,1121,-1081,908,-997,742,-994],[419,-812,512,-913,646,-937,732,-803,681,-749,510,-712],[418,-244,688,-294,820,-301,758,23,500,170,446,57],[855,-865,1202,-973,1305,-837,857,-759],[-97,-1373,59,-1491,141,-1384,-13,-1283]]}
# altezze vere dal rilievo laser, dove c'è (`python scripts/magnycours.py altezze <cartella>` scrive <pista>-alto.npz, da mettere in
# dati/): quanto sta sopra il terreno la parte alta dell'edificio
def laser(k):
    f=f'dati/{k}-alto.npz'
    if not os.path.exists(f): return lambda r:None
    from pyproj import Transformer
    D=np.load(f);H=D['alto'];x0,y1,p,epsg=D['dove'];u=Transformer.from_crs(4326,int(epsg),always_xy=True)
    def h(r):
        g=transform(lambda x,y,z=None:u.transform(np.asarray(x),np.asarray(y)),sh.force_2d(sh.from_wkb(r['geometry'])));a,b,c,d=g.bounds
        q=[int((a-x0)/p),int((c-x0)/p)+1,int((y1-d)/p),int((y1-b)/p)+1]
        if q[0]<0 or q[2]<0 or q[1]>=H.shape[1] or q[3]>=H.shape[0]: return None
        X,Y=np.meshgrid(x0+(np.arange(q[0],q[1])+.5)*p,y1-(np.arange(q[2],q[3])+.5)*p);v=H[q[2]:q[3],q[0]:q[1]][sh.contains_xy(g,X,Y)];v=v[v>1.5]
        return float(np.percentile(v,85)) if len(v)>60 else None
    return h
def fai(k):
    misura=laser(k)
    tr_=verso(k);L=linea(k);C=corridoio(k,1.6);Cp=sh.prepared.prep(C);pp=P[k]['P'];o={}
    quasi=L if k in LUNGHE else sh.LineString([(p[0],p[1]) for p in pp])
    b=carica(k,'building');raggio,quanti=STR.get(k,(300,300));ed=[];tr=[];nomi=[]
    for r in b:
        g=r['g'];d=g.distance(L);nome=r['nome'] or ''
        h=r.get('height') or (r.get('num_floors') or 0)*3.3
        if r.get('num_floors'): h=min(h,r['num_floors']*4.2)
        if h: h=max(h,3) # certe altezze sulla mappa sono quasi zero
        h=misura(r) or h
        if nome=='Biosphère': continue
        trib=r['class'] in('grandstand',) or (k=='suzuka' and re.match(r'(V\d|VIP)$',nome)) or re.search(r'^(Tribun|Tribün|Grandstand|Graderia)|tribüne',nome) and 'Media' not in nome
        if g.geom_type not in('Polygon','MultiPolygon') or g.area<28: continue
        if d>(900 if h>35 else raggio): continue
        if trib:
            if d>150: continue
            for q in poli(g):
                m=q.minimum_rotated_rectangle
                if m.area<60: continue
                # curve lunghe: a spicchi
                c=list(m.exterior.coords);e1=np.subtract(c[1],c[0]);e2=np.subtract(c[2],c[1]);l1,l2=np.hypot(*e1),np.hypot(*e2)
                if l1<l2: e1,e2,l1,l2=e2,e1,l2,l1
                u=e1/l1;pz=[]
                if q.area/m.area<.72 and l1>50:
                    nn=max(2,int(l1//28));v=np.array([-u[1],u[0]]);cc=np.array(m.centroid.coords[0])
                    for j in range(nn):
                        a0=-l1/2+j*l1/nn;a1=a0+l1/nn
                        s=sh.Polygon([cc+u*a0-v*400,cc+u*a1-v*400,cc+u*a1+v*400,cc+u*a0+v*400]).intersection(q)
                        pz+= [x.minimum_rotated_rectangle for x in poli(s) if x.area>50]
                else: pz=[m]
                for w in pz:
                    c=list(w.exterior.coords);e1=np.subtract(c[1],c[0]);e2=np.subtract(c[2],c[1]);l1,l2=np.hypot(*e1),np.hypot(*e2)
                    cc=np.array(w.centroid.coords[0]);np_=min(pp,key=lambda p:(p[0]-cc[0])**2+(p[1]-cc[1])**2);t=np.array(np_[:2])-cc;t/=np.hypot(*t)
                    # il fronte è il lato che guarda la pista
                    if abs(e1@t)/l1>abs(e2@t)/l2: e1,l1,l2=e2,l2,l1
                    if l1<8: continue
                    u=e1/l1;v=np.array([-u[1],u[0]]); 
                    if v@t<0:v=-v
                    l2=max(6,min(l2,34))
                    ok=False
                    for sp in range(0,30,2):
                        c1=cc-v*sp;box=sh.Polygon([c1+u*l1/2+v*l2/2,c1-u*l1/2+v*l2/2,c1-u*l1/2-v*l2/2,c1+u*l1/2-v*l2/2])
                        if not Cp.intersects(box): ok=True;break
                    if ok: 
                        hh=h if h and h<22 else min(15,4+l2*.42)
                        tr.append([I(c1[0]),I(c1[1]),I(l1),I(l2),I(math.degrees(math.atan2(v[0],v[1]))),I(hh),1 if g.area>1900 and l2>13 else 0])
            continue
        if not h: h=4 if g.area<90 else 6 if g.area<500 else 9 if g.area<6000 else 11
        galleria=False
        if k=='monaco' and any(sh.Point(p[0],p[1]).within(g) for i,p in enumerate(pp) if 1532<i*P[k]['passo']<1878): galleria=True
        for q in poli(g):
            if not galleria:
                z=q.difference(C) if Cp.intersects(q) else q
                z=max(poli(z),key=lambda x:x.area,default=None)
                if z is None or z.area<max(40,.35*q.area): continue
                q=z
            else:
                for z in poli(q.difference(C)):
                    cc=z.centroid;p=min(pp,key=lambda p:(p[0]-cc.x)**2+(p[1]-cc.y)**2)
                    if z.area>60 and (cc.x-p[0])*p[2]+(cc.y-p[1])*p[3]<0: ed.append((d-1,[0,7]+piatto(z.simplify(1.5))))
            q=q.simplify(1.2 if q.area<2000 else 2);q=max(poli(q),key=lambda x:x.area,default=None)
            if q is None or len(q.exterior.coords)<4: continue
            peso=d-(h*8 if h>14 else 0)-min(160,g.area/25)
            tipo=3 if galleria else 1 if re.search(r'box|pit|stand f1|stand end|garage|wing|ピット|hospitality build',(nome+' '+(r['class'] or '')).lower()) and g.area>1500 else 2 if h>=14 else 0
            nomi.append((round(peso),nome,I(h),tipo))
            ed.append((peso,[tipo,I(h)]+piatto(q)))
    ed.sort(key=lambda x:x[0]);o['ed']=[e for _,e in ed[:quanti]];o['tr']=tr
    area=sh.box(min(p[0] for p in pp)-1300,min(p[1] for p in pp)-1300,max(p[0] for p in pp)+1300,max(p[1] for p in pp)+1300)
    ac=[]
    W=[r['g'] for r in carica(k,'water') if r['g'].geom_type in('Polygon','MultiPolygon') and (r['g'].area>700) and r['g'].distance(L)<700]
    mare=k in('monaco','canada')
    U=sh.unary_union([g.buffer(0) for g in W]).intersection(area) if W else sh.Polygon()
    U=U.difference(corridoio(k,3))
    for q in poli(U):
        if q.area<700 or q.distance(L)>600: continue
        q=q.simplify(3 if q.area<60000 else 5)
        for q in poli(q.buffer(0)):
            fori=[sh.Polygon(i) for i in q.interiors];fori=[f for f in fori if f.area>1500]
            ac.append([piatto(q)]+[piatto(f) for f in fori])
    if k=='monaco': ac=[max(ac,key=lambda a:sh.Polygon(np.array(a[0]).reshape(-1,2)).area)] # solo il mare: tra i due rami della pista c'è la piscina
    o['ac']=ac
    # boschi
    F=[r['g'].buffer(0) for ty in('land','land_use') for r in carica(k,ty) if r['class'] in('forest','wood','orchard') and r['g'].geom_type in('Polygon','MultiPolygon')]
    V=quasi.buffer(330 if k not in LUNGHE else 150);B=sh.unary_union(F).intersection(V).difference(U) if F else sh.Polygon()
    B=B.buffer(-3).buffer(3).simplify(9 if k not in LUNGHE else 14)
    o['bo']=[[piatto(q)]+[piatto(sh.Polygon(i)) for i in q.interiors if sh.Polygon(i).area>2500] for q in poli(B) if q.area>900]
    o['bo']+=[[q] for q in BOSCHI.get(k,[])]
    al=[]
    pa=sh.prepared.prep(sh.unary_union([sh.Polygon(np.array(e[2:]).reshape(-1,2)).buffer(1) for e in o['ed']]).union(corridoio(k,2.5)))
    for r in carica(k,'land'):
        if r['class']=='tree' and r['g'].geom_type=='Point' and r['g'].distance(L)<260 and not pa.intersects(r['g']): al.append((r['g'].distance(L),I(r['g'].x),I(r['g'].y)))
    if os.path.exists(f'dati/{k}-alto.npz'): # sulla mappa gli alberi non ci sono: dal rilievo laser
        from pyproj import Transformer
        D=np.load(f'dati/{k}-alto.npz');X,Z=tr_(*Transformer.from_crs(int(D['dove'][3]),4326,always_xy=True).transform(*D['alberi'].T))
        # le tribune e le passerelle non sono alberi, anche se sono alte e mosse come una chioma
        no=[r['g'].buffer(2) for r in b]+[r['g'].buffer(4) for r in carica(k,'segment') if r['class'] in('footway','path','pedestrian','steps') and r['g'].crosses(L)]
        no=sh.prepared.prep(sh.unary_union(no))
        for p in map(sh.Point,X,Z):
            if p.distance(L)<260 and not pa.intersects(p) and not no.intersects(p): al.append((p.distance(L),I(p.x),I(p.y)))
    al.sort();rng=np.random.default_rng(4);q=al[:260];al=q+[al[i] for i in sorted(rng.permutation(np.arange(260,len(al)))[:240])] if len(al)>260 else al
    o['al']=[v for a in al for v in a[1:]]
    # ponti che passano sopra la pista
    po=[]
    for r in carica(k,'segment'):
        if r['g'].geom_type!='LineString': continue
        for fl in r.get('road_flags') or []:
            if 'is_bridge' not in fl['values'] or 'is_tunnel' in fl['values']: continue
            a_,b_=fl.get('between') or (0,1);g=sh.ops.substring(r['g'],a_,b_,normalized=True)
            x=g.intersection(quasi)
            for pt in getattr(x,'geoms',[x]):
                if pt.is_empty or pt.geom_type!='Point': continue
                u=g.project(pt);A=g.interpolate(max(0,u-8));Z=g.interpolate(min(g.length,u+8));e=np.array([Z.x-A.x,Z.y-A.y]);
                i=min(range(len(pp)),key=lambda i:(pp[i][0]-pt.x)**2+(pp[i][1]-pt.y)**2);p=pp[i];sen=abs(e@np.array([p[2],p[3]]))/np.hypot(*e)
                if sen<.5: print(k,'ponte storto scartato',r['nome'],round(sen,2));continue
                larg=3 if r['class'] in('footway','path','pedestrian','cycleway','steps') else 7
                po.append([I(pt.x),I(pt.y),I(math.degrees(math.atan2(e[0],e[1]))),larg,I(i*P[k]['passo']),r['class'],r['nome']])
    for r in carica(k,'infrastructure'):
        if r['subtype']!='bridge' or r['g'].geom_type!='Polygon' or not r['g'].intersects(quasi): continue
        m=r['g'].minimum_rotated_rectangle;c=list(m.exterior.coords);e1=np.subtract(c[1],c[0]);e2=np.subtract(c[2],c[1])
        if np.hypot(*e1)<np.hypot(*e2): e1,e2=e2,e1
        e=e1/np.hypot(*e1);x=r['g'].intersection(quasi).centroid;i=min(range(len(pp)),key=lambda i:(pp[i][0]-x.x)**2+(pp[i][1]-x.y)**2);p=pp[i]
        sen=abs(e@np.array([p[2],p[3]]));print(k,'poligono ponte',r['nome'],r['class'],int(i*P[k]['passo']),'lungo',int(np.hypot(*e1)),'largo',int(np.hypot(*e2)),'traverso',round(sen,2))
        if sen<.6 or np.hypot(*e1)<20 or np.hypot(*e1)<1.5*np.hypot(*e2): continue
        po.append([I(x.x),I(x.y),I(math.degrees(math.atan2(e[0],e[1]))),I(min(14,max(3,np.hypot(*e2)))),I(i*P[k]['passo']),r['class'],r['nome']])
    # ponti attaccati: uno solo, largo quanto tutti
    po.sort(key=lambda a:a[4]);u_=[]
    for a in po:
        if u_ and a[4]-u_[-1][-1][4]<28: u_[-1].append(a)
        else: u_.append([a])
    po=[]
    for g in u_:
        w=max(max(a[3] for a in g),g[-1][4]-g[0][4]+(4 if len(g)>1 else 0));m=max(g,key=lambda a:a[3]);ang=[a for a in g if a[5]!='bridge'] or g
        po.append([I(sum(a[0] for a in g)/len(g)),I(sum(a[1] for a in g)/len(g)),ang[0][2]%180,w,I(sum(a[4] for a in g)/len(g)),m[5],m[6]])
    o['po']=po
    if k=='monza': po[:]=[a for a in po if not 3222<a[4]<3342] # è il ponte della sopraelevata, fatto in particolari.js
    if k=='lemans': po[:]=[a for a in po if a[5]!='bridge'] # l'arco a forma di gomma è in particolari.js; l'altro sulle foto non c'è
    # linee: sopraelevata, montagne russe
    li=[]
    o['ot']=[piattoL(r['g'].simplify(1)) for r in carica(k,'infrastructure') if r['class']=='roller_coaster' and r['g'].geom_type=='LineString' and r['g'].length>40]
    # tribune provvisorie che la mappa non ha: [metri dal traguardo, lato, lunga]
    for s_,lato,lunga in MANO.get(k,[]):
        i=int(s_/P[k]['passo'])%len(pp);p=pp[i];f=14
        for sp in range(0,24,2):
            l=M+(p[4] if lato>0 else p[5])+3+f/2+sp;c1=np.array([p[0]+p[2]*lato*l,p[1]+p[3]*lato*l]);v=-lato*np.array([p[2],p[3]]);u=np.array([-v[1],v[0]])
            box=sh.Polygon([c1+u*lunga/2+v*f/2,c1-u*lunga/2+v*f/2,c1-u*lunga/2-v*f/2,c1+u*lunga/2-v*f/2])
            if not Cp.intersects(box): 
                tr.append([I(c1[0]),I(c1[1]),lunga,f,I(math.degrees(math.atan2(v[0],v[1]))),9,0]);
                o['ed']=[e for e in o['ed'] if e[0]==3 or not sh.Polygon(np.array(e[2:]).reshape(-1,2)).buffer(0).intersects(box)]
                n_=[(o['al'][j],o['al'][j+1]) for j in range(0,len(o['al']),2) if not box.buffer(3).contains(sh.Point(o['al'][j],o['al'][j+1]))];o['al']=[v for a in n_ for v in a];break
        else: print(k,'tribuna a mano senza posto',s_)
    if k=='redbullring':
        for t in tr:
            if abs(t[0]-245)+abs(t[1]-431)<12: t[5],t[6]=7,0 # prato con gradoni: dietro si vede il toro
    # le due tribune verdi davanti ai box, che la mappa non ha: posto e misure dalla foto, altezza dalle ombre
    if k=='misano': tr+=[[-12,32,88,14,180,8,1],[82,28,26,8,180,4,0]]
    T=[sh.affinity.translate(sh.affinity.rotate(sh.box(-t[2]/2,-t[3]/2,t[2]/2,t[3]/2),-t[4],origin=(0,0)),t[0],t[1]) for t in tr]
    if T:
        T=sh.unary_union(T);poly=lambda e:sh.Polygon(np.array(e[2:]).reshape(-1,2)).buffer(0)
        o['ed']=[e for e in o['ed'] if e[0]==3 or poly(e).intersection(T).area<.12*poly(e).area]
        T=T.buffer(3);n_=[(o['al'][j],o['al'][j+1]) for j in range(0,len(o['al']),2) if not T.contains(sh.Point(o['al'][j],o['al'][j+1]))];o['al']=[v for a in n_ for v in a]
    s=json.dumps({x:o[x] for x in o },separators=(',',':'))
    print(k,'ed',len(o['ed']),'di',len(ed),'tr',len(tr),'ac',len(ac),'bo',len(o['bo']),'al',len(al),'KB',len(s)//1024,'\n   ponti',po)
    return k,o
if __name__=='__main__':
    sola=sys.argv[3] if len(sys.argv)>3 else None
    vecchie={r.split(':')[0].strip():r.rstrip(',') for r in open(uscita,encoding='utf8').read().split('\n') if r.startswith('  ')} if sola else {}
    R=dict(fai(k) for k in P if sola in(None,k))
    out=["// Binotto GT, i luoghi veri attorno alle piste (docs/binotto-gt.md, «Luoghi veri»): file scritto da","// scripts/luoghi-piste.py, non si modifica a mano. Dati © OpenStreetMap contributors e Overture Maps Foundation,","// licenza ODbL 1.0 (openstreetmap.org/copyright). Metri interi, nelle coordinate della pista (circuiti.js).","// ed: edifici [tipo, alto, x, z, ...]; tr: tribune [x, z, lunga, fonda, gradi, alta, tetto]; ac: acqua e bo: boschi","// [contorno, buchi...]; al: alberi [x, z, ...]; po: ponti sopra la pista [x, z, gradi, largo, fatto di];","// ot: montagne russe","// prettier-ignore","export const LUOGHI = {"]
    for k in P:
        if k not in R: out.append(vecchie[k]+',');continue
        o=R[k];o['po']=[a[:4]+[0 if a[5] in('footway','path','pedestrian','cycleway','steps') or a[3]<7 else 2 if a[5]=='covered' else 1] for a in o['po']]
        out.append('  '+k+': '+json.dumps({x:v for x,v in o.items() if v},separators=(',',':')).replace('"','')+',')
    out[-1]=out[-1][:-1];out.append('};')
    t='\n'.join(out)+'\n';open(uscita,'w').write(t);print('KB',len(t)//1024)
