"""Render the editable V3 cut with Blender 4.3.2 (see docs/dimensional-cut.md)."""
import bpy
import json
import os
import sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args:
    raise SystemExit("Usage: blender -b assets-src/dimensional-cut/fenda-v3.blend -P scripts/dimensional-cut/render.py -- OUTPUT_DIR")
output = os.path.abspath(args[0])
os.makedirs(output, exist_ok=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 20
scene.cycles.use_denoising = False
scene.cycles.use_animated_seed = False
scene.render.threads_mode = "FIXED"
scene.render.threads = 4
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.render.fps = 24
scene.render.dither_intensity = 0
for obj in bpy.data.collections["01 · Maquete fiel à interface"].objects:
    obj.hide_render = True

# Separate the beauty and glare passes so the halo survives transparent edges.
nodes, links = scene.node_tree.nodes, scene.node_tree.links
layers = next(n for n in nodes if n.type == "R_LAYERS")
glare = next(n for n in nodes if n.type == "GLARE")
composite = next(n for n in nodes if n.type == "COMPOSITE")
glare.mix = 1
alpha = nodes.new("CompositorNodeSetAlpha")
alpha.mode = "REPLACE_ALPHA"
alpha.inputs["Alpha"].default_value = 1
links.new(glare.outputs["Image"], alpha.inputs["Image"])
for link in list(composite.inputs["Image"].links):
    links.remove(link)
links.new(layers.outputs["Image"], composite.inputs["Image"])
beauty = nodes.new("CompositorNodeOutputFile")
beauty.format.file_format = "PNG"
beauty.format.color_mode = "RGBA"
beauty.format.color_depth = "8"
beauty.file_slots[0].path = "beauty-"
links.new(layers.outputs["Image"], beauty.inputs[0])
glow = nodes.new("CompositorNodeOutputFile")
glow.format.file_format = "PNG"
glow.format.color_mode = "RGB"
glow.format.color_depth = "8"
glow.file_slots[0].path = "glow-"
links.new(alpha.outputs["Image"], glow.inputs[0])

settings = {
    "tag": ("TAG / fissura ouro", 512, 192, 6.85, (0, -1.70, 8.0)),
    "seal": ("SELO / fissura óptica", 512, 224, 4.45, (0, -1.50, 7.0)),
}
for key, (prefix, width, height, scale, offset) in settings.items():
    parent = bpy.data.objects[prefix + " · local frame"]
    rotation, location = parent.rotation_euler.to_matrix(), parent.location.copy()
    camera_data = bpy.data.cameras.new("WEB · " + key)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = scale
    camera = bpy.data.objects.new(camera_data.name, camera_data)
    scene.collection.objects.link(camera)
    camera.location = location + rotation @ Vector(offset)
    camera.rotation_euler = (location - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = width, height
    for obj in bpy.data.collections["02 · Fenda dimensional editável"].objects:
        obj.hide_render = not obj.name.startswith(prefix)
    raw = os.path.join(output, key + "-raw")
    os.makedirs(raw, exist_ok=True)
    beauty.base_path = glow.base_path = raw
    for frame in ([16] if "--peak-only" in args else range(1, 35)):
        scene.frame_set(frame)
        scene.render.filepath = os.path.join(raw, "unused-" + str(frame) + ".png")
        bpy.ops.render.render(write_still=False)
    print("Rendered", key, flush=True)
# The approved .blend is never saved or modified.
