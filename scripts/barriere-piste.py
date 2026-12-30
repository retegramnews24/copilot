# Binotto GT: dove le barriere vere sono guardrail e dove muretti di cemento (docs/binotto-gt.md, «Barriere»). Scrive
# public/binotto-gt/barriere-misure.js. Le mappe (OpenStreetMap tramite Overture Maps, licenza ODbL) spesso dicono solo
# «muro» senza dire di che cosa: qui valgono soltanto i tratti con scritto guardrail, new jersey o cemento. Tutto il resto
# lo decide la regola di ogni pista (barriere.js). La posizione delle barriere non cambia: qui c'è solo il tipo.
# Serve Python 3 con pyarrow, numpy, shapely e pyproj, e node. Uso, dalla cartella del repo:
#   python scripts/luoghi-piste.py scarica <cartella> infrastructure   (pochi secondi)
#   python scripts/barriere-piste.py <cartella>
#   poi: npm run stamp. Da rifare se cambia la forma o il traguardo (VIA) di una pista.
import json,math,os,re,subprocess,sys,warnings
warnings.filterwarnings('ignore')
import numpy as np,shapely as sh,pyarrow.parquet as pq
from shapely.ops import transform
radice=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv)<2: sys.exit('uso: python scripts/barriere-piste.py <cartella>')
os.chdir(sys.argv[1])
# da luoghi-piste.py: le piste del gioco (P) e il passaggio dalle coordinate geografiche alle loro (tr)
testo=open(os.path.join(radice,'scripts/luoghi-piste.py'),encoding='utf-8').read()
exec(re.search(r'^ids=.*$',testo,re.M)[0]);exec(re.search(r'^LUNGHE=.*$',testo,re.M)[0]);LUNGA='nordschleife'
C={f['properties']['id']:f['geometry']['coordinates'] for f in json.load(open('circuits.geojson'))['features']}
exec(testo[testo.index('# le piste del gioco: punti'):testo.index('def carica(k,ty)')])

OLTRE=12 # metri oltre la barriera del gioco in cui si cerca quella vera
def tipo(r):
    if r['class']=='guard_rail': return 'g'
    t=dict(r['source_tags'] or [])
    if r['class']=='jersey_barrier' or r['class']=='wall' and t.get('material')=='concrete': return 'm'
    return '?' # c'è qualcosa, ma la mappa non dice cosa
def misura(k,punti,passo):
    f=tr(k);V=[];Q=[]
    for r in pq.read_table(f'dati/{k}-infrastructure.parquet').to_pylist():
        if r['class'] not in('guard_rail','jersey_barrier','wall','retaining_wall','barrier'): continue
        g=transform(f,sh.force_2d(sh.from_wkb(r['geometry'])))
        V.append(g.exterior if g.geom_type=='Polygon' else g);Q.append(tipo(r))
    albero=sh.STRtree(V);n=len(punti);esce=[]
    for lato,l in((1,4),(-1,5)):
        T=[]
        for p in punti:
            m=p[7] if len(p)>7 else 6;a=np.array(p[:2])+np.array(p[2:4])*lato*m;b=a+np.array(p[2:4])*lato*(p[l]+OLTRE)
            raggio=sh.LineString([a,b]);d=[(sh.Point(a).distance(V[j].intersection(raggio)),Q[j]) for j in albero.query(raggio,predicate='intersects')]
            T.append(min(d)[1] if d else '?')
        # la maggioranza nei 16 m attorno, poi via i pezzetti
        L=round(16/passo);U=[]
        for i in range(n):
            v=[T[(i+j)%n] for j in range(-L,L+1)];c=max('gm?',key=v.count);U.append(c)
        tratti=[];i=0
        while i<n:
            j=i
            while j<n and U[j]==U[i]: j+=1
            tratti.append([U[i],i*passo,j*passo]);i=j
        for a,b,c in zip(tratti,tratti[1:],tratti[2:]):
            if b[0]=='?' and a[0]==c[0] and b[2]-b[1]<40: b[0]=a[0]
        uniti=[]
        for t in tratti:
            if uniti and uniti[-1][0]==t[0]: uniti[-1][2]=t[2]
            else: uniti.append(list(t))
        esce.append([[t,round(a),round(b)] for t,a,b in uniti if t!='?' and b-a>=30])
    return esce

riga=lambda k,e:f"  {k if '-' not in k else repr(k)}: {{ sx: {json.dumps(e[0])}, dx: {json.dumps(e[1])} }}".replace('"',"'")
righe=[]
for k in P:
    if k==LUNGA:
        # le due piste lunghe stanno una dopo l'altra: si spezza dove finisce la prima (che ha tre punti in più, il giro chiuso)
        q=P[k]['P'];tagli=[0]+[i for i in range(1,len(q)) if math.dist(q[i][:2],q[i-1][:2])>8]+[len(q)]
        pezzi=sorted(((b-a,q[a:b-3]) for a,b in zip(tagli,tagli[1:])),key=lambda x:x[0])
        assert len(pezzi)==2
        lista=[('nordschleife',pezzi[0][1]),('nurburgring-intero',pezzi[1][1])]
    else: lista=[(k,P[k]['P'])]
    for nome,punti in lista:
        e=misura(k,punti,P[k]['passo'])
        tot={t:sum(b-a for l in e for q,a,b in l if q==t) for t in 'gm'}
        giro=len(punti)*P[k]['passo']*2;print(nome,'guardrail %d%%, cemento %d%%'%(100*tot['g']/giro,100*tot['m']/giro))
        if e[0] or e[1]: righe.append(riga(nome,e))
open(os.path.join(radice,'public/binotto-gt/barriere-misure.js'),'w',encoding='utf-8',newline='\n').write('''// Binotto GT: dove la mappa dice di che cosa è fatta la barriera (docs/binotto-gt.md, «Barriere»). File scritto da
// scripts/barriere-piste.py, non si modifica a mano. Dati © OpenStreetMap contributors e Overture Maps Foundation,
// licenza ODbL 1.0 (openstreetmap.org/copyright). Per lato: [g guardrail o m muretto di cemento, da, a] in metri dal
// traguardo.
// prettier-ignore
export const MISURE = {
'''+',\n'.join(righe)+'\n};\n')
