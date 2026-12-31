#!/usr/bin/env python3
"""Build the approved New Year ceremony from owner-supplied SFX.
Usage: python scripts/seasonal/build-ceremony.py SOURCE_DIRECTORY
Requires numpy, scipy, ffmpeg with rubberband and libmp3lame.
The 10.000s mark is local midnight; original source files are not bundled.
"""
from pathlib import Path
import subprocess, sys, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt
from scipy.signal import resample_poly

ROOT=Path(sys.argv[1]).resolve()
OUT=Path(__file__).resolve().parents[2]/"public"/"audio"/"new-year"/"ceremony.mp3"
OUT.parent.mkdir(parents=True,exist_ok=True)
SR=48000
N=int(29*SR)
rng=np.random.default_rng(12348)
layers={name:np.zeros((N,2), dtype=np.float64) for name in ('riser','tick','contator','impact','bell','fireworks')}
def decode(name):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(ROOT/name),'-f','f32le','-ar',str(SR),'-ac','2','-'])
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2).astype(np.float64)
def slice_(x,a,b): return x[round(a*SR):round(b*SR)].copy()
def peak(x): return float(np.max(np.abs(x))) if len(x) else 0.
def norm(x,db): return x * (10**(db/20) / max(peak(x),1e-12))
def fade(x,fi=0,fo=0):
    x=x.copy()
    if fi:
        n=min(len(x),round(fi*SR)); x[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]**2
    if fo:
        n=min(len(x),round(fo*SR)); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    return x
def eq(x,lo=None,hi=None):
    if lo and hi: sos=butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos')
    elif lo: sos=butter(2,lo,btype='highpass',fs=SR,output='sos')
    else: sos=butter(2,hi,btype='lowpass',fs=SR,output='sos')
    return sosfilt(sos,x,axis=0)
def pan(x,p):
    # Constant-power stereo balance, retaining original stereo detail.
    return x * np.array([np.sqrt(1-p),np.sqrt(1+p)])[None,:]
def add(layer,x,t):
    i=round(t*SR); a=max(0,-i); i=max(0,i); n=min(len(x)-a,N-i)
    if n>0: layers[layer][i:i+n]+=x[a:a+n]
def room(x,seconds=1.1,wet=.15,pre=.025):
    # A short stereo convolution tail plus early reflections. No new source sounds.
    n=round(seconds*SR); t=np.arange(n)/SR
    outs=[]
    for ch in range(2):
        noise=rng.standard_normal(n)
        noise=eq(noise[:,None],lo=180,hi=6200)[:,0]
        env=np.exp(-6.2*t/seconds)
        ir=noise*env
        ir[:round(pre*SR)]=0
        ir/=max(np.sqrt(np.sum(ir**2)),1e-9)
        for delay,g in [(pre,.24),(pre+.036,.12),(pre+.081,.085),(pre+.14,.05)]:
            ir[min(n-1,round((delay+ch*.002)*SR))]+=g
        outs.append(fftconvolve(x[:,ch],ir))
    wetx=np.stack(outs,axis=1)*wet
    wetx[:len(x)]+=x
    return wetx
def onset(x,thr=.025):
    idx=np.flatnonzero(np.max(abs(x),axis=1)>thr)
    return int(idx[0]) if len(idx) else 0
def stretch(x,tempo):
    filt=f'rubberband=tempo={tempo:.7f}:transients=smooth:detector=soft:phase=laminar:window=long:smoothing=on:formant=preserved:channels=together'
    raw=subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',filt,'-f','f32le','-'],input=x.astype('<f4').tobytes())
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2).astype(np.float64)

