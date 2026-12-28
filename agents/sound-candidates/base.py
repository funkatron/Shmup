import numpy as np, wave, subprocess
from scipy.signal import butter, sosfilt, fftconvolve
R=48000; rng=np.random.default_rng(7)
def T(s): return np.arange(int(s*R))/R
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'bandpass',fs=R,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lowpass',fs=R,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'highpass',fs=R,output='sos'),x)
def nz(n): return rng.uniform(-1,1,n)
def sweep(t,a,b,k,p=0): return np.sin(2*np.pi*np.cumsum(b+(a-b)*np.exp(-k*t))/R+p)
def norm(x,p=1): return x*p/np.max(np.abs(x))
def env(t,att,dec): return np.minimum(1,t/att)*np.exp(-t/dec)
def end(x,s=.012):
    n=int(s*R); x=x.copy(); x[-n:]*=np.linspace(1,0,n); return x
def room(x,dec,mix,dark,pre=.006):
    t=T(dec*3); ir=lp(nz(len(t)),dark)*np.exp(-t/dec); ir=hp(ir,90); ir/=np.sqrt(np.sum(ir**2))
    w=fftconvolve(np.concatenate([np.zeros(int(pre*R)),x]),ir); o=np.zeros(len(w)); o[:len(x)]=x; return end(o+mix*w,.05)
def sat(x,d): return np.tanh(d*x)/np.tanh(d)
# each hit gets small random differences, so no two in a row are the same
def hitA(): # Punch: a driven kick with a dull knock on the front
    v=rng.uniform(.93,1.07); t=T(.2)
    body=sat(sweep(t,330*v,64*v,48)*env(t,.0012,.062),3.2)
    knock=bp(nz(len(t)),500,1900)*env(t,.0004,.009)
    air=lp(nz(len(t)),700)*env(t,.002,.03)
    return norm(room(body+.55*norm(knock)+.32*norm(air),.045,.22,1500))
def hitB(): # Armour: the same punch, with a heavy plate giving way under it
    v=rng.uniform(.93,1.07); t=T(.26)
    body=sat(sweep(t,260*v,58*v,40)*env(t,.0012,.07),3.5)
    plate=sum(a*np.sin(2*np.pi*f*v*t+rng.uniform(0,6))*np.exp(-t/d) for f,a,d in [(173,1,.05),(281,.8,.038),(437,.6,.028),(689,.42,.018),(1130,.25,.010)])
    crunch=sat(bp(nz(len(t)),260,1700)*env(t,.0006,.022)*(1+.8*np.sign(np.sin(2*np.pi*71*t))),2.5)
    return norm(room(body+.42*norm(plate)*np.minimum(1,t/.001)+.5*norm(crunch),.06,.28,1800))
def hitC(): # Shell: a small explosion: boom, burst, falling grit
    v=rng.uniform(.93,1.07); t=T(.38)
    body=sat(sweep(t,190*v,42*v,24)*env(t,.002,.105),4)
    n=nz(len(t)); burst=(lp(n,2600)*np.exp(-t/.014)+lp(n,620)*2.2*np.exp(-t/.07))*np.minimum(1,t/.0008)
    grit=bp(nz(len(t)),350,2400)*(rng.random(len(t))<.004*np.exp(-t/.12)); grit=np.convolve(grit,np.exp(-np.arange(300)/60),'same')
    return norm(room(body+.75*norm(burst)+.12*norm(grit),.11,.38,1300))
def cannon(kind):
    v=rng.uniform(.96,1.04)
    if kind=='A': a,b,k,d,dur,cut,rm=300,72,60,.034,.13,3800,.18
    if kind=='B': a,b,k,d,dur,cut,rm=240,62,46,.045,.16,2900,.24
    if kind=='C': a,b,k,d,dur,cut,rm=200,50,34,.06,.22,2300,.32
    t=T(dur); body=sat(sweep(t,a*v,b*v,k)*env(t,.001,d),3.4)
    n=nz(len(t)); blast=lp(n,cut)*env(t,.0006,d*.32)+lp(n,700)*1.6*env(t,.002,d*.9)
    snap=hp(nz(len(t)),1800)*env(t,.0002,.0025)
    return norm(room(body+.7*norm(blast)+.18*norm(snap),.05,rm,1500))
def place(o,s,t,g):
    k=int(t*R); m=min(len(s),len(o)-k); o[k:k+m]+=g*s[:m]
def clip(hit,k):
    o=np.zeros(int(15.5*R)); H,C=.8,.5
    for i in range(4): place(o,hit(),.3+i*.75,H)
    for t in np.arange(3.8,6.2,.1667): place(o,hit(),t,H*rng.uniform(.8,1))
    for t in np.arange(7.2,9.4,.125): place(o,cannon(k),t,C*rng.uniform(.88,1))
    for t in np.arange(10.4,14.2,.125): place(o,cannon(k),t,C*rng.uniform(.88,1))
    for t in np.arange(10.48,14.2,.1667): place(o,hit(),t,H*rng.uniform(.8,1))
    return .9*np.tanh(1.05*o)/np.tanh(1.05*max(1,np.max(np.abs(o))))
def save(n,x):
    with wave.open(n+'.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',n+'.wav','-b:a','256k',n+'.mp3'],check=True)
def stats(n,x):
    X=np.abs(np.fft.rfft(x,1<<17))**2; f=np.fft.rfftfreq(1<<17,1/R); tot=X.sum()
    sh=lambda a,b:100*X[(f>=a)&(f<b)].sum()/tot
    pk=np.argmax(np.abs(x))/R*1000; c=np.cumsum(x**2); d=np.searchsorted(c,.9*c[-1])/R*1000
    flat=np.sort(X)[::-1]; top=f[np.argmax(X)]
    print(f"{n:16} strongest {top:5.0f} Hz | under 120: {sh(20,120):3.0f}% 120-300: {sh(120,300):3.0f}% 300-900: {sh(300,900):3.0f}% above: {sh(900,2e4):3.0f}% | peak {pk:4.1f} ms, 90% in {d:3.0f} ms")
if __name__=='__main__':
    t=T(.07); ph=np.cumsum(2*np.pi*(740+360*np.exp(-180*t))/R); old=.26*(np.sin(ph)+.4*np.sin(ph/2))*np.exp(-42*t); stats('today, thud',old)
    t=T(.105); ph=np.cumsum(2*np.pi*(105+180*np.exp(-100*t))/R); stats('today, cannon',.23*np.sin(ph)*np.exp(-38*t)+.28*np.repeat(nz(840),6)[:len(t)]*np.exp(-90*t))
    for k,h,nm in (('A',hitA,'punch'),('B',hitB,'armour'),('C',hitC,'shell')):
        stats('hit '+nm,h()); stats('cannon '+nm,cannon(k)); c=clip(h,k); save(f'hits-{k}-{nm}',c); print('   clip peak',round(np.max(np.abs(c)),2),'rms',round(np.sqrt(np.mean(c**2)),3))
