from cannon import *
def alarm(t,at,f,n=2,gap=.075): # a short warning chirp from the instruments
    x=np.zeros(len(t))
    for i in range(n):
        k=int((at+i*gap)*R); m=int(.05*R); tt=t[:m]; x[k:k+m]+=np.tanh(2*np.sin(2*np.pi*f*tt))*env(tt,.002,.025)*np.minimum(1,(.05-tt)/.006)
    return lp(x,3200)
def rattle(t): # loose metal shaking after the blow
    r=rng.uniform(.9,1.1); trem=np.clip(np.sin(2*np.pi*31*r*t),0,1)**3
    return norm(bp(nz(len(t)),420,2600)*trem*np.exp(-t/.11)*np.minimum(1,t/.02))
def hull(t,v): # the airframe itself, long and low, right around you
    return norm(sum(a*np.sin(2*np.pi*f*v*t+rng.uniform(0,6))*np.exp(-t/d) for f,a,d in [(92,1,.17),(151,.8,.13),(247,.65,.1),(383,.5,.07),(612,.35,.05),(1015,.2,.03)]))*np.minimum(1,t/.0008)
def slam(): # the hull taking a blow
    v=rng.uniform(.95,1.05); t=T(.5)
    x=.9*crack(t,4200,.008)+.8*meat(t,150,1000,.035)+.7*hull(t,v)+.6*thump(t,170*v,44*v,20,.11,3.5)+.22*rattle(t)
    return norm(end(G.canyon(finish(x,3.2,.06,.22,2200,.005,2.6),.6,.18,.5),.06))
def sparks(): # the same blow, with the electrics shorting out and a warning
    v=rng.uniform(.95,1.05); t=T(.55)
    arc=norm(bp(nz(len(t)),1700,6500)*(rng.random(len(t))<.03).astype(float)*np.exp(-t/.1)*(.4+.6*np.sign(np.sin(2*np.pi*60*t)))*np.minimum(1,t/.01))
    x=.9*crack(t,5200,.008)+.7*meat(t,170,1100,.03)+.6*hull(t,v)+.55*thump(t,190*v,48*v,24,.09,3.5)+.4*arc+.16*rattle(t)+.3*alarm(t,.13,930)
    return norm(end(G.canyon(finish(x,3,.06,.22,2600,.005,2.4),.6,.18,.5),.06))
if __name__=='__main__':
    shots=[c2() for _ in range(6)]
    for i,(f,nm) in enumerate(((slam,'hull-slam'),(sparks,'slam-and-sparks')),1):
        hs=[f() for _ in range(3)]; stats(nm,hs[0]); g=10**((loud(.32*small[0])+4.6-loud(hs[0]))/20)
        o=np.zeros(int(10*R)); [place(o,hs[k],.3+k*1.1,g) for k in range(3)]
        guns=np.zeros(len(o)); [place(guns,shots[rng.integers(6)],t,.111) for t in np.arange(4,9,.125)]; [place(guns,small[k%4],t,.32) for k,t in enumerate(np.arange(4.05,9,.1667))]
        duck=np.ones(len(o)); T0=np.arange(len(o))/R
        for h in (5.2,7.2):
            duck=np.minimum(duck,np.interp(T0,[h,h+.01,h+.16,h+.31],[1,.35,.35,1])); place(o,hs[int(h)%3],h,g)
        o+=guns*duck; print('   level in game %.2f'%g); save(f'surrender-fighter-hit-{i}-{nm}',.9*np.tanh(o/np.max(np.abs(o))*1.1)/np.tanh(1.1))
