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
scene.view_settings.exposure = 0.08

eevee = scene.eevee
if hasattr(eevee, "taa_render_samples"):
    eevee.taa_render_samples = 32
if hasattr(eevee, "use_shadows"):
    eevee.use_shadows = True

# ------------------------------------------------------------------
# 1. ABYSSAL HOSPITAL WORLD + VOLUMETRIC HAZE
# ------------------------------------------------------------------
world = bpy.data.worlds.new("NightmareCorridorWorld")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.006, 0.012, 0.011, 1.0)
w_bg.inputs["Strength"].default_value = 0.10
wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

bpy.ops.mesh.primitive_cube_add(location=(0.0, 2.2, 1.5))
fog_box = bpy.context.active_object
fog_box.name = "CorridorHazeVolume"
fog_box.scale = (4.5, 6.8, 2.8)
mat_fog = bpy.data.materials.new("CorridorHazeMat")
mat_fog.use_nodes = True
fn = mat_fog.node_tree.nodes
fl = mat_fog.node_tree.links
fn.clear()
f_out = fn.new("ShaderNodeOutputMaterial")
f_vol = fn.new("ShaderNodeVolumePrincipled")
f_vol.inputs["Color"].default_value = (0.12, 0.18, 0.17, 1.0)
f_vol.inputs["Density"].default_value = 0.020
f_vol.inputs["Anisotropy"].default_value = 0.58
fl.new(f_vol.outputs["Volume"], f_out.inputs["Volume"])
fog_box.data.materials.append(mat_fog)

