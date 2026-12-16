import bpy
import bmesh
import math
import random
from mathutils import Vector, Matrix, Euler, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'

try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - High Contrast'
except Exception:
    try:
        scene.view_settings.view_transform = 'Filmic'
        scene.view_settings.look = 'Filmic - High Contrast'
    except Exception:
        pass
scene.view_settings.exposure = 0.12

eevee = scene.eevee
if hasattr(eevee, "taa_render_samples"):
    eevee.taa_render_samples = 32
if hasattr(eevee, "use_shadows"):
    eevee.use_shadows = True

# ------------------------------------------------------------------
# 1. CLAUSTROPHOBIC WARD ROOM WORLD + VOLUMETRIC DUST HAZE
# ------------------------------------------------------------------
world = bpy.data.worlds.new("WardAmbushWorld")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.006, 0.011, 0.010, 1.0)
w_bg.inputs["Strength"].default_value = 0.10
wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

bpy.ops.mesh.primitive_cube_add(location=(0.0, 1.2, 1.5))
fog_box = bpy.context.active_object
fog_box.name = "WardHazeVolume"
fog_box.scale = (4.0, 5.5, 2.5)
mat_fog = bpy.data.materials.new("WardHazeMat")
mat_fog.use_nodes = True
fn = mat_fog.node_tree.nodes
fl = mat_fog.node_tree.links
fn.clear()
f_out = fn.new("ShaderNodeOutputMaterial")
f_vol = fn.new("ShaderNodeVolumePrincipled")
f_vol.inputs["Color"].default_value = (0.12, 0.17, 0.16, 1.0)
f_vol.inputs["Density"].default_value = 0.018
f_vol.inputs["Anisotropy"].default_value = 0.55
fl.new(f_vol.outputs["Volume"], f_out.inputs["Volume"])
fog_box.data.materials.append(mat_fog)

