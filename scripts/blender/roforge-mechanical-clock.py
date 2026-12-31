import bpy, math, os
from mathutils import Vector
from math import pi,cos,sin
OUT=os.environ.get('ROFORGE_CLOCK_OUTPUT', os.path.abspath('clock-output'))
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
# Build in XY facing +Z then rotate all meshes -90deg about X -> facing Blender -Y,
# which exports +Z in glTF, while the original dial +Y becomes glTF +Y.
def mat(name,col,metal=0,rough=.35):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
steel=mat('Gunmetal steel',(.16,.19,.22),.9,.24)
edge=mat('Polished bronze',(.5,.24,.06),.86,.22)
brass=mat('Satin champagne',(.73,.43,.11),.87,.30)
dark=mat('Blackened dial',(.027,.035,.045),.52,.38)
silver=mat('Rhodium',(.64,.70,.74),.88,.24)
ruby=mat('Ruby jewels',(.29,.008,.025),.3,.14)
ivory=mat('Luminous ivory',(.82,.78,.61),.15,.27)
orange=mat('Roforge ember',(.93,.19,.025),.48,.22)
glass=mat('Crystal',(.86,.95,1),0,.08)
p=glass.node_tree.nodes.get('Principled BSDF');p.inputs['Alpha'].default_value=.07;p.inputs['IOR'].default_value=1.45
glass.diffuse_color=(.86,.95,1,.07)
def obj(name,v,f,m):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);me.materials.append(m);return o
def ring(name,r1,r2,z,d,m,n=96):
 v=[]
 for zz in [z-d/2,z+d/2]:
  for r in [r1,r2]:
   v.extend((r*cos(2*pi*i/n),r*sin(2*pi*i/n),zz) for i in range(n))
 f=[]
 for i in range(n):
  j=(i+1)%n; f += [(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),(i,2*n+i,2*n+j,j),(n+i,n+j,3*n+j,3*n+i)]
 o=obj(name,v,f,m)
 for poly in o.data.polygons:poly.use_smooth=True
 return o
def cyl(name,r,z,d,m,xy=(0,0),n=64):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=(*xy,z));o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def box(name,xy,z,dims,m,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(*xy,z));o=bpy.context.object;o.name=name;o.dimensions=dims;o.rotation_euler.z=rot;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);return o
def join(name,objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=name
 scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR');return o
def bevel(o,width=.008):
 b=o.modifiers.new('Machined edge','BEVEL');b.width=width;b.segments=2
 n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
# Solid back, separate outer case and stepped machined bevels.
cyl('case_back',1.025,-.135,.07,steel)
case=ring('case',.91,1.09,-.015,.22,steel);bevel(case,.017)
ring('bezel_outer',1.018,1.095,.122,.048,edge)
ring('bezel_inner',.997,1.022,.148,.023,brass)
ring('dial',.78,.997,.082,.056,dark)
ring('dial_trim_outer',.975,.99,.119,.014,silver)
ring('dial_trim_inner',.767,.789,.119,.019,edge)
cyl('movement_plate',.915,-.083,.05,dark)
# radial brushing: real shallow channels at inner face
lines=[]
for k in range(96):
 a=k*2*pi/96;r=.907
 lines.append(box('line',(r*cos(a),r*sin(a)),.111,(.105,.0025,.002),steel,a))
join('dial_radial_brush',lines)
# hour & minute indices in separate stable layers
hours=[];minutes=[]
for k in range(60):
 a=pi/2-k*2*pi/60
 if k%5==0:
  q=box('hour',(.918*cos(a),.918*sin(a)),.132,(.09,.024,.018),brass,a);hours.append(q)
  q=box('lume',(.918*cos(a),.918*sin(a)),.144,(.059,.008,.005),ivory,a);hours.append(q)
 else:
  q=box('minute',(.955*cos(a),.955*sin(a)),.12,(.029,.007,.008),silver,a);minutes.append(q)
join('hour_indices',hours);join('minute_indices',minutes)
# Numerical quarters as real triangulated text geometry
for lab,xy in [('12',(0,.855)),('3',(.855,0)),('6',(0,-.855)),('9',(-.855,0))]:
 bpy.ops.object.text_add(location=(*xy,.121));o=bpy.context.object;o.name='numeral_'+lab;o.data.body=lab;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.103;o.data.extrude=.0012;o.data.materials.append(ivory);bpy.ops.object.convert(target='MESH')
def gear(name,xy,r,z,n,color):
 # true toothed annular cog, three spokes, pinion/bearing; individual center pivot
 v=[];faces=[];N=n*4
 for zz in [z-.017,z+.017]:
  for kind in [0,1]:
   for i in range(N):
    a=i*2*pi/N
    rr=r*.62 if kind==0 else r*(1 if i%4 in (1,2) else .88)
    v.append((xy[0]+rr*cos(a),xy[1]+rr*sin(a),zz))
 for i in range(N):
  j=(i+1)%N;faces.extend([(i,j,N+j,N+i),(2*N+i,3*N+i,3*N+j,2*N+j),(i,2*N+i,2*N+j,j),(N+i,N+j,3*N+j,3*N+i)])
 g=obj(name,v,faces,color);parts=[g,cyl('hub',r*.22,z,.055,color,xy,n=24)]
 for j in range(3):
  a=j*2*pi/3+.4;parts.append(box('spoke',(xy[0]+r*.43*cos(a),xy[1]+r*.43*sin(a)),z,(r*.57,r*.12,.028),color,a))
 g=join(name,parts)
 scene.cursor.location=(*xy,z);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 cyl(name+'_jewel',r*.11,z+.035,.022,ruby,xy,n=20)
 return g
spec=[('gear_01',(-.37,.31),.32,.003,34,brass),('gear_02',(.27,.38),.26,.005,27,silver),('gear_03',(.40,-.14),.28,.018,30,brass),('gear_04',(-.26,-.32),.36,.005,36,brass),('gear_05',(-.01,.03),.19,.034,22,silver),('gear_06',(.18,-.51),.15,.024,18,silver)]
for args in spec:gear(*args)
# decorative openwork bridges around the visible movement
bridge=[]
for a in [pi*.23,pi*.77,pi*1.5]:
 x=.55*cos(a);y=.55*sin(a);bridge.append(box('bridge',(x,y),.04,(.49,.082,.035),steel,a))
join('movement_bridges',bridge)
# brass mounting screws and real slot inset as charcoal bar
for k in range(6):
 a=2*pi*k/6+.25;xy=(.73*cos(a),.73*sin(a))
 o=cyl('screw_%02d'%k,.044,.077,.03,silver,xy,n=20)
 slot=box('slot',xy,.094,(.053,.008,.003),dark,a+.6);join('screw_%02d'%k,[o,slot])
# Hands are centered at their pinion: zero rotation points vertically to twelve.
def hand(name,w,L,z,m):
 pts=[(-w*.33,-.15),(-w*.57,.14),(-w*.47,L-.12),(0,L),(w*.47,L-.12),(w*.57,.14),(w*.33,-.15)]
 v=[(x,y,zz) for zz in [z-.008,z+.008] for x,y in pts]
 N=len(pts);f=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
 h=obj(name,v,f,m)
 hub=cyl('hub',w*.72,z,.036,m,n=32)
 join(name,[h,hub]);return bpy.data.objects[name]
hand('hand_hour',.105,.56,.177,brass)
hand('hand_minute',.075,.735,.209,silver)
hand('hand_second',.029,.84,.24,orange)
cyl('center_cap',.044,.27,.028,edge,n=40)
cyl('glass',.995,.292,.008,glass)
# Winding crown, radial ridges, separate from case
bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.104,depth=.14,location=(1.115,0,.005),rotation=(0,pi/2,0));crown=bpy.context.object;crown.name='crown';crown.data.materials.append(steel)
ridges=[crown]
for i in range(20):
 a=2*pi*i/20;ob=box('grip',(1.115,.106*cos(a)),.005+.106*sin(a),(.12,.013,.013),brass,0);ridges.append(ob)
