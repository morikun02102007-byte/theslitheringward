import bpy
import bmesh
import math
import random
from mathutils import Vector, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'

# Pitch-black abyssal world with cold mist
world = bpy.data.worlds.new("NightmareWorld")
scene.world = world
world.use_nodes = True
wnodes = world.node_tree.nodes
wlinks = world.node_tree.links
wnodes.clear()
w_out = wnodes.new("ShaderNodeOutputWorld")
w_bg = wnodes.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.004, 0.002, 0.004, 1.0)
w_bg.inputs["Strength"].default_value = 0.18
wlinks.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

def make_mat(name, base_color, roughness=0.5, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

mat_eel_skin = make_mat("EelAbyssalSkin", (0.018, 0.025, 0.024), roughness=0.14, coat=0.9)
mat_corpse = make_mat("CorpseWaxyFlesh", (0.42, 0.39, 0.34), roughness=0.45, coat=0.4)
mat_porcelain = make_mat("CrackedPorcelain", (0.74, 0.70, 0.64), roughness=0.25, coat=0.3)
mat_bone = make_mat("RottedYellowBone", (0.64, 0.56, 0.41), roughness=0.52)
mat_gore = make_mat("ClottedBloodFlesh", (0.20, 0.008, 0.012), roughness=0.08, coat=1.0)
mat_chitin = make_mat("BloodChitin", (0.038, 0.006, 0.009), roughness=0.16, metallic=0.32, coat=0.7)
mat_shark_hide = make_mat("CrimsonSharkHide", (0.24, 0.014, 0.018), roughness=0.18, coat=0.8)
mat_shark_face = make_mat("DrownedSkinnedFace", (0.46, 0.25, 0.23), roughness=0.32, coat=0.65)
mat_void = make_mat("AbyssVoid", (0.001, 0.001, 0.001), roughness=1.0)
mat_eye_white = make_mat("StaringPinWhite", (0.98, 0.99, 1.0), roughness=0.02, emission=(0.95, 0.98, 1.0), emission_strength=13.0)
mat_eye_red = make_mat("StaringPinRed", (1.0, 0.02, 0.01), roughness=0.02, emission=(1.0, 0.04, 0.02), emission_strength=14.0)
mat_tooth = make_mat("NeedleFang", (0.75, 0.65, 0.44), roughness=0.28)
mat_hair = make_mat("WetDarkHair", (0.008, 0.008, 0.010), roughness=0.22, coat=0.65)
mat_water = make_mat("DarkTunnelWater", (0.008, 0.014, 0.014), roughness=0.03, metallic=0.15)
mat_tile = make_mat("MoldTile", (0.08, 0.10, 0.09), roughness=0.45)

def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def create_nightmare_skull(name, scale_vec=(0.34, 0.44, 0.48), mat=mat_corpse, parent=None, loc=(0,0,0)):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        front = max(0.0, -y)

        # Narrow temples & gaunt flattened cranium (eliminate cute round dome!)
        if z > 0.25:
            x *= (1.0 - 0.18 * (z - 0.25))
            y *= (1.0 - 0.12 * (z - 0.25))
        if abs(x) > 0.45 and z > -0.15 and z < 0.45:
            x *= 0.84 # Gaunt temporal pinch

        # Deep sunken cheeks
        if z < 0.08 and z > -0.50 and abs(x) > 0.22 and y < -0.05:
            hollow = math.exp(-((z + 0.16)**2) / 0.055) * front
            x *= (1.0 - 0.40 * hollow)
            y += 0.22 * hollow

        # FURIOUS V-SHAPED PREDATORY BROW (angles DOWN toward center nose bridge!)
        if y < -0.22 and z > 0.05 and z < 0.45:
            brow_z = 0.16 + abs(x) * 0.34
            brow_band = math.exp(-((z - brow_z)**2) / 0.008) * front
            y -= 0.18 * brow_band

        # Deep sunken vertical eye sockets
        for sx in (-0.34, 0.34):
            d2 = (x - sx)**2 * 1.2 + (z - 0.09)**2 * 0.85
            if y < -0.20 and d2 < 0.085:
                cup = (1.0 - d2 / 0.085) * front
                y += 0.36 * cup

        # Wide gaping upper palate recess
        if y < -0.35 and z < -0.12 and abs(x) < 0.45:
            y += 0.24 * front

        nval = noise.noise(Vector((x * 3.1 + 2.1, y * 3.1, z * 3.1)))
        x += nval * 0.038
        z += nval * 0.035

        v.co = Vector((x * scale_vec[0], y * scale_vec[1], z * scale_vec[2]))
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj

def create_curved_fang(name, length=0.14, base_r=0.016, curve=0.04, mat=mat_tooth, parent=None, loc=(0,0,0), rot=(0,0,0)):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if parent:
        obj.parent = parent
    bm = bmesh.new()
    segs = 6
    rings = []
    for i in range(segs + 1):
        t = i / segs
        r = max(0.001, base_r * (1.0 - t) ** 1.3)
        z = -t * length
        y = (t * t) * curve
        ring = []
        for a in range(6):
            ang = a * math.pi / 3.0
            ring.append(bm.verts.new((math.cos(ang) * r, y + math.sin(ang) * r, z)))
        rings.append(ring)
    for i in range(segs):
        for a in range(6):
            na = (a + 1) % 6
            bm.faces.new((rings[i][a], rings[i][na], rings[i+1][na], rings[i+1][a]))
    bm.faces.new(rings[0][::-1])
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj

def create_curved_limb(name, pts, radii, mat, parent=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    bm = bmesh.new()
    rings = []
    sides = 8
    for idx, (pt, rad) in enumerate(zip(pts, radii)):
        p = Vector(pt)
        if idx < len(pts) - 1:
            tangent = (Vector(pts[idx + 1]) - p).normalized()
        else:
            tangent = (p - Vector(pts[idx - 1])).normalized()
        ref = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((1, 0, 0))
        u = tangent.cross(ref).normalized()
        v = tangent.cross(u).normalized()
        ring = []
        for s in range(sides):
            ang = (s / sides) * math.pi * 2.0
            offset = (u * math.cos(ang) + v * math.sin(ang)) * rad
            ring.append(bm.verts.new(p + offset))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(sides):
            ns = (s + 1) % sides
            bm.faces.new((rings[i][s], rings[i][ns], rings[i+1][ns], rings[i+1][s]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj

def add_sphere(name, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), mat=None, parent=None, seg=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=10, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = rot
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj

# Flooded dark corridor
add_sphere("WetFloor", loc=(0, 1.5, -2.02), scale=(14, 14, 2.0), mat=mat_water, seg=16)
for px in (-2.85, 2.85):
    bpy.ops.mesh.primitive_cube_add(location=(px, 1.2, 1.8))
    pil = bpy.context.active_object
    pil.name = f"Wall_{px}"
    pil.scale = (0.45, 4.2, 2.3)
    pil.data.materials.append(mat_tile)

# ==========================================================
# 1. LEVIATHAN EEL ("Luon Mat Nguoi" - Left)
# ==========================================================
eel_root = bpy.data.objects.new("LeviathanEel_Nightmare", None)
bpy.context.collection.objects.link(eel_root)
eel_root.location = (-1.28, 0.38, 0.0)

num_seg = 16
for i in range(num_seg):
    t = i / (num_seg - 1)
    y = t * 3.8
    x = math.sin(t * 4.6) * 0.42
    z = 0.22 + math.sin(t * math.pi) * 0.35 + (1.0 - t) * 1.12
    rad = 0.26 * (1.0 - 0.52 * t)
    add_sphere(f"EelSeg_{i}", loc=(x, y, z), scale=(rad*0.84, rad*1.45, rad*1.02), mat=mat_eel_skin, parent=eel_root)
    if 1 <= i <= 9:
        for side in (-1, 1):
            rib_pts = [
                (x + side * rad * 0.4, y, z + rad * 0.2),
                (x + side * rad * 1.18, y - 0.03, z + rad * 0.78),
                (x + side * rad * 0.75, y - 0.06, z + rad * 1.28),
            ]
            create_curved_limb(f"EelRib_{i}_{side}", rib_pts, [0.024, 0.016, 0.003], mat_bone, parent=eel_root)
            add_sphere(f"EelWound_{i}_{side}", loc=(x + side*rad*0.60, y, z + rad*0.36), scale=(0.055, 0.10, 0.045), mat=mat_gore, parent=eel_root, seg=8)

eel_head = bpy.data.objects.new("EelHeadPivot", None)
bpy.context.collection.objects.link(eel_head)
eel_head.parent = eel_root
eel_head.location = (0.04, -0.18, 1.42)
eel_head.rotation_euler = (0.22, 0.58, -0.14)

create_nightmare_skull("EelNightmareSkull", scale_vec=(0.33, 0.42, 0.44), mat=mat_corpse, parent=eel_head)

for side in (-1, 1):
    add_sphere(f"EelVoidEye_{side}", loc=(side*0.125, -0.32, 0.06), scale=(0.088, 0.075, 0.105), mat=mat_void, parent=eel_head, seg=10)
    add_sphere(f"EelPinEye_{side}", loc=(side*0.122, -0.375, 0.065), scale=(0.011, 0.011, 0.011), mat=mat_eye_white, parent=eel_head, seg=8)
    for td in range(2):
        create_curved_limb(
            f"EelTendon_{side}_{td}",
            [(side*(0.17 + td*0.03), -0.18, -0.04), (side*(0.15 + td*0.02), -0.24, -0.25), (side*(0.13 + td*0.02), -0.22, -0.45)],
            [0.016, 0.008, 0.012], mat_gore, parent=eel_head
        )

eel_jaw = bpy.data.objects.new("EelJaw", None)
bpy.context.collection.objects.link(eel_jaw)
eel_jaw.parent = eel_head
eel_jaw.location = (0, -0.12, -0.08)
eel_jaw.rotation_euler = (-1.15, 0.05, -0.04)

create_curved_limb(
    "EelMandible",
    [(-0.19, -0.04, 0.0), (-0.14, -0.26, -0.06), (0.0, -0.39, -0.09), (0.14, -0.26, -0.06), (0.19, -0.04, 0.0)],
    [0.055, 0.044, 0.054, 0.044, 0.055], mat_corpse, parent=eel_jaw
)
add_sphere("EelThroat", loc=(0, -0.18, 0.02), scale=(0.18, 0.24, 0.15), mat=mat_void, parent=eel_jaw, seg=10)
create_curved_limb("EelTongue", [(0, -0.10, 0.02), (0.03, -0.32, 0.04), (0.06, -0.48, -0.06)], [0.048, 0.030, 0.010], mat_gore, parent=eel_jaw)

random.seed(21)
for ti in range(18):
    ang = (ti / 17.0 - 0.5) * 2.4
    tx = math.sin(ang) * 0.19
    ty = -0.30 - math.cos(ang) * 0.09
    create_curved_fang(
        f"EelFangT_{ti}",
        length=random.uniform(0.09, 0.17), base_r=random.uniform(0.010, 0.015), curve=0.022,
        mat=mat_tooth, parent=eel_head, loc=(tx, ty, -0.06),
        rot=(random.uniform(-0.18, 0.15), random.uniform(-0.15, 0.15), 0)
    )
    create_curved_fang(
        f"EelFangB_{ti}",
        length=random.uniform(0.08, 0.15), base_r=random.uniform(0.009, 0.014), curve=-0.02,
        mat=mat_tooth, parent=eel_jaw, loc=(tx*0.86, -0.33 - math.cos(ang)*0.06, 0.02),
        rot=(math.pi - 0.22 + random.uniform(-0.14, 0.14), random.uniform(-0.14, 0.14), 0)
    )

# Wet matted hair draping DOWN over the forehead & across one eye socket!
for hi in range(20):
    hang = -0.36 + hi * 0.038
    pts = [
        (hang * 0.55, 0.06, 0.40),
        (hang * 0.85, -0.26 + abs(hang)*0.45, 0.24),
        (hang * 1.02, -0.34 + abs(hang)*0.55, -0.18 - (hi % 4)*0.11)
    ]
    create_curved_limb(f"EelHair_{hi}", pts, [0.022, 0.014, 0.003], mat_hair, parent=eel_head)

for side in (-1, 1):
    for pair in (0, 1):
        ay = 0.35 + pair * 0.52
        az = 1.02 - pair * 0.22
        sh = (side * 0.26, ay, az)
        el = (side * 0.52, ay - 0.38, az + 0.16)
        wr = (side * 0.32, ay - 0.94, az - 0.06)
        create_curved_limb(f"EelArm_{side}_{pair}", [sh, el, wr], [0.042, 0.028, 0.020], mat_corpse, parent=eel_root)
        for fi in range(-2, 3):
            ctip = (wr[0] + fi*0.042, wr[1] - 0.32, wr[2] - 0.10 + abs(fi)*0.02)
            cmid = (wr[0] + fi*0.028, wr[1] - 0.15, wr[2] + 0.03)
            create_curved_limb(f"EelClaw_{side}_{pair}_{fi}", [wr, cmid, ctip], [0.011, 0.008, 0.002], mat_bone, parent=eel_root)

# ==========================================================
# 2. HOSPITAL CENTIPEDE ("Con Ret Mat Nguoi" - Right)
# ==========================================================
cent_root = bpy.data.objects.new("HospitalCentipede_Nightmare", None)
bpy.context.collection.objects.link(cent_root)
cent_root.location = (1.26, 0.25, 0.0)

for s in range(16):
    t = s / 15.0
    y = t * 2.85
    x = math.sin(t * 5.2) * 0.34
    z = 1.55 * math.exp(-t * 2.3) + 0.20 + 0.07 * math.sin(t * 7.2)
    r = 0.22 * (1.0 - 0.32 * t)
    add_sphere(f"CentSeg_{s}", loc=(x, y, z), scale=(r*1.22, r*1.30, r*0.70), mat=mat_chitin, parent=cent_root)
    if s < 15:
        add_sphere(f"CentRaw_{s}", loc=(x, y + 0.08, z - 0.02), scale=(r*0.90, r*0.68, r*0.60), mat=mat_gore, parent=cent_root, seg=10)
    for side in (-1, 1):
        hip = (x + side * r * 0.9, y, z - 0.02)
        knee = (x + side * (r * 1.95), y - 0.06, z + 0.16)
        tip = (x + side * (r * 2.45), y - 0.14, max(0.0, z - 0.38))
        create_curved_limb(f"CentLeg_{s}_{side}", [hip, knee, tip], [0.022, 0.014, 0.003], mat_chitin, parent=cent_root)

c_head = bpy.data.objects.new("CentHeadPivot", None)
bpy.context.collection.objects.link(c_head)
c_head.parent = cent_root
c_head.location = (0.0, -0.22, 1.72)
c_head.rotation_euler = (0.16, -0.55, 0.14)

create_nightmare_skull("CentInnerSkull", scale_vec=(0.25, 0.28, 0.32), mat=mat_gore, parent=c_head)

for side in (-1, 1):
    plate = create_nightmare_skull(
        f"CentMaskPlate_{side}",
        scale_vec=(0.17, 0.15, 0.35),
        mat=mat_porcelain, parent=c_head,
        loc=(side * 0.12, -0.17, 0.03 + side * 0.028)
    )
    plate.rotation_euler = (0.08 * side, side * -0.24, side * 0.20)
    # Jagged black crack veins painted on porcelain cheeks
    create_curved_limb(
        f"CentCrackLine_{side}",
        [(side*0.14, -0.32, 0.22), (side*0.10, -0.34, 0.08), (side*0.16, -0.31, -0.08), (side*0.11, -0.28, -0.24)],
        [0.008, 0.006, 0.007, 0.004], mat_void, parent=c_head
    )
    add_sphere(f"CentEyeVoid_{side}", loc=(side*0.115, -0.29, 0.08), scale=(0.072, 0.055, 0.095), mat=mat_void, parent=c_head, seg=10)
    add_sphere(f"CentPinEye_{side}", loc=(side*0.115, -0.342, 0.082), scale=(0.011, 0.011, 0.011), mat=mat_eye_red, parent=c_head, seg=8)
    # Huge curved chitin scythe pincers dripping crimson
    create_curved_limb(
        f"CentPincer_{side}",
        [(side*0.17, -0.20, -0.11), (side*0.26, -0.45, -0.18), (side*0.10, -0.66, -0.14)],
        [0.038, 0.022, 0.004], mat_chitin, parent=c_head
    )
    create_curved_limb(
        f"CentAntenna_{side}",
        [(side*0.10, -0.16, 0.25), (side*0.28, -0.42, 0.42), (side*0.42, -0.68, 0.36)],
        [0.014, 0.008, 0.002], mat_chitin, parent=c_head
    )

# Ear-to-ear wide grinning fissure + chaotic inner needle teeth
add_sphere("CentCrackMaw", loc=(0, -0.25, -0.11), scale=(0.15, 0.12, 0.16), mat=mat_void, parent=c_head, seg=10)
for ti in range(14):
    ang = (ti / 13.0 - 0.5) * 2.2
    create_curved_fang(f"CentFangT_{ti}", length=0.078, base_r=0.009, curve=0.014, mat=mat_tooth, parent=c_head, loc=(math.sin(ang)*0.13, -0.32, -0.02))
    create_curved_fang(f"CentFangB_{ti}", length=0.075, base_r=0.009, curve=-0.014, mat=mat_tooth, parent=c_head, loc=(math.sin(ang)*0.12, -0.31, -0.21), rot=(math.pi, 0, 0))

# ==========================================================
# 3. CRIMSON SHARK ("Ca Map Do Mat Nguoi" - Center)
#    Tapered drowned-human skull fused smoothly into shark snout
# ==========================================================
shark_root = bpy.data.objects.new("CrimsonShark_Nightmare", None)
bpy.context.collection.objects.link(shark_root)
shark_root.location = (-0.05, -0.78, 0.28)
shark_root.rotation_euler = (-0.20, 0.14, 0.20)

create_curved_limb(
    "SharkBody",
    [(0, -0.18, 0.0), (0, 0.45, 0.05), (0, 1.15, 0.02), (0.18, 1.75, 0.04)],
    [0.24, 0.34, 0.22, 0.06], mat_shark_hide, parent=shark_root
)
create_curved_limb(
    "SharkDorsal",
    [(0, 0.32, 0.26), (0, 0.52, 0.72), (0, 0.65, 0.82)],
    [0.14, 0.045, 0.008], mat_shark_hide, parent=shark_root
)
for side in (-1, 1):
    for g in range(4):
        add_sphere(f"SharkGill_{side}_{g}", loc=(side*0.28, 0.12 + g*0.09, 0.02), scale=(0.03, 0.018, 0.13), mat=mat_gore, parent=shark_root, seg=6)

sh_head = bpy.data.objects.new("SharkFacePivot", None)
bpy.context.collection.objects.link(sh_head)
sh_head.parent = shark_root
sh_head.location = (0, -0.22, 0.02)
sh_head.rotation_euler = (0.16, 0.10, 0.0)

# Tapered aerodynamic skull fused into shark neck!
create_nightmare_skull("SharkSkull", scale_vec=(0.22, 0.30, 0.27), mat=mat_shark_face, parent=sh_head)
for side in (-1, 1):
    add_sphere(f"SharkVoidEye_{side}", loc=(side*0.095, -0.25, 0.06), scale=(0.058, 0.048, 0.072), mat=mat_void, parent=sh_head, seg=8)
    add_sphere(f"SharkPinEye_{side}", loc=(side*0.095, -0.292, 0.062), scale=(0.010, 0.010, 0.010), mat=mat_eye_red, parent=sh_head, seg=8)
add_sphere("SharkMaw", loc=(0, -0.22, -0.09), scale=(0.14, 0.16, 0.14), mat=mat_void, parent=sh_head, seg=10)
create_curved_limb(
    "SharkLowerJaw",
    [(-0.15, -0.05, -0.07), (0, -0.32, -0.22), (0.15, -0.05, -0.07)],
    [0.042, 0.044, 0.042], mat_shark_face, parent=sh_head
)
for ti in range(14):
    ang = (ti / 13.0 - 0.5) * 2.15
    create_curved_fang(f"SharkToothT_{ti}", length=0.068, base_r=0.010, curve=0.015, mat=mat_tooth, parent=sh_head, loc=(math.sin(ang)*0.13, -0.27 - math.cos(ang)*0.03, -0.02))
    create_curved_fang(f"SharkToothB_{ti}", length=0.062, base_r=0.009, curve=-0.015, mat=mat_tooth, parent=sh_head, loc=(math.sin(ang)*0.12, -0.27 - math.cos(ang)*0.03, -0.20), rot=(math.pi, 0, 0))

# ==========================================================
# 4. PIRANHA ("Ca Piranha Mat Nguoi" - Foreground Right)
# ==========================================================
pir_root = bpy.data.objects.new("Piranha_Nightmare", None)
bpy.context.collection.objects.link(pir_root)
pir_root.location = (0.72, -1.25, 0.34)
pir_root.rotation_euler = (-0.15, -0.28, -0.35)
add_sphere("PirBody", loc=(0, 0.05, 0), scale=(0.09, 0.22, 0.14), mat=mat_shark_hide, parent=pir_root)
add_sphere("PirMaw", loc=(0, -0.12, -0.04), scale=(0.08, 0.09, 0.09), mat=mat_void, parent=pir_root, seg=8)
for side in (-1, 1):
    add_sphere(f"PirVoid_{side}", loc=(side*0.070, -0.10, 0.045), scale=(0.048, 0.040, 0.052), mat=mat_void, parent=pir_root, seg=8)
    add_sphere(f"PirSclera_{side}", loc=(side*0.075, -0.118, 0.045), scale=(0.035, 0.032, 0.038), mat=mat_corpse, parent=pir_root, seg=8)
    add_sphere(f"PirRedPin_{side}", loc=(side*0.090, -0.144, 0.045), scale=(0.009, 0.009, 0.009), mat=mat_eye_red, parent=pir_root, seg=6)
for ti in range(8):
    ang = (ti / 7.0 - 0.5) * 1.9
    create_curved_fang(f"PirToothT_{ti}", length=0.048, base_r=0.008, curve=0.01, mat=mat_tooth, parent=pir_root, loc=(math.sin(ang)*0.07, -0.17, 0.0))
    create_curved_fang(f"PirToothB_{ti}", length=0.045, base_r=0.008, curve=-0.01, mat=mat_tooth, parent=pir_root, loc=(math.sin(ang)*0.068, -0.17, -0.085), rot=(math.pi, 0, 0))

# ==========================================================
# HARSH HORROR LIGHTING & CAMERAS
# ==========================================================
def add_light(name, ltype, loc, rot=(0,0,0), energy=100, color=(1,1,1), size=0.5, spot_size=0.9):
    ldata = bpy.data.lights.new(name=name, type=ltype)
    ldata.energy = energy
    ldata.color = color
    if ltype == 'AREA':
        ldata.size = size
    elif ltype == 'SPOT':
        ldata.spot_size = spot_size
        ldata.spot_blend = 0.30
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.collection.objects.link(lobj)
    lobj.location = loc
    lobj.rotation_euler = rot
    return lobj

add_light("ColdFluorescentTop", 'AREA', loc=(0.0, 0.1, 3.6), rot=(0.15, 0, 0), energy=75, color=(0.64, 0.85, 0.76), size=2.2)
add_light("UnderChinFlashlight", 'SPOT', loc=(0.0, -3.1, 0.35), rot=(1.38, 0, 0), energy=520, color=(1.0, 0.94, 0.84), spot_size=1.0)
add_light("CrimsonEmergencyRim", 'POINT', loc=(0.0, 2.0, 1.55), energy=360, color=(1.0, 0.04, 0.02))

def add_cam(name, loc, target, lens=28.0):
    cdata = bpy.data.cameras.new(name)
    cdata.lens = lens
    cobj = bpy.data.objects.new(name, cdata)
    bpy.context.collection.objects.link(cobj)
    cobj.location = loc
    direction = (Vector(target) - Vector(loc)).normalized()
    cobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return cobj

main_cam = add_cam("HorrorCam", (0.0, -3.1, 1.02), (0.0, 0.1, 1.02), lens=26.0)
add_cam("EelCloseCam", (-1.08, -1.55, 1.34), (-1.24, 0.20, 1.36), lens=38.0)
add_cam("CentCloseCam", (1.10, -1.50, 1.62), (1.26, 0.0, 1.66), lens=38.0)
scene.camera = main_cam

print("Built nightmare sculpted monsters v3 in Blender 5.2!")