# ------------------------------------------------------------------
# 2. PROCEDURAL HORROR SHADERS
# ------------------------------------------------------------------
def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def make_cracked_porcelain_face_mat():
    mat = bpy.data.materials.new("CrackedCorpsePorcelain")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")

    ns_warp = n.new("ShaderNodeTexNoise")
    ns_warp.inputs["Scale"].default_value = 4.5
    ns_warp.inputs["Detail"].default_value = 6.0
    l.new(tc.outputs["Object"], ns_warp.inputs["Vector"])

    vec_mix = n.new("ShaderNodeMix")
    vec_mix.data_type = 'VECTOR'
    vec_mix.inputs["Factor"].default_value = 0.24
    l.new(tc.outputs["Object"], vec_mix.inputs[4])
    l.new(ns_warp.outputs["Color"], vec_mix.inputs[5])

    vor = n.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 9.0
    l.new(vec_mix.outputs[1], vor.inputs["Vector"])

    crack_ramp = n.new("ShaderNodeValToRGB")
    crack_ramp.color_ramp.elements[0].position = 0.0
    crack_ramp.color_ramp.elements[0].color = (0.04, 0.008, 0.008, 1.0)
    crack_ramp.color_ramp.elements[1].position = 0.042
    crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    l.new(vor.outputs["Distance"], crack_ramp.inputs["Fac"])

    ns_grime = n.new("ShaderNodeTexNoise")
    ns_grime.inputs["Scale"].default_value = 5.0
    ns_grime.inputs["Detail"].default_value = 10.0
    l.new(tc.outputs["Object"], ns_grime.inputs["Vector"])

    skin_ramp = n.new("ShaderNodeValToRGB")
    cr = skin_ramp.color_ramp
    cr.elements[0].position = 0.26
    cr.elements[0].color = (0.085, 0.065, 0.060, 1.0)
    e_mid = cr.elements.new(0.54)
    e_mid.color = (0.21, 0.195, 0.165, 1.0)
    cr.elements[1].position = 0.84
    cr.elements[1].color = (0.31, 0.285, 0.240, 1.0)
    l.new(ns_grime.outputs["Fac"], skin_ramp.inputs["Fac"])

    mix_cracks = n.new("ShaderNodeMix")
    mix_cracks.data_type = 'RGBA'
    mix_cracks.blend_type = 'MULTIPLY'
    mix_cracks.inputs["Factor"].default_value = 0.85
    l.new(skin_ramp.outputs["Color"], mix_cracks.inputs[6])
    l.new(crack_ramp.outputs["Color"], mix_cracks.inputs[7])

    ao = n.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.10
    l.new(mix_cracks.outputs[2], ao.inputs["Color"])

    ao_ramp = n.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.30
    ao_ramp.color_ramp.elements[0].color = (0.025, 0.01, 0.01, 1.0)
    ao_ramp.color_ramp.elements[1].position = 0.88
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    l.new(ao.outputs["AO"], ao_ramp.inputs["Fac"])

    mix_ao = n.new("ShaderNodeMix")
    mix_ao.data_type = 'RGBA'
    mix_ao.blend_type = 'MULTIPLY'
    mix_ao.inputs["Factor"].default_value = 0.90
    l.new(mix_cracks.outputs[2], mix_ao.inputs[6])
    l.new(ao_ramp.outputs["Color"], mix_ao.inputs[7])
    l.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.44
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.14
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.25
        bsdf.inputs["Coat Roughness"].default_value = 0.22

    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.32
    bump.inputs["Distance"].default_value = 0.012
    l.new(crack_ramp.outputs["Color"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def make_chitin_armor_mat():
    mat = bpy.data.materials.new("CrimsonObsidianChitin")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 11.0
    ns.inputs["Detail"].default_value = 8.0
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (0.015, 0.004, 0.005, 1.0)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (0.125, 0.009, 0.011, 1.0)
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.24
    bsdf.inputs["Roughness"].default_value = 0.15
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.05

    vor = n.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 34.0
    l.new(tc.outputs["Object"], vor.inputs["Vector"])

    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.010
    l.new(vor.outputs["Distance"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def make_bloodshot_sclera_mat():
    mat = bpy.data.materials.new("CentBloodshotSclera")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 24.0
    ns.inputs["Detail"].default_value = 12.0
    ns.inputs["Distortion"].default_value = 3.0
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.44
    ramp.color_ramp.elements[0].color = (0.72, 0.65, 0.54, 1.0)
    ramp.color_ramp.elements[1].position = 0.60
    ramp.color_ramp.elements[1].color = (0.42, 0.012, 0.012, 1.0)
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.02
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.01
    bsdf.inputs["Emission Color"].default_value = (0.28, 0.23, 0.18, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.18
    return mat

def make_simple_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0, subsurf=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Alpha" in bsdf.inputs and alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = 'BLEND'
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.04
    if "Subsurface Weight" in bsdf.inputs and subsurf > 0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurf
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

# Organic 3D moldy hospital plaster/concrete (works on ALL wall orientations without vertical stripes!)
def make_moldy_plaster_mat(base1=(0.08, 0.12, 0.10, 1.0), base2=(0.035, 0.055, 0.045, 1.0)):
    mat = bpy.data.materials.new("MoldyHospitalPlaster")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 2.6
    ns.inputs["Detail"].default_value = 10.0
    ns.inputs["Roughness"].default_value = 0.72
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = base2
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = base1
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.62
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.30
    bump.inputs["Distance"].default_value = 0.02
    l.new(ns.outputs["Fac"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def make_raw_meat_mat():
    mat = bpy.data.materials.new("RawExposedMeat")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    # Stretched muscle striations + clotted dark gore
    mapping = n.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (12.0, 12.0, 2.8)
    l.new(tc.outputs["Object"], mapping.inputs["Vector"])

    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 3.2
    ns.inputs["Detail"].default_value = 12.0
    ns.inputs["Distortion"].default_value = 1.6
    l.new(mapping.outputs["Vector"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.025, 0.002, 0.003, 1.0)  # clotted black-red crevices
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (0.145, 0.012, 0.012, 1.0)  # raw wet muscle fibers
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.14
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.22

    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.45
    bump.inputs["Distance"].default_value = 0.016
    l.new(ns.outputs["Fac"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

mat_mask = make_cracked_porcelain_face_mat()
mat_chitin = make_chitin_armor_mat()
mat_sclera = make_bloodshot_sclera_mat()
mat_pupil = make_simple_mat("PinpointPupil", (0.001, 0.001, 0.001), roughness=0.01, coat=1.0)
mat_iris = make_simple_mat("PaleDeadIris", (0.14, 0.19, 0.18), roughness=0.04, coat=1.0)
mat_ocelli = make_simple_mat("SpiderOcellus", (0.01, 0.002, 0.002), roughness=0.02, coat=1.0)
mat_gore = make_raw_meat_mat()
mat_venom = make_simple_mat("DarkVenomTip", (0.03, 0.002, 0.004), roughness=0.04, coat=1.0)
mat_fang = make_simple_mat("JaggedBoneTooth", (0.62, 0.54, 0.38), roughness=0.18, coat=0.85)
mat_saliva = make_simple_mat("ChitinMucus", (0.52, 0.48, 0.45), roughness=0.02, coat=1.0, alpha=0.35)
mat_void = make_simple_mat("AbyssMaw", (0.001, 0.001, 0.001), roughness=1.0)
mat_tile = make_moldy_plaster_mat()
mat_ceiling = make_moldy_plaster_mat((0.06, 0.075, 0.07, 1.0), (0.025, 0.03, 0.028, 1.0))
mat_rust_bed = make_simple_mat("RustedBedFrame", (0.08, 0.04, 0.03), roughness=0.65, metallic=0.6)
mat_mattress = make_simple_mat("StainedMattress", (0.14, 0.13, 0.10), roughness=0.82)
mat_floor = make_simple_mat("WetWardFloor", (0.012, 0.018, 0.016), roughness=0.08, coat=0.8)

# ------------------------------------------------------------------
# 3. GEOMETRY HELPERS
# ------------------------------------------------------------------
def create_tube(name, pts, radii, mat, sides=10, parent=None, cap=True):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    bm = bmesh.new()
    rings = []
    for idx, (pt, rad) in enumerate(zip(pts, radii)):
        p = Vector(pt)
        if idx < len(pts) - 1:
            tangent = (Vector(pts[idx + 1]) - p)
        else:
            tangent = (p - Vector(pts[idx - 1]))
        if tangent.length < 1e-6:
            tangent = Vector((0, 1, 0))
        tangent.normalize()
        ref = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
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
            bm.faces.new((rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]))
    if cap and len(rings) > 0:
        bm.faces.new(rings[0][::-1])
        bm.faces.new(rings[-1])
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj

def create_needle_fang(name, length=0.08, base_r=0.006, curve_y=0.02, mat=mat_fang, parent=None, loc=(0,0,0), rot=(0,0,0)):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if parent:
        obj.parent = parent
    bm = bmesh.new()
    segs = 7
    rings = []
    for i in range(segs + 1):
        t = i / segs
        r = max(0.0004, base_r * (1.0 - t) ** 1.55)
        z = -t * length
        y = (t * t) * curve_y
        ring = []
        for a in range(6):
            ang = a * math.pi / 3.0
            ring.append(bm.verts.new((math.cos(ang) * r, y + math.sin(ang) * r, z)))
        rings.append(ring)
    for i in range(segs):
        for a in range(6):
            na = (a + 1) % 6
            bm.faces.new((rings[i][a], rings[i][na], rings[i + 1][na], rings[i + 1][a]))
    bm.faces.new(rings[0][::-1])
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj

def add_uv_sphere(name, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), mat=None, parent=None, seg=16, ring=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, location=loc)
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

# ------------------------------------------------------------------
# 4. HOSPITAL WARD ROOM ENVIRONMENT
# ------------------------------------------------------------------
env = bpy.data.objects.new("PatientWardRoom", None)
bpy.context.collection.objects.link(env)

def add_box(name, loc, scale, mat, rot=(0,0,0), parent=env):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.rotation_euler = rot
    o.data.materials.append(mat)
    o.parent = parent
    return o

add_box("WardFloor", (0.0, 0.8, -0.05), (2.2, 3.5, 0.05), mat_floor)
add_box("WardCeiling", (0.0, 0.8, 2.75), (2.2, 3.5, 0.10), mat_ceiling)
add_box("WallLeft", (-1.85, 0.8, 1.35), (0.12, 3.5, 1.45), mat_tile)
add_box("WallRight", (1.85, 0.8, 1.35), (0.12, 3.5, 1.45), mat_tile)
add_box("WallBack", (0.0, 3.85, 1.35), (2.0, 0.12, 1.45), mat_tile)

# Ceiling pipes & broken fluorescent cage
create_tube("CeilingPipe_L", [(-1.35, -1.8, 2.56), (-1.35, 3.6, 2.56)], [0.035, 0.035], mat_rust_bed, sides=8, parent=env)
create_tube("CeilingPipe_R", [(1.25, -1.8, 2.56), (1.25, 3.6, 2.56)], [0.028, 0.028], mat_rust_bed, sides=8, parent=env)
add_box("FluorescentHousing", (0.0, 1.75, 2.60), (0.55, 0.12, 0.05), mat_rust_bed)

# Rusted iron patient bed
bed = bpy.data.objects.new("RustedHospitalBed", None)
bpy.context.collection.objects.link(bed)
bed.parent = env
bed.location = (-0.98, 1.45, 0.0)
bed.rotation_euler = (0.0, 0.0, 0.12)
add_box("BedFrame", (0, 0, 0.42), (0.48, 1.05, 0.05), mat_rust_bed, parent=bed)
add_box("BedHeadboard", (0, 1.02, 0.62), (0.48, 0.03, 0.45), mat_rust_bed, parent=bed)
add_box("BedFootboard", (0, -1.02, 0.52), (0.48, 0.03, 0.35), mat_rust_bed, parent=bed)
add_box("BedMattress", (0, 0, 0.54), (0.44, 0.98, 0.10), mat_mattress, parent=bed)

# ------------------------------------------------------------------
# 5. THE HOSPITAL CENTIPEDE ("CON RẾT MẶT NGƯỜI" - CEILING AMBUSH)
# ------------------------------------------------------------------
cent_root = bpy.data.objects.new("HospitalCentipede_Nightmare", None)
bpy.context.collection.objects.link(cent_root)

num_segs = 18
seg_frames = []
for i in range(num_segs):
    t = i / (num_segs - 1)
    if t < 0.34:
        lt = t / 0.34
        x = -0.04 + math.sin(lt * 2.4) * 0.22
        y = -0.08 + lt * 0.72
        z = 1.62 + math.sin(lt * math.pi * 0.5) * 0.86
    else:
        lt = (t - 0.34) / 0.66
        x = 0.08 + math.sin(lt * math.pi * 2.3 + 0.5) * 0.68
        y = 0.64 + lt * 2.75
        z = 2.52 - max(0.0, (lt - 0.75) / 0.25) * 0.95
    seg_frames.append(Vector((x, y, z)))

for i, pos in enumerate(seg_frames):
    t = i / (num_segs - 1)
    if i < num_segs - 1:
        tan = (pos - seg_frames[i + 1]).normalized()
    else:
        tan = (seg_frames[i - 1] - pos).normalized()

    if i <= 5:
        dorsal_hint = Vector((0.0, -0.75, -0.65)).normalized()
    else:
        dorsal_hint = Vector((0.0, -0.15, -1.0)).normalized()
    right = tan.cross(dorsal_hint).normalized()
    dorsal = right.cross(tan).normalized()

    rad = 0.165 * (1.0 - 0.38 * (t ** 1.4)) * (1.0 + 0.18 * math.sin(t * math.pi * 0.8))

    mesh = bpy.data.meshes.new(f"CentTergite_{i}")
    obj = bpy.data.objects.new(f"CentTergite_{i}", mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = cent_root
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        lx, ly, lz = v.co.x, v.co.y, v.co.z
        lx *= rad * 1.48
        ly *= rad * 1.25
        lz *= rad * 0.62
        if lz > 0:
            lx *= (1.0 + 0.15 * (1.0 - lz / (rad * 0.62)))
            lz += 0.015 * math.cos(lx * 10.0)
        else:
            lz *= 0.45
        v.co = pos + right * lx + tan * ly + dorsal * lz
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat_chitin)
    set_smooth(obj)

    if i < num_segs - 1:
        mid_p = (pos + seg_frames[i + 1]) * 0.5
        add_uv_sphere(
            f"CentRawJoint_{i}",
            loc=mid_p,
            scale=(rad * 0.92, rad * 0.85, rad * 0.58),
            mat=mat_gore, parent=cent_root, seg=12, ring=8
        )

    phase = math.sin(i * 0.85) * 0.08
    for side in (-1, 1):
        fwd_bias = max(0.0, 1.0 - i / 5.0)
        coxa = pos + right * (side * rad * 1.28) - dorsal * (rad * 0.10)
        femur_joint = (
            coxa
            + right * (side * (0.20 + 0.04 * phase))
            + dorsal * (0.16 - fwd_bias * 0.10)
            + tan * (0.04 + phase + fwd_bias * 0.14)
        )
        tibia_joint = (
            femur_joint
            + right * (side * 0.19)
            - dorsal * (0.24 - fwd_bias * 0.12)
            + tan * (0.03 - phase * 0.6 + fwd_bias * 0.22)
        )
        tarsus_tip = (
            tibia_joint
            + right * (side * (0.06 if i > 4 else -0.04))
            - dorsal * (0.20 - fwd_bias * 0.08)
            + tan * (0.04 + fwd_bias * 0.26)
        )
        create_tube(
            f"CentLeg_{i}_{side}",
            [coxa, femur_joint, tibia_joint, tarsus_tip],
            [0.024, 0.017, 0.011, 0.002],
            mat_chitin, sides=7, parent=cent_root
        )
        add_uv_sphere(f"CentKnee_{i}_{side}", loc=femur_joint, scale=(0.018, 0.018, 0.018), mat=mat_gore, parent=cent_root, seg=8, ring=6)

# ------------------------------------------------------------------
# 6. THE NIGHTMARE SHATTERED HUMAN-FACE MASK (AIMED STRAIGHT AT CAMERA!)
# ------------------------------------------------------------------
cam_pov_pos = Vector((0.12, -1.52, 1.02))
head_pos = Vector((-0.02, -0.18, 1.56))

head_pivot = bpy.data.objects.new("CentHeadPivot", None)
bpy.context.collection.objects.link(head_pivot)
head_pivot.parent = cent_root
head_pivot.location = head_pos

# Orient face (-Y local, +Z local up) directly toward CentAmbushPOVCam, then add a terrifying ~42 deg crooked neck tilt!
look_vec = (cam_pov_pos - head_pos).normalized()
# Note: in Blender, local -Y looking along look_vec means +Y looks along -look_vec
head_quat = (-look_vec).to_track_quat('Y', 'Z')
head_pivot.rotation_euler = head_quat.to_euler()
head_pivot.rotation_euler.rotate_axis('Y', math.radians(-38.0))  # crooked snapped neck!

# 6A. Raw Exposed Wet Meat Core (RECESSED behind teeth, NEVER bulging in front of face!)
core_mesh = bpy.data.meshes.new("CentRawInnerSkull")
core_obj = bpy.data.objects.new("CentRawInnerSkull", core_mesh)
bpy.context.collection.objects.link(core_obj)
core_obj.parent = head_pivot

bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
for v in bm.verts:
    x, y, z = v.co.x, v.co.y, v.co.z
    nval = noise.noise(Vector((x * 4.5, y * 4.5, z * 4.5)))
    # Push front of core back slightly at the mouth so teeth/void are unobstructed!
    if y < -0.25 and z < -0.10:
        y *= 0.65
    v.co = Vector(((x + nval * 0.04) * 0.165, (y + nval * 0.03) * 0.185 + 0.035, (z + nval * 0.04) * 0.255))
bm.to_mesh(core_mesh)
bm.free()
core_obj.data.materials.append(mat_gore)
set_smooth(core_obj)

# 6B. Shattered Two-Piece Human Porcelain/Corpse Face Mask
def create_shattered_face_half(name, side_sign, rot_euler, offset_loc):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = head_pivot
    obj.location = offset_loc
    obj.rotation_euler = rot_euler

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)

    to_remove = []
    for f in bm.faces:
        c = f.calc_center_median()
        crack_x = math.sin(c.z * 9.0) * 0.05 + 0.015
        # Split down jagged midline AND carve open the front mouth opening (z < -0.24 & y < -0.22)!
        is_mouth_hole = (c.y < -0.18 and c.z < -0.20 and abs(c.x) < 0.56)
        if is_mouth_hole or c.y > 0.16:
            to_remove.append(f)
        elif side_sign < 0 and c.x > crack_x + 0.015:
            to_remove.append(f)
        elif side_sign > 0 and c.x < crack_x - 0.015:
            to_remove.append(f)
    bmesh.ops.delete(bm, geom=to_remove, context='FACES')

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        front = max(0.0, -y)

        # Gaunt cheekbones & sunken human cheeks
        if -0.45 < z < -0.05 and abs(x) > 0.18 and y < 0:
            hollow = math.exp(-((z + 0.22) ** 2) / 0.025) * front
            x *= (1.0 - 0.34 * hollow)
            y += 0.20 * hollow

        # Deep hooded human eye sockets
        for ex in (-0.33, 0.33):
            d2 = ((x - ex) / 0.25) ** 2 + ((z - 0.14) / 0.20) ** 2
            if y < -0.08 and d2 < 1.0:
                y += 0.44 * ((1.0 - d2) ** 1.15) * front
            if 0.22 < z < 0.42 and abs(x - ex) < 0.28 and y < -0.15:
                brow = math.exp(-((z - 0.31) ** 2) / 0.008) * front
                y -= 0.11 * brow

        # Collapsed gaunt nose cavity
        if y < -0.22 and -0.12 < z < 0.05 and abs(x) < 0.14:
            y += 0.22 * front

        nval = noise.noise(Vector((x * 5.0 + 2.0, y * 5.0, z * 5.0)))
        x += nval * 0.016
        y += nval * 0.014
        z += nval * 0.016
        v.co = Vector((x * 0.205, y * 0.240, z * 0.320))

    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat_mask)
    set_smooth(obj)
    sol = obj.modifiers.new("MaskShell", 'SOLIDIFY')
    sol.thickness = 0.014
    return obj

create_shattered_face_half("MaskHalf_L", -1, rot_euler=(0.03, -0.06, -0.04), offset_loc=(-0.022, -0.012, 0.0))
create_shattered_face_half("MaskHalf_R",  1, rot_euler=(-0.05,  0.07, -0.06), offset_loc=(0.040, 0.002, 0.016))

# 6C. HYPER-CREEPY UNCANNY HUMAN EYES STARING STRAIGHT INTO THE CAMERA + OCELLI
for side, ey_scale, pupil_r, look_off in [
    (-1, 1.05, 0.0068, Vector((0.0, 0.0, 0.0))),
    ( 1, 0.96, 0.0125, Vector((0.014, 0.0, 0.008))),
]:
    eye_pivot = bpy.data.objects.new(f"CentHumanEye_{side}", None)
    bpy.context.collection.objects.link(eye_pivot)
    eye_pivot.parent = head_pivot
    eye_pivot.location = (side * 0.074, -0.178, 0.044 + (0.014 if side > 0 else 0.0))
    eye_pivot.rotation_euler = (look_off.z, 0.0, look_off.x)

    add_uv_sphere(f"CentEyeVoid_{side}", loc=(0, 0.022, 0), scale=(0.046, 0.036, 0.044), mat=mat_void, parent=eye_pivot, seg=14, ring=10)
    add_uv_sphere(f"CentSclera_{side}", loc=(0, 0, 0), scale=(0.034 * ey_scale, 0.033 * ey_scale, 0.034 * ey_scale), mat=mat_sclera, parent=eye_pivot, seg=18, ring=12)
    add_uv_sphere(f"CentIris_{side}", loc=(0, -0.030 * ey_scale, 0), scale=(0.016, 0.005, 0.016), mat=mat_iris, parent=eye_pivot, seg=12, ring=8)
    add_uv_sphere(f"CentPupil_{side}", loc=(0, -0.0335 * ey_scale, 0), scale=(pupil_r, 0.004, pupil_r), mat=mat_pupil, parent=eye_pivot, seg=12, ring=8)

# Glossy black insect ocelli clusters creeping out of the temple/forehead crack
random.seed(41)
for oc_i in range(9):
    ox = 0.092 + random.uniform(-0.02, 0.04)
    oy = -0.155 + random.uniform(-0.02, 0.03)
    oz = 0.095 + random.uniform(-0.03, 0.05)
    r_oc = random.uniform(0.007, 0.015)
    add_uv_sphere(f"Ocellus_{oc_i}", loc=(ox, oy, oz), scale=(r_oc, r_oc, r_oc), mat=mat_ocelli, parent=head_pivot, seg=10, ring=8)

# 6D. RECESSED ABYSSAL MAW (BEHIND THE TEETH!) + JAGGED FANGS + SALIVA + PINCERS
# Placed deep at y = -0.065 so it NEVER covers the fangs or cheeks!
add_uv_sphere("CentBlackMaw", loc=(0.0, -0.065, -0.115), scale=(0.115, 0.075, 0.105), mat=mat_void, parent=head_pivot, seg=14, ring=10)

# Raw torn crimson mouth border inside the carved mask opening
create_tube(
    "UpperMouthFlesh",
    [(-0.115, -0.135, -0.062), (-0.065, -0.175, -0.052), (0.0, -0.188, -0.048), (0.065, -0.175, -0.052), (0.115, -0.135, -0.062)],
    [0.014, 0.016, 0.017, 0.016, 0.014], mat_gore, sides=8, parent=head_pivot
)
create_tube(
    "LowerMouthFlesh",
    [(-0.110, -0.125, -0.178), (-0.060, -0.165, -0.195), (0.0, -0.178, -0.205), (0.060, -0.165, -0.195), (0.110, -0.125, -0.178)],
    [0.014, 0.016, 0.017, 0.016, 0.014], mat_gore, sides=8, parent=head_pivot
)

random.seed(55)
for ti in range(11):
    if ti in (3, 7):
        continue  # jagged toothless gap revealing deep abyssal maw!
    u = (ti / 10.0 - 0.5) * 2.0
    ang = u * 1.08
    tx = math.sin(ang) * 0.115
    ty = -0.145 - math.cos(ang) * 0.042
    create_needle_fang(
        f"CentFangTop_{ti}",
        length=random.choice([0.032, 0.058, 0.082, 0.046, 0.076]),
        base_r=random.uniform(0.0042, 0.0068), curve_y=0.020,
        mat=mat_fang, parent=head_pivot, loc=(tx, ty, -0.055),
        rot=(random.uniform(-0.22, 0.16), u * 0.24 + random.uniform(-0.14, 0.14), random.uniform(-0.14, 0.14))
    )
    if ti not in (2, 8):
        create_needle_fang(
            f"CentFangBot_{ti}",
            length=random.choice([0.028, 0.052, 0.078, 0.042, 0.068]),
            base_r=random.uniform(0.0040, 0.0065), curve_y=0.018,
            mat=mat_fang, parent=head_pivot, loc=(tx * 0.94, ty + 0.008, -0.188),
            rot=(math.pi + random.uniform(-0.24, 0.20), u * -0.22 + random.uniform(-0.14, 0.14), 0.0)
        )

# Viscous saliva bridging teeth
for s_i, (sx, sy) in enumerate([(-0.055, -0.175), (0.005, -0.185), (0.062, -0.172)]):
    create_tube(
        f"CentSaliva_{s_i}",
        [(sx, sy, -0.085), (sx + 0.004, sy + 0.008, -0.13), (sx - 0.002, sy, -0.175)],
        [0.0020, 0.0009, 0.0020], mat_saliva, sides=6, parent=head_pivot
    )

# MASSIVE 3-JOINT ARTICULATED VENOM FORCIPULES FRAMING THE CHEEKS (never blocking eyes!)
for side in (-1, 1):
    p0 = Vector((side * 0.155, -0.05, -0.09))
    p1 = Vector((side * 0.275, -0.15, -0.15))
    p2 = Vector((side * 0.255, -0.29, -0.19))
    p3 = Vector((side * 0.155, -0.39, -0.16))
    p4 = Vector((side * 0.085, -0.41, -0.12))
    create_tube(
        f"CentForcipule_{side}",
        [p0, p1, p2, p3, p4],
        [0.042, 0.034, 0.026, 0.014, 0.002],
        mat_chitin, sides=10, parent=head_pivot
    )
    create_tube(f"CentVenomTip_{side}", [p3, p4], [0.013, 0.0015], mat_venom, sides=8, parent=head_pivot)
    for b_i in range(3):
        bt = 0.25 + b_i * 0.25
        bp = p1.lerp(p3, bt)
        btip = bp + Vector((-side * 0.035, -0.022, 0.0))
        create_tube(f"PincerBarb_{side}_{b_i}", [bp, btip], [0.007, 0.001], mat_fang, sides=5, parent=head_pivot)

    ant_pts = []
    ant_rads = []
    for a_i in range(10):
        at = a_i / 9.0
        ax = side * (0.11 + 0.26 * math.sin(at * math.pi * 0.72))
        ay = -0.12 - at * 0.40
        az = 0.18 + math.sin(at * math.pi * 0.9) * 0.20 - at * 0.06
        ant_pts.append((ax, ay, az))
        ant_rads.append(0.013 * (1.0 - 0.85 * at))
    create_tube(f"CentAntenna_{side}", ant_pts, ant_rads, mat_chitin, sides=7, parent=head_pivot)

# ------------------------------------------------------------------
# 7. HORROR LIGHTING
# ------------------------------------------------------------------
def add_light(name, ltype, loc, target=None, energy=100, color=(1,1,1), size=0.25, spot_deg=45, blend=0.45):
    ldata = bpy.data.lights.new(name=name, type=ltype)
    ldata.energy = energy
    ldata.color = color
    if ltype == 'SPOT':
        ldata.spot_size = math.radians(spot_deg)
        ldata.spot_blend = blend
        ldata.shadow_soft_size = size
    elif ltype == 'AREA':
        ldata.size = size
    elif ltype == 'POINT':
        ldata.shadow_soft_size = size
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.collection.objects.link(lobj)
    lobj.location = loc
    if target is not None:
        direction = (Vector(target) - Vector(loc)).normalized()
        lobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return lobj

add_light(
    "UpwardFlashlight", 'SPOT',
    loc=(0.14, -1.45, 0.98), target=(-0.02, -0.18, 1.56),
    energy=82.0, color=(0.90, 0.96, 1.0), size=0.06, spot_deg=60, blend=0.56
)

add_light(
    "CeilingFluorescent", 'AREA',
    loc=(0.0, 1.85, 2.52), target=(0.0, 1.35, 1.50),
    energy=95.0, color=(0.24, 0.80, 0.72), size=1.0
)

add_light(
    "EmergencyRedLight", 'POINT',
    loc=(1.15, 0.85, 1.75), energy=40.0, color=(1.0, 0.05, 0.03), size=0.24
)

add_light(
    "BedsideColdRim", 'POINT',
    loc=(-1.05, 0.45, 1.20), energy=26.0, color=(0.30, 0.48, 0.45), size=0.35
)

# ------------------------------------------------------------------
# 8. CAMERAS
# ------------------------------------------------------------------
def add_aimed_camera(name, loc, target, lens=22.0, fstop=3.2):
    cdata = bpy.data.cameras.new(name)
    cdata.lens = lens
    cdata.clip_start = 0.05
    cdata.dof.use_dof = True
    cdata.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cdata.dof.aperture_fstop = fstop
    cobj = bpy.data.objects.new(name, cdata)
    bpy.context.collection.objects.link(cobj)
    cobj.location = loc
    direction = (Vector(target) - Vector(loc)).normalized()
    cobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return cobj

cam_pov = add_aimed_camera("CentAmbushPOVCam", cam_pov_pos, head_pos, lens=21.0, fstop=3.8)
cam_pov.rotation_euler.rotate_axis('Z', math.radians(6.0))

cam_face = add_aimed_camera("CentFaceCloseCam", (0.05, -0.82, 1.32), head_pos, lens=30.0, fstop=3.0)
cam_wide = add_aimed_camera("CentCeilingWideCam", (1.10, -1.85, 0.92), (-0.15, 1.15, 1.95), lens=20.0, fstop=4.5)

scene.camera = cam_pov

print({
    "objects": len(bpy.data.objects),
    "materials": len(bpy.data.materials),
    "active_cam": scene.camera.name,
    "engine": scene.render.engine,
})
