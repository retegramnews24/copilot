# Aston Martin Valkyrie, la voce del V12 per il gioco, approvata dal proprietario il 1 gennaio 2027 (docs/binotto-gt.md, «Hypercar»).
# Parte da un V12 a 65 gradi registrato davvero, «Ferrari F456.wav» di djbono (freesound.org/s/18771, Sampling+ 1.0), da scaricare a parte:
#   python3 blender/valkyrie_voce.py <F456.wav, mono 44100> <cartella di uscita>     (numpy, scipy e ffmpeg; 4 processi insieme, circa 1 minuto)
# I pezzi si portano a giri costanti; a bordo prendono note, soffio e saturazione misurati sulla Valkyrie vera, da fuori il timbro e' una stima (FUO).
# valkyrie_voce.json: le misure (dB di ogni multiplo di mezzo giro, e soffio, per regime) e i giri della registrazione nel tempo.
import json,os,subprocess,sys,tempfile
from multiprocessing import Pool
import numpy as np,scipy.io.wavfile as w,scipy.signal as sg
FS=44100;H=np.arange(1,121)/2
BB=np.array([60,100,160,250,400,630,1000,1600,2500,4000,6300,10000,15000]);NF=32768;ff=np.fft.rfftfreq(NF,1/FS);df=ff[1]
def spettro(y):
    n=int(.5*FS);W=np.hanning(n);return np.mean([abs(np.fft.rfft(y[i:i+n]*W,NF))**2 for i in range(0,len(y)-n+1,n//2)],0)/n
def leggi(P,fo):
    tot=P[(ff>60)&(ff<16000)].sum();pk=np.array([P[abs(ff-h*fo)<3].max() if h*fo<16000 else 1e-20 for h in H]);o=(ff/fo*2)%1;tra=(o>.28)&(o<.72)
    bb=[np.median(P[(ff>=a)&(ff<b)&tra])*1.44/tot for a,b in zip(BB,BB[1:])];return 10*np.log10(pk/tot+1e-12),10*np.log10(np.array(bb)+1e-15)
J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'valkyrie_voce.json')));cen=np.sqrt(BB[:-1]*BB[1:]);lb=np.log2(cen);G={}
D={(int(k[:3]=='gas'),int(k[4:])):(np.array(v['note']),np.array(v['soffio'])) for k,v in J['misure'].items()}
def apri(file):
    _,x=w.read(file);x=x/32768
    for n,v in J['giri'].items(): a=int(v['inizio']*FS);G[n]=(x[a:a+int(round(v['durata']*FS))],np.arange(len(v['giri']))*v['passo'],np.array(v['giri']))
PZ={1:[('sotto1',4.9,6.65),('dietro1',8.4,10.95),('sotto2',4.4,6.15),('dietro2',3.7,5.4)],0:[('sotto1',6.75,7.9),('dietro1',11.1,12.3),('sotto2',6.3,7.1),('dietro2',5.55,6.6)]}
def pezzo(n,a,b,rpm):
    y,t,g=G[n];T=np.arange(len(y))/FS;f=np.interp(T,t,sg.savgol_filter(sg.medfilt(g,9),31,2))/120;m=(T>=a)&(T<b);ph=np.cumsum(f[m])/FS;x=y[m]
    nc=int(ph[-1]-ph[0]);p=ph[0]+np.arange(int(nc*120/rpm*FS))*rpm/120/FS;u=sg.resample_poly(x,4,1);z=np.interp(np.interp(p,ph,np.arange(len(x)))*4,np.arange(len(u)),u)
    e=np.sqrt(sg.filtfilt(*sg.butter(1,3.,fs=FS),z*z).clip(1e-10));return z/e
def sat(y,cr):
    y=y/y.std();lo,hi=.2,14.
    for _ in range(16):
        g=(lo*hi)**.5;z=np.tanh(g*y/3);z/=z.std()
        if np.percentile(abs(z),99.9)>cr: lo=g
        else: hi=g
    return z
def misura(gas,r):
    K=sorted(k[1] for k in D if k[0]==gas);q=min(max(r,K[0]),K[-1]);a=max(k for k in K if k<=q);b=min(k for k in K if k>=q);u=0 if a==b else (q-a)/(b-a);return [(1-u)*x+u*y for x,y in zip(D[gas,a],D[gas,b])]
