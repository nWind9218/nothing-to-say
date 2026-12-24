"""Small original plucked score and motion cues. All waveforms are synthesised."""
import wave
from math import pi, ceil
import numpy as np

RATE=48000
TAU=2*pi


def arrange(filename, river):
    duration = 59.5 if river else 32.
    rng=np.random.default_rng(239)
    mix=np.zeros((int(duration*RATE),2))
    def add(start, sound, pan=0):
        i=round(start*RATE)
        length=min(len(sound),len(mix)-i)
        if length<=0: return
        mix[i:i+length]+=sound[:length,None]*np.sqrt([1-pan,1+pan])

    def t(sec): return np.arange(int(sec*RATE))/RATE

    def tick(start,n,vol=.12,length=.34,pan=0,tone=0):
        s=t(length)
        f=440*2**((n-69)/12)
        freq=TAU*f*s
        sig=(np.sin(freq)+.36*np.sin(freq*2.003)*np.exp(-s*14)+
             .18*np.sin(freq*(4.32 if tone else 3.00))*np.exp(-s*26))
        sig*=vol*np.minimum(1,s*380)*np.exp(-5.8*s/length)
        add(start,sig,pan)
        if tone: add(start+.143,sig*.14,-pan)

    def boop(start,low,high,length=.22,vol=.11,pan=0):
        s=t(length)
        sig=np.sin(TAU*(low*s+(high-low)*s**2/(2*length)))
        add(start,vol*sig*np.sin(pi*s/length)**.7,pan)

    def wash(start,vol,length,pan=0,cut=9):
        s=t(length)
        env=np.sin(pi*(s/length)**.42)**1.2
        w=rng.normal(size=len(s))
        w=np.convolve(w,np.ones(cut)/cut**.62,mode='same')
        add(start,vol*env*w,pan)

    def splash(start,pan=0,amt=1.):
        wash(start,.25*amt,.62,pan,12)
        boop(start,208,64,.21,.19*amt,pan)
        for dt in rng.uniform(.07,.51,10):
            base=rng.uniform(268,974)
            boop(start+dt,base,1.73*base,.053,.038*amt,pan+rng.uniform(-.13,.13))

    def snap(start):
        for j in range(3):
            wash(start+.044*j,.3,.088,cut=4+j*7)
            boop(start+.043*j,280-j*87,43,.14,.21)
        boop(start+.06,103,51,.23,.22)
        wash(start+.07,.12,.53,cut=43)

    # Offbeat strums answer a short pentatonic marimba phrase.
    beats=.25
    chords=[(48,64,67,72),(43,62,67,71),(45,64,69,72),(41,60,65,69),
            (48,64,67,72),(41,60,65,69),(43,62,67,71),(48,64,67,72)]
    hook=[[76,79,None,81,79,None,76,None],[74,None,71,74,None,79,None,None],
          [72,76,81,None,None,84,81,79],[77,None,76,72,None,None,69,72],
          [76,None,79,None,84,81,79,None],[77,76,None,72,69,None,None,None],
          [71,None,None,74,79,81,79,74],[72,None,67,69,72,None,None,None]]
    for j in range(ceil(duration/beats)):
        start=j*beats+(.026 if j%2 else 0)
        bar,b=divmod(j,8)
        k=bar%8
        if start>duration-1.65 or (river and (16.85<start<20.74 or 54.32<start<57.5)): continue
        chord=chords[k]
        if b in (0,4):
            tick(start,chord[0] if b==0 else chord[0]+7,.12,.68,.08)
            boop(start,116,48,.096,.077)
        if b in (2,6) or (b==7 and bar%2==1):
            for offset,n in enumerate(chord[1:]):
                tick(start+offset*.011,n,.039,.361,-.38)
            wash(start,.047,.069,.28,4)
        wash(start,.02 if b%2 else .013,.047,.18,2)
        note=hook[k][b]
        if note and bar%8 not in (2,5):
            tick(start,note+(0 if bar%16<8 else -12),.095,.53,.24,1)
    for j in range(ceil(duration/2)):
        wash(j*2,.022,2.6,(-1)**j*.36,34)
    if river:
        small=[.92,1.54,2.16,3.57,7.79,10.36,10.98,11.63,22.3,22.95,37.51,38.12,38.73,45.06,48.47,53.54,54.2]
        big=[(9.73,0),(24.93,.32),(30.41,.34),(42.65,-.48),(51.54,0),(55.2,0)]
        for tap in (9.75,9.81,25.03,25.10):
            boop(tap,172,79,.064,.075,-.16)
        for j in range(1,13):
            boop((782+4*j)/30,146+18*(j%2),89,.061,.048,-.18)
        for start in [9.37,54.53]: snap(start)
        for j in range(4):
            tick(19.25+j*.485,65+2*j,.168,.28,.44,1)
        for j in range(3):
            boop(16.81+j*.29,199,55,.151,.135,.53)
        boop(17.76,313,75,.38,.16,.36)
        boop(18.78,476,152,.17,.127,.4)
        for start in (20.72,14.92,29.07,35.76):
            for j,n in enumerate([72,76,79,84]): tick(start+.07*j,n,.117,.54,.3,1)
        boop(30.29,370,898,.29,.13,.3)
        boop(37.14,234,533,.38,.12,-.47)
        wash(38.84,.12,2.24,-.28,26)
        boop(42.07,670,111,.58,.119,-.35)
        for j,start in enumerate([45.67,47.63,48.67,49.84,51.1]):
            boop(start,427-23*j,194-21*j,.17,.084)
        snap(55.04)
        for j in range(6): boop(56+.22*j,186,470,.14,.08,.25*(-1)**j)
    else:
        small=[1.46,2.08,2.69,3.56,4.88,5.99,8.04,8.84,10.46,15.97,20.22,22.75]
        big=[(6.91,-.17),(15.29,.35),(24.03,0),(25.14,.14)]
        snap(6.59)
        for j in range(4):
            boop(6.61+j*.24,161,70,.136,.147,.52)
            tick(9+j*.45,64+2*j,.168,.28,.35,1)
        for j in range(4):
            tick(10.54+j*.092,72+3*j,.144,.47,.36,1)
            boop(26.75+j,390-18*j,156-19*j,.21,.102)
        boop(17.09,251,713,.24,.144,.36)
        wash(20.43,.107,2.07,.2,27)
        boop(23.56,670,141,.46,.14,-.19)
    for start in small: splash(start,-.47,.39)
    for start,pan in big: splash(start,pan)
    for j,n in enumerate((72,76,79,84)):
        tick(duration-1.49+j*.148,n,.152,.88,(-1)**j*.19,1)
    # Short room return and smooth tail.
    mix[1974:]+=mix[:-1974,::-1]*.12
    mix[3518:]+=mix[:-3518,::-1]*.07
    mix[-12000:]*=np.linspace(1,0,12000)[:,None]
    out=np.tanh(mix*1.76)
    with wave.open(str(filename),'wb') as dest:
        dest.setparams((2,2,RATE,len(out),'NONE','NONE'))
        dest.writeframes((out*28900).astype('<i2').tobytes())
