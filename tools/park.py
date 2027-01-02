"""פארק האתגר: מתקנים מבמבוק, עץ וחבל שנבנים ב-Blender ומורכבים על צילום קרחת היער (בהיפוך).
python3 tools/park.py <תיקיית עבודה> [רוחב] [דגימות]   ואז   python3 tools/park_join.py
יחידה אחת = גובה דמות. המצלמה כוילה לפי הצילום: אופק בשורה 170, גובה 5, מוקד 1413 פיקסלים ברוחב 1500."""
import bpy, sys, math, random, os
from mathutils import Vector
OUT = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 1288; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32
C = bpy.context; D = bpy.data; F, CH, Y0 = 1413., 5., 170.; R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S = C.scene
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.render.film_transparent = True
S.render.resolution_x = W; S.render.resolution_y = round(W * 1449 / 2576); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = -.1
def at(px, y, z=0.): Y = F * (CH - z) / (y - Y0); return Vector(((px - 750) * Y / F, Y, z))

# אור: שמש חמה מאחור ומעל, ואור יער ירקרק מכל הצדדים
w = D.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND') if any(n.type == 'BACKGROUND' for n in nt.nodes) else nt.nodes.new('ShaderNodeBackground')
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .5
rp.color_ramp.elements[0].color = (.10, .11, .04, 1); rp.color_ramp.elements[1].color = (1, .93, .72, 1); e = rp.color_ramp.elements.new(.35); e.color = (.42, .5, .25, 1)
sun = D.objects.new('sun', D.lights.new('sun', 'SUN')); S.collection.objects.link(sun); sun.data.energy = 6.5; sun.data.angle = .02; sun.data.color = (1, .82, .55); sun.rotation_euler = (Vector((0, 0, 0)) - Vector((-5, 5.5, 8))).to_track_quat('-Z', 'Y').to_euler()
fill = D.objects.new('fill', D.lights.new('fill', 'AREA')); S.collection.objects.link(fill); fill.data.energy = 480; fill.data.size = 12; fill.data.color = (1, .93, .78); fill.location = (-7, -2, 11); fill.rotation_euler = (Vector((1, 17, 1)) - fill.location).to_track_quat('-Z', 'Y').to_euler()
cam = D.objects.new('cam', D.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam; cam.location = (0, 0, CH); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.lens = 36 * F / 1500; cam.data.shift_y = -(422 - Y0) / 1500; cam.data.clip_end = 200

def mat(name, a, b, stretch=(1, 1, 14), scale=5, rough=.65, bump=.25, vary=.3):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; p = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = rough
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(1 / s * 6 for s in stretch); oi = n.new('ShaderNodeObjectInfo'); ad = n.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; l.new(co.outputs['Object'], mp.inputs[0]); cb = n.new('ShaderNodeCombineXYZ'); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 97; l.new(oi.outputs['Random'], mu.inputs[0]); l.new(mu.outputs[0], cb.inputs[0]); l.new(mu.outputs[0], cb.inputs[1]); l.new(mp.outputs[0], ad.inputs[0]); l.new(cb.outputs[0], ad.inputs[1])
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 7; no.inputs['Roughness'].default_value = .68; l.new(ad.outputs[0], no.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1); l.new(no.outputs[0], r.inputs[0])
    hs = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - vary; mr.inputs[4].default_value = 1 + vary * .6; l.new(oi.outputs['Random'], mr.inputs[0]); l.new(mr.outputs[0], hs.inputs['Value']); l.new(r.outputs[0], hs.inputs['Color']); # בלאי וכתמי אור: כתמים גדולים לפי מקום בעולם, לא לפי חפץ
    ge = n.new('ShaderNodeNewGeometry'); ds = n.new('ShaderNodeTexNoise'); ds.inputs['Scale'].default_value = .85; ds.inputs['Detail'].default_value = 3.5; l.new(ge.outputs['Position'], ds.inputs['Vector']); dr = n.new('ShaderNodeValToRGB'); dr.color_ramp.elements[0].position = .42; dr.color_ramp.elements[1].position = .60; dr.color_ramp.elements[0].color = (.40, .41, .36, 1); dr.color_ramp.elements[1].color = (1.15, 1.08, .95, 1); l.new(ds.outputs[0], dr.inputs[0])
    gr = n.new('ShaderNodeTexNoise'); gr.inputs['Scale'].default_value = 6; gr.inputs['Detail'].default_value = 9; gr.inputs['Roughness'].default_value = .75; l.new(ge.outputs['Position'], gr.inputs['Vector']); gd = n.new('ShaderNodeValToRGB'); gd.color_ramp.elements[0].position = .36; gd.color_ramp.elements[1].position = .56; gd.color_ramp.elements[0].color = (.5, .47, .40, 1); gd.color_ramp.elements[1].color = (1, 1, 1, 1); l.new(gr.outputs[0], gd.inputs[0])
    last = hs.outputs[0]
    for src in (dr, gd): mx = n.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; l.new(last, mx.inputs[0]); l.new(src.outputs[0], mx.inputs[1]); last = mx.outputs[0]
    l.new(last, p.inputs['Base Color'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = .02; l.new(no.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], p.inputs['Normal']); return m
BAM = mat('bamboo', (.24, .135, .045), (.46, .28, .105), rough=.42, bump=.12); WOOD = mat('wood', (.12, .07, .037), (.31, .195, .10)); PALE = mat('pale', (.19, .115, .06), (.39, .255, .135), rough=.55, bump=.15, vary=.16)
LOG = mat('log', (.07, .04, .022), (.21, .13, .075), bump=.7, scale=7); ROPE = mat('rope', (.28, .19, .09), (.52, .38, .2), (1, 1, 1), 30, .9, .5); THATCH = mat('thatch', (.17, .11, .05), (.44, .31, .15), rough=.9, vary=.5); NET = mat('net', (.015, .02, .014), (.04, .05, .03), (1, 1, 1), 20, .8)
COL = [mat('c%d' % i, tuple(v * .6 for v in c), c, (1, 1, 1), 4, .7, .2, .15) for i, c in enumerate([(.42, .07, .025), (.52, .32, .04), (.03, .20, .15), (.30, .36, .07), (.55, .42, .26)])]
GROUP = []
def keep(o, m, smooth=False): o.data.materials.clear(); o.data.materials.append(m); GROUP.append(o); [setattr(f, 'use_smooth', smooth) for f in o.data.polygons]; return o
def mesh(v, f, m, smooth=False): me = D.meshes.new('m'); me.from_pydata([tuple(q) for q in v], [], f); me.validate(); o = D.objects.new('m', me); S.collection.objects.link(o); return keep(o, m, smooth)
def pole(a, b, r, m=BAM, nodes=True, n=14):
    """מוט: גליל עם מפרקים של במבוק, בציר z מקומי כדי שהסיבים ירוצו לאורכו"""
    a, b = Vector(a), Vector(b); L = (b - a).length; prof = [(0, r)]
    if nodes:
        z = R.uniform(.1, .4)
        while z < L - .08: prof += [(z - .022, r * .985), (z - .008, r * 1.10), (z + .004, r * .96), (z + .016, r * 1.07), (z + .035, r * .985)]; z += R.uniform(.38, .5) * (1 + r * 2)
    prof.append((L, r)); v = [(q * math.cos(j / n * math.tau), q * math.sin(j / n * math.tau), z) for z, q in prof for j in range(n)]; k = len(prof)
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((k - 1) * n + j for j in range(n))]
    o = mesh(v, f, m, True); o.data.polygons[-1].use_smooth = o.data.polygons[-2].use_smooth = False; o.location = a; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); return o
