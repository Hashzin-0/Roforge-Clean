"""Blender authoring reference for two extra (not V2 replacement) ascent profiles.

Run: blender -b --python scripts/seasonal/looping-firework-paths.py -- /tmp/looping-firework-paths.blend
The same tangent-continuous normalized arclength equations are implemented in
src/lib/fireworks-v2.ts. Every loop closes a complete planar circle and descends
for half the circle before resuming its vertical ascent. The two separate
loops turn in opposite directions. No helix or z-axis interpolation is used.
"""
import math
import sys
import bpy

def point(progress,count,side=1):
    radius=.155 if count==1 else .103
    anchors=[.46] if count==1 else [.28,.68]
    circumference=2*math.pi*radius
    length=max(0,min(1,progress))*(1+count*circumference)
    previous=0
    for i,anchor in enumerate(anchors):
        straight=anchor-previous
        if length<straight:
            return previous+length,0
        length-=straight
        if length<=circumference:
            angle=length/radius
            return anchor+radius*math.sin(angle), side*(-1 if i%2 else 1)*radius*(1-math.cos(angle))
        length-=circumference
        previous=anchor
    return min(1,previous+length),0

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=121
scene.render.fps=24
material=bpy.data.materials.new("V2 warm gold emission")
material.diffuse_color=(1,.74,.32,1)
material.use_nodes=True
nodes=material.node_tree.nodes
nodes.clear()
em=nodes.new("ShaderNodeEmission")
em.inputs[0].default_value=(1,.74,.32,1)
em.inputs[1].default_value=5.5
output=nodes.new("ShaderNodeOutputMaterial")
material.node_tree.links.new(em.outputs[0],output.inputs[0])

for count in (1,2):
    collection=bpy.data.collections.new(f"Looping {count}")
    scene.collection.children.link(collection)
    x_offset=(count-1.5)*4
    curve=bpy.data.curves.new(f"Loop {count} arclength",'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=.018
    spline=curve.splines.new('POLY')
    spline.points.add(160)
    for i,q in enumerate(spline.points):
        along,lateral=point(i/160,count)
        q.co=(x_offset+lateral*7,0,along*7,1)
    trail=bpy.data.objects.new(f"Trail {count}",curve)
    collection.objects.link(trail)
    trail.data.materials.append(material)
    for frame,value in ((1,0),(121,1)):
        curve.bevel_factor_end=value
        curve.keyframe_insert(data_path="bevel_factor_end",frame=frame)
    curve.bevel_factor_mapping_end='SPLINE'
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.055)
    rocket=bpy.context.object
    rocket.name=f"Rocket {count}"
    for old in list(rocket.users_collection):
        old.objects.unlink(rocket)
    collection.objects.link(rocket)
    rocket.data.materials.append(material)
    for frame in range(1,122):
        along,lateral=point((frame-1)/120,count)
        rocket.location=(x_offset+lateral*7,0,along*7)
        rocket.keyframe_insert(data_path='location',frame=frame)
    for obj in (curve,rocket):
        action=obj.animation_data.action
        # Blender 4.3 uses legacy fcurves; both paths are sampled at
        # constant arclength increments and linearly keyed.
        for fcurve in action.fcurves:
            for key in fcurve.keyframe_points:
                key.interpolation='LINEAR'

scene.frame_set(121)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