join('crown',ridges)
# Transform geometry & pivots into Blender -Y orientation while preserving local hand +Z rotation
# Rotation is baked into mesh and world pivots, not left on objects.
from mathutils import Matrix
R=Matrix.Rotation(pi/2,4,'X')
for o in list(scene.objects):
 if o.type=='MESH':
  M=o.matrix_world.copy();o.data.transform(R@M);piv=(R@M).translation;o.matrix_world=Matrix.Translation(piv);o.data.transform(Matrix.Translation(-piv))
# case and glass should be recentered globally; hands now have origin [0,0,0].
scene.cursor.location=(0,0,0)
bpy.ops.object.select_all(action='DESELECT')
meshes=[o for o in scene.objects if o.type=='MESH']
for o in meshes:o.select_set(True)
bpy.context.view_layer.objects.active=bpy.data.objects['case']
bpy.ops.export_scene.gltf(filepath=OUT+'/clock.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
# Preview only. Set apparent hand angles for attractive clock face without affecting GLB.
for name,angle in [('hand_hour',-55),('hand_minute',55),('hand_second',-155)]:
 bpy.data.objects[name].rotation_euler.y=math.radians(angle)
# Hide transparent face for clean preview of mechanism (GLB still includes it).
bpy.data.objects['glass'].hide_render=True
def target(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.15,-5.8,2.0));camera=bpy.context.object;target(camera,(0,0,0));camera.data.type='ORTHO';camera.data.ortho_scale=2.9;scene.camera=camera
for name,loc,size,power in [('Key',(-3,-4,4),4,450),('Fill',(3,-2,-1),3,300),('Rim',(1,2,3),3,450)]:
 bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.name=name;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;target(ob,(0,0,0))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.05,.065,.09,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.4
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.resolution_x=1200;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
scene.render.film_transparent=False
scene.render.filepath=OUT+'/clock-preview.png';bpy.ops.wm.save_as_mainfile(filepath=OUT+'/clock.blend')
if os.environ.get('ROFORGE_CLOCK_RENDER')=='1':bpy.ops.render.render(write_still=True)
print('MESHES',len(meshes),'POLYGONS',sum(len(o.data.polygons) for o in meshes))
