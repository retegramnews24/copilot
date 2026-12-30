# Binotto GT: i cordoli veri letti sulle foto aeree ufficiali (docs/binotto-gt.md, «Cordoli»). Scrive
# public/binotto-gt/cordoli-misure.js: di ogni cordolo lato, inizio, fine e larghezza. Le foto, tutte libere:
#   nurburgring e le due lunghe  DOP20, 20 cm        ©GeoBasis-DE / LVermGeoRP, dl-de/by-2-0
#   hockenheim                   DOP20, 20 cm        LGL-BW, dl-de/by-2-0, www.lgl-bw.de
#   spa                          primavera 2025      Service public de Wallonie (SPW)
#   barcellona                   2025, 25 cm         Institut Cartogràfic i Geològic de Catalunya
#   redbullring                  30 cm               basemap.at
#   monza                        2021, 20 cm         Ortofoto Agea 2021, Regione Lombardia
#   imola                        2023, 20 cm         Ortofoto Agea 2023, Regione Emilia-Romagna
#   canada                       circa 20-30 cm      Gouvernement du Québec, Inventaire écoforestier
#   interlagos                   10-20 cm            Prefeitura de São Paulo, GeoSampa
#   suzuka                       circa 50 cm         Geospatial Information Authority of Japan (GSI), seamlessphoto
# Non si può: Monaco (nella foto IGN ci sono le strade di tutti i giorni, i cordoli della gara no), Silverstone (nessuna foto
# libera), Melbourne (Vicmap è a pagamento, la foto libera è di prima dei lavori del 2021-22), Autodromo (è inventato).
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
IDS={'spa':'be-1925','suzuka':'jp-1962','barcellona':'es-1991','hockenheim':'de-1932','nurburgring':'de-1927','redbullring':'at-1969','monza':'it-1922','imola':'it-1953','canada':'ca-1978','interlagos':'br-1940'}
LUNGHE=('nurburgring-intero','nordschleife')
EPSG={'monza':32632,'imola':25832,'canada':32188,'interlagos':31983,'spa':31370,'barcellona':25831,'hockenheim':25832,'redbullring':25833,'suzuka':32653,'nurburgring':25832,'nurburgring-intero':25832,'nordschleife':25832}
AZZURRI=('hockenheim',) # blocchi azzurri e bianchi, non rossi
# Letti a occhio sulla stessa foto raddrizzata, dove il lettore sbaglia (blocchi troppo fitti, vernice rossa accanto, muretti
# rossi e gialli): [lato, da, a, largo]. TUTTI: solo questi; TOGLI: [lato, un metro del cordolo falso]; METTI: in più
TUTTI={
    # Le Mans: letti sulla foto IGN a 20 cm (BD ORTHO, Licence Ouverte 2.0), quella di scripts/lemans.py
    'lemans':[[1,160,640],[1,668,988],[-1,376,684],[-1,706,780],[-1,1044,1102],[1,1306,1376],[-1,1402,1446],[1,1502,1554],[1,1646,1748],[1,1804,1884],[-1,1746,1786],[1,3928,4002],[-1,3890,3924],[-1,4058,4126],[1,5846,5900],[1,6022,6094],[-1,5904,5978],[-1,7402,7564],[-1,8308,8358],[-1,8878,8928],[-1,9480,9514],[-1,9610,9630],[1,9672,9718],[-1,9714,9780],[1,9958,9980],[-1,9996,10020],[1,10030,10072],[-1,11378,11434],[1,11592,11660],[-1,11680,11774],[1,11820,11866],[-1,11988,12114],[1,12230,12310],[-1,12332,12380],[1,12608,12626],[-1,12508,12534],[1,13084,13112],[-1,13000,13086],[1,13294,13406],[-1,13260,13292]],
    'monza':[[-1,610,630],[1,645,672],[-1,675,785],[-1,1036,1217],[-1,1784,1819],[1,1823,1841],[-1,1864,1879],[1,1885,1966],[-1,2183,2257],[1,2302,2417,2.4],[-1,2545,2587],[1,2581,2695,2.4],[1,2975,3016],[-1,3568,3616],[1,3624,3654],[-1,3660,3794],[1,3793,3841],[-1,3859,3958,2.4],[-1,4796,4932],[1,5135,5230]],
    'imola':[[1,251,373],[-1,584,667],[1,681,707],[-1,723,775],[1,792,836],[1,869,911],[-1,923,1017,1.6],[-1,1197,1290],[1,1313,1346],[-1,1398,1429],[1,1420,1540,1.6],[1,1645,1755],[-1,1735,1839,1.6],[1,1941,2034],[1,2274,2523],[-1,2361,2458,1.6],[1,2603,2677],[-1,2718,2748],[1,2740,2842,1.6],[-1,2832,2858],[1,2858,2931,1.6],[-1,2950,3033],[1,3300,3325],[-1,3333,3353],[1,3367,3392],[-1,3388,3494,1.6],[1,3792,3884],[-1,3908,4108],[1,4108,4148],[-1,4139,4230,1.6],[1,4227,4284],[-1,4277,4392,1.6],[1,4403,4500],[1,4678,4833],[-1,4678,4761]],
    'canada':[[1,247,288],[-1,309,401],[1,426,482],[-1,724,753],[1,768,813],[-1,784,859],[1,1242,1299],[-1,1305,1345],[1,1403,1444],[-1,2011,2034],[1,2048,2098],[-1,2671,2732],[1,2778,2838],[-1,3899,3915],[1,3925,3948],[-1,3978,4022]],
    'interlagos':[[1,275,371],[-1,369,437],[1,447,762],[-1,720,845,1.6],[1,1327,1428],[-1,1395,1489,1.6],[1,1493,1600,2],[-1,1630,1712,1.6],[-1,1956,2013],[-1,2094,2137],[1,2147,2273,2],[-1,2243,2343],[1,2365,2516,1.7],[-1,2512,2602],[-1,2631,2763],[1,2746,2780],[1,2837,3009,2.1],[-1,3024,3084],[1,3162,3362,1.6],[-1,3203,3228],[-1,3243,3333],[1,3606,3666]],
    'spa':[[-1,238,268],[1,270,407],[1,898,942],[-1,946,1095],[1,995,1178],[-1,1187,1283],[1,2155,2253],[-1,2243,2327],[1,2312,2406],[-1,2397,2565],[1,2425,2492],[1,2560,2666],[1,2788,2858],[-1,2832,3012],[1,2983,3066],[-1,3060,3137],[1,3147,3190],[-1,3195,3292],[-1,3537,3636],[1,3628,3748],[-1,3750,3908],[1,3857,4011],[-1,3994,4095],[1,4256,4590],[-1,4310,4450],[-1,4590,4655],[1,4736,4776],[-1,4767,4865],[1,4850,4977],[-1,4969,5163],[1,5085,5560],[1,6038,6090],[-1,6112,6175],[-1,6325,6364],[1,6525,6688],[-1,6596,6617],[-1,6688,6773]],
    'suzuka':[[-1,364,418],[1,441,488,2],[-1,511,580],[1,604,666,2],[1,797,840],[-1,881,944],[1,973,1002],[1,1033,1135],[-1,1176,1333],[1,1330,1366],[1,1434,1497],[-1,1513,1560],[-1,1978,2000],[1,2013,2114,2],[-1,2134,2177],[1,2173,2239],[-1,2459,2505],[1,2582,2651],[-1,2652,2720],[-1,3229,3320],[1,3480,3529],[-1,3546,3612,2],[1,3636,3711],[-1,3786,3868,2],[1,4632,4680],[-1,4756,4889,2],[-1,5076,5095],[1,5124,5152],[-1,5154,5225]],
    'barcellona':[[1,468,686],[-1,691,755],[1,778,849],[-1,918,1250],[1,1320,1535],[-1,1548,1780],[1,1778,1845],[-1,1855,1968],[1,1960,2051],[-1,2052,2130],[-1,2350,2402],[1,2390,2460],[-1,2455,2539],[1,2548,2685],[-1,2695,2818],[1,2832,2975],[-1,3075,3325],[1,3335,3552],[-1,3555,3742],[1,3735,3872],[-1,3887,4081],[1,4011,4145],[-1,4169,4290],[1,4280,4422]]
}
TOGLI={'redbullring':[[-1,877]],'hockenheim':[[1,310],[-1,2660],[1,3309],[1,4177],[1,4240]]}
METTI={'redbullring':[[-1,316,336],[1,345,412]],'hockenheim':[[1,299,361,3],[1,362,428,1.5],[-1,2682,2720],[1,3085,3235],[1,4172,4253]]}
TIPICHE={'lemans':1.3,'monza':1.2,'imola':1.2,'canada':1.1,'interlagos':1.3,'spa':1.5,'suzuka':1.1,'barcellona':1.5} # larghezza di quelli letti a occhio, quando non è scritta
BLOCCHI={'lemans':1.7,'monza':2.1,'imola':.8,'canada':1.3,'interlagos':1.25,'spa':2.4,'suzuka':.85,'barcellona':1.75} # metri di un blocco, dove il lettore non lo misura bene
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
# foto chieste a un servizio a quadri: `chiede(i,j)` dà l'indirizzo del quadro, `m` i metri di un quadro, `da` lo 0 dei quadri
# (in alto a sinistra), `sist` le coordinate del servizio. I quadri restano nella cartella: la seconda volta non si scaricano
def quadri(nome,epsg,sist,m,da,chiede):
    def leggi_foto(X,Y):
        from PIL import Image
        import io
        if sist!=epsg:
            from pyproj import Transformer
            X,Y=Transformer.from_crs(epsg,sist,always_xy=True).transform(X,Y)
        os.makedirs(nome,exist_ok=True);u=(X-da[0])/m;v=(da[1]-Y)/m;i,j=np.floor(u).astype(int),np.floor(v).astype(int);S=np.zeros(X.shape+(3,),'u1')
        def uno(q):
            f=os.path.join(nome,'%d_%d.jpg'%q)
            if not os.path.exists(f):
                for prova in range(4):
                    try:
                        with urlopen(chiede(*q),timeout=60) as r: b=r.read()
                        Image.open(io.BytesIO(b)).load();open(f,'wb').write(b);break
                    except Exception as e: errore=e
                else: raise RuntimeError(str(errore)+' '+chiede(*q))
            im=np.asarray(Image.open(f).convert('RGB'));h=(i==q[0])&(j==q[1]);z=len(im)
            S[h]=np.stack([mc(im[...,k],[(v[h]-q[1])*z-.5,(u[h]-q[0])*z-.5],order=1,mode='nearest') for k in range(3)],-1)
        with ThreadPoolExecutor(4) as ex: list(ex.map(uno,sorted(set(zip(i.ravel().tolist(),j.ravel().tolist())))))
        return S
    return leggi_foto
