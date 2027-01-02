import bpy, sys, math, random, os
from mathutils import Vector
C=bpy.context; D=bpy.data
def reset(w,h,spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=C.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True
    s.render.film_transparent=True; s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'; s.view_settings.exposure=-.05; s.view_settings.look='AgX - Medium High Contrast'
    w_=D.worlds.new('w'); s.world=w_; w_.use_nodes=True; b=w_.node_tree.nodes.get('Background') or w_.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(.55,.72,.5,1); b.inputs[1].default_value=.42
    def light(loc,e,size,col):
        l=D.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=D.objects.new('l',l); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    light((3.2,1.5,5),420,1.2,(1,.86,.62)); light((-3,-4,2.5),110,4,(.85,1,.8)); light((-2.5,3,3.5),160,1.5,(1,.95,.75))
    c=D.cameras.new('c'); c.type='PERSP'; c.lens=85; o=D.objects.new('c',c); s.collection.objects.link(o); s.camera=o; return o
def aim(cam,loc,t): cam.location=loc; cam.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def mat(name,col,rough=.5,sss=.15,coat=0,bump=.12,scale=9,mottle=.25,emit=0):
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value=rough; p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.12,.05,.03); p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    co=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=8; l.new(co.outputs['Object'],no.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.72; d=1-mottle; r.color_ramp.elements[0].color=(col[0]*d*.75,col[1]*d*.7,col[2]*d*.7,1); r.color_ramp.elements[1].color=(*[min(1,c*(1+mottle*.5)) for c in col],1)
    l.new(no.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    if bump: b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; n2=n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=scale*5; n2.inputs['Detail'].default_value=6; l.new(co.outputs['Object'],n2.inputs['Vector']); l.new(n2.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
def put(o,m): o.data.materials.clear(); o.data.materials.append(m); [setattr(f,'use_smooth',True) for f in o.data.polygons]; return o
def ball(loc,sc,m,rot=(0,0,0),seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=loc,rotation=rot); o=C.object; o.scale=sc; return put(o,m)
def lathe(prof,m,squash=1,wob=0,seed=1):
    rnd=random.Random(seed); N=72; v=[];f=[]
    for i,(r,z) in enumerate(prof):
        for j in range(N): a=j/N*math.tau; k=1+wob*math.sin(a*5+seed)*.5; v.append((r*k*math.cos(a),r*k*squash*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
    me=D.meshes.new('b'); me.from_pydata(v,[],f); o=D.objects.new('b',me); C.scene.collection.objects.link(o); put(o,m); s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1; return o
def leaf(base,length,width,yaw,tilt,curl,m,cup=.25):
    n=18;k=8;v=[];f=[]
    for i in range(n+1):
        t=i/n; w=width*math.sin(math.pi*min(1,t**.75))*(1-.15*t)+.004; ang=tilt+curl*t; 
        if i==0: x=0;z=0
        else: x+=length/n*math.sin(ang); z+=length/n*math.cos(ang)
        for j in range(k+1): u=j/k*2-1; v.append((x-cup*w*abs(u)**1.6*math.cos(ang)*-1*.6, u*w, z+cup*w*abs(u)**1.6*math.sin(ang)*.6+.006*math.sin(t*50)*abs(u)))
    for i in range(n):
        for j in range(k): q=i*(k+1)+j; f.append((q,q+1,q+k+2,q+k+1))
    me=D.meshes.new('l'); me.from_pydata(v,[],f); o=D.objects.new('l',me); C.scene.collection.objects.link(o); o.location=base; o.rotation_euler=(0,0,yaw); put(o,m); a=o.modifiers.new('t','SOLIDIFY'); a.thickness=.012; b=o.modifiers.new('s','SUBSURF'); b.levels=b.render_levels=1; return o
SK=[(.86,.50,.07),(.72,.17,.07),(.10,.42,.36),(.74,.20,.30),(.23,.20,.52),(.80,.70,.50)]
PROF=[lambda t:(.62*math.sin(math.pi*t)**.62*(1.12-.34*t),1.5*t), lambda t:(.5*math.sin(math.pi*t)**.6*(1.35-.8*t),1.72*t), lambda t:(.76*math.sin(math.pi*t)**.55*(1.06-.16*t),1.22*t)]
def creature(look,skin,path,size=(330,420),spp=40):
    cam=reset(*size,spp); aim(cam,(-.35,-8.6,3.1),(0,0,1.14)); col=SK[skin]; m=mat('skin',col,.42,.22,.25,.1,7,.3); dark=mat('foot',tuple(c*.45 for c in col),.6,.1)
    lf=mat('leaf',(.16,.40,.06),.38,.25,.3,.05,5,.35); fl=mat('fl',(.85,.16,.06),.4,.3,.2,.05,6,.3); ink=mat('ink',(.006,.005,.008),.06,0,1,0); wh=mat('w',(1,1,1),.2,0,0,0,emit=5)
    P=PROF[look%3]; pr=[P(max(.0005,min(.9995,i/40))) for i in range(41)]; H=pr[-1][1]; off=.13; o=lathe([(r,z+off) for r,z in pr],m,.92,.02,look+1)
    R=lambda z:max(r for r,q in pr if abs(q-(z-off))<.06)
    for sx in(-1,1): ball((sx*.24,-.08,.1),(.17,.24,.12),dark)
    ez=off+H*.60; er=R(ez); belly=mat('belly',tuple(min(1,c*.45+.5) for c in col),.55,.3,0,.08,8,.12)
    ball((0,-er*.30,off+H*.31),(er*.72,er*.72,H*.21),belly)
    for sx in(-1,1):
        a=.36; x=math.sin(a*sx)*er; y=-math.cos(a)*er*.92; ball((x,y+.045,ez),(.115,.10,.145),ink); ball((x+.045,y-.055,ez+.055),(.027,.02,.032),wh,seg=24); ball((sx*er*.70,-er*.62,ez-.2),(.085,.04,.055),mat('ch',(min(1,col[0]*.6+.38),col[1]*.5+.12,col[2]*.5+.12),.6,.3,0,0))
    # חיוך
    cu=D.curves.new('sm','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.017; cu.use_fill_caps=True; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(2); mz=ez-.2; mr=R(mz)
    for i,(x,dz) in enumerate([(-.1,.025),(0,-.03),(.1,.025)]): bp=sp.bezier_points[i]; bp.co=(x,-math.sqrt(max(0,mr*mr-x*x))*.92-.012,mz+dz); bp.handle_left_type=bp.handle_right_type='AUTO'
    so=D.objects.new('sm',cu); C.scene.collection.objects.link(so); cu.materials.append(ink)
    T=off+H-.03
    if look==0: leaf((0,0,T),.62,.16,.35,.35,.9,lf); leaf((0,0,T),.5,.14,math.pi+.2,.45,.8,lf)
    if look==1:
        for i in range(7): leaf((0,0,T-.02),.55-.03*(i%2),.075,i/7*math.tau+.2,.18,1.5,lf)
    if look==2:
        for i in range(9): leaf((0,0,T-.01),.34,.1,i/9*math.tau,.95,.35,fl)
        ball((0,0,T+.07),(.1,.1,.09),mat('y',(.95,.6,.05),.7,.2,0,.8,14))
    if look==3:
        lathe([(.02,T+.34),(.3,T+.30),(.56,T+.12),(.70,T-.12),(.66,T-.17),(.4,T-.08),(.05,T-.04)],mat('cap',(.40,.10,.05),.32,.25,.4,.06,6,.3)); rr=random.Random(4)
        for i in range(13): a=rr.random()*math.tau; q=.15+rr.random()*.42; z=T+.34-.5*q*q*1.75; ball((q*math.cos(a),q*math.sin(a),z),(.05+.02*rr.random(),)*2+(.028,),mat('d',(.93,.86,.7),.7,.2,0,.3,20))
    if look==4:
        for i in range(5): leaf((0,0,T-.02),.7,.10,i/5*math.tau+.5,.05,2.6,lf)
        ball((0,0,T+.12),(.13,.13,.17),mat('bud',(.85,.35,.10),.4,.35,.3))
    if look==5:
        for ring,(n,l,t) in enumerate([(8,.52,.75),(6,.5,.42),(4,.42,.12)]):
            for i in range(n): leaf((0,0,T-.02),l,.085,i/n*math.tau+ring*.4,t,.35,[lf,fl,mat('br',(.95,.42,.08),.4,.3,.2)][ring])
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def pod(opened,path):
    cam=reset(300,380,48); aim(cam,(-.35,-8.6,3.1),(0,0,1.02)); lf=mat('leaf',(.13,.33,.06),.4,.25,.3,.05,5,.35); sh=mat('pod',(.32,.13,.42),.35,.35,.4,.18,6,.35)
    for i in range(7): leaf((0,0,.02),.8,.17,i/7*math.tau+.3,1.0,.55,lf)
    n=6
    for i in range(n): leaf((0,0,.1),1.5,.40,i/n*math.tau+.26,.62 if opened else .42,-.05+(.55 if opened else -.86),sh,.7)
    ball((0,0,.62),(.26,.26,.30),mat('seed',(1,.66,.16),.3,.3,0,0,emit=9 if opened else 1.5))
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def note(path):
    cam=reset(300,300,48); aim(cam,(-.5,-8.6,2.6),(0,0,.98)); w=mat('wood',(.42,.22,.09),.55,.05,.1,.5,3,.45); b=mat('bark',(.17,.10,.06),.85,0,0,.9,8,.4)
    bpy.ops.mesh.primitive_cylinder_add(radius=.075,depth=1.3,location=(0,.08,.65),vertices=24); put(C.object,b); bpy.ops.mesh.primitive_cube_add(location=(0,0,1.38)); o=C.object; o.scale=(.92,.055,.5); put(o,w); m=o.modifiers.new('b','BEVEL'); m.width=.05; m.segments=4
    paper=mat('paper',(.93,.87,.72),.85,.1,0,.15,12,.08); bpy.ops.mesh.primitive_grid_add(x_subdivisions=20,y_subdivisions=20,size=1,location=(0,-.075,1.38),rotation=(math.pi/2,0,.0)); o=C.object; o.scale=(1.36,.72,1); put(o,paper)
    for v in o.data.vertices: v.co.z=.05*(abs(v.co.x)*2)**4*(1 if v.co.y<0 else .3)
    ink=mat('i',(.12,.08,.07),.9,0,0,0)
    for i,l in enumerate([.5,.54,.36]): bpy.ops.mesh.primitive_cube_add(location=(0,-.085,1.55-i*.15)); o=C.object; o.scale=(l,.004,.016); put(o,ink)
    ball((0,-.1,1.7),(.035,.03,.035),mat('pin',(.7,.1,.05),.2,0,1,0))
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
CU=[((.62,.16,.06),(.86,.62,.32)),((.05,.13,.30),(.75,.66,.48)),((.78,.45,.07),(.55,.14,.06)),((.12,.26,.10),(.80,.72,.48))]
def cushion(k,path):
    cam=reset(360,220,48); aim(cam,(0,-7.6,4.0),(0,0,.16)); cam.data.lens=92; a,b=CU[k]; m=mat('fab',a,.92,.05,0,.35,16,.18); n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); p.inputs['Sheen Weight'].default_value=.5
    co=n.new('ShaderNodeTexCoord'); w=n.new('ShaderNodeTexWave'); w.wave_type='RINGS' if k%2 else 'BANDS'; w.rings_direction='Z' if k%2 else 'X'; w.inputs['Scale'].default_value=1.5; w.inputs['Distortion'].default_value=.25; l.new(co.outputs['Object'],w.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; r.color_ramp.elements[1].position=.80; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1); l.new(w.outputs[0],r.inputs[0])
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[0].default_value=.72; l.new(p.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); l.new(r.outputs[0],mx.inputs[7]); l.new(mx.outputs[2],p.inputs['Base Color'])
    pr=[]
    for i in range(33): t=i/32*math.pi; c=-math.cos(t); pr.append((max(.0005,1.0*math.sin(t)**.42),.2+.2*(1 if c>0 else -1)*abs(c)**.8-(.07*math.exp(-(math.sin(t)*3.2)**2) if c>0 else 0)))
    lathe(pr,m,1,.012,k); bpy.ops.mesh.primitive_torus_add(major_radius=1.0,minor_radius=.028,location=(0,0,.2),major_segments=96); put(C.object,mat('pip',b,.8,0,0,.3,20,.1)); ball((0,0,.35),(.07,.07,.035),mat('btn',b,.7,0,0,.1))
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def signpost(path):
    cam=reset(520,480,56); aim(cam,(-.4,-9.4,2.4),(0,0,1.32)); w=mat('wood',(.36,.17,.065),.55,.05,.1,.5,3,.4); b=mat('bark',(.17,.10,.06),.85,0,0,.9,8,.4)
    bpy.ops.mesh.primitive_cylinder_add(radius=.085,depth=2.65,location=(0,.1,1.325),vertices=24); put(C.object,b)
    for i,(z,d,r) in enumerate([(2.3,-1,.025),(1.76,1,-.02),(1.22,-1,.015)]):
        L=1.12; H=.225; v=[(-L,0,-H),(L*.84,0,-H),(L*1.08,0,0),(L*.84,0,H),(-L,0,H)]; v=[(x*d,y,q) for x,y,q in v]; v+=[(x,.09,q) for x,_,q in v]; f=[(0,1,2,3,4),(9,8,7,6,5)]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)]
        me=D.meshes.new('s'); me.from_pydata(v,[],f); o=D.objects.new('s',me); C.scene.collection.objects.link(o); o.location=(.03*d,-.09,z); o.rotation_euler=(0,r,0); o.data.materials.append(w); m=o.modifiers.new('b','BEVEL'); m.width=.02; m.segments=3
        for x in (-.05,.05): ball((x*1.3,-.105,z+.0),(.022,.014,.022),mat('nail',(.10,.09,.08),.4,0,0,0),seg=16)
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def board(path):
    # לוח המודעות: שני עמודים, גג קש קטן, קרש לשם וארבעה לוחות עם דפים נעוצים
    cam=reset(520,520,56); aim(cam,(-.5,-9.6,2.5),(0,0,1.36)); rr=random.Random(11); w=mat('wood',(.36,.17,.065),.55,.05,.1,.5,3,.4); lt=mat('light',(.50,.29,.12),.65,.05,0,.5,5,.35); b=mat('bark',(.17,.10,.06),.85,0,0,.9,8,.4); th=mat('thatch',(.60,.41,.20),.9,.05,0,.3,22,.4); pin=mat('pin',(.7,.1,.05),.2,0,1,0); ink=mat('i',(.12,.08,.07),.9,0,0,0)
    def box(loc,sc,m,rot=(0,0,0),bev=.02):
        bpy.ops.mesh.primitive_cube_add(location=loc,rotation=rot); o=C.object; o.scale=sc; put(o,m); [setattr(f,'use_smooth',False) for f in o.data.polygons]; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=3; return o
    for x in (-1.12,1.12): bpy.ops.mesh.primitive_cylinder_add(radius=.085,depth=2.5,location=(x,.1,1.25),vertices=24); put(C.object,b)
    box((0,.08,1.17),(1.08,.045,.70),lt); box((0,-.02,2.06),(1.16,.05,.17),w,(0,.008,0))
    for x in (-.53,.53):
        for z in (.83,1.51):
            for q in (-1,1): box((x,-.005,z+q*.30),(.50,.04,.028),w,bev=.01); box((x+q*.475,-.005,z),(.028,.04,.30),w,bev=.01)
    cols=[(.93,.87,.72),(.86,.72,.36),(.66,.76,.50),(.90,.62,.44)]
    for k,(x,z) in enumerate([(-.53,1.51),(.53,1.51),(-.53,.83),(.53,.83)]):
        pa=mat('p%d'%k,cols[k],.85,.1,0,.15,12,.08)
        for i,dx in enumerate((-.23,.20)):
            h=.17+.03*rr.random(); y=.01-.012*i; a=rr.uniform(-.09,.09); dz=rr.uniform(-.03,.03); box((x+dx,y,z+dz),(.17,.004,h),pa,(0,a,0),.002); ball((x+dx,y-.02,z+dz+h*.8),(.024,.02,.024),pin,seg=16)
            for j,l in enumerate((.11,.12,.08)): box((x+dx,y-.007,z+dz+.05-j*.07),(l,.002,.009),ink,(0,a,0),.001)
    for side in (-1,1):
        for row in range(3):
            for i in range(110):
                x=-1.45+i/109*2.9+rr.uniform(-.03,.03); y0=.1+side*(.02+row*.16); z0=2.72-row*.12; L=.34+rr.uniform(-.04,.06); ang=1.0
                bpy.ops.mesh.primitive_cone_add(radius1=.019,radius2=.006,depth=L,vertices=6,location=(x,y0+side*math.sin(ang)*L/2,z0-math.cos(ang)*L/2),rotation=(side*ang,rr.uniform(-.12,.12),0)); put(C.object,th)
    bpy.ops.mesh.primitive_cylinder_add(radius=.06,depth=3.0,location=(0,.1,2.73),rotation=(0,math.pi/2,0),vertices=20); put(C.object,lt)
    C.scene.render.filepath=path; C.scene.view_settings.exposure=.35; bpy.ops.render.render(write_still=True)
def book(path):
    cam=reset(200,240,48); aim(cam,(-2.2,-8.2,2.8),(0,0,.62)); cam.data.lens=120
    for i,(x,h,t,c,a) in enumerate([(-.30,1.1,.17,(.55,.12,.06),0),(-.08,1.25,.2,(.07,.22,.24),0),(.17,1.0,.15,(.70,.45,.10),.0),(.44,1.05,.17,(.20,.28,.10),.2)]):
        bpy.ops.mesh.primitive_cube_add(location=(x,0,h/2),rotation=(0,a,0)); o=C.object; o.scale=(t/2,.36,h/2); put(o,mat('c',c,.6,.05,.1,.25,14,.25)); [setattr(p,'use_smooth',False) for p in o.data.polygons]; m=o.modifiers.new('b','BEVEL'); m.width=.025; m.segments=3
        for z in (.2,.82): bpy.ops.mesh.primitive_cube_add(location=(x+math.sin(a)*(z-.5)*h,-.362,h/2+(z-.5)*h),rotation=(0,a,0)); q=C.object; q.scale=(t/2*.92,.006,.018); put(q,mat('g',(.85,.65,.25),.35,0,.3,0))
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def disc(path):
    cam=reset(200,240,48); aim(cam,(-2.2,-8.2,2.8),(0,0,.62)); cam.data.lens=120
    bpy.ops.mesh.primitive_cylinder_add(radius=.55,depth=.03,location=(.24,.04,.62),rotation=(math.pi/2-.12,0,0),vertices=96); put(C.object,mat('v',(.012,.012,.014),.25,0,.6,.1,30,.1))
    bpy.ops.mesh.primitive_cylinder_add(radius=.19,depth=.036,location=(.24,.035,.62),rotation=(math.pi/2-.12,0,0),vertices=64); put(C.object,mat('l',(.75,.25,.06),.6,0,0,.1))
    bpy.ops.mesh.primitive_cube_add(location=(-.1,-.03,.6),rotation=(-.12,0,0)); o=C.object; o.scale=(.6,.025,.6); put(o,mat('s',(.72,.60,.40),.85,.05,0,.3,9,.2)); o.modifiers.new('b','BEVEL').width=.012
    bpy.ops.mesh.primitive_cylinder_add(radius=.3,depth=.01,location=(-.1,-.062,.6),rotation=(math.pi/2-.12,0,0),vertices=64); put(C.object,mat('k',(.10,.30,.28),.7,0,0,.2))
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
from mathutils import Matrix
def blade(m_,at,ang,L,W,bend,cup=.18,lean=0):
    o=leaf((0,0,0),L,W,0,lean,bend,m_,cup); o.matrix_world=Matrix.Translation(at)@Matrix.Rotation(ang,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'); return o
def veined(name,col,freq,slope):
    m=mat(name,col,.36,.12,.35,0,2.2,.35); n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); p.inputs['Transmission Weight'].default_value=0
    co=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); l.new(co.outputs['Object'],s.inputs[0]); a=n.new('ShaderNodeMath'); a.operation='ABSOLUTE'; l.new(s.outputs[1],a.inputs[0]); k=n.new('ShaderNodeMath'); k.operation='MULTIPLY_ADD'; l.new(a.outputs[0],k.inputs[0]); k.inputs[1].default_value=-slope; l.new(s.outputs[2],k.inputs[2])
    f=n.new('ShaderNodeMath'); f.operation='MULTIPLY'; l.new(k.outputs[0],f.inputs[0]); f.inputs[1].default_value=freq; w=n.new('ShaderNodeMath'); w.operation='SINE'; l.new(f.outputs[0],w.inputs[0]); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.45; b.inputs['Distance'].default_value=.03; l.new(w.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal']); return m
def big(kind,path):
    cam=reset(620,900,40); aim(cam,(0,-11.5,1.5),(0,0,1.5)); rr=random.Random(7); rib=mat('rib',(.38,.50,.14),.5,.1,.2,.05)
    def stem(h,r=.028,b=0): 
        cu=D.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; sp=cu.splines.new('POLY'); sp.points.add(20)
        for i in range(21): t=i/20; sp.points[i].co=(0,-.03-b*t*t,h*t,1); sp.points[i].radius=1.2-t
        o=D.objects.new('c',cu); C.scene.collection.objects.link(o); cu.materials.append(rib)
    if kind=='banana': blade(veined('b',(.10,.30,.035),46,.55),(0,0,0),0,3.0,.52,.35,.10); stem(2.9,.034,.12)
    if kind=='heart':
        g=veined('h',(.035,.20,.05),13,.9); stem(.9,.05); o=blade(g,(0,0,.5),0,2.3,.98,.5,.16)
    if kind=='palm':
        stem(2.7,.035); g=veined('p',(.13,.33,.05),0.1,0)
        for i in range(24):
            t=.10+i/24*.88
            for sx in(-1,1): blade(g,(0,-.01*i/24,2.7*t),sx*(1.15-.75*t+rr.uniform(-.06,.06)),1.25*math.sin(math.pi*(.18+.72*t))+.1,.062,rr.uniform(.2,.7),.5)
    if kind=='fern':
        stem(2.75,.022); g=mat('f',(.17,.38,.05),.45,.2,.15,.05,4,.35)
        for i in range(38):
            t=.06+i/38*.93; L=.78*(1-t)**.75*min(1,t*6+.4)+.05
            for sx in(-1,1): blade(g,(0,0,2.75*t),sx*(1.32-.35*t),L,.050+.02*(1-t),.35,.4)
    C.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); a=sys.argv[1]
    if a=='leaves': [big(k,f'out/{k}.png') for k in ('banana','heart','palm','fern')]
    elif a=='sign': signpost('out/signpost.png')
    elif a=='board': board('out/board.png')
    elif a=='home': signpost('out/signpost.png'); book('out/book.png'); disc('out/disc.png')
    elif a=='test':
        for i in range(6): creature(i,i,f'out/t{i}.png',(300,380),24)
        [cushion(k,f'out/c{k}.png') for k in range(4)]; pod(0,'out/pod.png'); pod(1,'out/pod-open.png'); note('out/note.png')
    elif a=='all':
        for l in range(6):
            for s in range(6): creature(l,s,f'out/b{l}{s}.png')
