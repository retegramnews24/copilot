# Genesis GMR-001, la voce del V8 biturbo per il gioco (docs/binotto-gt.md, «Hypercar»).
# Parte da un V8 ad albero piatto registrato davvero sotto sforzo, «ferrari355underhood4.mp3» di enginemusic (freesound.org/s/43484, CC BY 3.0), da scaricare a parte:
#   python3 blender/genesis_voce.py <43484.wav, mono 44100> <cartella di uscita>     (numpy, scipy e ffmpeg; 4 processi insieme)
# Gli attrezzi sono quelli di toyota_voce.py. L'equilibrio tra le note (NOTE) e il soffio (SOF) sono misurati su un filmato ufficiale dell'auto vera a Le Mans
# (newsroom.genesis.com), usato solo come metro: da bordo comanda la nota di una bancata (2 volte i giri), da fuori quella di tutti gli scoppi (4 volte).
import sys
from multiprocessing import Pool
import numpy as np,scipy.io.wavfile as w,scipy.signal as sg
import toyota_voce as T
FS,H,G=T.FS,T.H,T.G
# accelerazioni (1) e rilasci (0), in secondi della registrazione
T.PZ={1:[(4.45,6.95),(7.85,10.3),(1.85,4.0),(.1,1.6)],0:[(10.9,12.9),(12.3,14.5),(15.55,17.9),(11.6,13.6)]}
def segui():  # giri della registrazione: la nota piu' forte e' sempre 2 volte i giri, fra 140 e 270 Hz
    x=G['x'];f,t,Z=sg.spectrogram(x,FS,nperseg=4096,noverlap=4096-441,nfft=32768);s=np.zeros((len(t),0));C=np.arange(70,135,.25);P=10*np.log10(Z+1e-13)
    S=sum(g*np.stack([np.interp(h*C,f,P[:,k]) for k in range(len(t))]) for h,g in((2,1.),(4,.6),(5.5,.3),(6,.5),(8,.4)))
    v=S[0].copy();B=[];L=np.arange(len(C));m=4
    for r in S[1:]:  # il percorso migliore, senza salti
        V=np.stack([np.r_[np.full(max(0,-d),-1e9),v[max(0,d):len(v)+min(0,d)],np.full(max(0,d),-1e9)]-.6*abs(d) for d in range(-m,m+1)]);k=V.argmax(0);B.append(L+k-m);v=V.max(0)+r
    i=int(v.argmax());o=[i]
    for b in B[::-1]: i=int(np.clip(b[i],0,len(C)-1));o.append(i)
    G['t'],G['c']=t,sg.savgol_filter(C[o[::-1]],15,2)
def pezzo(a,b,rpm):
    x=G['x'];Q=np.arange(int(a*FS),int(b*FS))/FS;f=np.interp(Q,G['t'],G['c']);u=sg.resample_poly(x[int(a*FS):int(b*FS)],4,1);c=rpm/60
    for giro in range(4):
        ph=np.cumsum(f)/FS;p=np.arange(int((ph[-1]-ph[0])/c*FS))*c/FS+ph[0];z=np.interp(np.interp(p,ph,np.arange(len(f)))*4,np.arange(len(u)),u)
        if giro==3: break
        q=np.arange(len(z))/FS;num=0;den=1e-12;lp=sg.butter(2,[12,8,5][giro]*c/100,fs=FS,output='sos')
        for h in(2,4,6):  # quanto scivolano le note forti rispetto ai giri attesi
            d=sg.sosfiltfilt(lp,z*np.exp(-2j*np.pi*h*c*q));s=np.r_[0,np.angle(d[1:]*np.conj(d[:-1]))]*FS/(2*np.pi*h*c);m=abs(d)**2;num=num+m*s;den=den+m
        k=int(.06*FS);e=np.convolve(num,np.ones(k)/k,'same')/np.convolve(den,np.ones(k)/k,'same');f=f*(1+np.clip(np.interp(ph,p,e),-.04,.04))
    e=np.sqrt(sg.filtfilt(*sg.butter(1,3.,fs=FS),z*z).clip(1e-10));k=int(.03*FS);return (z/e)[k:-k]
# dB delle note: pari di scoppio, intere e mezze. Misurate a 7.900 giri, le altre stimate
def grado(h,serie):
    bordo=serie.endswith('bordo')
    if h==2: return 0. if bordo else -7.
    if h%4==0: return -8. if bordo else 0.
    if h%2==0: return -7. if bordo else -6.
    if h%1==0: return -10. if bordo else -12.
    return -9. if bordo else -13.
AF=np.log2([50,90,180,400,630,1000,1600,2500,4000,6300,10000])
ARIA={'genesis':[-12,-4,0,0,-2,-6,-11,-18,-26,-35,-45],'genesis-bordo':[-6,-1,0,-4,-9,-12,-15,-19,-25,-32,-44]}
SOF={'genesis':[-36,-33,-32,-33,-36,-39,-40,-43,-48,-56,-63,-73],'genesis-bordo':[-34,-31,-31,-32,-34,-37,-38,-40,-44,-50,-57,-68]}
def voluto(serie,rpm,gas):
    c=rpm/60;n=np.interp(np.log2(H*c),AF,ARIA[serie])+np.array([grado(h,serie) for h in H]);n[H<1]-=3
    if not gas: n=n-np.interp(np.log2(H*c),np.log2([500,1000,3000]),[0,3,7])
    return n-10*np.log10((10**(n/10)).sum()),np.array(SOF[serie])+(0 if gas else np.interp(T.lb,np.log2([300,2000]),[3,-4]))
T.pezzo,T.voluto=pezzo,voluto
def apri(file):
    T.apri(file);segui()
GIRI={1:(1900,2900,3900,4900,5800,6600,7400,8100),0:(1900,3000,4300,5600,6900,8100)}
if __name__=='__main__':
    with Pool(4,apri,(sys.argv[1],)) as p: p.starmap(T.anello,[(s,r,g,sys.argv[2]) for s in('genesis','genesis-bordo') for g in(1,0) for r in GIRI[g]],1)