def curve(pts, r, m=ROPE):
    cu = D.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = D.objects.new('c', cu); S.collection.objects.link(o); cu.materials.append(m); GROUP.append(o); return o
def sag(a, b, d, n=24): a, b = Vector(a), Vector(b); return [a.lerp(b, i / n) - Vector((0, 0, d * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
def lash(p, r, axis=(0, 0, 1)):  # קשירת חבל סביב מפגש מוטות
    ax = Vector(axis).normalized()
    for i in range(4): pole(Vector(p) + ax * (i - 1.5) * .028 - ax * .014, Vector(p) + ax * (i - 1.5) * .028 + ax * .014, r * 1.22, ROPE, False)
def slab(c, x, y, z, m=PALE, bev=.012):
    """קרש: c מרכז, x y z חצאי צירים (z לאורך הסיבים)"""
    x, y, z = Vector(x), Vector(y), Vector(z); o = mesh([(sx, sy, sz) for sx in (-x.length, x.length) for sy in (-y.length, y.length) for sz in (-z.length, z.length)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    from mathutils import Matrix
    M = Matrix((x.normalized(), y.normalized(), z.normalized())).transposed().to_4x4(); M.translation = Vector(c); o.matrix_world = M; b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; return o
def planks(o, u, v, n, th=.045, m=PALE, gap=.012, over=0):
    """משטח קרשים: פינה o, הקרשים לאורך u, נערמים לאורך v"""
    u, v = Vector(u), Vector(v); nrm = u.cross(v).normalized()
    for i in range(n): e = R.uniform(-.02, .02) + over; slab(Vector(o) + u * .5 + v * ((i + .5) / n) + nrm * R.uniform(0, .006), v.normalized() * (v.length / n / 2 - gap / 2), nrm * th / 2, u * .5 * (1 + e), m)
def flags(a, b, d, n, far=1.):
    p = sag(a, b, d, n * 2); curve(p, .012 * far)
    for i in range(n):
        q = p[2 * i + 1]; dr = (p[2 * i + 2] - p[2 * i]).normalized() * .13 * far; tw = Vector((R.uniform(-.05, .05), R.uniform(-.08, .08), -.3 * far)); mid = tw * .5 + Vector((0, R.uniform(-.03, .03), 0)); mesh([q - dr, q + dr, q + dr * .5 + mid, q - dr * .5 + mid, q + tw], [(0, 1, 2, 3), (3, 2, 4)], COL[i % 5], True)

def far():  # הגלגל הענק, המרפסת על העץ, הגשר התלוי והאומגה
    c = at(447, 470); hub = c + Vector((0, 0, 3.05)); rad = 2.45; N = 16
    for s in (-.45, .45):
        for dx in (-1.35, 1.35): pole(c + Vector((dx, s * 1.7, 0)), hub + Vector((0, s, .12)), .085)
        pole(c + Vector((-.9, s * 1.5, 1.05)), c + Vector((.9, s * 1.5, 1.05)), .05); lash(hub + Vector((0, s, 0)), .1)
        for k in range(N):
            a = k / N * math.tau + .13; b = a + math.tau / N; P = lambda q, r: hub + Vector((math.cos(q) * r, s * .72, math.sin(q) * r)); pole(hub + Vector((0, s * .72, 0)), P(a, rad), .038); pole(P(a, rad), P(b, rad), .045); pole(P(a, rad * .62), P(b, rad * .62), .028)
    pole(hub - Vector((0, .75, 0)), hub + Vector((0, .75, 0)), .11, LOG, False)
    for k in range(N):
        a = k / N * math.tau + .13; q = hub + Vector((math.cos(a) * rad, 0, math.sin(a) * rad)); pole(q - Vector((0, .36, 0)), q + Vector((0, .36, 0)), .03); m = COL[k % 5]
        for s in (-.26, .26):
            for e in (-.17, .17): curve([q + Vector((0, s, 0)), q + Vector((e, s, -.34))], .012)
        pr = [(.28, -.34), (.29, -.44), (.23, -.70), (.0, -.78)]; n = 18; v = [q + Vector((r * math.cos(j / n * math.tau), r * 1.3 * math.sin(j / n * math.tau), z)) for r, z in pr for j in range(n)]; mesh(v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)], m, True)
    t = Vector((5.35, 28.3, 0)); z = 3.15; TR = 1.9  # המרפסת סביב הגזע
    for j in range(40):
        a = math.pi * (.98 + 1.04 * j / 39); d = Vector((math.cos(a), math.sin(a), 0)); slab(t + Vector((0, 0, z)) + d * (TR - .45), Vector((-d.y, d.x, 0)) * .10, (0, 0, .035), d * .5, PALE)
    ps = [t + Vector((math.cos(a) * TR, math.sin(a) * TR, z)) for a in [math.pi * (1 + k / 7) for k in range(8)]]
    for i, p in enumerate(ps):
        if i not in (3, 4): pole(p, p + Vector((0, 0, .75)), .045)
        if i < 7 and i != 3: curve(sag(p + Vector((0, 0, .7)), ps[i + 1] + Vector((0, 0, .7)), .05, 8), .02); curve(sag(p + Vector((0, 0, .38)), ps[i + 1] + Vector((0, 0, .38)), .05, 8), .02)
        pole(p - Vector((0, 0, .05)), t + (p - t) * .45 * 1 - Vector((0, 0, 0)) + Vector((0, 0, -1.3 - .0 + (z - z))) , .05) if i % 2 == 0 else None
    for dx in (-.2, .2): pole(t + Vector((-.9 + dx, -2.35, 0)), t + Vector((-.9 + dx, -1.72, z + .5)), .04)
    for k in range(11): f = (k + 1) / 12; y = -2.35 + .63 * f; pole(t + Vector((-1.15, y, (z + .5) * f)), t + Vector((-.65, y, (z + .5) * f)), .026)
    a = t + Vector((-1.5, -1.3, z + 1.55)); e = at(175, 541) + Vector((0, .3, 2.35)); cab = sag(a, e, .55, 50); curve(cab, .018, NET)  # האומגה
    for s in (-.55, .55): pole(e + Vector((s * .35, s * 1.15, -2.1)), e + Vector((0, 0, .18)), .06)
    for s in (-.3, .3): pole(e + Vector((-1., s * 1.4, -2.1)), e + Vector((0, 0, .1)), .05)
    lash(e + Vector((0, 0, 0)), .1); q = cab[14]; slab(q + Vector((0, 0, -.03)), (.1, 0, 0), (0, .02, 0), (0, 0, .05), LOG); curve([q - Vector((0, 0, .05)), q - Vector((0, 0, .55))], .016); pole(q + Vector((-.24, 0, -.55)), q + Vector((.24, 0, -.55)), .025)
    return t, z

def bridge(t, z, b):  # גשר חבלים מהעץ אל המגדל
    a = t + Vector((.35, -1.75, z)); n = 34; d = (b - a); d.z = 0; s = Vector((-d.y, d.x, 0)).normalized() * .36; p = sag(a, b, .75, n)
    for i, q in enumerate(p): slab(q, d.normalized() * .14, (0, 0, .025), s * (1 + R.uniform(-.06, .06)), WOOD)
    for k in (-1, 1):
        top = [v + Vector((0, 0, .72)) for v in sag(a + s * k * 1.05, b + s * k * 1.05, .62, n)]; curve(top, .028); curve([v + s * k for v in p], .024)
        for i in range(0, n, 1): curve([top[i], p[i] + s * k], .010)

def near():
    # רמפת חצי צינור
    f, b, fl, rad, hgt = 15.0, 21.9, 1.15, 1.75, 1.32; cx = -.02; N = 14; am = math.acos(1 - hgt / rad); arc = [(fl + rad * math.sin(am * i / N), .1 + rad * (1 - math.cos(am * i / N))) for i in range(N + 1)]; top = arc[-1]; prof = [(-x, z) for x, z in arc[::-1]] + [(-.75, .1), (-.37, .1), (0, .1), (.37, .1), (.75, .1)] + arc
    for (x0, z0), (x1, z1) in zip(prof, prof[1:]):
        u = Vector((x1 - x0, 0, z1 - z0)); nr = Vector((-u.z, 0, u.x)).normalized(); cuts = [f, f + R.uniform(1.8, 2.7), f + R.uniform(4.2, 5), b]
        for y0, y1 in zip(cuts, cuts[1:]): slab((cx + (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), u / 2 * .985, nr * .03, (0, (y1 - y0) / 2 - .006, 0), PALE, .006)
    for s in (-1, 1):
        planks((cx + s * top[0], f, top[1]), (s * .85, 0, 0), (0, s * (b - f), 0) if s > 0 else (0, b - f, 0), 26, m=WOOD) if s > 0 else planks((cx - top[0] - .85, f, top[1]), (.85, 0, 0), (0, b - f, 0), 26, m=WOOD)
        pole((cx + s * top[0], f - .05, top[1] + .03), (cx + s * top[0], b, top[1] + .03), .035, NET, False)
        for y in (f + .05, 18.4, b): pole((cx + s * (top[0] + .8), y, 0), (cx + s * (top[0] + .8), y, top[1] + .78), .055); lash((cx + s * (top[0] + .8), y, top[1] - .06), .06)
        for z in (.4, .74): pole((cx + s * (top[0] + .8), f - .1, top[1] + z), (cx + s * (top[0] + .8), b, top[1] + z), .034)
        # הפאה הקדמית: קורה מעוגלת וצלעות
        face = [(cx + s * x, f + .02, z - .05) for x, z in arc]; n = len(face); v = [(x, f - .01, 0) for x, _, z in face] + face; mesh(v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], WOOD)
        curve([(x, f - .03, z) for x, _, z in face], .045, PALE)
        x0 = cx + s * top[0]; mesh([(x0, f + .3, 0), (x0 + s * .8, f + .3, 0), (x0 + s * .8, f + .3, top[1]), (x0, f + .3, top[1])], [(0, 1, 2, 3)], LOG)
        for k in range(5): xx = x0 + s * (.02 + .78 * k / 4); pole((xx, f, 0), (xx, f, top[1] - .02), .05 if k in (0, 4) else .032)
        for z in (.5, .95): pole((x0, f - .05, z), (x0 + s * .82, f - .05, z), .032)
        # סולם בצד
        for y in (16.4, 16.9): pole((cx + s * (top[0] + 1.25), y, 0), (cx + s * (top[0] + .84), y, top[1] + .25), .035)
        for k in range(5): q = (k + .7) / 5.3; xx = cx + s * (top[0] + 1.25 - .41 * q); pole((xx, 16.35, (top[1] + .25) * q), (xx, 16.95, (top[1] + .25) * q), .024)
    for (x, y, z, r) in ((-3.05, 15.6, top[1] + .1, .3), (.35, 16.2, .2, 1.2)): board(Vector((cx + x, y, z)), r)
    # מגדל הטיפוס, על משטח העץ שבצילום
    A, B, Cc, Dd = at(1086, 632, .35), at(1208, 582, .35), at(1424, 630, .35), at(1328, 692, .35); P = [A, B, Cc, Dd]; up = Vector((0, 0, 1)); dz = 3.15; rz = 4.15
    m0 = (A + Dd) / 2; planks(A, B - A, Dd - A, 15, .07, over=.04)
    for p in P: pole(p - up * .4, p + up * rz, .095)
    planks(A + up * dz, B - A, Dd - A, 15, .07, over=.05)
    for h in (.02, 1.6, dz - .06, dz + .42, dz + .78, rz - .05):
        for i, (p, q) in enumerate(zip(P, P[1:] + P[:1])):
            if h == 1.6 and i == 3 or (i == 1 and dz < h < rz - .1): continue
            pole(p + up * h, q + up * h, .055 if h < dz + .1 or h > 4 else .04); lash(p + up * h, .1)
    u = A - Dd; nr = Vector((u.y, -u.x, 0)).normalized(); nr = nr if nr.dot(Vector((0, 0, 0)) - m0) > 0 else -nr; lean = nr * .42  # קיר טיפוס נוטה מעט החוצה בראשו
    wall = lambda s, h: Dd + u * s + up * h + nr * .1 + lean * (h / dz)
    for i in range(12):
        for g0, g1 in ((0, 1.02), (1.03, 2.08), (2.09, dz + .05)): a, c = wall((i + .5) / 12, g0), wall((i + .5) / 12, g1); slab((a + c) / 2, u.normalized() * (u.length / 24 - .004), (c - a).cross(u).normalized() * .03, (c - a) / 2, PALE, .006)
    for k in range(46):
        s, h = R.uniform(.06, .94), .15 + (k + R.random()) / 46 * 2.85; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, location=wall(s, h) + nr * .045); o = C.object; sz = R.uniform(.05, .105); o.scale = (sz * R.uniform(.8, 1.5), sz, sz * R.uniform(.6, 1)); o.rotation_euler = [R.uniform(-.6, .6) for _ in range(3)]
        for vv in o.data.vertices: vv.co *= 1 + .18 * math.sin(vv.co.x * 4 + k) * math.cos(vv.co.y * 5 + k)
        keep(o, COL[R.choice([0, 0, 1, 2, 3])], True)
    for s in (.3, .7): curve([wall(s, dz + .9) + nr * .05, wall(s, dz) + nr * .14, wall(s, .1) + nr * .6], .014)
    u2 = Cc - Dd; n2 = Vector((u2.y, -u2.x, 0)).normalized(); n2 = n2 if n2.y < 0 else -n2; g = lambda s, h: Dd + u2 * (.06 + .88 * s) + up * h + n2 * (.10 + .75 * (1 - h / dz) ** 1.6)  # רשת טיפוס
    for i in range(10): curve([g(i / 9, dz * j / 16) for j in range(17)], .019)
    for j in range(14): curve([g(i / 9, dz * (j + .2) / 14) - up * .03 * math.sin(i * math.pi) for i in range(10)], .017)
    ce = sum(P, Vector()) / 4; ap = ce + up * (rz + 1.25)  # גג קש
    ev = [ce + (p - ce) * 1.38 + up * (rz - .12) for p in P]
    for i in range(4):
        a, c = ev[i], ev[(i + 1) % 4]; pole(a, ap, .05); mesh([a, c, ap], [(0, 1, 2)], THATCH)
        for row in range(9):
            t0 = row / 9; L = (ap - (a + c) / 2).length; n = int(64 * (1 - t0) + 6)
            for k in range(n):
                s = (k + R.random()) / n; root = a.lerp(c, s).lerp(ap, min(.99, t0 + .17)); tip = a.lerp(c, s).lerp(ap, t0 - .05 - R.random() * .05) + Vector((R.uniform(-.04, .04), R.uniform(-.04, .04), R.uniform(-.01, .07))); wd = (c - a).normalized() * R.uniform(.018, .04); o = mesh([root - wd, root + wd, tip + wd * .5, tip - wd * .5], [(0, 1, 2, 3)], THATCH)
    flags(A + up * (rz - .3), (cx - top[0] - .8, f + .05, top[1] + .85), .5, 24); flags((cx - top[0] - .8, f + .05, top[1] + .8), at(168, 668) + up * 2.0, .4, 13)
    br = (B + A) / 2 + up * (dz + .03)
    # מסלול שיווי משקל: קורה, חבל מתוח וגדמים
    a, b2 = at(168, 668), at(415, 640); pole(a, a + up * 2.05, .075); pole(b2, b2 + up * 1.5, .075)
    for h, r in ((.42, .03), (1.25, .016)): curve(sag(a + up * h, b2 + up * h, .05 if h < 1 else .1), r); lash(a + up * h, .08); lash(b2 + up * h, .08)
    a, b2 = at(150, 742), at(372, 716); pole(a + up * .36, b2 + up * .36, .12, LOG, False, 20)
    for q in (.12, .88):
        c = a.lerp(b2, q)
        for s in (-1, 1): pole(c + Vector((s * .05, -.24 * s, 0)), c + Vector((-s * .05, .16 * s, .48)), .045)
    for i, (px, y, h) in enumerate(((432, 705, .22), (478, 690, .34), (516, 672, .2))): c = at(px, y); pole(c, c + up * h, .15, LOG, False, 24); pole(c + up * h, c + up * (h + .012), .132, PALE, False, 24)
    # טרמפולינה
    c = at(1085, 752); Rr = .98; n = 40; ring = [c + Vector((math.cos(i / n * math.tau) * Rr, math.sin(i / n * math.tau) * Rr, .3)) for i in range(n + 1)]; curve(ring, .062, BAM); ins = [c + (p - c) * .84 + up * .05 for p in ring[:-1]]; mesh(ins + [c + up * .27], [(i, (i + 1) % n, n) for i in range(n)], NET, True)
    for i in range(n): curve([ring[i], ins[i]], .012); curve([ring[i], ins[(i + 1) % n]], .012)
    for i in range(0, n, 5): pole(ring[i] - up * .3, ring[i], .05, LOG, False)
    # ספסלים לצופים
    for (x0, y0, x1, y1) in ((560, 716, 742, 728), (828, 742, 968, 702)):
        a, b2 = at(x0, y0), at(x1, y1); d = b2 - a; s = Vector((-d.y, d.x, 0)).normalized(); slab((a + b2) / 2 + up * .33, s * .17, (0, 0, .045), d / 2, PALE, .03)
        for q in (.14, .86): pole(a.lerp(b2, q), a.lerp(b2, q) + up * .29, .115, LOG, False, 20)
    return br
def board(p, r):
    d = Vector((math.cos(r), math.sin(r), 0)); s = Vector((-d.y, d.x, 0)); slab(p + Vector((0, 0, .03)), s * .085, (0, 0, .012), d * .3, COL[0], .01)
    for e in (-.2, .2):
        for k in (-.07, .07): q = p + d * e + s * k; pole(q - s * .018 - Vector((0, 0, .02)), q + s * .018 - Vector((0, 0, .02)), .032, COL[4], False)

def grass():  # עשב לרגלי המתקנים, כדי שיעמדו באדמה ולא עליה
    v, fc = [], []; lines = [((-3.7, 14.96), (3.6, 14.96), 420)]
    for a, b in ((at(150, 742), at(372, 716)), (at(560, 716), at(742, 728)), (at(828, 742), at(968, 702))): lines.append((a[:2], b[:2], 110))
    for px, y in ((168, 668), (415, 640), (432, 705), (478, 690), (516, 672), (1086, 655), (1328, 735)): q = at(px, y); lines.append(((q.x - .2, q.y - .09), (q.x + .2, q.y - .09), 45))
    c = at(1085, 752); lines += [((c.x + math.cos(a) * .98 - .1, c.y + math.sin(a) * .98), (c.x + math.cos(a) * .98 + .1, c.y + math.sin(a) * .98), 14) for a in [math.pi * (1 + k / 9) for k in range(10)]]
    for a, b, n in lines:
        for _ in range(n):
            q = Vector((*a, 0)).lerp(Vector((*b, 0)), R.random()) + Vector((R.gauss(0, .03), R.gauss(0, .05), 0)); h = R.uniform(.04, .15); w_ = R.uniform(.004, .009); bend = Vector((R.uniform(-.06, .06), R.uniform(-.05, .05), h)); i = len(v); v += [q - Vector((w_, 0, 0)), q + Vector((w_, 0, 0)), q + bend * .6 + Vector((w_ * .7, 0, 0)), q + bend * .6 - Vector((w_ * .7, 0, 0)), q + bend * 1.0 + Vector((0, bend.y * .5, 0))]; fc += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
    mesh(v, fc, mat('grass', (.05, .10, .012), (.17, .26, .04), (1, 1, 1), 3, .6, 0), True)
def ground(): bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 40, 0)); o = C.object; o.is_shadow_catcher = True
ground(); t, z = far(); nf = len(GROUP); br = near(); grass(); nb = len(GROUP); bridge(t, z, br)
GF = GROUP[:nf]; GN = GROUP[nf:nb]; GB = GROUP[nb:]
# גזע העץ שבצילום מסתיר את מה שמאחוריו
bpy.ops.mesh.primitive_cylinder_add(radius=.85, depth=12, location=(t.x, t.y, 6)); C.object.is_holdout = True; trunk = C.object
def shot(name, on):
    for o in GROUP: o.hide_render = o not in on
    S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
GS = set(GF); shot('far', GS); trunk.hide_render = True; shot('bridge', set(GB)); shot('near', set(GN))