# ------------------------------------------------------------------
# 2. ORGANIC HORROR SHADERS (SUBTLE VEINS, DARK SOCKETS, WET GORE)
# ------------------------------------------------------------------
def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def make_corpse_flesh_mat():
    mat = bpy.data.materials.new("DrownedCorpseFlesh")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")

    # Organic branching capillary veins (warped vector so NEVER geometric stone cracks!)
    ns_warp = n.new("ShaderNodeTexNoise")
    ns_warp.inputs["Scale"].default_value = 4.2
    ns_warp.inputs["Detail"].default_value = 6.0
    l.new(tc.outputs["Object"], ns_warp.inputs["Vector"])

    vec_mix = n.new("ShaderNodeMix")
    vec_mix.data_type = 'VECTOR'
    vec_mix.inputs["Factor"].default_value = 0.28
    l.new(tc.outputs["Object"], vec_mix.inputs[4])
    l.new(ns_warp.outputs["Color"], vec_mix.inputs[5])

    vor_vein = n.new("ShaderNodeTexVoronoi")
    vor_vein.feature = 'DISTANCE_TO_EDGE'
    vor_vein.inputs["Scale"].default_value = 16.0
    l.new(vec_mix.outputs[1], vor_vein.inputs["Vector"])

    vein_ramp = n.new("ShaderNodeValToRGB")
    vein_ramp.color_ramp.elements[0].position = 0.0
    vein_ramp.color_ramp.elements[0].color = (0.05, 0.015, 0.025, 1.0)
    vein_ramp.color_ramp.elements[1].position = 0.06
    vein_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    l.new(vor_vein.outputs["Distance"], vein_ramp.inputs["Fac"])

    # Livid bruised corpse pallor
    ns_macro = n.new("ShaderNodeTexNoise")
    ns_macro.inputs["Scale"].default_value = 4.8
    ns_macro.inputs["Detail"].default_value = 10.0
    ns_macro.inputs["Roughness"].default_value = 0.70
    l.new(tc.outputs["Object"], ns_macro.inputs["Vector"])

    skin_ramp = n.new("ShaderNodeValToRGB")
    cr = skin_ramp.color_ramp
    cr.elements[0].position = 0.28
    cr.elements[0].color = (0.065, 0.042, 0.048, 1.0)  # deep cadaveric bruising
    e_mid = cr.elements.new(0.55)
    e_mid.color = (0.155, 0.148, 0.125, 1.0)           # cold wet drowned grey
    cr.elements[1].position = 0.82
    cr.elements[1].color = (0.245, 0.228, 0.195, 1.0)  # clammy pale flesh
    l.new(ns_macro.outputs["Fac"], skin_ramp.inputs["Fac"])

    mix_veins = n.new("ShaderNodeMix")
    mix_veins.data_type = 'RGBA'
    mix_veins.blend_type = 'MULTIPLY'
    mix_veins.inputs["Factor"].default_value = 0.28  # subtle organic sub-dermal veins!
    l.new(skin_ramp.outputs["Color"], mix_veins.inputs[6])
    l.new(vein_ramp.outputs["Color"], mix_veins.inputs[7])

    # Multiply with Ambient Occlusion so deep eye sockets, cheekbones & mouth folds turn pitch-dark!
    ao = n.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.11
    l.new(mix_veins.outputs[2], ao.inputs["Color"])

    ao_ramp = n.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.35
    ao_ramp.color_ramp.elements[0].color = (0.03, 0.015, 0.018, 1.0)  # pitch-bruised recesses
    ao_ramp.color_ramp.elements[1].position = 0.92
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    l.new(ao.outputs["AO"], ao_ramp.inputs["Fac"])

    mix_ao = n.new("ShaderNodeMix")
    mix_ao.data_type = 'RGBA'
    mix_ao.blend_type = 'MULTIPLY'
    mix_ao.inputs["Factor"].default_value = 0.88
    l.new(mix_veins.outputs[2], mix_ao.inputs[6])
    l.new(ao_ramp.outputs["Color"], mix_ao.inputs[7])
    l.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])

    # Fine damp skin texture bump
    ns_micro = n.new("ShaderNodeTexNoise")
    ns_micro.inputs["Scale"].default_value = 55.0
    ns_micro.inputs["Detail"].default_value = 12.0
    l.new(tc.outputs["Object"], ns_micro.inputs["Vector"])

    rough_ramp = n.new("ShaderNodeValToRGB")
    rough_ramp.color_ramp.elements[0].position = 0.25
    rough_ramp.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    rough_ramp.color_ramp.elements[1].position = 0.78
    rough_ramp.color_ramp.elements[1].color = (0.68, 0.68, 0.68, 1.0)
    l.new(ns_micro.outputs["Fac"], rough_ramp.inputs["Fac"])
    l.new(rough_ramp.outputs["Color"], bsdf.inputs["Roughness"])

    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.30
    bump.inputs["Distance"].default_value = 0.012
    l.new(ns_micro.outputs["Fac"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.18
        bsdf.inputs["Subsurface Scale"].default_value = 0.012
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.25
        bsdf.inputs["Coat Roughness"].default_value = 0.22
    return mat

def make_eel_skin_mat():
    mat = bpy.data.materials.new("SlimyAbyssalEelSkin")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    vor = n.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 28.0
    l.new(tc.outputs["Object"], vor.inputs["Vector"])

    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 7.5
    ns.inputs["Detail"].default_value = 8.0
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (0.012, 0.020, 0.020, 1.0)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (0.068, 0.024, 0.020, 1.0)
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.12
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.04

    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.015
    l.new(vor.outputs["Distance"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def make_bloodshot_sclera_mat():
    mat = bpy.data.materials.new("BloodshotWetSclera")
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
    ns.inputs["Distortion"].default_value = 3.2
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.45
    ramp.color_ramp.elements[0].color = (0.64, 0.58, 0.48, 1.0)
    ramp.color_ramp.elements[1].position = 0.62
    ramp.color_ramp.elements[1].color = (0.34, 0.01, 0.01, 1.0)
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.02
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.01
    bsdf.inputs["Emission Color"].default_value = (0.22, 0.20, 0.16, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.12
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

def make_moldy_tile_mat():
    mat = bpy.data.materials.new("HospitalMoldTile")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    brick = n.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 5.0
    brick.inputs["Mortar Size"].default_value = 0.025
    brick.inputs["Color1"].default_value = (0.10, 0.15, 0.13, 1.0)
    brick.inputs["Color2"].default_value = (0.07, 0.11, 0.095, 1.0)
    brick.inputs["Mortar"].default_value = (0.015, 0.018, 0.016, 1.0)
    l.new(tc.outputs["Object"], brick.inputs["Vector"])

    grime = n.new("ShaderNodeTexNoise")
    grime.inputs["Scale"].default_value = 2.2
    grime.inputs["Detail"].default_value = 8.0
    l.new(tc.outputs["Object"], grime.inputs["Vector"])

    mix = n.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs["Factor"].default_value = 0.80
    l.new(brick.outputs["Color"], mix.inputs[6])
    l.new(grime.outputs["Color"], mix.inputs[7])
    l.new(mix.outputs[2], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.34
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    l.new(brick.outputs["Fac"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

mat_corpse = make_corpse_flesh_mat()
mat_eel = make_eel_skin_mat()
mat_sclera = make_bloodshot_sclera_mat()
mat_pupil = make_simple_mat("PinpointPupil", (0.001, 0.001, 0.001), roughness=0.01, coat=1.0)
mat_iris = make_simple_mat("PaleDeadIris", (0.14, 0.19, 0.18), roughness=0.04, coat=1.0)
mat_gore = make_simple_mat("WetClottedGore", (0.075, 0.003, 0.004), roughness=0.06, coat=1.0, subsurf=0.22)
mat_tongue = make_simple_mat("NecroticTongue", (0.085, 0.025, 0.032), roughness=0.14, coat=0.90)
mat_fang = make_simple_mat("BloodStainedFang", (0.56, 0.47, 0.30), roughness=0.16, coat=0.88, subsurf=0.15)
mat_bone = make_simple_mat("ExposedSnappedBone", (0.46, 0.39, 0.28), roughness=0.45)
mat_saliva = make_simple_mat("ViscousSaliva", (0.52, 0.48, 0.45), roughness=0.02, coat=1.0, alpha=0.35)
mat_fin = make_simple_mat("TatteredDorsalFin", (0.045, 0.015, 0.018), roughness=0.16, coat=0.9, subsurf=0.4)
mat_hair = make_simple_mat("WetClumpedHair", (0.005, 0.005, 0.006), roughness=0.38, coat=0.25)
mat_void = make_simple_mat("AbyssGullet", (0.001, 0.001, 0.001), roughness=1.0)
mat_nail = make_simple_mat("BlackenedClawNail", (0.022, 0.016, 0.012), roughness=0.25, coat=0.5)
mat_water = make_simple_mat("FloodedPuddle", (0.006, 0.014, 0.013), roughness=0.02, metallic=0.18, coat=1.0)
mat_tile = make_moldy_tile_mat()
mat_rust_door = make_simple_mat("RustedSteelDoor", (0.11, 0.048, 0.036), roughness=0.62, metallic=0.55)
mat_door_paint = make_simple_mat("PeelingWardGreen", (0.07, 0.13, 0.11), roughness=0.55)
mat_hazard_red = make_simple_mat("FadedBloodWarning", (0.24, 0.015, 0.015), roughness=0.65)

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

def create_needle_fang(name, length=0.11, base_r=0.008, curve_y=0.035, mat=mat_fang, parent=None, loc=(0,0,0), rot=(0,0,0)):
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

def add_uv_sphere(name, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), mat=None, parent=None, seg=18, ring=12):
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
# 4. FLOODED HOSPITAL WARD DOORWAY DIORAMA + BLOODY CLAW SMEARS
# ------------------------------------------------------------------
env = bpy.data.objects.new("WardCorridorEnv", None)
bpy.context.collection.objects.link(env)

bpy.ops.mesh.primitive_plane_add(size=18.0, location=(0.0, 2.5, 0.0))
floor = bpy.context.active_object
floor.name = "FloodedWaterFloor"
floor.data.materials.append(mat_water)
floor.parent = env

def add_box(name, loc, scale, mat, rot=(0,0,0), parent=env):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.rotation_euler = rot
    o.data.materials.append(mat)
    o.parent = parent
    return o

add_box("Wall_Left_Outer", (-1.75, 1.8, 1.5), (0.2, 4.5, 1.6), mat_tile)
add_box("Wall_Right_Outer", (1.75, 1.8, 1.5), (0.2, 4.5, 1.6), mat_tile)
add_box("Ceiling_Slab", (0.0, 1.8, 2.95), (2.0, 4.5, 0.15), mat_tile)
add_box("Back_End_Wall", (0.0, 6.2, 1.5), (2.0, 0.2, 1.6), mat_tile)

add_box("Bulkhead_Left", (-1.24, 0.60, 1.5), (0.56, 0.14, 1.6), mat_tile)
add_box("Bulkhead_Right", (1.24, 0.60, 1.5), (0.56, 0.14, 1.6), mat_tile)
add_box("Bulkhead_Header", (0.0, 0.60, 2.60), (0.74, 0.14, 0.45), mat_tile)

add_box("Doorframe_Left", (-0.67, 0.60, 1.10), (0.048, 0.17, 1.12), mat_rust_door)
add_box("Doorframe_Right", (0.67, 0.60, 1.10), (0.048, 0.17, 1.12), mat_rust_door)
add_box("Doorframe_Top", (0.0, 0.60, 2.20), (0.72, 0.17, 0.048), mat_rust_door)

# Organic jagged bloody claw-drag streaks down the left bulkhead wall & doorframe!
for s_i in range(4):
    sx = -0.78 - s_i * 0.036
    create_tube(
        f"WallBloodScratch_{s_i}",
        [
            (sx + s_i * 0.006, 0.455, 1.38 - s_i * 0.025),
            (sx - 0.025, 0.455, 1.22 - s_i * 0.015),
            (sx - 0.048, 0.455, 1.04),
            (sx - 0.075, 0.455, 0.86 - s_i * 0.03),
        ],
        [0.010, 0.007, 0.004, 0.001], mat_gore, sides=6, parent=env
    )

door_pivot = bpy.data.objects.new("AjarDoorPivot", None)
bpy.context.collection.objects.link(door_pivot)
door_pivot.parent = env
door_pivot.location = (0.65, 0.64, 0.0)
door_pivot.rotation_euler = (0.02, 0.0, -0.72)
add_box("WardDoorLeaf", (-0.62, 0.0, 1.08), (0.62, 0.035, 1.08), mat_door_paint, parent=door_pivot)
add_box("WardDoorStripe", (-0.62, -0.04, 1.15), (0.62, 0.005, 0.09), mat_hazard_red, parent=door_pivot)
add_box("DoorWindowFrame", (-0.42, -0.04, 1.56), (0.20, 0.015, 0.28), mat_rust_door, parent=door_pivot)

# Water splash ripples
for r_idx, (rx, ry, rr, rt) in enumerate([
    (-0.10, 0.35, 0.55, 0.012),
    (-0.10, 0.35, 0.88, 0.009),
    (0.18, 1.00, 0.65, 0.010),
]):
    mesh = bpy.data.meshes.new(f"Ripple_{r_idx}")
    obj = bpy.data.objects.new(f"Ripple_{r_idx}", mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = env
    bm = bmesh.new()
    segs = 44
    rings = []
    for i in range(segs):
        ang = (i / segs) * math.pi * 2.0
        wobble = 1.0 + 0.08 * math.sin(ang * 5.0 + r_idx)
        px = rx + math.cos(ang) * rr * wobble
        py = ry + math.sin(ang) * rr * wobble
        dir_v = Vector((px - rx, py - ry, 0)).normalized()
        v1 = bm.verts.new((px - dir_v.x * 0.03, py - dir_v.y * 0.03, 0.001))
        v2 = bm.verts.new((px, py, rt))
        v3 = bm.verts.new((px + dir_v.x * 0.03, py + dir_v.y * 0.03, 0.001))
        rings.append((v1, v2, v3))
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((rings[i][0], rings[i][1], rings[ni][1], rings[ni][0]))
        bm.faces.new((rings[i][1], rings[i][2], rings[ni][2], rings[ni][1]))
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat_water)
    set_smooth(obj)

# ------------------------------------------------------------------
# 5. THE NIGHTMARE HUMAN-HEADED EEL
# ------------------------------------------------------------------
eel_root = bpy.data.objects.new("LeviathanEel_Nightmare", None)
bpy.context.collection.objects.link(eel_root)
eel_root.location = (0.0, 0.0, 0.0)

spine_pts = []
spine_rads = []
num_spine = 56
for i in range(num_spine):
    t = i / (num_spine - 1)
    if t < 0.28:
        lt = t / 0.28
        y = 0.14 + lt * 0.68
        x = -0.10 + math.sin(lt * 2.4) * 0.24
        z = 1.44 - (lt ** 1.30) * 1.16
        rad = 0.155 + math.sin(lt * math.pi) * 0.065
    else:
        lt = (t - 0.28) / 0.72
        y = 0.82 + lt * 4.7
        x = 0.08 + math.sin(lt * math.pi * 2.5 + 0.4) * 0.50 * (1.0 - 0.3 * lt)
        z = 0.24 + max(0.0, math.sin(lt * math.pi * 3.0)) * 0.24 * (1.0 - lt * 0.6)
        rad = 0.23 * (1.0 - 0.66 * lt)
    spine_pts.append(Vector((x, y, z)))
    spine_rads.append(rad)

body_mesh = bpy.data.meshes.new("EelSerpentineBody")
body_obj = bpy.data.objects.new("EelSerpentineBody", body_mesh)
bpy.context.collection.objects.link(body_obj)
body_obj.parent = eel_root

bm = bmesh.new()
sides = 24
rings = []
frames = []
for idx, (p, rad) in enumerate(zip(spine_pts, spine_rads)):
    if idx < len(spine_pts) - 1:
        tan = (spine_pts[idx + 1] - p).normalized()
    else:
        tan = (p - spine_pts[idx - 1]).normalized()
    up_ref = Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((0, 1, 0))
    right = tan.cross(up_ref).normalized()
    up = right.cross(tan).normalized()
    frames.append((p, tan, right, up, rad))

    ring = []
    muscular_ripple = 1.0 + 0.09 * math.sin(idx * 1.15)
    for s in range(sides):
        ang = (s / sides) * math.pi * 2.0
        ca = math.cos(ang)
        sa = math.sin(ang)
        rx = ca * rad * 0.85 * muscular_ripple
        rz = sa * rad * 1.15 * muscular_ripple
        if sa > 0.72:
            rz += (sa - 0.72) * rad * 0.45
        n_off = noise.noise(Vector((p.x * 3.2 + ca, p.y * 3.2, p.z * 3.2 + sa))) * 0.018
        pos = p + right * (rx + n_off) + up * (rz + n_off)
        ring.append(bm.verts.new(pos))
    rings.append(ring)

for i in range(len(rings) - 1):
    for s in range(sides):
        ns = (s + 1) % sides
        bm.faces.new((rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]))
bm.faces.new(rings[0][::-1])
bm.faces.new(rings[-1])
bm.to_mesh(body_mesh)
bm.free()
body_obj.data.materials.append(mat_eel)
set_smooth(body_obj)

# Tattered dorsal fin
fin_mesh = bpy.data.meshes.new("EelTatteredDorsalFin")
fin_obj = bpy.data.objects.new("EelTatteredDorsalFin", fin_mesh)
bpy.context.collection.objects.link(fin_obj)
fin_obj.parent = eel_root

bm = bmesh.new()
fin_pairs = []
for idx in range(3, len(frames) - 3):
    p, tan, right, up, rad = frames[idx]
    t = idx / (len(frames) - 1)
    fin_h = (0.14 + 0.16 * math.sin(t * math.pi * 2.5) ** 2) * (1.0 - 0.45 * t)
    if idx % 7 == 0:
        fin_h *= 0.25
    v_b = bm.verts.new(p + up * (rad * 1.05))
    v_t = bm.verts.new(p + up * (rad * 1.05 + fin_h) + right * (math.sin(idx * 0.7) * 0.025))
    fin_pairs.append((v_b, v_t))
for i in range(len(fin_pairs) - 1):
    bm.faces.new((fin_pairs[i][0], fin_pairs[i + 1][0], fin_pairs[i + 1][1], fin_pairs[i][1]))
bm.to_mesh(fin_mesh)
bm.free()
fin_obj.data.materials.append(mat_fin)
set_smooth(fin_obj)
sol = fin_obj.modifiers.new("FinThickness", 'SOLIDIFY')
sol.thickness = 0.008

# Curved anatomical exposed spine vertebrae & organic rib arcs (NO sharp coat-hook angles!)
for idx in range(5, 22, 2):
    p, tan, right, up, rad = frames[idx]
    vert_pts = [
        p + up * (rad * 0.80),
        p + up * (rad * 1.25) - tan * 0.015,
        p + up * (rad * 1.44) - tan * 0.045,
    ]
    create_tube(f"SpineVert_{idx}", vert_pts, [0.022, 0.014, 0.004], mat_bone, sides=7, parent=eel_root)
    add_uv_sphere(f"SpineGore_{idx}", loc=p + up * (rad * 0.94), scale=(0.048, 0.075, 0.040), mat=mat_gore, parent=eel_root, seg=10, ring=8)

    if idx in (7, 9, 11, 13, 15):
        for side in (-1, 1):
            rib_pts = []
            for k in range(7):
                kt = k / 6.0
                ang = -0.15 + kt * 1.75
                r_arc = rad * (0.94 + 0.16 * math.sin(kt * math.pi))
                pt = p + right * (side * math.cos(ang) * r_arc) + up * (math.sin(ang) * r_arc * 0.92) - tan * (kt * 0.05)
                rib_pts.append(pt)
            create_tube(f"ExposedRib_{idx}_{side}", rib_pts, [0.016, 0.015, 0.014, 0.012, 0.010, 0.007, 0.002], mat_bone, sides=6, parent=eel_root)
            add_uv_sphere(f"RibTear_{idx}_{side}", loc=p + right * (side * rad * 0.88) + up * (rad * 0.12), scale=(0.045, 0.085, 0.038), mat=mat_gore, parent=eel_root, seg=8, ring=6)

# ------------------------------------------------------------------
# 6. THE UNCANNY SUNKEN-SOCKET HUMAN CORPSE HEAD
# ------------------------------------------------------------------
head_pivot = bpy.data.objects.new("EelHeadPivot", None)
bpy.context.collection.objects.link(head_pivot)
head_pivot.parent = eel_root
head_pivot.location = (-0.08, 0.05, 1.45)
head_pivot.rotation_euler = (0.12, 0.62, -0.14)

skull_mesh = bpy.data.meshes.new("EelUncannyCorpseHead")
skull_obj = bpy.data.objects.new("EelUncannyCorpseHead", skull_mesh)
bpy.context.collection.objects.link(skull_obj)
skull_obj.parent = head_pivot

bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
sx_scale, sy_scale, sz_scale = 0.225, 0.275, 0.365

for v in bm.verts:
    x, y, z = v.co.x, v.co.y, v.co.z
    front = max(0.0, -y)

    if z < 0.0:
        z *= 1.14
    if z > 0.22:
        x *= (1.0 - 0.22 * (z - 0.22))
    if abs(x) > 0.38 and -0.10 < z < 0.58:
        x *= 0.82

    # Gaunt cheekbones (smooth organic prominence without sharp vertex pinch)
    cheek_band = math.exp(-((z + 0.04) ** 2) / 0.018) * math.exp(-((abs(x) - 0.46) ** 2) / 0.075) * front
    y -= 0.11 * cheek_band
    x += (0.045 if x > 0 else -0.045) * cheek_band

    # Starved sunken cheeks
    if -0.45 < z < -0.08 and abs(x) > 0.20 and y < 0.0:
        hollow = math.exp(-((z + 0.23) ** 2) / 0.025) * front
        x *= (1.0 - 0.44 * hollow)
        y += 0.24 * hollow

    # DEEP SUNKEN HOODED EYE SOCKETS + HEAVY OVERHANGING BROW (replaces floating doughnut rings!)
    for ex in (-0.33, 0.33):
        d2 = ((x - ex) / 0.25) ** 2 + ((z - 0.13) / 0.20) ** 2
        if y < -0.12 and d2 < 1.0:
            depth = (1.0 - d2) ** 1.15 * front
            y += 0.44 * depth
        # Overhanging shadowed brow bone directly above each socket
        if z > 0.20 and z < 0.42 and abs(x - ex) < 0.28 and y < -0.20:
            brow = math.exp(-((z - 0.30) ** 2) / 0.008) * front
            y -= 0.14 * brow
            z -= 0.03 * brow

    # Skeletal collapsed nose bridge + nasal hollow
    if y < -0.25 and -0.08 < z < 0.18 and abs(x) < 0.14:
        bridge = math.exp(-(x ** 2) / 0.0035) * math.exp(-((z - 0.08) ** 2) / 0.015) * front
        y -= 0.045 * bridge
    if y < -0.30 and -0.13 < z < 0.03 and abs(x) < 0.13:
        cavity = math.exp(-(x ** 2) / 0.009) * math.exp(-((z + 0.045) ** 2) / 0.005) * front
        y += 0.24 * cavity

    # Torn-back mouth cavity
    if y < -0.20 and z < -0.15 and abs(x) < 0.60:
        mouth_cut = min(1.0, (-z - 0.15) / 0.15) * front
        y += 0.40 * mouth_cut
        if abs(x) > 0.32:
            y += 0.20 * front

    wrinkle = math.sin(z * 28.0 + x * 4.0) * 0.008 * front if z > 0.20 else 0.0
    nval = noise.noise(Vector((x * 5.2 + 1.3, y * 5.2, z * 5.2)))
    x += nval * 0.022
    y += nval * 0.018 + wrinkle
    z += nval * 0.020

    v.co = Vector((x * sx_scale, y * sy_scale, z * sz_scale))

bm.to_mesh(skull_mesh)
bm.free()
skull_obj.data.materials.append(mat_corpse)
set_smooth(skull_obj)

# Hollow rotted nasal cavities
for nx in (-0.015, 0.015):
    add_uv_sphere(f"NasalHole_{nx}", loc=(nx, -0.215, -0.014), scale=(0.013, 0.022, 0.024), rot=(0.2, 0, 0), mat=mat_void, parent=head_pivot, seg=10, ring=8)

# Tucked-in recessed upper gum (inside the torn mouth arch)
create_tube(
    "UpperInnerGum",
    [(-0.125, -0.085, -0.068), (-0.098, -0.165, -0.074), (0.0, -0.195, -0.078), (0.098, -0.165, -0.074), (0.125, -0.085, -0.068)],
    [0.015, 0.017, 0.019, 0.017, 0.015],
    mat_gore, sides=8, parent=head_pivot
)

# 6B. DEEP-SUNKEN EYES TUCKED INTO SHADOWED SKULL SOCKETS (NO DOUGHNUT RIMS!)
for side, ey_scale, pupil_r, look_jitter in [
    (-1, 0.96, 0.0068, Vector((0.0, 0.0, 0.0))),      # razor-tiny constricted pinprick pupil!
    (1,  0.88, 0.0125, Vector((0.014, 0.0, 0.007))),  # slightly off-kilter dilated pupil!
]:
    # Sunk deeper (-0.172 instead of -0.195) so skull socket rims naturally frame the eyeball!
    eye_center = Vector((side * 0.074, -0.172, 0.048))
    eye_pivot = bpy.data.objects.new(f"EyePivot_{side}", None)
    bpy.context.collection.objects.link(eye_pivot)
    eye_pivot.parent = head_pivot
    eye_pivot.location = eye_center
    eye_pivot.rotation_euler = (-0.14 + look_jitter.z, 0.0, look_jitter.x)

    add_uv_sphere(f"SocketShadow_{side}", loc=(0, 0.022, 0), scale=(0.048, 0.036, 0.046), mat=mat_void, parent=eye_pivot, seg=14, ring=10)
    add_uv_sphere(f"Sclera_{side}", loc=(0, 0, 0), scale=(0.034 * ey_scale, 0.033 * ey_scale, 0.034 * ey_scale), mat=mat_sclera, parent=eye_pivot, seg=18, ring=12)
    add_uv_sphere(f"Iris_{side}", loc=(0, -0.030 * ey_scale, 0), scale=(0.015, 0.005, 0.015), mat=mat_iris, parent=eye_pivot, seg=14, ring=8)
    add_uv_sphere(f"Pupil_{side}", loc=(0, -0.0335 * ey_scale, 0), scale=(pupil_r, 0.004, pupil_r), mat=mat_pupil, parent=eye_pivot, seg=12, ring=8)

# Dried blood tears from inner sockets
for side in (-1, 1):
    create_tube(
        f"BloodTear_{side}",
        [(side * 0.056, -0.195, 0.020), (side * 0.068, -0.200, -0.040), (side * 0.080, -0.185, -0.11)],
        [0.0055, 0.004, 0.0015], mat_gore, sides=6, parent=head_pivot
    )

# 6C. UNHINGED DISLOCATED JAW + ABYSSAL GULLET + PHARYNGEAL TEETH
jaw_pivot = bpy.data.objects.new("EelUnhingedJaw", None)
bpy.context.collection.objects.link(jaw_pivot)
jaw_pivot.parent = head_pivot
jaw_pivot.location = (0.0, -0.070, -0.072)
jaw_pivot.rotation_euler = (-1.38, 0.08, -0.10)

create_tube(
    "LowerMandibleBone",
    [(-0.140, -0.01, 0.0), (-0.110, -0.14, -0.032), (0.0, -0.235, -0.048), (0.110, -0.14, -0.032), (0.140, -0.01, 0.0)],
    [0.030, 0.025, 0.033, 0.025, 0.030], mat_corpse, sides=10, parent=jaw_pivot
)
create_tube(
    "LowerGums",
    [(-0.128, -0.02, 0.010), (-0.100, -0.135, -0.012), (0.0, -0.212, -0.024), (0.100, -0.135, -0.012), (0.128, -0.02, 0.010)],
    [0.013, 0.016, 0.018, 0.016, 0.013], mat_gore, sides=8, parent=jaw_pivot
)

# Recessed dark cheek tendons tucked inside the jaw hinge (no red vertical sticks!)
for side in (-1, 1):
    for t_idx in range(2):
        create_tube(
            f"JawTendon_{side}_{t_idx}",
            [
                (side * (0.116 + t_idx * 0.010), -0.075 - t_idx * 0.015, -0.045),
                (side * (0.108 + t_idx * 0.008), -0.095 - t_idx * 0.012, -0.16),
                (side * (0.100 + t_idx * 0.006), -0.080 - t_idx * 0.014, -0.28),
            ],
            [0.010, 0.0045, 0.009], mat_gore, sides=6, parent=head_pivot
        )

# Deep black gullet & inner pharyngeal teeth ring
add_uv_sphere("AbyssGullet", loc=(0, -0.068, -0.15), scale=(0.125, 0.13, 0.175), mat=mat_void, parent=head_pivot, seg=14, ring=10)
for p_idx in range(8):
    ang = (p_idx / 8.0) * math.pi * 2.0
    px = math.cos(ang) * 0.068
    pz = -0.15 + math.sin(ang) * 0.078
    create_needle_fang(
        f"PharyngealTooth_{p_idx}",
        length=0.064, base_r=0.0055, curve_y=-0.022, mat=mat_fang, parent=head_pivot,
        loc=(px, -0.10, pz), rot=(math.pi * 0.45, 0.0, ang + math.pi * 0.5)
    )

# Twisted dark necrotic tongue
create_tube(
    "CorpseTongue",
    [(0.0, -0.04, -0.13), (0.016, -0.13, -0.18), (0.040, -0.19, -0.25), (0.052, -0.20, -0.31), (0.046, -0.18, -0.36)],
    [0.034, 0.028, 0.022, 0.014, 0.006], mat_tongue, sides=10, parent=head_pivot
)

# 6D. JAGGED UNEVEN NEEDLE FANGS
random.seed(13)
upper_slots = [
    (-0.112, -0.148, -0.075, 0.082, 0.0062, -0.22),
    (-0.082, -0.178, -0.079, 0.102, 0.0072, -0.12),
    (-0.050, -0.195, -0.082, 0.068, 0.0052, -0.05),
    (-0.018, -0.206, -0.085, 0.110, 0.0075,  0.04),
    ( 0.016, -0.206, -0.085, 0.058, 0.0050, -0.06),
    ( 0.048, -0.195, -0.082, 0.104, 0.0072,  0.10),
    ( 0.080, -0.178, -0.079, 0.075, 0.0060,  0.18),
    ( 0.108, -0.150, -0.075, 0.095, 0.0068,  0.26),
]
for idx, (fx, fy, fz, flen, frad, roll_y) in enumerate(upper_slots):
    create_needle_fang(
        f"UpperFang_{idx}", length=flen, base_r=frad, curve_y=0.026, mat=mat_fang, parent=head_pivot,
        loc=(fx, fy, fz), rot=(random.uniform(-0.14, 0.08), roll_y, random.uniform(-0.12, 0.12))
    )

lower_slots = [
    (-0.100, -0.128, -0.004, 0.080, 0.0062),
    (-0.068, -0.168, -0.014, 0.102, 0.0072),
    (-0.028, -0.194, -0.020, 0.060, 0.0050),
    ( 0.010, -0.202, -0.022, 0.112, 0.0075),
    ( 0.048, -0.188, -0.017, 0.072, 0.0058),
    ( 0.082, -0.160, -0.011, 0.096, 0.0068),
    ( 0.110, -0.114, -0.003, 0.076, 0.0060),
]
for idx, (fx, fy, fz, flen, frad) in enumerate(lower_slots):
    create_needle_fang(
        f"LowerFang_{idx}", length=flen, base_r=frad, curve_y=0.024, mat=mat_fang, parent=jaw_pivot,
        loc=(fx, fy, fz), rot=(math.pi + random.uniform(-0.18, 0.15), random.uniform(-0.22, 0.22), 0.0)
    )

# Delicate catenary wet saliva threads bridging upper fangs to lower jaw
for idx, (sx, sy, sz0, sz1) in enumerate([
    (-0.065, -0.185, -0.145, -0.285),
    ( 0.018, -0.200, -0.140, -0.310),
    ( 0.065, -0.180, -0.150, -0.290),
]):
    pts = []
    for k in range(7):
        kt = k / 6.0
        pts.append((sx + math.sin(kt * math.pi) * 0.006, sy + math.sin(kt * math.pi) * 0.012, sz0 + (sz1 - sz0) * kt))
    create_tube(f"SalivaStrand_{idx}", pts, [0.0022, 0.0014, 0.0010, 0.0008, 0.0010, 0.0014, 0.0022], mat_saliva, sides=6, parent=head_pivot)

# 6E. SPARSE CLUMPED DRIPPING WET HAIR BEHIND EARS & TEMPLES (NO HELMET SPHERE OR BAR STICKS!)
random.seed(99)
for h_idx in range(34):
    side_sign = -1 if h_idx % 2 == 0 else 1
    ang = random.uniform(0.95, 2.75) * side_sign  # start behind temples & wrap around back of skull!
    sx = math.sin(ang) * 0.185
    sy = 0.04 + math.cos(ang) * 0.215
    sz = random.uniform(0.16, 0.30)
    out_dir = Vector((sx, sy, 0.0)).normalized()
    length = random.uniform(0.42, 0.78)
    pts = []
    segs = 10
    ph = random.uniform(0, 6.28)
    for k in range(segs):
        kt = k / (segs - 1)
        flare = math.sin(min(1.0, kt * 1.4) * math.pi * 0.5) * 0.018
        px = sx + out_dir.x * flare + math.sin(kt * 3.8 + ph) * 0.018 * kt
        py = sy + out_dir.y * flare + math.cos(kt * 3.2 + ph) * 0.015 * kt
        pz = sz - (kt ** 1.18) * length
        pts.append((px, py, pz))
    r0 = random.uniform(0.004, 0.0075)
    radii = [r0 * (1.0 - 0.88 * (k / (segs - 1))) for k in range(segs)]
    create_tube(f"WetHairLock_{h_idx}", pts, radii, mat_hair, sides=5, parent=head_pivot)

# ------------------------------------------------------------------
# 7. MULTI-JOINTED SKELETAL HUMAN ARMS CLAWING DOORFRAME & LENS
# ------------------------------------------------------------------
def build_skeletal_arm(name, shoulder, elbow, wrist, finger_spread_dir, parent=eel_root):
    mid_upper = (shoulder + elbow) * 0.5 + Vector((0, 0.02, 0.02))
    mid_fore = (elbow + wrist) * 0.5 + Vector((0, -0.02, 0.0))
    create_tube(
        f"{name}_Limb",
        [shoulder, mid_upper, elbow, mid_fore, wrist],
        [0.052, 0.030, 0.038, 0.025, 0.022],
        mat_corpse, sides=9, parent=parent
    )
    palm_end = wrist + finger_spread_dir.normalized() * 0.085
    create_tube(f"{name}_Palm", [wrist, palm_end], [0.028, 0.035], mat_corpse, sides=8, parent=parent)

    fwd = finger_spread_dir.normalized()
    ref = Vector((0, 0, 1)) if abs(fwd.z) < 0.9 else Vector((1, 0, 0))
    lat = fwd.cross(ref).normalized()
    up_f = lat.cross(fwd).normalized()

    for f_i, (s_off, flen) in enumerate([(-0.032, 0.14), (-0.016, 0.18), (0.0, 0.195), (0.016, 0.175), (0.034, 0.12)]):
        f_base = palm_end + lat * s_off
        curl_dir = (fwd * 0.72 - up_f * 0.48 + lat * (s_off * 6.0)).normalized()
        k1 = f_base + (fwd + lat * s_off * 3.5).normalized() * (flen * 0.45)
        k2 = k1 + curl_dir * (flen * 0.40)
        tip = k2 + (curl_dir - up_f * 0.35).normalized() * (flen * 0.30)
        create_tube(
            f"{name}_Finger_{f_i}",
            [f_base, k1, k2, tip],
            [0.0095, 0.0075, 0.0055, 0.0018],
            mat_corpse, sides=6, parent=parent
        )
        nail_tip = tip + (tip - k2).normalized() * 0.032
        create_tube(f"{name}_Nail_{f_i}", [tip, nail_tip], [0.0038, 0.0005], mat_nail, sides=5, parent=parent)

build_skeletal_arm(
    "LeftDoorArm",
    shoulder=Vector((-0.24, 0.52, 0.98)),
    elbow=Vector((-0.56, 0.68, 1.24)),
    wrist=Vector((-0.62, 0.44, 1.38)),
    finger_spread_dir=Vector((0.18, -0.82, -0.35))
)

build_skeletal_arm(
    "RightLungeArm",
    shoulder=Vector((0.08, 0.50, 0.96)),
    elbow=Vector((0.44, 0.36, 0.78)),
    wrist=Vector((0.26, -0.45, 1.08)),
    finger_spread_dir=Vector((-0.22, -0.94, 0.24))
)

build_skeletal_arm(
    "LowerClawArm",
    shoulder=Vector((-0.02, 1.05, 0.50)),
    elbow=Vector((0.40, 0.92, 0.22)),
    wrist=Vector((0.44, 0.48, 0.12)),
    finger_spread_dir=Vector((-0.15, -0.95, -0.10))
)

# ------------------------------------------------------------------
# 8. HORROR POV LIGHTING
# ------------------------------------------------------------------
def add_light(name, ltype, loc, rot, energy, color, size=0.25, spot_deg=45, blend=0.45):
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
    lobj.rotation_euler = rot
    return lobj

flash = add_light(
    "PlayerFlashlight", 'SPOT',
    loc=(0.16, -1.42, 1.34), rot=(0, 0, 0),
    energy=76.0, color=(0.88, 0.95, 0.98), size=0.06, spot_deg=60, blend=0.58
)
flash_dir = (Vector((-0.06, 0.08, 1.38)) - flash.location).normalized()
flash.rotation_euler = flash_dir.to_track_quat('-Z', 'Y').to_euler()

add_light(
    "CorridorFluorescent", 'AREA',
    loc=(0.05, 2.35, 2.75), rot=(0.35, 0.0, 0.0),
    energy=90.0, color=(0.24, 0.80, 0.72), size=1.10
)

add_light(
    "CorridorAmbientRim", 'AREA',
    loc=(-0.95, -0.65, 2.15), rot=(0.65, -0.35, 0.0),
    energy=16.0, color=(0.28, 0.42, 0.40), size=1.40
)

add_light(
    "EmergencyRedRim", 'POINT',
    loc=(-0.95, 1.05, 0.70), rot=(0, 0, 0),
    energy=24.0, color=(1.0, 0.05, 0.03), size=0.22
)

add_light(
    "PuddleRimBounce", 'POINT',
    loc=(0.42, -0.45, 0.25), rot=(0, 0, 0),
    energy=8.0, color=(0.45, 0.65, 0.72), size=0.20
)

# ------------------------------------------------------------------
# 9. CAMERAS
# ------------------------------------------------------------------
def add_aimed_camera(name, loc, target, lens=24.0, fstop=3.2):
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

cam_pov = add_aimed_camera("JumpscarePOVCam", (0.12, -1.52, 1.34), (-0.06, 0.05, 1.38), lens=23.0, fstop=3.5)
cam_pov.rotation_euler.rotate_axis('Z', math.radians(-5.0))

cam_face = add_aimed_camera("EelFaceCloseCam", (0.04, -0.82, 1.44), (-0.08, 0.04, 1.44), lens=32.0, fstop=2.8)
cam_wide = add_aimed_camera("CorridorWideCam", (-1.05, -2.05, 1.65), (0.02, 1.35, 0.90), lens=22.0, fstop=4.5)

scene.camera = cam_pov

print({
    "objects": len(bpy.data.objects),
    "materials": len(bpy.data.materials),
    "active_cam": scene.camera.name,
    "engine": scene.render.engine,
})