src=decode('suromoshiyongong-ji-hit-into-riser.mp3')
# Separate the opening impact from the upward sweep. The recording has
# extremely strong sub-bass; filtering it BEFORE stretching exposes the
# actual rising harmonics instead of normalizing the inaudible sub-bass.
from scipy.signal import butter, sosfiltfilt
hp=butter(6,205, btype='highpass', fs=SR, output='sos')
filtered=sosfiltfilt(hp,src,axis=0)
source=fade(slice_(filtered,.45,5.48),.025,.055)
# Contoured pitch: a gentle dip, then a rise, not just a gain ramp.
# Map a continuous cubic semitone curve onto the stretched source.
from scipy.interpolate import PchipInterpolator
from fractions import Fraction
n=round(9.80*SR)
u=np.linspace(0,1,n)
semi=PchipInterpolator([0,.24,.51,.76,1],[-1.5,-3.8,-2.1,.2,2.0])(u)
speed=2**(semi/12)
positions=np.r_[0,np.cumsum(speed[:-1])]
stretched=stretch(source,len(source)/((positions[-1]+round(.22*SR))))
positions=np.minimum(positions,len(stretched)-1)
base=np.arange(len(stretched))
riser=np.column_stack([np.interp(positions,base,stretched[:,ch]) for ch in range(2)])
riser=fade(riser,.22,.055)
riser=norm(riser,-8.8)
riser*=((.82+.18*u**.85)[:,None])
# Real-source harmonic layers, placed below the main sweep. Each is
# pitch-shifted with duration held constant, then shaded differently.
def shift_keep(x,steps):
    f=('rubberband=tempo=1:pitch='+str(2**(steps/12))+
       ':transients=smooth:detector=soft:phase=laminar:window=long:smoothing=on:channels=together')
    raw=subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',f,'-f','f32le','-'],input=x.astype('<f4').tobytes())
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2).astype(np.float64)
layers_main=riser.copy()
for steps,lo,hi,db,panpos,curve in [
    (-7,145,1050,-17.5,-.23,lambda v: .58+.42*np.sin(np.pi*v)),
    (7,700,3200,-20.0,.23,lambda v: .12+.88*v**1.6),
]:
    voice=shift_keep(riser,steps)
    voice=voice[:n] if len(voice)>=n else np.pad(voice,((0,n-len(voice)),(0,0)))
    voice=fade(eq(voice,lo=lo,hi=hi),.42,.12)
    voice=pan(norm(voice,db),panpos)
    voice*=curve(u)[:,None]
    layers_main+=voice
add('riser',layers_main,.10)
# Preserve the *recorded* tail of the opening impact. The first
# .3 seconds contain the bright attack; the original sub/low-mid
# descending echoes continue for several seconds underneath the riser.
# Separate those bands so the impact can move after the sweep without
# carrying the sweep with it or replacing its tail with an invented one.
original=slice_(src,.18,4.85)
low_sos=butter(5,[34,190],btype='bandpass',fs=SR,output='sos')
low=sosfiltfilt(low_sos,original,axis=0)
t=np.arange(len(original))/SR
blend=np.clip((t-.045)/.19,0,1)
blend=blend*blend*(3-2*blend)
impact=low*blend[:,None]
head=original.copy()
head*=((1-blend)[:,None])
impact+=head
impact=fade(impact,.001,.55)
impact=norm(impact,-4.6)
# Small phone speakers reproduce little of the 80–160 Hz impact. Derive
# coherent, centered 2nd/3rd harmonics from that same recorded impact,
# rather than turning up the whole mix or layering another bell. This is a
# psychoacoustic bass translation, not a replacement for the original tail.
def phone_impact(x):
    mono=x.mean(axis=1)
    bass=sosfiltfilt(butter(4,[65,190],btype='bandpass',fs=SR,output='sos'),mono)
    drive=bass/max(peak(bass),1e-9)
    even=drive**2
    odd=np.tanh(3.8*drive)-3.8*drive
    harmonics=sosfiltfilt(butter(4,[230,1250],btype='bandpass',fs=SR,output='sos'),
                         even+.20*odd)
    # Restrict reinforcement to the attack and early body. The source's
    # untouched low-frequency and reverberant tail continue underneath.
    t=np.arange(len(harmonics))/SR
    env=np.minimum(1,t/.003)*np.exp(-t/.39)
    harmonics*=env
    n=min(round(.35*SR),len(harmonics))
    rms=np.sqrt(np.mean(harmonics[:n]**2))
    harmonics*=10**(-18.5/20)/max(rms,1e-9)
    return np.column_stack((harmonics,harmonics))
impact+=phone_impact(impact)
add('impact',room(impact,1.1,.11,.025),10.0)
# A real tick and tock alternate every second.  The tock is pitched lower
# and gets a separate low body; the wet tail and level rise with the count.
from fractions import Fraction
def pitch(x,semitones):
    ratio=Fraction(2**(semitones/12)).limit_denominator(800)
    return resample_poly(x,ratio.denominator,ratio.numerator,axis=0)