WMS=lambda base,q,m=200,z=1000:lambda i,j:base+f'&BBOX={i*m},{-(j+1)*m},{(i+1)*m},{-j*m}&WIDTH={z}&HEIGHT={z}&'+q
MONDO=20037508.342789244
def mattonelle(nome,epsg,zoom,url): return quadri(nome,epsg,3857,2*MONDO/2**zoom,(-MONDO,MONDO),lambda i,j:url.format(z=zoom,x=i,y=j))
GET='SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&STYLES=&FORMAT=image/jpeg'
SPA='https://geoservices.wallonie.be/arcgis/rest/services/IMAGERIE/%s/MapServer/export?f=image&format=jpg'%os.environ.get('ANNO_SPA','ORTHO_2025_PRINTEMPS')
FOTO={
    'spa':quadri('spa-'+os.environ.get('ANNO_SPA','ORTHO_2025_PRINTEMPS'),31370,31370,200,(0,0),lambda i,j:SPA+f'&bbox={i*200},{-(j+1)*200},{(i+1)*200},{-j*200}&bboxSR=31370&imageSR=31370&size=1000,1000'),
    'barcellona':quadri('barcellona',25831,25831,200,(0,0),WMS('https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?'+GET,'LAYERS=ortofoto_25cm_color_2025&SRS=EPSG:25831')),
    'hockenheim':quadri('hockenheim',25832,25832,200,(0,0),WMS('https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?'+GET,'LAYERS=IMAGES_DOP_20_RGB&SRS=EPSG:25832')),
    'redbullring':mattonelle('redbullring',25833,19,'https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg'),
    'suzuka':mattonelle('suzuka',32653,18,'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'),
    'monza':quadri('monza',32632,32632,200,(0,0),lambda i,j:f'https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/Ortofoto2021/ImageServer/exportImage?f=image&format=jpg&bbox={i*200},{-(j+1)*200},{(i+1)*200},{-j*200}&bboxSR=32632&imageSR=32632&size=1000,1000'),
    'imola':quadri('imola',25832,25832,200,(0,0),WMS('https://servizigis.regione.emilia-romagna.it/wms/agea2023_rgb?'+GET,'LAYERS=Agea2023_RGB&SRS=EPSG:25832')),
    'canada':quadri('canada',32188,3857,200,(0,0),WMS('https://servicesmatriciels.mern.gouv.qc.ca/erdas-iws/ogc/wms/Inventaire_Ecoforestier?'+GET,'LAYERS=Inventaire_Ecoforestier&SRS=EPSG:3857')),
    'interlagos':quadri('interlagos',31983,31983,200,(0,0),WMS('https://raster.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/wms?'+GET,'LAYERS=MOSAICO_ORTO_RGB_10CM_20CM&SRS=EPSG:31983')),
    **{k:dop for k in('nurburgring',)+LUNGHE}
}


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
def leggi(S,mez,sposta,ds,blu=False,LAT0=-24.,dl=.1,dentro=-1.8,fuori=2.6):
    N=len(S);nl=S.shape[1];OFF=np.arange(dentro,fuori,.1);esce=[]
    for lato in(1,-1):
        l=(mez[:,None]+OFF)*lato+sposta[:,None];j=(l-LAT0)/dl;j0=np.clip(j.astype(int),0,nl-2);f=(j-j0)[...,None];r=np.arange(N)[:,None]
        Q=S[r,j0]*(1-f)+S[r,j0+1]*f;Q[np.abs(l)>-LAT0-.1]=0
        R,G,B=Q[...,0],Q[...,1],Q[...,2]
        if blu: R,G,B=B,(G+R)/2,R # blocchi azzurri: l'azzurro al posto del rosso
        forza=np.clip((R-np.maximum(G,B))/np.maximum(R,1)/.12,0,2)*(R>40)*((G-B)<(.3 if blu else .10)*R)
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


