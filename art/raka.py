"""From the repo root run blender -b -t 6 -P art/raka.py then python art/pack.py."""
from math import pi, sin, cos, exp
from pathlib import Path
import sys

import bpy as b
from mathutils import Vector

folder = Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0, str(folder))
from gait import CLIPS, YAW, gait, leg_angles, seated, smooth, climb, arm_angles, dangling

scene = b.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 2
scene.render.film_transparent = True
scene.render.use_persistent_data = True
scene.render.resolution_x = 224
scene.render.resolution_y = 320
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.world = b.data.worlds.new('Studio')
scene.world.color = (.53, .5, .48)
scene.view_settings.view_transform = 'Standard'
b.context.preferences.filepaths.save_version = 0
photo = b.data.images.load(str(folder.parent / 'public' / 'foto2png.png'))
photo.pack()
W, H = photo.size
assert (W, H) == (941, 1672), 'Reference dimensions changed'
materials = {}


def material(color):
    if color in materials:
        return materials[color]
    m = b.data.materials.new(color)
    m.use_nodes = True
    tree = m.node_tree
    shader = tree.nodes.get('Principled BSDF')
    if color == 'Portrait':
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image = photo
        tex.location = (-450, 150)
        # Most studio lighting is already in the reference. Retain a little live shading.
        tree.links.new(tex.outputs['Color'], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = .83
        tint = tree.nodes.new('ShaderNodeVectorMath')
        tint.operation = 'SCALE'
        tint.inputs['Scale'].default_value = .17
        tint.location = (-210, 240)
        tree.links.new(tex.outputs['Color'], tint.inputs[0])
        tree.links.new(tint.outputs[0], shader.inputs['Base Color'])
        shader.inputs['Specular IOR Level'].default_value = .028
    else:
        m.diffuse_color = [(int(color[i:i+2], 16)/255)**2.2 for i in (0,2,4)] + [1]
        shader.inputs['Base Color'].default_value = m.diffuse_color
    shader.inputs['Roughness'].default_value = .58
    materials[color] = m
    return m


# Use the portrait's pixel landmarks as bind coordinates. Depth points toward the camera.
def xyz(x, row, depth=0):
    return Vector((x-468, -depth, 1580-row)) / 400


bind = {None: Vector()}
joints = []


def joint(name, parent, *point):
    obj = b.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    bind[obj] = xyz(*point)
    obj.location = bind[obj] - bind[parent]
    obj.empty_display_size = .045
    joints.append(obj)
    return obj


def ball(name, parent, color, point, radii, roll=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18)
    obj = b.context.object
    obj.name = name
    obj.parent = parent
    obj.location = xyz(*point) - bind[parent]
    obj.scale = Vector(radii)/400
    obj.rotation_euler.y = roll
    obj.data.materials.append(material(color))
    b.ops.object.shade_smooth()
    return obj


def profile(name, parent, back, rings, sculpt=None):
    """Loft closed cross-sections (row, left, right, radius, optional forward offset)."""
    count = 64
    points, faces, coords, front = [], [], [], []
    for ring, (row, left, right, radius, *shift) in enumerate(rings):
        for j in range(count):
            angle = j*2*pi/count
            x = (left+right)/2 + (right-left)/2*sin(angle)
            d = (shift[0] if shift else 0) + radius*cos(angle)
            if sculpt and cos(angle) > 0:
                d += sculpt(x, row) * cos(angle)
            points.append(xyz(x, row, d) - bind[parent])
            # Keep the backdrop out of the UVs along the outer seams.
            u, v = x, row
            if name in ('Upper sleeve', 'Cuff'):
                u = (left+right)/2 + .72*(x-(left+right)/2)
                v = min(1015, max(744, row))
            elif name == 'Blazer and tee':
                u = min(572, max(348, x))
                v = max(687, min(1052, row) if x < 370 or x > 552 else row)
            elif name.endswith('ear'):
                u = (left+right)/2 + .86*(x-(left+right)/2)
                v = min(580, max(505, row))
            elif name == 'Waist':
                u = min(571,max(355,x))
                v = min(1114,max(1074,row))
            elif row < 480:
                u += (468-x)*.065*abs(sin(angle))**4
                v += max(0, 330-row)*.17
            elif name in ('Rolled hem', 'High tops', 'Jeans'):
                u = (left+right)/2 + .91*(x-(left+right)/2)
                v = min(1560, row)
            coords.append((u/W, 1-v/H))
            if ring:
                k = ring*count+j
                n = ring*count+(j+1)%count
                faces.append((k-count, k, n, n-count))
                front.append(cos(angle+pi/count) > 0)
    faces += [tuple(range(count)), tuple(reversed(range(len(points)-count, len(points))))]
    mesh = b.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    obj = b.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = parent
    mesh.materials.append(material(back))
    mesh.materials.append(material('Portrait'))
    uv = mesh.uv_layers.new(name='Front projection')
    for loop in mesh.loops:
        uv.data[loop.index].uv = coords[loop.vertex_index]
    for poly, projected in zip(mesh.polygons, front):
        poly.use_smooth = True
        poly.material_index = int(projected)
    smooth = obj.modifiers.new('Tailoring', 'SUBSURF')
    smooth.levels = smooth.render_levels = 1
    smooth.uv_smooth = 'NONE'
    return obj


def contour(x, y):
    def relief(cx, cy, rx, ry):
        return exp(-((x-cx)/rx)**2 - ((y-cy)/ry)**2)
    return (32*relief(464,553,26,36) + 10*relief(463,591,42,14)
            + sum(13*relief(cx,553,58,31) - 8*relief(cx,494,50,30)
                  for cx in (392,540)))


hair, skin, coat, denim = '261E21', 'EFA174', '25212B', 'AEA7A8'
root = joint('Pelvis', None, 465, 1080)
body = joint('Spine', root, 465, 1020)
head = joint('Head', body, 464, 615)
profile('Face and fringe', head, hair, [
    (226,424,482,38), (242,358,582,97), (286,302,646,149),
    (335,278,679,179), (383,262,689,190), (420,248,692,190),
    (454,256,691,181), (478,279,670,174), (490,311,628,169),
    (504,311,622,169), (525,314,617,164), (545,316,610,158),
    (553,320,607,156), (570,324,605,149), (585,330,598,143),
    (598,339,591,133), (615,351,578,112), (636,385,545,95),
    (651,424,510,72), (657,449,479,56)], contour)
profile('Left wave', head, hair, [
    (213,427,451,12),(226,390,483,73),(266,325,505,135),(304,291,477,158),
    (354,274,437,164),(392,253,419,164),(418,229,403,139),
    (445,255,374,121),(481,274,337,70),(512,308,319,28)])
profile('Right wave', head, hair, [
    (228,532,562,17),(245,482,602,84),(282,462,664,139),(343,507,682,157),
    (383,538,683,158),(405,573,717,145),(421,589,699,137),
    (463,599,695,105),(496,611,659,78),(520,611,628,20)])
profile('Left ear', head, skin, [(481,284,300,7),(494,258,324,29),
    (535,257,341,44),(578,283,338,24),(590,311,324,5)])
profile('Right ear', head, skin, [(494,626,645,10),(509,603,671,28),
    (544,590,676,41),(589,601,650,23),(599,613,629,7)])
profile('Neck', body, skin, [(591,419,508,51),(659,416,512,55),(739,401,531,56)])
profile('Blazer and tee', body, coat, [
    (646,418,508,46),(669,394,532,65),(713,293,643,101),(755,292,637,109),
    (838,321,612,110),(927,325,609,105),(1013,303,622,115),(1063,310,618,108),
    (1081,321,607,82),(1086,330,602,41)])
profile('Waist', root, denim, [(1024,339,594,72),(1087,326,603,94),
    (1134,326,602,83),(1143,408,530,49)])

# Eyelids and mouth are independent meshes for blinking, smiling and yawning.
blink = joint('Eyelids', head, 465,503,151)
laugh = joint('Laugh', head, 465,503,151)
for x, y, turn in [(390,499,-.5),(544,504,.5)]:
    for parent, sign in [(blink,1),(laugh,-1)]:
        anchor = joint('Eye socket', parent, x,y,151)
        anchor.rotation_euler.z = turn
        ball('Lid', anchor, 'DE9366', (x,y,151), (55,17,35))
        for k in range(-4,5):
            ball('Lash',anchor,hair,(x+9*k,y+sign*(9-.66*k*k),168-.33*k*k),
                 (7,3,3), -sign*.14*k)
mouth = joint('Open mouth', head, 463,591,152)
ball('Mouth',mouth,'54232A',(463,591,152),(32,13,18))
ball('Tongue',mouth,'ED8776',(463,599,163),(17,4,6))

arms, legs = [], []
for s in (-1,1):
    upper = joint('Shoulder',body,465+s*141,751)
    elbow = joint('Elbow',upper,465+s*168,909)
    wrist = joint('Wrist',elbow,465+s*145,1026,35)
    arms.append((upper,elbow,wrist))
    def sleeve(name, pivot, rows):
        profile(name, pivot, coat, [(y,465+s*x-w,465+s*x+w,w+5,d) for y,x,w,d in rows])
    sleeve('Upper sleeve',upper,[(718,153,10,0),(743,154,25,0),(822,163,37,0),
                                (891,170,41,5),(928,171,40,14),(946,169,23,17)])
    sleeve('Cuff',elbow,[(877,167,28,4),(912,173,43,16),(954,167,43,33),
                         (1000,149,42,50),(1039,139,39,54),(1053,139,28,57)])
    x = 465+s*142
    ball('Palm',wrist,skin,(x,1054,55),(33,22,38))
    ball('Thumb',wrist,skin,(x-s*28,1049,67),(12,13,24),s*.48)
    for k in range(4):
        ball('Finger',wrist,skin,(x+(k-1.5)*15,1081,57),(8.7,13,26-abs(k-1.5)*5))
    hip = joint('Hip',root,465+s*68,1095)
    knee = joint('Knee',hip,465+s*76,1283)
    ankle = joint('Ankle',knee,465+s*87,1474)
    legs.append((hip,knee,ankle))
    profile('Jeans',hip,denim,[(y,465+s*x-w,465+s*x+w,w+3) for y,x,w in [
        (1044,69,51),(1090,69,70),(1140,70,72),(1214,73,70),
        (1278,77,71),(1311,77,68),(1328,77,52)]])
    profile('Rolled hem',knee,denim,[(y,465+s*x-w,465+s*x+w,w+4) for y,x,w in [
        (1233,74,54),(1275,75,69),(1311,76,72),(1368,85,72),
        (1400,85,58),(1422,86,76),(1447,85,55),(1461,87,69),(1486,89,63)]])
    if s<0:
        shoe = [(1459,349,441,52),(1500,305,447,92),(1534,262,450,119),
                (1555,258,451,115),(1573,285,438,86)]
    else:
        shoe = [(1461,533,612,52),(1505,520,643,92),(1545,516,678,119),
                (1568,521,688,115),(1587,546,665,86)]
    profile('High tops',ankle,'312729',[(y,a,c,r,r*.36) for y,a,c,r in shoe])
    sole = 357 if s<0 else 600
    floor = 1565 if s<0 else 1576
    ball('Outsole',ankle,'DED0BF',(sole,floor,36),(78,106,12))
    ball('Tread',ankle,'5B4640',(sole,floor+6,36),(70,99,8))
    for k in range(-3,4):
        ball('Groove',ankle,'AB9078',(sole,floor+12,36+22*k),(58-3*k*k,4,3))

b.ops.object.camera_add(location=(0,-12,1.705), rotation=(pi/2,0,0))
scene.camera = b.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 3.69
for pos,power,size in [((-4,-5,6),480,5),((3,-4,3),230,4),((2,2,5),330,4)]:
    b.ops.object.light_add(type='AREA',location=pos)
    lamp = b.context.object
    lamp.data.energy = power
    lamp.data.size = size
    lamp.rotation_euler = (Vector((0,0,1.7))-lamp.location).to_track_quat('-Z','Y').to_euler()

scene.frame_end = sum(CLIPS.values())
frame = 0
for name, count in CLIPS.items():
    scene.timeline_markers.new(name, frame=frame+1)
    for i in range(count):
        frame += 1
        u = i/count if name in ('idle','walk','sit','sleep','lift','climb','swing','nap') else i/(count-1)
        t = u*2*pi
        pulse = sin(pi*u)
        walking = name in ('walk','start','stop')
        turn = smooth(u if name=='start' else 1-u) if name!='walk' else 1
        turn *= walking
        breathing = sin(t) if name in ('idle','sit','sleep','swing','nap') else 0
        wave = pulse if name=='wave' else 0
        joy = pulse if name=='joy' else 0
        lift = name=='lift'
        sit = smooth(u) if name=='settle' else float(name in ('sit','sleep','doze'))
        sleep = smooth(u) if name=='doze' else float(name=='sleep')
        ledge = name in ('perch','swing','nod','nap')
        if ledge:
            sit = smooth(u) if name == 'perch' else 1
            sleep = smooth(u) if name == 'nod' else float(name == 'nap')
        shut = (name=='swing' and i==17) or sleep>.42 or (name in ('idle','sit') and i==5)
        fold = sin(sit*pi)
        wall = name == 'climb'
        grip = 1 if wall else smooth(u) if name == 'mount' else 0
        crouch = sin(pi*u**.73)**2 if name == 'land' else 0
        air = (1-.77*smooth(u)) if name == 'fall' else .23*(1-smooth(u*4)) if name == 'land' else 0
        if name == 'jump':
            crouch = sin(pi*min(1,u/.22))**2 + sin(pi*max(0,(u-.78)/.22))**2
            air = sin(pi*max(0,min(1,(u-.22)/.56)))**2
        windup = smooth(u) if name == 'prepare' else 0
        crouch += 1.38*windup
        rock = sin(t) if name=='walk' else 0
        root.rotation_euler.z = YAW*turn - .23*sit + 1.43*grip
        body.location.z = .15 + .014*breathing - .04*sleep
        body.rotation_euler = (-.12*sleep+.075*sit-.30*fold-.21*crouch-.055*turn,
                               .036*rock, .074*cos(t)*turn)
        head.rotation_euler = (.025*breathing-.33*sleep+.075*lift+.11*fold+.09*air+.12*grip,
                               -.128*wave+.036*breathing+.23*sleep+.093*lift*sin(t)-.028*rock,
                               -.40*turn-.56*grip+.103*breathing-.045*rock)
        if ledge:
            root.rotation_euler.z = -.39*sit
            body.rotation_euler.y = .021*breathing
            head.rotation_euler.z += .16*sit
        if windup:
            head.rotation_euler.x += .25*windup
        blink.scale = (int(shut),)*3
        laugh.scale = (int(joy>.65),)*3
        mouth.scale = (1,)*3 if lift or joy>.4 or air>.4 else (0,)*3
        for j,s in enumerate((-1,1)):
            hip,knee,ankle = legs[j]
            reach = 0
            if walking:
                drop, reach, angles = gait(name, u, s)
            elif grip:
                level, loose = climb(u if wall else 0,-s)
                drop = 0
                angles = leg_angles((99-12*s-36*loose)*grip,
                                    379-(118+79*level)*grip, 0)
            elif ledge:
                swing = s*sin(t) if name=='swing' else 0
                drop, angles = dangling(sit, swing)
            elif name in ('fall','land','jump','prepare'):
                drop = 64*crouch
                angles = leg_angles(s*air*74, 379-drop-air*(61+s*19), .28*air)
            elif sit:
                drop, angles = seated(sit)
            else:
                drop = 0
                angles = (s*.4*lift*sin(t), .25*lift+.18*joy, .08*lift)
            root.location.z = bind[root].z - drop/400
            hip.rotation_euler = (angles[0], -s*(.115*sit+.18*lift+.13*joy), 0)
            knee.rotation_euler.x, ankle.rotation_euler.x = angles[1:]
            upper,elbow,wrist = arms[j]
            salute = min(1,wave*1.63) if s>0 else 0
            upper.rotation_euler = (.42*reach-.18*sit-.35*fold+.4*crouch-.54*air,
                -s*(.04*breathing+1.26*joy+.88*lift+.18*lift*cos(t)+1.35*salute+.14*sit+.54*air),0)
            elbow.rotation_euler = (-.22*turn-.22*lift-.11*joy-.43*air,
                -s*(salute*(1.99+.33*sin(2*t))+1.06*joy+.63*lift),0)
            if grip:
                level, loose = climb(u if wall else 0,s)
                a, e = arm_angles(251-20*s-43*loose, 83+79*level)
                upper.rotation_euler = (a*grip,0,0)
                elbow.rotation_euler = (e*grip,0,0)
            if ledge:
                upper.rotation_euler.x = -.09*sit
                upper.rotation_euler.y = -s*.16*sit
            free = min(1,grip+turn+lift+2*joy+2*salute+3*sit+air+crouch)
            wrist.location = bind[wrist] - bind[elbow] + Vector((-s*14,-52,-10))*((1-free)/400)
            wrist.scale = Vector((.49,.53,.34)).lerp(Vector((1,1,1)),free)
        for obj in joints:
            for prop in ['location','rotation_euler','scale']:
                obj.keyframe_insert(data_path=prop,frame=frame)
(folder/'frames').mkdir(exist_ok=True)
scene.frame_set(1)
scene.render.filepath = '//frames/'
b.ops.wm.save_as_mainfile(filepath=str(folder/'Raka.blend'),compress=True)
if '--new-clips' in sys.argv:
    for first, last in [(217,288)]:
        scene.frame_start, scene.frame_end = first, last
        b.ops.render.render(animation=True)
else:
    b.ops.render.render(animation=True)
