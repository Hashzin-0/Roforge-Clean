"""Export approved V2 Blender firework centerlines and star radii; no V3 geometry.
Run: blender -b --python scripts/seasonal/export-fireworks-v2.py -- src/lib/fireworks-v2-data.json
The seed, palette, geometry and random calls below are preserved from the approved Blender scene.
"""
import base64, json, random, sys
from mathutils import Vector
from math import sin,cos,pi,sqrt
pal=[(1,.31,.035),(.06,.43,1),(1,.06,.16),(.38,1,.23),(.62,.12,1),(1,.74,.32),(.08,1,.77),(1,.32,.65),(.64,.8,1),(.95,.92,.78)]
families=['Peônia','Crisântemo','Salgueiro','Palmeira','Anel','Duplo anel','Estrela','Coração','Crossette','Espiral']
profiles=['Cometa reto','Arco lateral','Hélice dupla','Leque de faíscas','Pulsos cintilantes','Zigue-zague','Cauda tripla','Cascata de brasas','Espiral larga','Rastro radiante']
def path(t,profile,branch=0):
 z=-3.5+3.5*t
 f=sin(pi*t)
 if profile==1: return (.6*f,0,z)
 if profile==2: return (.29*f*cos(4*pi*t+pi*branch),.29*f*sin(4*pi*t+pi*branch),z)
 if profile==3: return ((branch-2)*.22*(1-t)*sin(pi*t/2),0,z)
 if profile==5: return (.32*f*sin(6*pi*t),.08*f*cos(6*pi*t),z)
 if profile==6: return ((branch-1)*.29*f,0,z)
 if profile==7: return (.1*f*sin(2*pi*t),0,z)
 if profile==8: return (.52*f*cos(3*pi*t),.52*f*sin(3*pi*t),z)
 if profile==9: return (.16*f*cos(branch*pi/2),.16*f*sin(branch*pi/2),z)
 return (0,0,z)
# Each record: phase in bit 7, kind in bit 6, palette slot in bits
# 0..3, then radius in 1/4000 units. Each point has signed 12-bit XYZ
# packed into five bytes, in 1/400 units (error ≤0.00125 model units).
# Seven explosion points are a quadratic: store its 0, 1/2, 1
# samples; the browser reproduces the exact curve between those.
output=[]
def record(v,kind,pts,r):
 mi=next(i for i,q in enumerate(vs) if q is v)
 if phase==0 and kind==1:pts=[pts[0],pts[3],pts[-1]]
 data=bytearray([(phase<<7)|(kind<<6)|mi,round(r*4000)])
 for p in pts:
  coords=[round(float(c)*400) for c in p]
  assert all(-2048<=c<=2047 for c in coords)
  a,b,c=[q&4095 for q in coords]
  data+=(a|(b<<12)|(c<<24)).to_bytes(5,'little')
 particles.append(bytes(data))
def star(v,f,p,r):record(v,0,[p],r)
def tube(v,f,pts,r):record(v,1,pts,r)
for idx in range(100):
 rng=random.Random(2319+idx);family=idx%10; profile=idx//10; color=(idx//10+family)%10
 phase=0; particles=[]
 vs=[[] for _ in pal];fs=vs
 count=[160,170,200,38,100,150,125,130,75,145][family]
 for j in range(count):
  a=2*pi*j/count; u=rng.uniform(-1,1);rho=sqrt(1-u*u);d=Vector((rho*cos(a),u,rho*sin(a)))
  if family in (4,5):
   rr=1 if family==4 or j%2 else .57; d=Vector((cos(a)*rr,0,sin(a)*rr))
  elif family==6:
   rr=.56+.44*(.5+.5*cos(5*a))**4;d=Vector((rr*cos(a),rng.uniform(-.1,.1),rr*sin(a)))
  elif family==7:
   d=Vector((16*sin(a)**3/17,rng.uniform(-.09,.09),(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17))
  elif family==9:
   rr=.25+.75*j/count;d=Vector((rr*cos(a*3),.22*sin(a*2),rr*sin(a*3)))
  elif family==3:
   d=Vector((cos(a)*rng.uniform(.5,1),rng.uniform(-.3,.3),sin(a)*.9))
  d*=rng.uniform(.85,1.08);mi=color if j%5 else (color+1)%10
  tip=d*2.0;tip.z-=.18
  star(vs[mi],fs[mi],tip,rng.uniform(.018,.046))
  if family!=0:
   length=rng.uniform(.2,.65)*(1.6 if family==2 else 1)
   pts=[]
   for k in range(7):
    t=k/6;p=d*(2-length+length*t);p.z-=.18+(.25 if family==2 else .1)*(1-t)**2;pts.append(p)
   tube(vs[mi],fs[mi],pts,rng.uniform(.008,.017))
  if family==8:
   for k in range(4):
    a2=pi*k/2;star(vs[mi],fs[mi],tip+Vector((.14*cos(a2),0,.14*sin(a2))),.024)
 phase=1;vs=[[] for _ in pal];fs=vs
 mi=(color+1)%10
 branches={2:2,3:5,6:3,9:4}.get(profile,1)
 for b in range(branches):
  if profile!=4:
   pts=[path(j/40,profile,b) for j in range(41)]
   tube(vs[mi],fs[mi],pts,.012 if profile==0 else .018)
 for j in range([65,80,105,190,55,100,145,210,105,200][profile]):
  t=rng.random();b=rng.randrange(branches)
  if profile==4: t=round(t*7)/7+rng.uniform(-.008,.008);t=max(0,min(1,t))
  x,y,z=path(t,profile,b)
  spread=[.03,.04,.035,.17,.075,.035,.035,.26,.045,.15][profile]*(1-t)
  x+=rng.gauss(0,spread);y+=rng.gauss(0,spread);z+=rng.gauss(0,spread*.7)
  if profile==7:z-=rng.random()*.36*(1-t)
  star(vs[mi],fs[mi],(x,y,z),rng.uniform(.013,.027)+(.02 if profile==4 else 0))
 output.append({"id":idx,"family":family,"profile":profile,"geometry":base64.b64encode(b''.join(particles)).decode('ascii')})

with open(sys.argv[-1],'w',encoding='utf8') as f:json.dump({"version":2,"families":families,"profiles":profiles,"palette":pal,"variants":output},f,ensure_ascii=False,separators=(',',':'))
