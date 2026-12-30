# Binotto GT: i lati della strada copiati dalla foto aerea, dove devono essere identici al vero (docs/binotto-gt.md, «Eau
# Rouge»). Scrive public/binotto-gt/fuori-pista.js (muri veri e asfalto o erba, in metri dal bordo della strada) e
# public/binotto-gt/models/<pista>-fuori.png: il disegno per terra (onde dipinte, righe, corsia d'uscita dei box) con pochi
# colori fissi. Foto: Service public de Wallonie (SPW), primavera 2025, 20 cm a punto (dati elaborati).
# Serve quello di cordoli-piste.py, più pillow. Uso, dalla cartella del repo:
#   python scripts/fuori-pista.py <cartella delle foto>   poi: npm run stamp
import json,os,runpy,sys
import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter as uf

RADICE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=runpy.run_path(os.path.join(RADICE,'scripts/cordoli-piste.py'),run_name='x')
PX=.2;FONDO=36. # metri di un punto del disegno; metri di lato disegnati
# da, a: metri dal traguardo. muro: [metro, distanza dal bordo della strada] letti sulla foto; gomme: dove il muro è di
# blocchi rossi e gialli; verde: dove è verde; resto guardrail. forza: [lato, da, a, da d, a d, colore] dove la foto è
# coperta (case, ombre degli alberi, auto ferme)
ZONE={'spa':{
    1:{'da':780,'a':1480,
       'muro':[[780,17.4],[900,17.3],[924,14.6],[942,9],[955,11.2],[970,16],[979,23.6],[1074,24],[1078,29],[1089,28.6],[1100,28],[1113,29.6],[1140,33.6],[1168,32],[1180,29.4],[1192,25.6],[1204,22.8],[1215,20.4],[1240,16.2],[1264,13.2],[1284,10.4],[1310,8],[1326,7.2],[1352,4.6],[1370,3.6],[1480,3.6]],
       'gomme':[[980,1074],[1076,1215]],'verde':[[1215,1350]]},
    -1:{'da':826,'a':1440,
       'muro':[[826,9],[877,9],[916,6.4],[932,6.6],[940,8.4],[960,16],[980,20.4],[1000,21.6],[1012,21],[1030,18.6],[1050,15],[1070,11],[1090,9.4],[1110,8.4],[1124,8.4],[1140,18],[1158,21],[1200,21.2],[1260,21.8],[1290,20.4],[1316,16.6],[1326,15.6],[1330,19.5],[1336,18],[1346,13.2],[1360,9.6],[1376,8],[1388,6],[1410,4],[1440,3.2]],
       'gomme':[[1158,1326],[1328,1388]],'verde':[]},
    'corsia':-1, # da che lato passa la corsia dei box
    'forza':[[-1,820,938,0,36,'asfalto'],[-1,1395,1440,0,36,'asfalto'],[1,1310,1480,0,36,'erba'],[-1,1195.7,1274.7,0,2.7,'verde'],[1,903,928,0,2.4,'verde']],
    # i cordoli li disegna il gioco: sotto si continua il colore che c'è dietro ([lato, da, a, largo])
    'cordoli':[[1,897,943,2.6],[1,925,943,5.2],[1,994,1181,2.1],[-1,944,1097,2.2],[-1,1186,1286,1.7]]
}}
# colore nella foto → colore nel gioco (e se ci si guida come sull'asfalto)
TINTE={
    'asfalto':([[128,122,122],[150,143,140],[112,108,112],[138,126,98]],'#77787b',1),
    'scuro':([[66,74,90],[80,82,90]],'#45484f',1),
    'bianco':([[226,220,218],[205,198,196]],'#eceae4',1),
    'rosso':([[218,118,104],[205,98,90],[196,122,122],[212,142,138]],'#cf4a3c',1),
    'rosa':([[226,186,184]],'#dba9a2',1),
    'giallo':([[240,230,170],[232,218,150]],'#f2dc6a',1),
    'panna':([[232,222,196]],'#efe6c4',1),
    'verde':([[84,190,170],[70,170,150]],'#35b39a',1),
    'erba':([[66,96,74],[84,104,70],[50,78,60],[110,118,84]],'#54903e',0),
    'terra':([[176,158,130]],'#a8946c',0)
}
NOMI=list(TINTE)

def corsia(id): return M['nodo']("import { pathToFileURL } from 'node:url';process.stdout.write(JSON.stringify((await import(pathToFileURL(process.argv[1]).href)).BOX[process.argv[2]][3]));",os.path.join(RADICE,'public/binotto-gt/circuiti.js'),id)

