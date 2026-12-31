import bpy, math, os, sys
from pathlib import Path
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
if len(args)!=1:raise SystemExit("Usage: blender -b approved.blend --python scripts/render-gui-santa-hat.py -- output-directory")
out=Path(args[0]).resolve();out.mkdir(parents=True,exist_ok=True)
from mathutils import Vector, Matrix
s=bpy.context.scene
for o in bpy.data.objects:
 if not any(c.name.startswith(("01","02")) for c in o.users_collection) and o.type not in ("LIGHT","CAMERA"):o.hide_render=True
for lc in bpy.context.view_layer.layer_collection.children:
 if lc.name.startswith("02"):lc.holdout=True
s.render.engine="CYCLES";s.cycles.samples=12;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=144;s.render.resolution_percentage=100
s.render.film_transparent=True;s.render.image_settings.color_mode="RGBA"
cam=s.camera;cam.data.type="ORTHO";cam.data.ortho_scale=2.2
# Renderer uses projected x/right, y/down, z/toward camera, Blender maps (x,-z,-y).
def world(v):return Vector((v[0],-v[2],-v[1]))
steps=48
for pi,pitch in enumerate((-.36,-.18,0,.18,.36)):
 for i in range(steps):
  yaw=i*math.tau/steps
  cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pitch),math.sin(pitch)
  right=world((cy,sy*sp,sy*cp));up=-world((0,cp,-sp));view=world((-sy,cy*sp,cy*cp))
  cam.location=up*.6+view*5
  cam.rotation_euler=Matrix((right,up,view)).transposed().to_euler()
  s.render.filepath=str(out/f"{pi}-{i:02}.png")
  if not os.path.exists(s.render.filepath):bpy.ops.render.render(write_still=True)
  print("HAT_FRAME",pi,i,flush=True)
