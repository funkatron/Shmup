from base import *
def glue(x,d): return np.tanh(d*x/np.max(np.abs(x)))/np.tanh(d)      # gunshots in films are squashed hard, which is the punch
def crack(t,cut,dec): # the snap: broadband, gone in milliseconds
    n=nz(len(t)); return norm(lp(n,cut)*env(t,.00015,dec)+.6*hp(nz(len(t)),1500)*env(t,.0001,dec*.45))
def meat(t,lo,hi,dec,att=.0008): return norm(bp(nz(len(t)),lo,hi)*env(t,att,dec))
def thump(t,a,b,k,dec,dr=3): return sat(np.sin(2*np.pi*np.cumsum(b+(a-b)*np.exp(-k*t))/R+.9)*env(t,.0006,dec),dr)
def slap(x,delay,g,dark): # one hard early echo, like a street or a canyon wall
    o=np.zeros(len(x)+int(delay*R)); o[:len(x)]=x; o[int(delay*R):]+=g*lp(x,dark); return o
def finish(x,d,rd,rm,dark,pre,lift):
    # Trim the very bottom, lift the crunch and the crack, then squash it all together
    x=hp(x/np.max(np.abs(x)),42); mid=bp(x,300,1400,1); top=hp(x,1400,1)
    y=glue(x+lift*mid*.55+lift*top*.75,d)
    return norm(room(y,rd,rm,dark,pre))
def gun(kind):
    v=rng.uniform(.95,1.05)
    p=dict(A=(7000,.007,210,1500,.022,230,70,45,.045,.2,.05,.30),B=(5200,.009,170,1200,.03,200,60,38,.06,.26,.075,.36),C=(4200,.012,120,900,.045,170,48,28,.085,.34,.11,.45))[kind]
    ct,cd,lo,hi,md,a,b,k,bd,dur,rd,rm=p; t=T(dur)
    x=.95*crack(t,ct,cd)+.95*meat(t,lo,hi,md)+.5*thump(t,a*v,b*v,k,bd)
    return finish(x,2.8,rd,rm,3400,.011,3.4 if kind=='A' else 3.0 if kind=='B' else 2.6)
def hit(kind):
    v=rng.uniform(.92,1.08); t=T(dict(A=.2,B=.26,C=.36)[kind])
    if kind=='A': # Thwack: a fist-and-leather film hit
        x=.75*crack(t,3800,.005)+1.05*meat(t,160,850,.026)+.5*thump(t,280*v,68*v,46,.055); g,rd,rm=3,.04,.2
    if kind=='B': # Armour: a round slamming into plate, with dull metal under the crunch
        plate=norm(sum(a*np.sin(2*np.pi*f*v*t+rng.uniform(0,6))*np.exp(-t/d) for f,a,d in [(148,1,.05),(233,.9,.04),(391,.7,.03),(577,.55,.022),(934,.45,.015),(1490,.3,.010),(2270,.18,.006)]))*np.minimum(1,t/.0006)
        x=.85*crack(t,5200,.006)+.9*meat(t,220,1400,.024)+.6*plate+.45*thump(t,240*v,62*v,42,.055); g,rd,rm=3.2,.055,.26
    if kind=='C': # Shell: a small explosion with debris
        grit=norm(np.convolve(nz(len(t))*(rng.random(len(t))<.006*np.exp(-t/.1)),np.exp(-np.arange(200)/35),'same'))
        x=.8*crack(t,3200,.009)+1.05*meat(t,110,900,.055)+.6*thump(t,190*v,46*v,26,.095,3.5)+.22*bp(grit,500,4000); g,rd,rm=3,.1,.36
    return finish(x,g,rd,rm,3000,.008,3.2 if kind!='C' else 2.8)
if __name__=='__main__':
    spk=lambda x: sosfilt(butter(4,220,'highpass',fs=R,output='sos'),x)
    for k,nm in (('A','thwack'),('B','armour'),('C','shell')):
        hs=[hit(k) for _ in range(6)]; gs=gun(k); on=lambda x:20*np.log10(np.sqrt(np.mean(x[:480]**2))/np.sqrt(np.mean(x[480:4800]**2))); print('   first 10 ms against the next 90: hit %+.1f dB, gun %+.1f dB'%(on(hs[0]),on(gs))); stats('hit '+nm,hs[0]); stats('gun '+nm,gun(k))
        print('   share of loudness left on small speakers: hit %.0f%%, gun %.0f%%'%tuple(100*np.sqrt(np.sum(spk(x)**2)/np.sum(x**2)) for x in (hs[0],gun(k))))
        rng2=rng; o=np.zeros(int(15.5*R))
        for i in range(4): place(o,hit(k),.3+i*.75,.85)
        for t in np.arange(3.8,6.2,.1667): place(o,hit(k),t,.85*rng.uniform(.75,1))
        for t in np.arange(7.2,9.4,.125): place(o,gun(k),t,.5*rng.uniform(.85,1))
        for t in np.arange(10.4,14.2,.125): place(o,gun(k),t,.38*rng.uniform(.85,1))
        for t in np.arange(10.48,14.2,.1667): place(o,hit(k),t,.85*rng.uniform(.75,1))
        c=.92*np.tanh(1.1*o)/np.tanh(1.1*np.max(np.abs(o))); save({'A':'surrender-hits-1-thwack','B':'surrender-hits-2-armour','C':'surrender-hits-3-shell'}[k],c)
        if k=='B': np.save('b.npy',hs[0])
        print('   peak %.2f, clipped samples %d'%(np.max(np.abs(c)),np.sum(np.abs(c)>=.999)))