clock=decode('clock-tick-tock.mp3')
for k in range(10):
    is_tock=(k%2==1)
    a=1.0 if is_tock else 0.0
    raw=slice_(clock,a,a+.24)
    if is_tock:
        raw=pitch(raw,-3.2)
        raw=eq(raw,lo=125,hi=7400)
    else:
        raw=eq(raw,lo=260,hi=11500)
    raw=fade(raw,.001,.038)
    raw=norm(raw,-20+1.06*k+(0.5 if is_tock else 0))
    if is_tock:
        body=pitch(slice_(clock,1.0,1.095),-12)
        body=fade(eq(body,lo=90,hi=1250),.002,.045)
        body=norm(body,-24+1.04*k)
        raw[:len(body)]+=body
    raw=pan(raw,-.07 if not is_tock else .07)
    # Longer, more audible early reflections towards zero.
    add('tick',room(raw,.52+.135*k,.13+.047*k,.035+.002*k),k)
    clack=pitch(slice_(clock,2.0,2.10),-7)
    clack=fade(eq(clack,lo=85,hi=1700),.002,.035)
    clack=norm(clack,-30+.90*k)
    add('contator',room(clack,.30,.07+.012*k,.018),k+.075)

# Four pitches form a descending C-major bell phrase, rather than a stack
# of simultaneous strikes.  Each note blends the supplied bell recordings.
thy=decode('thy-church-bell.mp3')
old=decode('old-church-bell-meme.mp3')
undertaker=decode('undertakers-bell_2UwFCIe.mp3')
cathedral=decode('campanas-catedral-online-audio-converter.mp3')
def bellpart(src,semi,duration,db,lo,hi,p):
    x=src[onset(src,.018):]
    x=pitch(x,semi)
    x=x[:round(duration*SR)]
    x=fade(eq(x,lo,hi),.002,min(.40,duration*.26))
    return pan(norm(x,db),p)

# tim (C5), dum (G4), dum (E4), dom (C4).
notes=[
 (10.00,[(thy,0,1.45,-10.8,200,9000,.10),
         (cathedral,-5.0,.78,-16.0,280,4600,-.12)]),
 (10.35,[(thy,-5,1.70,-13.0,200,8500,-.10),
         (old,5.7,.68,-14.0,180,3800,.12)]),
 (10.73,[(thy,-8,1.85,-13.0,160,8200,.10),
         (old,2.7,.76,-13.5,140,3400,-.10)]),
 (11.15,[(thy,-12,3.0,-12.0,110,7500,0),
         (undertaker,-4.0,2.85,-8.5,75,2500,0),
         (old,-1.3,.82,-15.0,140,3200,.12)])
]
for t,parts in notes:
    bell=np.zeros((round(3.1*SR),2))
    for args in parts:
        x=bellpart(*args)
        bell[:len(x)]+=x
    add('bell',room(bell,1.8,.23,.032),t)

# Let the last bell speak before the first rocket; the fireworks burst
# follows the launch rather than masking the bell phrase.
launch=fade(decode('minecraft-firework-launch.mp3'),.002,.12)
for t,p,db in [(12.95,-.32,-15),(16.30,.35,-18),(20.05,-.10,-19)]:
    add('fireworks',pan(norm(launch,db),p),t)
wh=fade(eq(decode('firework-whistle-3-times.mp3'),lo=180,hi=9000),.08,1.0)
add('fireworks',pan(norm(wh,-19),.27),13.18)
big=decode('big-fireworks.mp3')
big=fade(big[onset(big,.02):],.003,1.65)
add('fireworks',pan(norm(big,-6.8),-.08),13.93)
shatter=fade(decode('fireworks_shatter01.mp3'),.002,.13)
for t,p,db in [(13.77,.22,-13),(17.20,-.55,-13.5),(20.97,.52,-14),(24.10,-.28,-16)]:
    add('fireworks',pan(norm(shatter,db),p),t)

# Smooth endpoint and normalize the full mix without hard clipping.
mix=sum(layers.values())
mix=fade(mix,0,1.25)
tp=peak(resample_poly(mix,4,1,axis=0))
gain=(10**(-1.35/20))/max(tp,1e-9)
mix*=gain
def ffwrite(x,path,codec):
    cmd=['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-']+codec+[str(path)]
    subprocess.run(cmd,input=x.astype('<f4').tobytes(),check=True)
ffwrite(mix,OUT,['-c:a','libmp3lame','-b:a','192k'])
print(f'mix frames={len(mix)} duration={len(mix)/SR:.2f}s gain={20*np.log10(gain):.2f}dB sample peak={20*np.log10(peak(mix)):.2f}dBTP={20*np.log10(peak(resample_poly(mix,4,1,axis=0))):.2f}')
