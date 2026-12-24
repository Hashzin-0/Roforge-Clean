# Run only in a new Blender background process. See SKILL.md.
import sys, json, numpy as np
from pathlib import Path
import bpy as b
if not b.app.background or b.data.filepath or '--' not in sys.argv:
    raise RuntimeError('Run with --background --factory-startup and provide a fresh output folder after --')
args=sys.argv[sys.argv.index('--')+1:]
dest=Path(args[0]).resolve()
dest.mkdir(parents=True,exist_ok=False)
seed=int(args[1]) if len(args)>1 else 143
import bpy as b, math,random,os,bmesh
from math import cos,sin,pi,sqrt
from mathutils import Vector as V
random.seed(107)
R=random.uniform;pick=random.choice
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
random.seed(seed)
def rgb(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
materials={}
def mat(c):
 if c in materials:return materials[c]
 m=b.data.materials.new(c);materials[c]=m;m.use_nodes=True
 t=m.node_tree;t.nodes.clear()
 def node(kind,x,y):
  n=t.nodes.new('ShaderNode'+kind);n.location=(x,y);return n
 def link(a,i,d,j):t.links.new(a.outputs[i],d.inputs[j])
 coord=node('TexCoord',-1050,0);mapping=node('VectorMath',-850,0);mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(1,1,2.1);link(coord,'Object',mapping,0)
 noise=node('TexNoise',-620,0);noise.inputs['Scale'].default_value=1.4;noise.inputs['Detail'].default_value=4.2;noise.inputs['Roughness'].default_value=.62;link(mapping,0,noise,0)
 ramp=node('ValToRGB',-365,0);link(noise,0,ramp,0);r=ramp.color_ramp;r.elements.remove(r.elements[1])
 col=rgb(c.strip('*'))
 if c=='c3dadc':noise.inputs['Scale'].default_value=.001
 for i,(pos,f) in enumerate([(.18,.65),(.425,.86),(.431,.93),(.56,1),(.566,1.12),(.73,1.19)]):
  e=r.elements.new(pos) if i else r.elements[0];e.position=pos;e.color=tuple(min(1,x*f) for x in col[:3])+(1,)
 d=node('BsdfDiffuse',-65,100);d.inputs[1].default_value=1;link(ramp,0,d,0)
 em=node('Emission',-65,-120);link(ramp,0,em,0)
 mix=node('MixShader',170,0);mix.inputs[0].default_value=.88 if '*' in c else .18;link(d,0,mix,1);link(em,0,mix,2)
 link(mix,0,node('OutputMaterial',390,0),0)
 m.diffuse_color=col
 return m
groups={};group='Home'
def geom(v,f,c):
 a,h,k=groups.setdefault(group,([],[],[]));i=len(a);a.extend([tuple(p) for p in v]);h.extend([tuple(i+j for j in face) for face in f]);k.extend([c]*len(f))
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
def slab(points,delta,c):
 n=len(points);p=list(map(V,points));geom(p+[v+V(delta) for v in p],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)
def block(p,u,v,w,c):
 p=V(p)-w*.5
 slab([p+(u*i+v*j)*.5 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],w,c)
def box(p,d,c):block(p,X*d[0],Y*d[1],Z*d[2],c)
def axes(w):
 z=w.normalized();x=(Y if abs(z.y)<.92 else X).cross(z).normalized();return x,z.cross(x)
def beam(a,d,w,c,h=None):
 a=V(a);d=V(d);u,v=axes(d-a);block((a+d)*.5,u*w,v*(h or w),d-a,c)
def rod(a,d,r,c,r2=None,n=8):
 a=V(a);d=V(d);x,y=axes(d-a);v=[p+(x*cos(i*2*pi/n)+y*sin(i*2*pi/n))*rad for p,rad in [(a,r),(d,r if r2==None else r2)] for i in range(n)]
 geom(v,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)
def circle(p,u,v,r,w,c,start=0,end=2*pi,n=32):
 pts=[V(p)+(u*cos(start+(end-start)*i/n)+v*sin(start+(end-start)*i/n))*r for i in range(n+1)]
 for a,d in zip(pts,pts[1:]):rod(a,d,w,c,n=7)
def ball(p,d,c,n=7):
 p=V(p);a,bh,h=d;v=[];f=[]
 for j in range(3):
  z=(j-1)*.71
  for i in range(n):
   t=2*pi*(i+j*.36)/n;v.append(p+V((a*cos(t)*sqrt(1-z*z),bh*sin(t)*sqrt(1-z*z),h*z))*R(.88,1.1))
 v.extend([p-Z*h,p+Z*h])
 for i in range(n):
  k=(i+1)%n;f.extend([(3*n,k,i),(3*n+1,i+n*2,k+n*2)])
  for j in (0,n):f.append((i+j,k+j,k+j+n,i+j+n))
 geom(v,f,c)
tau=2*pi
def coll(name):
 c=b.data.collections.new(name);s.collection.children.link(c);return c
def flush(c):
 for name,(verts,faces,cols) in groups.items():
  m=b.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
  pal=list(dict.fromkeys(cols));indexes={k:i for i,k in enumerate(pal)}
  for cc in pal:m.materials.append(mat(cc))
  m.polygons.foreach_set('material_index',[indexes[v] for v in cols])
  o=b.data.objects.new(name,m);c.objects.link(o)
 groups.clear()
 return o
def disc(p,r,h,col,n=32,rt=None):rod(p,V(p)+Z*h,r,col,rt,n)
def polar(t):return X*cos(t)+Y*sin(t)
def strip(L,R,col):
 n=len(L);geom(L+R,[(i,i+1,n+i+1,n+i) for i in range(n-1)],col)
def path(points,rad):
 p=[V((x,y,0)) for x,y in points];a=[p[0]]
 for i in range(1,len(p)-1):
  q=p[i];u=(p[i-1]-q).normalized();v=(p[i+1]-q).normalized()
  d=min(rad,(p[i-1]-q).length*.46,(p[i+1]-q).length*.46)
  for j in range(13):
   t=j/12;a.append(q+u*d*(1-t)**2+v*d*t*t)
 a.append(p[-1]);return a
def offset(P,d,z):
 return [p+Z*z+Z.cross(P[min(i+1,len(P)-1)]-P[max(0,i-1)]).normalized()*d for i,p in enumerate(P)]
def band(P,l,r,z,col):strip(offset(P,l,z),offset(P,r,z),col)
P=path([(0,-44),(0,-29),(-25,-29),(-25,-10),(25,-10),(25,10),(-25,10),(-25,29),(0,29),(0,36)],6.6)
def samples(P,step):
 out=[];d=0
 for a,h in zip(P,P[1:]):
  while d<(h-a).length:
   out.append((a+(h-a).normalized()*d,(h-a).normalized()));d+=step
  d-=(h-a).length
 return out
road=np.array([v[:] for v,u in samples(P,.45)])
def dist(p,A=road):return np.sqrt(((A[:,:2]-np.array(p[:2]))**2).sum(1).min())
terrain=coll('01 Land');lane=coll('02 Path');town=coll('03 Village');green=coll('04 Trees')
group='Meadow';disc((0,0,-3),68,3,'88b348',128)
flush(terrain)
group='Golden sand lane'
band(P,-2.38,2.38,.047,'ae7844');band(P,-2.19,2.19,.06,'f5c77c')
for k in [-1,1]:
 band(P,k*1.84,k*2.13,.068,'e7ac63')
 for p,v in samples(P,1.15):
  n=Z.cross(v);block(p+n*2.28*k+Z*.089,v*1.08,n*.23,Z*.155,pick(['c98952','d59b5b','bd8053']))
group='Direction chevrons'
for p,v in samples(P,11.6)[1:]:

 n=Z.cross(v)
 for k in [-1,1]:
  slab([p+v*a+n*k*h+Z*.084 for a,h in [(.64,0),(-.11,.81),(-.57,.81),(.15,0)]],Z*.012,'fff0ad')
flush(lane)
group='Highlands | jade escarpments'
def strip(a,l,col):
 for i in range(len(a)):geom([a[i-1],a[i],l[i],l[i-1]],[(0,1,2),(0,2,3)],col)
rows=[[] for j in range(4)]
for i in range(84):
 t=tau*i/84;u=polar(t);h=10+2*sin(8*t)
 for r,(x,z) in zip(rows,[(60,-3),(62,h),(71,h),(73,-3)]):r.append(u*x+Z*z)
for i in range(4):strip(rows[i],rows[i-1],'629843' if i==2 else 'a56f60')
def mesa(t,r,w,d,h,n):
 u=polar(t);v=Z.cross(u);p=u*r;ang=R(0,6);slope=R(-2.35,2.35)
 rows=[[] for j in range(6)]
 for i in range(n):
  a=ang+tau*i/n;x=cos(a)*R(.87,1.12);y=sin(a)*R(.88,1.1)
  q=u*x*d+v*y*w;top=p+q+Z*(h+y*slope+x*.45+R(-.78,.78));rim=q.normalized()*min(.74,h*.046)
  for row,pt in zip(rows,[p+q*1.08-Z*2,p+q*R(.76,1.14)+Z*h*R(.32,.69),top-Z*.93,top+rim-Z*.75,top+rim-Z*.17,top]):row.append(pt)
 tone=pick(['ba8068','a56f60'])
 for i,col in enumerate([tone,tone,'174642','286548','629843']):strip(rows[i],rows[i+1],col)
 geom(rows[-1],[tuple(range(n))],'629843')
 geom(rows[0],[tuple(reversed(range(n)))],tone)
for i in range(24):
 t=i*tau/24
 h=[19,23,17,29,20,16,14,21,31,23,16,25][i] if i<12 else R(12,22)
 mesa(t,64,R(10,14),8,h,11)
for i in range(24):
 t=(i+.44)*tau/24

 mesa(t,57,R(4,9),4,R(7,15),8)
flush(terrain)
palettes=[['163e43','1e5946','29704a','489142','78b338','9cce43','c5df64'],['162f44','16474a','21635b','258058','469c50','70c064','b1dc6b'],['793950','ac4369','d95179','f77c93','fd9eab','ffb7ac','ffddc0'],['344735','536729','6a8b33','88ae37','a7c444','c4db56','e0eb79']]
def tree(idx,near):
 global group
 group=['Elm','Cedar','Cherry','Maple'][idx]+'  •  %03d'%j
 pal=palettes[idx]
 scale=R(.82,1.14);lean=polar(R(0,tau))*R(.18,.53)
 a=lean+Z*R(1.15,1.84);d=a+Z*.83-lean*.5
 rod(-Z*.14,a,.321,'593137',.165,8);rod(a,d,.172,'653c32',.115,7)
 if near:
  for i in range(5):
   u=polar(i*1.25);rod(a*.46+u*.094,u*.62,.143,'704332',.055,6)
 def tuft(p,w,h,ph):
  m=9 if near else 7
  layers=[]
  for k,(z,r) in enumerate([(-.96,.25),(-.49,.88),(.11,1),(.66,.75),(.94,.34)]):
   layer=[]
   for i in range(m):
    angle=(i+k*.32)*tau/m;u=polar(angle)
    layer.append(p+u*r*w*R(.81,1.18)+Z*h*(z+R(-.13,.13)))
   if layers:
    for i in range(m):
     q=layers[-1][i];v=layer[i];u=layer[i-1];t=layers[-1][i-1]
     f=ph+k-2+pick([0,0,0,1])
     geom([t,q,v,u],[(0,1,2),(0,2,3)],pal[min(6,max(0,f))])
   else:geom(layer,[tuple(reversed(range(m)))],pal[max(0,ph-2)])
   layers.append(layer)
  geom(layer,[tuple(range(m))],pal[min(6,ph+3)])
  for ii in range(22 if near else 9):
   angle=R(0,tau);u=polar(angle);v=Z.cross(u);z=R(-.76,.88)
   q=p+u*w*math.sqrt(1-z*z)*R(.86,1.09)+Z*z*h
   f=min(6,max(0,ph+int(2*z+1)+pick([-1,0,0,1,1])))
   for sign in [-1,1] if near else [1]:
    L=R(.106,.32)*w
    end=q+(u*.52+v*sign*.91+Z*R(-.33,1.04))*L;mid=q.lerp(end,.5)
    side=(Z*.34+u*.25-v*.18*sign)*L
    geom([q,mid-side,end,mid+side],[(0,1,2,3)],pal[f])
 num=6 if near else 4
 for i in range(num):
  u=polar(i*2.4);q=lean+u*R(.84,1.31)+Z*(2.51+.86*i/num+R(-.26,.21))
  elbow=a.lerp(q,.63)-Z*.24
  rod(a,elbow,.157,'583435',.09,6);rod(elbow,q,.1,'80513a',.04,5)
  tuft(q,R(.84,1.16),R(.58,.89),1 if i<num/2 else 2)
  if near:tuft(q+u*.52+Z*.42,.66,.49,2)
 for i in range(3):
  q=d+polar(2.1*i)*.6+Z*(.85+.35*i)
  rod(d,q,.108,'633a35',.042,6);tuft(q,R(1,1.37),R(.84,1.16),3)
 if near:tuft(q+Z*.58,.88,.72,4)
 obj=flush(green);obj.scale.z=scale
 return obj

# Circular homes. Roof ribs follow the slope between eaves and crown.
lots=[]
def home(x,y,r,stories,tile):
 global group
 group='House %02d'%len(lots)
 p=V((x,y,0));lots.append((p,r))
 face=(min(P,key=lambda a:(a-p).length)-p).normalized()
 right=Z.cross(face)
 for level in range(stories):
  q=Z*level*4.1
  disc(q,r,3.12,'f9dca3',18)
  for z,w,col in [(0,.27,'51333b'),(2.72,.19,'893e2b'),(2.97,.16,'3a2631')]:
   disc(q+Z*z,r+.073,w,col,18)
  for i in range(12):
   u=polar(i*tau/12+math.atan2(face.y,face.x));v=Z.cross(u)
   if i==0 and not level:
    block(q+u*(r-.06)+Z*1.21,v*1.64,u*.28,Z*2.42,'402939')
    for k in (-1,1):block(q+u*(r+.1)+Z*1.12+v*k*.35,v*.65,u*.06,Z*2.23,'84402b')
    continue
   a=q+u*r+Z*1.72
   block(a,v*1.27,u*.24,Z*1.47,'4b3339')
   block(a+u*.13,v*1.08,u*.04,Z*1.24,pick(['4e8197','6294ac','ffcc78*']))
   block(a+u*.16,v*.065,u*.05,Z*1.32,'362f3d')
  a=q+Z*3.1;top=r*(.82 if level<stories-1 else .39)
  disc(a,r+.51,.18,'462436',24)
  disc(a+Z*.17,r+.46,.85,tile,24,top)
  for i in range(24):
   u=polar(i*tau/24)
   rod(a+Z*.17+u*(r+.46),a+Z*1.02+u*top,.047,'673439',n=4)
  disc(a+Z*1.01,top+.08,.12,'693534',24)
  r*=.82
 flush(town).location=p
home(0,43,6.2,4,'c44423')
for x,y in [(-14,-19),(14,-20),(0,0),(-14,0),(14,0),(-14,20),(12,20),(-35,-18),(-36,6),(35,-8),(32,16),(-23,39),(23,38),(-9,-40),(11,-38)]:
 r=R(2.85,4.2)
 if dist((x,y))>r+3.2:home(x,y,r,pick([1,2,2]),pick(['c95329','387a7d','366184','d68227']))
j=0
for _ in range(450):
 p=V((R(-49,49),R(-49,49),0))
 if p.length>49 or dist(p)<5.2 or any((q-p).length<r+2.75 for q,r in lots):continue
 lots.append((p,1.35));j+=1
 o=tree(pick([0,0,0,1,1,2,3]),j<=5);o.location=p;o.rotation_euler.z=R(0,tau)
 o.shape_key_add(name='Rest');key=o.shape_key_add(name='Wind')
 for pt in key.data:pt.co.x+=.18*(max(pt.co.z,0)/5)**2
 key.slider_min=-1
 for frame in range(1,194,12):
  key.value=sin(j+tau*(frame-1)/96);key.keyframe_insert('value',frame=frame)
 if j>=72:break

# Convert layout coordinates to world units once.
scale=5.5
for o in s.objects:
 o.location*=scale;o.scale*=scale
s.frame_end=192;s.frame_set(1)
def camera(name,p,q,lens):
 cam=b.data.cameras.new(name);o=b.data.objects.new(name,cam);s.collection.objects.link(o)
 o.location=V(p)*scale;o.rotation_euler=(V(q)-V(p)).to_track_quat('-Z','Y').to_euler()
 cam.lens=lens;cam.clip_end=4000;return o
aerial=camera('Aerial',(28,-72,68),(0,2,2),33)
street=camera('Street',(0,-37,1.42),(-10,-14,5),30)
s.camera=aerial
sun=b.data.lights.new('Afternoon','SUN');sun.energy=2.6;sun.angle=.14;sun.color=(1,.86,.71)
o=b.data.objects.new('Afternoon',sun);s.collection.objects.link(o);o.rotation_euler=(.45,-.55,-.32)
s.world=b.data.worlds.new('Blue sky');s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.28,.62,1,1);s.view_settings.exposure=.45
s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.view_settings.view_transform='Khronos PBR Neutral'
s.render.resolution_percentage=100;s.render.resolution_x=1080;s.render.resolution_y=720
s.render.filepath='//aerial.png'
points=[(p+Z*.1)*scale for p,u in samples(P,1.5)]+[(P[-1]+Z*.1)*scale]
dg=b.context.evaluated_depsgraph_get()
tri=sum(len(o.evaluated_get(dg).data.loop_triangles) for o in s.objects if o.type=='MESH')
checks=0
for p,u in samples(P,.35):
 for dx in (-4,0,4):
  a=p*scale+Z*.87+Z.cross(u)*dx
  hit=s.ray_cast(dg,a,Z,distance=5.2)
  floor=s.ray_cast(dg,a,-Z,distance=1.3)
  if hit[0] or not floor[0] or floor[4].name not in ('Golden sand lane','Direction chevrons'):
   raise RuntimeError('Check clearance at '+str(a))
  checks+=1
print('Triangles',tri,'Clearance probes',checks,flush=True)
(dest/'route.json').write_text(json.dumps(dict(units='Blender XYZ, Z up, stud scale',waypoints=[list(p) for p in points],triangles=tri,probes=checks),indent=2))
b.ops.wm.save_as_mainfile(filepath=str(dest/'village.blend'),compress=True)
s.render.use_persistent_data=True
for cam,label in [(aerial,'aerial'),(street,'street')]:
 s.camera=cam;s.render.filepath=str(dest/(label+'.png'));b.ops.render.render(write_still=True)


