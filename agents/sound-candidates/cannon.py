# Three cannon ideas for Edward to choose from (2026-12-28). Scratch code: needs the two files beside it.
from gen2 import *
import glob
# Each shot has 125 ms. The punch and the zap must be over by ~95 ms; only a thin tail may run under the next shot.
import importlib.util as iu
_sp=iu.spec_from_file_location('g','scripts/generate-combat-sounds.py'); G=iu.module_from_spec(_sp); _sp.loader.exec_module(G); G.RATE=R
def tidy(x,keep=.095,tail=.03):
    t=np.arange(len(x))/R; g=np.where(t<keep,1,np.exp(-(t-keep)/tail)); x=x*g; x=x[:int(.21*R)]; return norm(end(G.canyon(norm(end(x,.03)),.5,.2,.5),.05))
def autocannon(t,v,w=1): # 50 mm: hard crack, dry chest punch, the breech slamming
    breech=np.zeros(len(t)); k=int(.041*R); m=min(len(t)-k,int(.02*R)); tt=t[:m]
    breech[k:k+m]=norm(bp(nz(m),700,3200)*env(tt,.0003,.004)+.5*np.sin(2*np.pi*890*v*tt)*np.exp(-tt/.005))
    return .95*crack(t,6500,.006)+.95*meat(t,190,1300,.02)+.62*w*thump(t,250*v,74*v,55,.032,3.2)+.2*breech
def zap(t,a,b,k,dec,det=1.012,fm=0,ratio=1.5):
    f=b+(a-b)*np.exp(-k*t); ph=2*np.pi*np.cumsum(f)/R
    mod=fm*np.exp(-t/.02)*np.sin(ratio*ph)
    return norm((np.sin(ph+mod)+.7*np.sin(det*ph+mod)+.3*np.sign(np.sin(ph)))*env(t,.0008,dec))
def c1(): # Mostly cannon, with a hot streak of laser off the front
    v=rng.uniform(.96,1.04); t=T(.19); x=autocannon(t,v)+.42*lp(zap(t,3400*v,320*v,62,.03),5000); return tidy(finish(x,2.8,.045,.2,3000,.009,2.6))
def c2(): # Half and half: the shell is the laser
    v=rng.uniform(.96,1.04); t=T(.19); x=.8*autocannon(t,v,1.1)+.85*lp(zap(t,2300*v,150*v,44,.045,1.02,1.6),4200); return tidy(finish(x,2.8,.045,.2,2800,.009,2.0))
def c3(): # Heavy plasma: low, fat, buzzing discharge with a cannon crack
    v=rng.uniform(.96,1.04); t=T(.2); buzz=zap(t,980*v,82*v,36,.055,1.03,3.2,.5)*(1+.35*np.sign(np.sin(2*np.pi*118*v*t)))
    x=.6*autocannon(t,v,1.3)+1.0*lp(norm(buzz),2600)+.25*crack(t,7000,.004); return tidy(finish(x,3,.05,.24,2400,.01,1.8))
def wav(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(-1),'<i2')/32768; return np.interp(np.arange(0,len(x)-1,w.getframerate()/R),np.arange(len(x)),x)
small=[wav(p) for p in sorted(glob.glob('src/combat/hit-small-*.wav'))]; big=[wav(p) for p in sorted(glob.glob('src/combat/hit-large-*.wav'))]
S4=butter(4,300,'highpass',fs=R,output='sos')
def loud(x): 
    y=sosfilt(S4,x); c=np.cumsum(np.r_[0,y*y]); n=R//10; return 10*np.log10(np.max(c[n:]-c[:-n])/n)
if __name__=='__main__':
    for i,(f,nm) in enumerate(((c1,'mostly-cannon'),(c2,'half-and-half'),(c3,'heavy-plasma')),1):
        shots=[f() for _ in range(6)]; stats(nm,shots[0])
        l=np.zeros(3*R); [place(l,shots[k%6],t,1) for k,t in enumerate(np.arange(0,2.5,.125))]
        e=np.array([np.sqrt(np.mean(l[int((1+k*.125+o)*R):int((1+k*.125+o+.02)*R)]**2)) for k in range(6) for o in (0,.1)]).reshape(6,2)
        print('   each shot stands %.1f dB over the tail before the next; hits need cannon gain'%(20*np.log10(e[:,0].mean()/e[:,1].mean())))
        g=10**((loud(.32*small[0])-6.4-loud(l))/20); o=np.zeros(int(14.5*R)); q=lambda:shots[rng.integers(6)]
        for k in range(4): place(o,q(),.3+k*.6,2*g)
        for t in np.arange(3.2,6.7,.125): place(o,q(),t,2*g)
        for t in np.arange(7.7,13.6,.125): place(o,q(),t,g)
        for k,t in enumerate(np.arange(7.9,10.4,.1667)): place(o,small[k%4],t,.32)
        for k,t in enumerate(np.arange(11.1,13.6,.1667)): place(o,big[k%4],t,.42)
        o=.9*np.tanh(o/np.max(np.abs(o))*1.1)/np.tanh(1.1); save(f'surrender-cannon-{i}-{nm}',o); print('   game gain %.3f, ms per shot %d'%(g,1000*len(shots[0])/R))
