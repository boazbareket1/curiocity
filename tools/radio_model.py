"""מפסל את מכשיר הרדיו ב-Blender. python3 tools/radio_model.py <תיקיית פלט> [דגימות]. אחר כך חותכים לשקיפות ושומרים ב-assets/things/radio.webp"""
import bpy, sys, math
from mathutils import Vector
out = sys.argv[1]; spp = int(sys.argv[2]) if len(sys.argv) > 2 else 64
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = spp; S.cycles.use_denoising = True
S.render.film_transparent = True; S.render.resolution_x = 900; S.render.resolution_y = 760; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.8, .68, .5, 1); b.inputs[1].default_value = .8
def light(loc, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, .5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((3.5, 3.2, 4), 300, 3.4, (1, .9, .72)); light((-3.5, -4, 3), 210, 4, (1, .87, .68)) # חלון מאחור מימין, מילוי רך מלפנים
def mat(name, col, rough=.5, metal=0, wood=False, weave=False, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = emit
    if wood or weave:
        co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); L.new(co.outputs['Object'], mp.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); bm = N.new('ShaderNodeBump')
        if wood:
            mp.inputs['Scale'].default_value = (.55, 6, 9); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 3.2; t.inputs['Detail'].default_value = 9; t.inputs['Distortion'].default_value = .9; L.new(mp.outputs[0], t.inputs['Vector']); h = t.outputs[0]; r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; bm.inputs['Strength'].default_value = .12
        else:
            a = N.new('ShaderNodeTexWave'); c = N.new('ShaderNodeTexWave'); a.bands_direction = 'X'; c.bands_direction = 'Z'; q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'
            for v in (a, c): v.inputs['Scale'].default_value = 13; v.inputs['Distortion'].default_value = .5; L.new(mp.outputs[0], v.inputs['Vector'])
            L.new(a.outputs[1], q.inputs[0]); L.new(c.outputs[1], q.inputs[1]); h = q.outputs[0]; bm.inputs['Strength'].default_value = .5
        r.color_ramp.elements[0].color = (*[x * .42 for x in col], 1); r.color_ramp.elements[1].color = (*col, 1); L.new(h, r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color']); L.new(h, bm.inputs['Height']); L.new(bm.outputs[0], p.inputs['Normal'])
    return m
wood = mat('wood', (.33, .145, .055), .42, wood=True); dark = mat('dark', (.11, .045, .018), .5, wood=True); cloth = mat('cloth', (.62, .47, .27), .95, weave=True); brass = mat('brass', (.62, .41, .15), .32, 1); dial = mat('dial', (1, .72, .33), .4, emit=.01); ink = mat('ink', (.14, .05, .02), .6); red = mat('red', (.6, .08, .02), .5)
def fin(o, m, bev=0, seg=5):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: k = o.modifiers.new('b', 'BEVEL'); k.width = bev; k.segments = seg; k.limit_method = 'ANGLE'
    for f in o.data.polygons: f.use_smooth = True
    o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
def box(x, y, z, sx, sy, sz, m, bev=.02): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fin(o, m, bev)
def cyl(x, y, z, r, d, m, bev=.01): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=(x, y, z), rotation=(math.pi / 2, 0, 0), vertices=64); return fin(bpy.context.object, m, bev, 3)
F = -.42 # מישור החזית
box(0, 0, .72, 2.0, .84, 1.24, wood, .17); box(0, F - .005, .72, 1.76, .05, 1.0, dark, .1)
box(-.33, F - .03, .72, .98, .05, .84, cloth, .09)
for i in range(4): box(-.33, F - .065, .44 + i * .187, .98, .03, .035, wood, .012)
cyl(.5, F - .035, .9, .275, .05, brass); cyl(.5, F - .05, .9, .24, .05, dial, .004)
for i in range(11): a = math.radians(-120 + i * 24); o = box(.5 + .19 * math.sin(a), F - .078, .9 + .19 * math.cos(a), .012, .008, .05 if i % 5 == 0 else .03, ink, 0); o.rotation_euler = (0, a, 0)
o = box(.5 + .07 * math.sin(.6), F - .085, .9 + .07 * math.cos(.6), .016, .01, .19, red, 0); o.rotation_euler = (0, .6, 0); cyl(.5, F - .088, .9, .03, .03, brass, .006)
for x in (.34, .66): cyl(x, F - .08, .44, .095, .14, brass, .02); cyl(x, F - .15, .44, .07, .03, dark, .01)
for x in (-.78, .78):
    for y in (-.28, .28): bpy.ops.mesh.primitive_cylinder_add(radius=.06, depth=.12, location=(x, y, .06)); fin(bpy.context.object, dark, .01)
bpy.ops.mesh.primitive_torus_add(major_radius=.42, minor_radius=.035, location=(0, 0, 1.33), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (1, .55, 1); fin(o, brass) # ידית נשיאה
bpy.ops.mesh.primitive_plane_add(size=9); bpy.context.object.is_shadow_catcher = True
c = bpy.data.cameras.new('c'); c.lens = 70; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o
yaw, el, D = math.radians(33), math.radians(21), 7.0 # מעט מלמעלה ומימין, כמו המצלמה שבצילומי הבתים
o.location = (D * math.sin(yaw) * math.cos(el), -D * math.cos(yaw) * math.cos(el), .72 + D * math.sin(el)); o.rotation_euler = (Vector((0, 0, .72)) - o.location).to_track_quat('-Z', 'Y').to_euler()
p = next(x for x in dial.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
for name, col, e in (('radio', (.62, .5, .33), 0), ('radio-on', (1, .6, .2), 1.6)): # כבוי, ודולק
    p.inputs['Base Color'].default_value = p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = e; S.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