FOTO['lemans']=None
def misura(id):
    if id=='lemans': # solo lettura a occhio
        D=pista(id);P=np.array(D['P']);C=sorted([[q[0],float(q[1]),float(q[2]),TIPICHE[id]] for q in TUTTI[id]],key=lambda q:q[1])
        return {'cordoli':[[*q,dove(P,D['passo'],q)] for q in C],'buio':[],'colore':BLOCCHI[id],'certa':True}
    D=pista(id);P=np.array(D['P']);n=len(P);N=n*PER;ds=D['passo']/PER;porta=posto(id,D)
    t=np.arange(N)/PER;I=lambda j:np.interp(t,np.arange(n+1),np.r_[P[:,j],P[0,j]])
    X,Y=porta(I(0)[:,None]+I(2)[:,None]*LATO+1j*(I(1)[:,None]+I(3)[:,None]*LATO));S=FOTO[id](X,Y)
    mez=I(4)
    if D.get('mappa'): c,w=np.zeros(N),mez
    else: c,w=bordi(S,P[:,4]);print(id,'strada nella foto: spostata di',np.percentile(np.abs(c),[50,95]).round(1),'m, larga',np.percentile(2*w,[5,50,95]).round(1))
    C=leggi(S.astype('f4'),w,c,ds,id in AZZURRI);b=buio(S,w,c,ds);v=[q for q in C if q[5]]
    tipica=float(np.median([q[3] for q in C if q[3]>.6])) # dove il rosso è troppo debole per misurarne la larghezza
    for q in C: q[3]=round(q[3] if q[3]>.6 else tipica,2)
    if id in TUTTI: C=[];tipica=TIPICHE[id]
    C=[q for q in C if not any(q[0]==l and q[1]<=m<=q[2] for l,m in TOGLI.get(id,[]))]
    C=sorted(C+[[q[0],float(q[1]),float(q[2]),q[3] if len(q)>3 else round(tipica,2),0,0] for q in TUTTI.get(id,[])+METTI.get(id,[])],key=lambda q:q[1])
    print(id,len(C),'cordoli,',round(sum(q[2]-q[1] for q in C)),'m; lunghi',np.percentile([q[2]-q[1] for q in C],[5,50,95]).round(),'larghi',np.percentile([q[3] for q in C],[5,50,95]).round(2),'rosso più bianco',np.median([q[5] for q in v]),'m; al buio',sum(q[2]-q[1] for q in b),'m')
    if os.environ.get('VEDI'): # la foto raddrizzata con sopra le misure, per controllare a occhio
        im=S.copy()
        for q in C:
            for k in range(int(q[1]/ds),int(q[2]/ds)):
                for d in(-2,3):
                    j=int((q[0]*(w[k]+d)+c[k]+24)*10);im[k,j:j+3]=(0,60,255)
        np.save('vista-'+id+'.npy',im)
    C=[[*q[:4],dove(P,D['passo'],q)] for q in C]
    for q in C: # attaccato a uno d'uscita (cambia solo la larghezza): è ancora uscita
        if q[4]==2 and any(p[0]==q[0] and p[4]==1 and 0<=q[1]-p[2]<3 for p in C): q[4]=1
    return {'cordoli':C,'buio':b,'colore':round(BLOCCHI.get(id) or float(np.median([q[5] for q in v]))/2,2),'certa':True}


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
// metri, 0 interno 1 uscita 2 entrata]; buio: [lato, da, a], tratti coperti da alberi; colore: metri di un blocco colorato;
// certa: la linea del gioco è quella della foto, quindi dove non si vede un cordolo non c'è.
// Foto (dati elaborati): ©GeoBasis-DE / LVermGeoRP, dl-de/by-2-0 (www.lvermgeo.rlp.de), le tre Nürburgring; LGL-BW,
// dl-de/by-2-0 (www.lgl-bw.de), Hockenheim; SPW (geoportail.wallonie.be), Spa; Institut Cartogràfic i Geològic de
// Catalunya, Barcellona; IGN BD ORTHO, Le Mans; basemap.at, Red Bull Ring; GSI Japan (maps.gsi.go.jp), Suzuka; Agea 2021,
// Regione Lombardia, Monza; Agea 2023 Regione Emilia-Romagna, Imola; Gouvernement du Québec, Montréal; GeoSampa, Interlagos.
/* prettier-ignore */
export const MISURE = {
"""+''.join(f"  '{k}': {{ cordoli: {riga(v['cordoli'])}, buio: {riga(v['buio'])}, colore: {v['colore']}, certa: {str(v['certa']).lower()} }},\n" for k,v in tutte.items())+'};\n')
