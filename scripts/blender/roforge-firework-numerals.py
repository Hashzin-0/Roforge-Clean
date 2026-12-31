"""Original Blender source for the approved 2027 firework studies.\nRun with ROFORGE_NUMERAL_OUTPUT=/tmp/roforge-numerals blender -b -P this-file.\nSet ROFORGE_NUMERAL_FONT for a locally installed DejaVu Sans Bold font.\n"""
import bpy,math,random,os
from mathutils import Vector
from math import sin,cos,pi,sqrt
O=os.environ.get('ROFORGE_NUMERAL_OUTPUT', '/tmp/roforge-numerals')
os.makedirs(O,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
rng=random.Random(12973)
colors=[(1,.08,.18),(1,.65,.12),(.14,.65,1),(.6,.14,1),(.14,1,.53),(1,.95,.77),(1,.27,.65)]
mats=[]
for i,c in enumerate(colors):
 m=bpy.data.materials.new('Emissão '+str(i));m.use_nodes=True;n=m.node_tree.nodes;n.clear();e=n.new('ShaderNodeEmission');e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=7.;o=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(e.outputs[0],o.inputs[0]);mats.append(m)
# One shared mesh per color, geometric bright head and tapered 3D trail.
def template(mi):
 v=[(0,0,-1),(0,0,.15)]
 for z,r in [(-.16,.35),(0,1)]:
  for k in range(5):a=2*pi*k/5;v.append((r*cos(a),r*sin(a),z))
 f=[]
 for k in range(5):
  j=(k+1)%5;f += [(0,2+k,2+j),(2+k,7+k,7+j,2+j),(7+k,1,7+j)]
 m=bpy.data.meshes.new('Estrela/rastro %d'%mi);m.from_pydata(v,[],f);m.update();m.materials.append(mats[mi]);return m
meshes=[template(i) for i in range(7)]
def particle(col,name,center,d,start,duration,scale,color,kind='steady',trail=.18,gravity=.24):
 o=bpy.data.objects.new(name,meshes[color]);col.objects.link(o)
 d=Vector(d);center=Vector(center)
 # Every element gets its own start/end, ballistic curve and brightness envelope.
 points=[(start-1,0),(start,0.15),(start+duration*.22,1),(start+duration*.45,.9),(start+duration*.66,.75),(start+duration*.84,.48),(start+duration,0)]
 if kind=='blink':points += [(start+duration*.34,.05),(start+duration*.39,1),(start+duration*.55,.03),(start+duration*.59,.85),(start+duration*.74,.04),(start+duration*.78,.8)]
 if kind=='fairy':points += [(start+duration*.30,.28),(start+duration*.34,1),(start+duration*.49,.2),(start+duration*.54,1),(start+duration*.70,.08),(start+duration*.75,.6)]
 for fr,power in sorted(points):
  t=max(0,min(1,(fr-start)/duration))
  # fast expansion then deceleration; falling embers follow individual paths
  tt=1-(1-t)**1.65
  o.location=center+d*tt+Vector((.07*sin(t*pi*2),0,-gravity*t*t))
  vel=d*max(.12,1.65*(1-t)**.65)+Vector((0,0,-2*gravity*t))
  o.rotation_mode='QUATERNION';o.rotation_quaternion=vel.normalized().to_track_quat('Z','Y') if vel.length>.0001 else (1,0,0,0)
  o.scale=(max(.00001,scale*power),max(.00001,scale*power),max(.00001,trail*power*(.2+.8*(1-t))))
  o.keyframe_insert('location',frame=fr);o.keyframe_insert('rotation_quaternion',frame=fr);o.keyframe_insert('scale',frame=fr)
 return o
def shape(form,a,idx,n):
 if form=='heart':return Vector((16*sin(a)**3/17,0,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17))
 if form=='star':
  r=.48+.52*(.5+.5*cos(5*a))**3;return Vector((r*cos(a),0,r*sin(a)))
 if form=='ring':return Vector((cos(a),0,sin(a)))
 if form=='spiral':
  r=.15+.85*idx/n;return Vector((r*cos(a*3),0,r*sin(a*3)))
 u=rng.uniform(-1,1);rho=sqrt(1-u*u);return Vector((rho*cos(a),u*.43,rho*sin(a)))
def burst(col,center,form,n,rad,start,dur,palette,kind='steady',trail=.2,gravity=.3):
 for i in range(n):
  a=2*pi*i/n;d=shape(form,a,i,n)*rad*rng.uniform(.92,1.05)
  particle(col,form+' %03d'%i,center,d,start+rng.uniform(0,.7),dur*rng.uniform(.88,1.12),rng.uniform(.013,.034),rng.choice(palette),kind,trail*rng.uniform(.6,1.4),gravity*rng.uniform(.8,1.2))
from bisect import bisect_left
font=bpy.data.fonts.load(os.environ.get('ROFORGE_NUMERAL_FONT','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
def text_samples(text,width,n):
 cu=bpy.data.curves.new('_glyph','FONT');cu.body=text;cu.font=font;cu.size=1
 ob=bpy.data.objects.new('_glyph',cu);s.collection.objects.link(ob)
 dg=bpy.context.evaluated_depsgraph_get();ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles()
 tri=[tuple(Vector(mesh.vertices[i].co) for i in t.vertices) for t in mesh.loop_triangles]
 ev.to_mesh_clear();bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(cu)
 xs=[p.x for t in tri for p in t];zs=[p.y for t in tri for p in t]
 mx=(min(xs)+max(xs))/2;mz=(min(zs)+max(zs))/2;sc=width/(max(xs)-min(xs))
 cum=[];total=0
 for a,b,c in tri:total+=(b-a).cross(c-a).length/2;cum.append(total)
 for j in range(n):
  a,b,c=tri[min(len(tri)-1,bisect_left(cum,rng.random()*total))]
  u=sqrt(rng.random());v=rng.random();p=(1-u)*a+u*(1-v)*b+u*v*c
  yield Vector(((p.x-mx)*sc,rng.gauss(0,.035),(p.y-mz)*sc))
def numeral(col,text,c,w,start,palette,kind='steady',gravity=.24,trail=.15,n=420,dur=62):
 for i,d in enumerate(text_samples(text,w,n)):
  particle(col,f'{text} faísca {i:04d}',c,d,start+rng.uniform(0,.5),dur*rng.uniform(.92,1.08),rng.uniform(.012,.028),rng.choice(palette),kind,trail*rng.uniform(.7,1.3),gravity*rng.uniform(.8,1.2))
def launch(col,c,start,h=2.4,pal=1):
 # Each rising spark starts only after the rocket crosses that part of the trajectory.
 for k in range(37):
  t=k/36
  p=c+Vector((.05*sin(t*4),0,-h+h*t))
  particle(col,f'Subida {k:02d}',p,(rng.uniform(-.03,.03),0,.22),start-19+19*t,9,.013+(.006*t),pal,'steady',.14,.12)
def polygon_outline(col,c,form,rad,n,start,palette,kind='steady',grav=.28):
 for i in range(n):
  a=2*pi*i/n
  if form=='heart':
   v=shape('heart',a,i,n);v.z*=.85
  elif form=='star':
   # interpolate the edges of a genuine five-pointed star.
   k=int(i*10/n);f=i*10/n-k
   v0=Vector(((1 if k%2==0 else .53)*cos(pi/2+2*pi*k/10),0,(1 if k%2==0 else .53)*sin(pi/2+2*pi*k/10)))
   v1=Vector(((1 if (k+1)%2==0 else .53)*cos(pi/2+2*pi*(k+1)/10),0,(1 if (k+1)%2==0 else .53)*sin(pi/2+2*pi*(k+1)/10)))
   v=v0.lerp(v1,f)
  else:v=shape('ring',a,i,n)
  v*=rad*rng.uniform(.96,1.04)
  v.y+=rng.gauss(0,.05)
  particle(col,f'{form} {i:03d}',c,v,start+rng.uniform(0,1),65*rng.uniform(.93,1.1),rng.uniform(.018,.035),rng.choice(palette),kind,.16*rng.uniform(.65,1.4),grav)
def label(txt,c):
 cu=bpy.data.curves.new('Legenda','FONT');cu.body=txt;cu.size=.26;cu.align_x='CENTER'
 ob=bpy.data.objects.new('Legenda '+txt,cu);s.collection.objects.link(ob);ob.location=c;ob.rotation_euler=(pi/2,0,0);cu.materials.append(mats[5])
# Four independent editable collections, each with distinct firework dynamics.
for i,(name,c) in enumerate(zip(['2027 no coração','2027 na estrela','2027 cascata e estrobo','Sequência 2→0→2→7'],[Vector((-4.6,0,3)),Vector((4.6,0,3)),Vector((-4.6,0,-3)),Vector((4.6,0,-3))])):
 col=bpy.data.collections.new(name);s.collection.children.link(col)
 label(name,c+Vector((0,-.5,2.8)))
 if i==0:
  launch(col,c,22,pal=1)
  polygon_outline(col,c,'heart',3.1,150,22,[0,6],'fairy')
  numeral(col,'2027',c+Vector((0,0,.13)),3.4,23,[1,5],kind='fairy',n=510,dur=74)
 elif i==1:
  launch(col,c,22,pal=2)
  polygon_outline(col,c,'star',3.5,200,22,[1,5],'steady')
  numeral(col,'2027',c+Vector((0,0,-.04)),2.9,24,[2,5],kind='steady',n=440,dur=75)
  for k in range(5):
   a=pi/2+k*2*pi/5
   cp=c+Vector((2.7*cos(a),0,2.7*sin(a)))
   burst(col,cp,'sphere',12,.38,46+k*1.2,25,[1,5],kind='fairy',trail=.06)
 elif i==2:
  launch(col,c,22,pal=3)
  numeral(col,'2027',c+Vector((0,0,.40)),5.7,22,[2,3,5],kind='blink',gravity=.65,trail=.13,n=500,dur=86)
  for k in range(150):
   a=rng.uniform(-2.7,2.7);z=rng.uniform(-.1,.58)
   particle(col,'Cascata cintilante',c,(a,rng.gauss(0,.14),z),rng.uniform(32,44),rng.uniform(40,58),rng.uniform(.008,.020),rng.choice([2,3,5]),'fairy',rng.uniform(.18,.45),2.4)
 elif i==3:
  for j,d in enumerate('2027'):
   cp=c+Vector(((j-1.5)*1.72,0,.1))
   start=22+12*j
   launch(col,cp,start,h=2.2,pal=[1,2,4,6][j])
   numeral(col,d,cp,1.15,start,[[1,5],[2,5],[4,5],[6,5]][j],kind='steady',n=185,dur=83)
   for k in range(3):
    a=pi/2+2*pi*k/3
    cp2=cp+Vector((.68*cos(a),0,.72*sin(a)))
    burst(col,cp2,'sphere',9,.23,start+24+k*2,22,[1,5],kind='fairy',trail=.07)
bpy.ops.object.camera_add(location=(0,-32,0));cam=bpy.context.object;cam.rotation_euler=(pi/2,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=18.7;s.camera=cam
s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.001,.001,.004,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.15
s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.use_denoising=False
s.render.resolution_x=1600;s.render.resolution_y=1080;s.render.resolution_percentage=100;s.render.fps=24;s.frame_start=1;s.frame_end=144;s.view_settings.view_transform='Standard'
s.use_nodes=True;n=s.node_tree.nodes;n.clear();r=n.new('CompositorNodeRLayers');g=n.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.quality='MEDIUM';g.threshold=1.5;out=n.new('CompositorNodeComposite');s.node_tree.links.new(r.outputs['Image'],g.inputs['Image']);s.node_tree.links.new(g.outputs['Image'],out.inputs['Image'])
s.frame_set(71);bpy.ops.wm.save_as_mainfile(filepath=O+'/numerais-combinados.blend',compress=True)
# The editable scene is the source for export-fireworks-numerals.py.
# Rendering the full animation is optional; normal exports do not require it.
if os.environ.get('ROFORGE_NUMERAL_RENDER')=='1':
 for frame in [32,44,60,71,86]:
  s.frame_set(frame);s.render.filepath=f'{O}/frame-{frame:02d}.png';bpy.ops.render.render(write_still=True)
