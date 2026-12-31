"""Export the authored Blender numerals' actual per-particle paths and timing."""
import bpy,struct,base64,json,sys,math
from pathlib import Path
names=['2027 no coração','2027 na estrela','2027 cascata e estrobo','Sequência 2→0→2→7']
centers=[(-4.6,0,3),(4.6,0,3),(-4.6,0,-3),(4.6,0,-3)]
extents=[3.4,3.7,3.25,3.5]
times=[0,.22,.45,.66,.84,1]
result={}
studies=list(zip(names,centers,extents))+[('2027 inteiro',(-4.6,0,3.13),2.0)]
for name,center,extent in studies:
 source='2027 no coração' if name=='2027 inteiro' else name
 objects=[o for o in bpy.data.collections[source].objects if o.type=='MESH' and not o.name.startswith('Subida') and
          (name!='2027 inteiro' or o.name.startswith('2027 faísca'))]
 samples=[]
 for o in sorted(objects,key=lambda o:o.name):
  curves=o.animation_data.action.fcurves
  loc=[next(f for f in curves if f.data_path=='location' and f.array_index==i) for i in range(3)]
  sx=next(f for f in curves if f.data_path=='scale' and f.array_index==0)
  sz=next(f for f in curves if f.data_path=='scale' and f.array_index==2)
  ks=list(loc[0].keyframe_points);start=ks[1].co.x;end=ks[-1].co.x;dur=end-start
  peak=max(k.co.y for k in sx.keyframe_points);trail=max(k.co.y for k in sz.keyframe_points)
  points=[tuple((loc[i].evaluate(start+dur*t)-center[i])/extent for i in range(3)) for t in times]
  color=int(o.data.materials[0].name.split()[-1])
  fks=list(sx.keyframe_points)
  kind=0
  if len(fks)>7:
   frac=(fks[3].co.x-start)/dur
   kind=1 if frac<.32 else 2
  samples.append((start,end,color,kind,peak/extent,trail/extent,points))
 t0=min(v[0] for v in samples);t1=max(v[1] for v in samples)
 q=lambda x:max(-32767,min(32767,round(x*8192)))
 u=lambda x:max(0,min(65535,round(x*65535)))
 buf=bytearray()
 for start,end,color,kind,rad,trail,pts in samples:
  buf+=struct.pack('<HHBBHH',u((start-t0)/(t1-t0)),u((end-start)/(t1-t0)),color,kind,u(rad*4),u(trail*4))
  buf+=struct.pack('<18h',*[q(v) for p in pts for v in p])
 result[name]={'count':len(samples),'data':base64.b64encode(buf).decode()}
 print('EXPORTED',name,len(samples),len(buf))
out=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/numerals.json'
Path(out).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