FUO=np.array([-34,-28,-19,-12,-5.5,-4.5,-6,-9,-13,-18,-24,-34.])
def eq(y,rpm,gas,serie):
    c=rpm/60;N=len(y);ff=np.fft.rfftfreq(N,1/FS);X=np.fft.rfft(y);GT=np.zeros(len(ff));cr=1.9 if serie=='aston-bordo' and gas else 2.3 if serie=='aston-bordo' else 2.5 if gas else 3.
    if serie=='aston-bordo':
        n0,b0=misura(gas,rpm);n0=n0.copy();b0=b0.copy();n0[H<1.25]-=3;b0+=np.interp(lb,np.log2([80,200,400]),[-4,-1,0])
        for it in range(9):
            z=sat(np.fft.irfft(X*10**(GT/20),N),cr);L,F=leggi(spettro(np.tile(z,2)[:max(N,int(.8*FS))]),c);g=np.interp(np.log2(ff+1),lb,np.clip(b0-F,-12,9)*.6)
            for h,l,l0 in zip(H,L,n0):
                if h*c>4500: break
                s=min(5.,.13*c);i0,i1=np.searchsorted(ff,[h*c-4*s,h*c+4*s]);m=np.exp(-.5*((ff[i0:i1]-h*c)/s)**2);g[i0:i1]=g[i0:i1]*(1-m)+m*np.clip(l0-l,-12,9)*.6
            GT=np.clip(GT+g,-45,40);GT[ff<50]=-60
        e=(np.abs(L-n0)[n0>-24].mean(),np.abs(F-b0)[:10].mean())
    else:
        s=(rpm/8400)**.5;xs=np.log2(cen*s);T=FUO+(0 if gas else np.interp(lb,np.log2([300,2000]),[3,-6]))
        for it in range(7):
            z=sat(np.fft.irfft(X*10**(GT/20),N),cr);P=spettro(np.tile(z,2)[:max(N,int(.8*FS))]);f=np.fft.rfftfreq(32768,1/FS);E=np.array([10*np.log10(P[(f>=a*s)&(f<b*s)].sum()/P[f>50].sum()) for a,b in zip(BB,BB[1:])])
            GT=np.clip(GT+np.interp(np.log2(ff+1),xs,np.clip(T-E,-12,10)*.6),-45,30);GT[ff<50]=-60
        e=(0,np.abs(E-T).mean())
    return z,e
def anello(serie,rpm,gas,uscita):
    cic=round(3*rpm/120);per=120/rpm*FS;n=int(round(cic*per));serve=n+int(.26*FS);out=None;k=0;C=int(min(.1,8*120/rpm)*FS);L=PZ[gas];o={'aston':[1,3,0,2],'aston-bordo':[0,2,1,3]}[serie];P={};E=[]
    while out is None or len(out)<serve:
        i=o[k%4];k+=1
        if i not in P: P[i],e=eq(pezzo(*L[i],rpm),rpm,gas,serie);E.append(e)
        y=P[i]
        if k>4: y=y[int(per)*((k*7)%11):]
        if out is None: out=y.copy();continue
        q=max(range(0,int(per),3),key=lambda q:np.dot(out[-C:],y[q:q+C]));y=y[q:];r=np.linspace(0,np.pi/2,C);out=np.r_[out[:-C],out[-C:]*np.cos(r)+y[:C]*np.sin(r),y[C:]]
    out=out[:serve];out=out/out.std()*.2;out=np.clip(out,-.97,.97);nome='%s-%d-%s'%(serie,rpm,'gas' if gas else 'via')
    with tempfile.TemporaryDirectory() as d:
        w.write(d+'/a.wav',FS,(out*32767).astype('int16'));subprocess.run(['ffmpeg','-y','-v','error','-i',d+'/a.wav','-c:a','libmp3lame','-b:a','80k',os.path.join(uscita,nome+'.mp3')],check=True)
    print(nome,'scarto note %.1f soffio %.1f'%tuple(np.mean(E,0)),'cresta %.1f'%(abs(out).max()/out.std()),'giunte',k,flush=True)
if __name__=='__main__':
    R=[(s,r,g,sys.argv[2]) for s in('aston','aston-bordo') for g,rr in((1,(2000,3200,4400,5200,6000,6700,7300,7900,8400)),(0,(2000,3200,4500,5500,6500,7300,8400))) for r in rr]
    with Pool(4,apri,(sys.argv[1],)) as p: p.starmap(anello,R,1)