def lab(c):
    c=np.asarray(c,float)/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/[.95,1,1.09]
    f=np.cbrt(np.maximum(c,1e-4));return np.stack([.6*(116*f[...,1]-16),500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1) # la luce conta meno

def fai(id,Z):
    D=M['pista'](id);P=np.array(D['P']);n=len(P);PER=M['PER'];N=n*PER;ds=D['passo']/PER;porta=M['posto'](id,D);L=M['LATO']
    I=lambda j,t:np.interp(t,np.arange(n+1),np.r_[P[:,j],P[0,j]]);t=np.arange(N)/PER
    S=M['FOTO'][id](*porta(I(0,t)[:,None]+I(2,t)[:,None]*L+1j*(I(1,t)[:,None]+I(3,t)[:,None]*L)));c,w=M['bordi'](S,P[:,4])
    da=min(Z[l]['da'] for l in(1,-1));a=max(Z[l]['a'] for l in(1,-1));s=np.arange(da,a,PX)+PX/2;u=s/D['passo'];C=np.interp(s/ds,np.arange(N),c);W=np.interp(s/ds,np.arange(N),w)
    d=np.arange(0,FONDO,PX)+PX/2;fogli=[];esce={}
    rif=np.vstack([lab(TINTE[k][0]) for k in NOMI]);chi=np.concatenate([[i]*len(TINTE[k][0]) for i,k in enumerate(NOMI)])
    for lato in(1,-1):
        l=lato*(W[:,None]+d)+C[:,None];Q=M['FOTO'][id](*porta(I(0,u)[:,None]+I(2,u)[:,None]*l+1j*(I(1,u)[:,None]+I(3,u)[:,None]*l))).astype('f4')
        q=chi[((lab(Q)[:,:,None]-rif)**2).sum(-1).argmin(-1)]
        for m in(3,5): # via i puntini: vale il colore più comune attorno
            q=np.stack([uf((q==k).astype('f4'),(m*2-1,m)) for k in range(len(NOMI))]).argmax(0)
        riga=int(.6/PX);q[:,:riga]=q[:,riga:riga+1] # la riga bianca la disegna la strada
        for lt,x,y,largo in Z['cordoli']:
            if lt==lato: m=(s>=x)&(s<=y);j=int(largo/PX);q[m,:j]=q[m,j:j+1]
        for lt,x,y,p,r,k in Z['forza']:
            if lt==lato: q[np.ix_((s>=x)&(s<=y),(d>=p)&(d<=r))]=NOMI.index(k)
        z=Z[lato];muro=lambda m:np.interp(m,*np.array(z['muro']).T)
        if lato==Z.get('corsia'): # la corsia dei box la disegna il gioco (BOX in circuiti.js): via righe e ombre della foto
            C_=np.array(corsia(id));m=(s>=938)&(s<=C_[-1,0]);q[m[:,None]&(d>np.interp(s,C_[:,0],C_[:,1])[:,None]-.7)&(d<muro(s)[:,None]+1)]=NOMI.index('asfalto')
        fogli.append(q)
        liscio=np.array([TINTE[k][2] for k in NOMI])[q];fasce=[]
        for m in range(z['da'],z['a']+1,4):
            i=min(len(s)-1,int((m-da)/PX));r=liscio[max(0,i-5):i+6].mean(0)>.5;r=np.r_[0,r&(d<muro(m)+1),0].astype(int);x=np.flatnonzero(np.diff(r))
            v=[(round(float(p*PX),1),round(float(e*PX),1)) for p,e in zip(x[::2],x[1::2]) if (e-p)*PX>=.8];fasce.append([k for p in v for k in p])
        esce[lato]={'da':z['da'],'a':z['a'],'muro':[round(float(muro(m)),1) for m in range(z['da'],z['a']+1,2)],'gomme':z['gomme'],'verde':z['verde'],'liscio':fasce}
    # una metà per lato: colonne lungo la strada, righe verso fuori
    im=Image.fromarray(np.vstack([f.T for f in fogli]).astype('u1'),'P');im.putpalette([int(TINTE[k][1][i:i+2],16) for k in NOMI for i in(1,3,5)])
    nome=f'{id}-fuori.png';im.save(os.path.join(RADICE,'public/binotto-gt/models',nome),optimize=True,bits=4)
    print(id,im.size,os.path.getsize(os.path.join(RADICE,'public/binotto-gt/models',nome))//1024,'KB',{k:round(float(np.mean([(f==i).mean() for f in fogli])),3) for i,k in enumerate(NOMI)})
    return {'da':da,'a':a,'fondo':FONDO,'disegno':nome,'sx':esce[1],'dx':esce[-1]}

if __name__=='__main__':
    if len(sys.argv)<2: sys.exit('uso: python scripts/fuori-pista.py <cartella delle foto>')
    os.chdir(sys.argv[1]);T={k:fai(k,z) for k,z in ZONE.items()}
    with open(os.path.join(RADICE,'public/binotto-gt/fuori-pista.js'),'w',newline='\n',encoding='utf8') as f:
        f.write("""// Binotto GT, i lati della strada copiati dalla foto aerea (docs/binotto-gt.md, «Eau Rouge»): file scritto da
// scripts/fuori-pista.py, non si modifica a mano. Metri dal traguardo; `muro`: distanza dal bordo della strada, ogni 2 m;
// `gomme` e `verde`: da, a dei muri di blocchi rossi e gialli e di quelli verdi (gli altri sono guardrail); `liscio`: ogni
// 4 m, da, a dell'asfalto (il resto è erba). Il disegno per terra è in models/. Foto: Service public de Wallonie (SPW),
// primavera 2025, dati elaborati.
/* prettier-ignore */
export const FUORI = {
"""+''.join(f'  {k}: {json.dumps(v,separators=(",",":"))},\n' for k,v in T.items())+'};\n')
