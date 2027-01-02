# Toyota TR010 Hybrid, la voce del V6 a 90 gradi per il gioco (docs/binotto-gt.md, «Hypercar»).
# Parte da un V6 a 90 gradi registrato davvero, «DeLorean DMC-12 (V6 PRV engine)» di SkyernAklea (freesound.org/s/623436, CC BY 4.0), da scaricare a parte:
#   python3 blender/toyota_voce.py <623436.wav, mono 44100> <cartella di uscita>     (numpy, scipy e ffmpeg; 4 processi insieme, circa 1 minuto)
# I pezzi si portano a giri costanti; l'equilibrio tra le note e' quello misurato sulla registrazione (scoppi irregolari, 90 e 150 gradi), steso fino a 7.800 giri.
# L'andamento dal grave all'acuto (ARIA) e' una stima: della Toyota vera non c'e' una registrazione libera da misurare.
# toyota_voce.json: dB di ogni multiplo di mezzo giro rispetto ai vicini e giri della registrazione nel tempo.
import json,os,subprocess,sys,tempfile
from multiprocessing import Pool
import numpy as np,scipy.io.wavfile as w,scipy.signal as sg
FS=44100;H=np.arange(1,121)/2
BB=np.array([60,100,160,250,400,630,1000,1600,2500,4000,6300,10000,15000]);NF=32768;ff=np.fft.rfftfreq(NF,1/FS);lb=np.log2(np.sqrt(BB[:-1]*BB[1:]))
J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'toyota_voce.json')));ORD=np.array(J['note']);G={}
def spettro(y):
    n=int(.5*FS);W=np.hanning(n);return np.mean([abs(np.fft.rfft(y[i:i+n]*W,NF))**2 for i in range(0,len(y)-n+1,n//2)],0)/n
def leggi(P,fo):
    tot=P[(ff>60)&(ff<16000)].sum();pk=np.array([P[abs(ff-h*fo)<3].max() if h*fo<16000 else 1e-20 for h in H]);o=(ff/fo*2)%1;tra=(o>.28)&(o<.72)
    bb=[np.median(P[(ff>=a)&(ff<b)&tra])*1.44/tot for a,b in zip(BB,BB[1:])];return 10*np.log10(pk/tot+1e-12),10*np.log10(np.array(bb)+1e-15)
def apri(file):
    _,x=w.read(file);G['x']=x/32768.
# dove il gas e' aperto (salite) e chiuso (calate), in secondi della registrazione
PZ={1:[(34.3,36.5),(37.4,38.7),(39.4,41.2),(14.1,15.2)],0:[(45.2,48.6),(59.2,61.6),(48.4,51.6),(61.5,64.5)]}
def pezzo(a,b,rpm):
    x=G['x'];t=np.arange(len(J['giri']))*J['passo']+J['inizio'];T=np.arange(int(a*FS),int(b*FS))/FS;f=np.interp(T,t,sg.savgol_filter(sg.medfilt(J['giri'],9),21,2))/60
    u=sg.resample_poly(x[int(a*FS):int(b*FS)],4,1);c=rpm/60
    for giro in range(4):
        ph=np.cumsum(f)/FS;p=np.arange(int((ph[-1]-ph[0])/c*FS))*c/FS+ph[0];z=np.interp(np.interp(p,ph,np.arange(len(f)))*4,np.arange(len(u)),u)
        if giro==3: break
        # correzione fine: quanto scivolano le note 1,5 3 e 4,5 rispetto ai giri attesi
        q=np.arange(len(z))/FS;num=0;den=1e-12;lp=sg.butter(2,[14,9,6][giro]*c/80,fs=FS,output='sos')
        for h in(1.5,3,4.5):
            d=sg.sosfiltfilt(lp,z*np.exp(-2j*np.pi*h*c*q));s=np.r_[0,np.angle(d[1:]*np.conj(d[:-1]))]*FS/(2*np.pi*h*c);m=abs(d)**2;num=num+m*s;den=den+m
        k=int(.06*FS);e=np.convolve(num,np.ones(k)/k,'same')/np.convolve(den,np.ones(k)/k,'same');f=f*(1+np.clip(np.interp(ph,p,e),-.05,.05))
    e=np.sqrt(sg.filtfilt(*sg.butter(1,3.,fs=FS),z*z).clip(1e-10));k=int(.03*FS);return (z/e)[k:-k]
def sat(y,cr):
    y=y/y.std();lo,hi=.2,14.
    for _ in range(16):
        g=(lo*hi)**.5;z=np.tanh(g*y/3);z/=z.std()
        if np.percentile(abs(z),99.9)>cr: lo=g
        else: hi=g
    return z
AF=np.log2([50,90,180,400,630,1000,1600,2500,4000,6300,10000])
ARIA={'toyota':[-14,-4,0,0,-3,-8,-14,-21,-29,-37,-46],'toyota-bordo':[-16,-7,0,-1,-4,-6,-8,-13,-20,-28,-38]}
SOF={'toyota':[-38,-35,-35,-36,-40,-43,-44,-48,-53,-61,-67,-76],'toyota-bordo':[-41,-37,-37,-39,-39,-42,-39,-40,-45,-52,-60,-69]}
def voluto(serie,rpm,gas):
    c=rpm/60;n=np.interp(np.log2(H*c),AF,ARIA[serie])+ORD-np.where(H%1.5==0,0,5. if gas else 3.);n[H<1.25]-=4
    if not gas: n=n-np.interp(np.log2(H*c),np.log2([500,1000,3000]),[0,3,7])
    return n-10*np.log10((10**(n/10)).sum()),np.array(SOF[serie])+(0 if gas else np.interp(lb,np.log2([300,2000]),[3,-4]))
def eq(y,rpm,gas,serie):
    c=rpm/60;N=len(y);f=np.fft.rfftfreq(N,1/FS);X=np.fft.rfft(y);GT=np.zeros(len(f));cr=(2.1 if serie=='toyota-bordo' else 2.5) if gas else 2.8;n0,b0=voluto(serie,rpm,gas)
    for it in range(9):
        z=sat(np.fft.irfft(X*10**(GT/20),N),cr);L,F=leggi(spettro(np.tile(z,3)[:max(N,int(.8*FS))]),c);k=np.median((L-n0)[n0>-24]);L=L-k;F=F-k;g=np.interp(np.log2(f+1),lb,np.clip(b0-F,-12,9)*.6)
        for h,l,l0 in zip(H,L,n0):
            if h*c>4500: break
            s=min(5.,.13*c);i0,i1=np.searchsorted(f,[h*c-4*s,h*c+4*s]);m=np.exp(-.5*((f[i0:i1]-h*c)/s)**2);g[i0:i1]=g[i0:i1]*(1-m)+m*np.clip(l0-l,-12,9)*.6
        GT=np.clip(GT+g,-45,40);GT[f<40]=-60
    return z,(np.abs(L-n0)[n0>-24].mean(),np.abs(F-b0)[:10].mean())
def anello(serie,rpm,gas,uscita):
    cic=round(3*rpm/120);per=120/rpm*FS;n=int(round(cic*per));serve=n+int(.26*FS);out=None;k=0;C=int(min(.1,8*120/rpm)*FS);L=PZ[gas];o=[0,2,1,3] if serie=='toyota' else [2,0,3,1];P={};E=[]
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
    print(nome,'%.6f'%(n/FS),'scarto note %.1f soffio %.1f'%tuple(np.mean(E,0)),'giunte',k,flush=True)
if __name__=='__main__':
    R=[(s,r,g,sys.argv[2]) for s in('toyota','toyota-bordo') for g,rr in((1,(1900,2900,3900,4800,5600,6400,7100,7800)),(0,(1900,3000,4200,5400,6600,7800))) for r in rr]
    with Pool(4,apri,(sys.argv[1],)) as p: p.starmap(anello,R,1)
