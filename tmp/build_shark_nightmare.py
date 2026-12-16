import bpy
import bmesh
import math
import random
from mathutils import Vector, Matrix, Euler, Quaternion

# Clean scene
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
scene.view_settings.exposure = 0.16

eevee = scene.eevee
if hasattr(eevee, "taa_render_samples"):
    eevee.taa_render_samples = 32
if hasattr(eevee, "use_shadows"):
    eevee.use_shadows = True

# ------------------------------------------------------------------
# 1. FLOODED HOSPITAL ENVIRONMENT WORLD & VOLUMETRIC HAZE
# ------------------------------------------------------------------
world = bpy.data.worlds.new("FloodedWardWorld")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.005, 0.008, 0.007, 1.0)
w_bg.inputs["Strength"].default_value = 0.08
wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

# Claustrophobic atmospheric dust haze
bpy.ops.mesh.primitive_cube_add(location=(0.0, 0.5, 1.2))
fog_box = bpy.context.active_object
fog_box.name = "HazeVolume"
fog_box.scale = (4.5, 6.0, 2.2)
mat_fog = bpy.data.materials.new("HazeMat")
mat_fog.use_nodes = True
fn = mat_fog.node_tree.nodes
fl = mat_fog.node_tree.links
fn.clear()
f_out = fn.new("ShaderNodeOutputMaterial")
f_vol = fn.new("ShaderNodeVolumePrincipled")
f_vol.inputs["Color"].default_value = (0.08, 0.12, 0.11, 1.0)
f_vol.inputs["Density"].default_value = 0.018
f_vol.inputs["Anisotropy"].default_value = 0.65
fl.new(f_vol.outputs["Volume"], f_out.inputs["Volume"])
fog_box.data.materials.append(mat_fog)

# Dark flooded floor (blood-tainted stagnant water reflecting lights)
bpy.ops.mesh.primitive_plane_add(size=14.0, location=(0, 0.5, 0.02))
water_floor = bpy.context.active_object
water_floor.name = "FloodedFloor"
mat_water = bpy.data.materials.new("MurkyBloodWater")
mat_water.use_nodes = True
wfn = mat_water.node_tree.nodes
wfl = mat_water.node_tree.links
wfn.clear()
wf_out = wfn.new("ShaderNodeOutputMaterial")
wf_bsdf = wfn.new("ShaderNodeBsdfPrincipled")
wf_bsdf.inputs["Base Color"].default_value = (0.015, 0.004, 0.006, 1.0)
wf_bsdf.inputs["Roughness"].default_value = 0.025
wf_bsdf.inputs["Coat Weight"].default_value = 1.0
wf_bsdf.inputs["Coat Roughness"].default_value = 0.015
wf_bsdf.inputs["Transmission Weight"].default_value = 0.68
wf_bsdf.inputs["IOR"].default_value = 1.333
wfl.new(wf_bsdf.outputs["BSDF"], wf_out.inputs["Surface"])
water_floor.data.materials.append(mat_water)

# Rusted tiled ward wall in far background
bpy.ops.mesh.primitive_cube_add(location=(0, 4.5, 1.6))
back_wall = bpy.context.active_object
back_wall.name = "BackWardWall"
back_wall.scale = (5.5, 0.2, 2.2)
mat_wall = bpy.data.materials.new("RustedWardTile")
mat_wall.use_nodes = True
wln = mat_wall.node_tree.nodes
wll = mat_wall.node_tree.links
wln.clear()
wl_out = wln.new("ShaderNodeOutputMaterial")
wl_bsdf = wln.new("ShaderNodeBsdfPrincipled")
wl_bsdf.inputs["Base Color"].default_value = (0.040, 0.048, 0.038, 1.0)
wl_bsdf.inputs["Roughness"].default_value = 0.70
wll.new(wl_bsdf.outputs["BSDF"], wl_out.inputs["Surface"])
back_wall.data.materials.append(mat_wall)

# ------------------------------------------------------------------
# 2. PROCEDURAL HORROR SHADERS
# ------------------------------------------------------------------
def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def make_crimson_shark_skin_mat():
    mat = bpy.data.materials.new("CrimsonSharkSkin")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")

    # Subdermal branching vascular networks
    ns_warp = n.new("ShaderNodeTexNoise")
    ns_warp.inputs["Scale"].default_value = 3.6
    ns_warp.inputs["Detail"].default_value = 5.0
    l.new(tc.outputs["Object"], ns_warp.inputs["Vector"])

    vec_mix = n.new("ShaderNodeMix")
    vec_mix.data_type = 'VECTOR'
    vec_mix.inputs["Factor"].default_value = 0.26
    l.new(tc.outputs["Object"], vec_mix.inputs[4])
    l.new(ns_warp.outputs["Color"], vec_mix.inputs[5])

    vor = n.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 13.0
    l.new(vec_mix.outputs[1], vor.inputs["Vector"])

    vein_ramp = n.new("ShaderNodeValToRGB")
    vein_ramp.color_ramp.elements[0].position = 0.0
    vein_ramp.color_ramp.elements[0].color = (0.02, 0.002, 0.004, 1.0)
    vein_ramp.color_ramp.elements[1].position = 0.08
    vein_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    l.new(vor.outputs["Distance"], vein_ramp.inputs["Fac"])

    # Arterial crimson skin gradient
    ns_skin = n.new("ShaderNodeTexNoise")
    ns_skin.inputs["Scale"].default_value = 4.0
    ns_skin.inputs["Detail"].default_value = 8.0
    ns_skin.inputs["Roughness"].default_value = 0.65
    l.new(tc.outputs["Object"], ns_skin.inputs["Vector"])

    skin_ramp = n.new("ShaderNodeValToRGB")
    cr = skin_ramp.color_ramp
    cr.elements[0].position = 0.20
    cr.elements[0].color = (0.065, 0.004, 0.008, 1.0) # deep clotted dark red
    e_mid = cr.elements.new(0.50)
    e_mid.color = (0.32, 0.015, 0.024, 1.0)          # slick arterial crimson
    cr.elements[1].position = 0.82
    cr.elements[1].color = (0.52, 0.035, 0.045, 1.0)   # raw bloody red
    l.new(ns_skin.outputs["Fac"], skin_ramp.inputs["Fac"])

    mix_vein = n.new("ShaderNodeMix")
    mix_vein.data_type = 'RGBA'
    mix_vein.blend_type = 'MULTIPLY'
    mix_vein.inputs["Factor"].default_value = 0.38
    l.new(skin_ramp.outputs["Color"], mix_vein.inputs[6])
    l.new(vein_ramp.outputs["Color"], mix_vein.inputs[7])

    l.new(mix_vein.outputs[2], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.20
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.04
    bsdf.inputs["Subsurface Weight"].default_value = 0.28
    bsdf.inputs["Subsurface Radius"].default_value = (0.42, 0.08, 0.05)
    bsdf.inputs["Sheen Weight"].default_value = 0.70
    bsdf.inputs["Sheen Tint"].default_value = (0.6, 0.02, 0.02, 1.0)
    return mat

def make_grafted_pale_face_mat():
    mat = bpy.data.materials.new("GraftedPaleFace")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 5.2
    ns.inputs["Detail"].default_value = 10.0
    l.new(tc.outputs["Object"], ns.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.22
    cr.elements[0].color = (0.15, 0.018, 0.028, 1.0) # bruised necrotic red-violet
    e_mid = cr.elements.new(0.52)
    e_mid.color = (0.34, 0.18, 0.16, 1.0)            # gaunt pale clammy skin
    cr.elements[1].position = 0.85
    cr.elements[1].color = (0.44, 0.28, 0.24, 1.0)   # feverish pallor
    l.new(ns.outputs["Fac"], ramp.inputs["Fac"])

    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.30
    bsdf.inputs["Coat Weight"].default_value = 0.90
    bsdf.inputs["Coat Roughness"].default_value = 0.10
    bsdf.inputs["Subsurface Weight"].default_value = 0.32
    bsdf.inputs["Subsurface Radius"].default_value = (0.38, 0.14, 0.09)
    return mat

def make_needle_fang_mat():
    mat = bpy.data.materials.new("RazorNeedleFang")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.78, 0.74, 0.62, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.15
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.03
    bsdf.inputs["Transmission Weight"].default_value = 0.10
    return mat

def make_mouth_abyss_mat():
    mat = bpy.data.materials.new("MouthAbyssGore")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.015, 0.002, 0.003, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.10
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.02
    return mat

def make_bloodshot_eye_mat(is_cataract=False):
    mat = bpy.data.materials.new("BloodshotEye_" + ("Cataract" if is_cataract else "Psychotic"))
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = n.new("ShaderNodeTexCoord")
    vor = n.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 24.0
    l.new(tc.outputs["Object"], vor.inputs["Vector"])

    ramp = n.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.75, 0.015, 0.028, 1.0) # bursting capillaries
    cr.elements[1].position = 0.14
    if is_cataract:
        cr.elements[1].color = (0.76, 0.78, 0.74, 1.0) # cloudy milky dead sclera
    else:
        cr.elements[1].color = (0.88, 0.82, 0.74, 1.0) # jaundiced yellowed sclera
    l.new(vor.outputs["Distance"], ramp.inputs["Fac"])

    l.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.06
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.015
    return mat

def make_pupil_mat(is_dilated_cloud=False):
    mat = bpy.data.materials.new("Pupil_" + ("Cloud" if is_dilated_cloud else "Pinprick"))
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    if is_dilated_cloud:
        bsdf.inputs["Base Color"].default_value = (0.48, 0.52, 0.50, 1.0)
        bsdf.inputs["Emission Color"].default_value = (0.28, 0.06, 0.06, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.45
    else:
        bsdf.inputs["Base Color"].default_value = (0.002, 0.001, 0.001, 1.0)
        bsdf.inputs["Emission Color"].default_value = (1.0, 0.08, 0.08, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 1.2
    bsdf.inputs["Roughness"].default_value = 0.02
    bsdf.inputs["Coat Weight"].default_value = 1.0
    return mat

def make_suture_mat():
    mat = bpy.data.materials.new("SutureGore")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    l = mat.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    bsdf = n.new("ShaderNodeBsdfPrincipled")
    l.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.09, 0.012, 0.018, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.20
    bsdf.inputs["Coat Weight"].default_value = 1.0
    return mat

mat_shark = make_crimson_shark_skin_mat()
mat_face = make_grafted_pale_face_mat()
mat_fang = make_needle_fang_mat()
mat_maw = make_mouth_abyss_mat()
mat_eye_l = make_bloodshot_eye_mat(is_cataract=False)
mat_eye_r = make_bloodshot_eye_mat(is_cataract=True)
mat_pupil_l = make_pupil_mat(is_dilated_cloud=False)
mat_pupil_r = make_pupil_mat(is_dilated_cloud=True)
mat_suture = make_suture_mat()

# ------------------------------------------------------------------
# 3. 3.8m CRIMSON SHARK BODY ARCHING UP FROM FLOODED FLOOR
# (Origin at water level; Head emerges at -Y, Body slopes back to +Y)
# ------------------------------------------------------------------
shark_root = bpy.data.objects.new("SharkRoot", None)
scene.collection.objects.link(shark_root)
shark_root.location = (0.0, 0.0, 0.0)

# Muscular Torso: spans from y = -0.2 to y = 1.8, dipping backwards into water
mesh_torso = bpy.data.meshes.new("SharkTorsoMesh")
obj_torso = bpy.data.objects.new("SharkTorso", mesh_torso)
scene.collection.objects.link(obj_torso)
obj_torso.parent = shark_root

bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=18, radius=0.55)
for v in bm.verts:
    # Orient along Y (anterior = +0.15, posterior = +2.05)
    v.co.y = 0.15 + (v.co.y + 0.55) * 1.72
    y_rel = (v.co.y - 1.1) / 0.95
    taper = max(0.20, 1.0 - abs(y_rel) * 0.40)
    v.co.x *= taper
    v.co.z *= taper
    # Great White cross section: triangular dorsal ridge (+Z), broad belly (-Z)
    if v.co.z > 0:
        v.co.z *= 1.20
        v.co.x *= (1.0 - (v.co.z / 0.8) * 0.20)
    else:
        v.co.z *= 0.80
        v.co.x *= 1.18
    # Breaching slope: anterior is high (z ~ 0.82), posterior is low (z ~ 0.08)
    v.co.z += (0.80 - v.co.y * 0.36)
bm.to_mesh(mesh_torso)
bm.free()
set_smooth(obj_torso)
obj_torso.data.materials.append(mat_shark)

# Muscular Neck Collar: bridging torso to head at y = 0.02, z = 0.88
bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.38, vertices=16)
neck = bpy.context.active_object
neck.name = "MuscularNeck"
neck.parent = shark_root
neck.rotation_euler = (math.radians(-16.0), 0.0, 0.0)
neck.location = (0.0, 0.04, 0.86)
neck.scale = (0.95, 1.0, 0.90)
set_smooth(neck)
neck.data.materials.append(mat_shark)

# 5 Gill Slits along each flank of the neck
for side in [-1, 1]:
    for g in range(5):
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        gill = bpy.context.active_object
        gill.name = f"Gill_{side}_{g}"
        gill.parent = shark_root
        gill.scale = (0.04, 0.065, 0.36)
        gill.rotation_euler = (0.0, math.radians(side * -15.0), math.radians(side * 18.0))
        gx = side * (0.46 - g * 0.012)
        gy = 0.12 + g * 0.12
        gz = 0.78 - g * 0.04
        gill.location = (gx, gy, gz)
        gill.data.materials.append(mat_maw)

# Tall Jagged Dorsal Fin with battle notches jutting from back
mesh_dorsal = bpy.data.meshes.new("DorsalFinMesh")
obj_dorsal = bpy.data.objects.new("DorsalFin", mesh_dorsal)
scene.collection.objects.link(obj_dorsal)
obj_dorsal.parent = shark_root
obj_dorsal.location = (0.0, 0.52, 1.15)

bm_d = bmesh.new()
d_pts = [
    Vector((0.0, -0.38, -0.04)),
    Vector((0.0, -0.22, 0.42)),
    Vector((0.0, 0.06, 0.84)),  # apex
    Vector((0.0, 0.16, 0.68)),  # notch 1
    Vector((0.0, 0.22, 0.72)),
    Vector((0.0, 0.34, 0.44)),  # notch 2 gouge
    Vector((0.0, 0.40, 0.48)),
    Vector((0.0, 0.46, 0.05)),
]
d_verts = [bm_d.verts.new(p) for p in d_pts]
bm_d.faces.new(d_verts)
d_geom = bm_d.verts[:] + bm_d.edges[:] + bm_d.faces[:]
d_res = bmesh.ops.extrude_face_region(bm_d, geom=d_geom)
for v in [ele for ele in d_res['geom'] if isinstance(ele, bmesh.types.BMVert)]:
    v.co.x += 0.065
bm_d.to_mesh(mesh_dorsal)
bm_d.free()
set_smooth(obj_dorsal)
obj_dorsal.data.materials.append(mat_shark)

# Swept Pectoral Fins (hydro-foil wings on left/right flanks)
for side in [-1, 1]:
    mesh_pec = bpy.data.meshes.new(f"PectoralFin_{side}")
    obj_pec = bpy.data.objects.new(f"PectoralFin_{side}", mesh_pec)
    scene.collection.objects.link(obj_pec)
    obj_pec.parent = shark_root
    obj_pec.location = (side * 0.48, 0.22, 0.62)
    obj_pec.rotation_euler = (math.radians(-12.0), math.radians(side * -25.0), math.radians(side * -18.0))

    bm_p = bmesh.new()
    pec_pts = [
        Vector((0.0, 0.0, 0.0)),
        Vector((side * 0.35, 0.12, -0.05)),
        Vector((side * 0.98, -0.18, -0.25)), # long wingtip
        Vector((side * 0.76, -0.38, -0.16)), # trailing fray
        Vector((side * 0.68, -0.32, -0.12)),
        Vector((side * 0.35, -0.32, -0.08)),
        Vector((0.0, -0.22, 0.0)),
    ]
    p_verts = [bm_p.verts.new(p) for p in pec_pts]
    bm_p.faces.new(p_verts)
    p_geom = bm_p.verts[:] + bm_p.edges[:] + bm_p.faces[:]
    p_res = bmesh.ops.extrude_face_region(bm_p, geom=p_geom)
    for v in [ele for ele in p_res['geom'] if isinstance(ele, bmesh.types.BMVert)]:
        v.co.z += 0.045
    bm_p.to_mesh(mesh_pec)
    bm_p.free()
    set_smooth(obj_pec)
    obj_pec.data.materials.append(mat_shark)

# Tail Peduncle dipping into the water
bpy.ops.mesh.primitive_cone_add(radius1=0.38, radius2=0.14, depth=1.2, vertices=16)
peduncle = bpy.context.active_object
peduncle.name = "TailPeduncle"
peduncle.parent = shark_root
peduncle.rotation_euler = (math.radians(78.0), 0.0, 0.0)
peduncle.location = (0.0, 1.85, 0.12)
peduncle.scale = (0.75, 1.0, 1.0)
set_smooth(peduncle)
peduncle.data.materials.append(mat_shark)

# Crescent Caudal Fin emerging at tail
mesh_caudal = bpy.data.meshes.new("CaudalFinMesh")
obj_caudal = bpy.data.objects.new("CaudalFin", mesh_caudal)
scene.collection.objects.link(obj_caudal)
obj_caudal.parent = shark_root
obj_caudal.location = (0.0, 2.45, 0.15)

bm_c = bmesh.new()
c_pts = [
    Vector((0.0, 0.0, 0.0)),
    Vector((0.0, -0.35, 0.78)),  # upper tall lobe
    Vector((0.0, -0.52, 0.62)),  # subterminal notch
    Vector((0.0, -0.25, 0.10)),  # center
    Vector((0.0, -0.42, -0.55)), # lower muscular lobe
    Vector((0.0, -0.28, -0.38)),
]
c_verts = [bm_c.verts.new(p) for p in c_pts]
bm_c.faces.new(c_verts)
c_geom = bm_c.verts[:] + bm_c.edges[:] + bm_c.faces[:]
c_res = bmesh.ops.extrude_face_region(bm_c, geom=c_geom)
for v in [ele for ele in c_res['geom'] if isinstance(ele, bmesh.types.BMVert)]:
    v.co.x += 0.05
bm_c.to_mesh(mesh_caudal)
bm_c.free()
set_smooth(obj_caudal)
obj_caudal.data.materials.append(mat_shark)

# ------------------------------------------------------------------
# 4. NIGHTMARE GRAFTED HUMAN-SHARK HEAD (FACING -Y AT VIEWER)
# ------------------------------------------------------------------
head_pivot = bpy.data.objects.new("HeadPivot", None)
scene.collection.objects.link(head_pivot)
head_pivot.parent = shark_root
head_pivot.location = (0.0, -0.22, 0.90)
head_pivot.rotation_euler = (math.radians(-6.0), 0.0, 0.0)

# Surgical graft suture ring (peeled human flesh stitched onto red shark collar)
for s in range(16):
    ang = (s / 16.0) * math.pi * 2.0
    sx = math.cos(ang) * 0.38
    sz = math.sin(ang) * 0.34
    bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.14, vertices=6)
    suture = bpy.context.active_object
    suture.name = f"SutureStitch_{s}"
    suture.parent = head_pivot
    suture.location = (sx, 0.14, sz)
    suture.rotation_euler = (math.cos(ang) * 0.4, ang, math.sin(ang) * 0.4)
    suture.data.materials.append(mat_suture)

# Grotesquely sculpted gaunt human skull (facing -Y)
mesh_skull = bpy.data.meshes.new("NightmareSkullMesh")
obj_skull = bpy.data.objects.new("NightmareSkull", mesh_skull)
scene.collection.objects.link(obj_skull)
obj_skull.parent = head_pivot

bm_s = bmesh.new()
bmesh.ops.create_uvsphere(bm_s, u_segments=24, v_segments=18, radius=0.38)
for v in bm_s.verts:
    v.co.y *= 1.10
    v.co.z *= 1.05
    # Sunken starved temples
    if v.co.y < 0.0 and abs(v.co.x) > 0.15:
        v.co.x *= 0.82
    # Gaunt protruding cheekbones
    if -0.22 < v.co.y < -0.04 and abs(v.co.x) > 0.14 and v.co.z > -0.05:
        v.co.x *= 1.25
        v.co.z += 0.04
    # Deep hollow eye sockets carved deep into face facing -Y
    if v.co.z > 0.02 and abs(v.co.x) < 0.28 and v.co.y < 0.0:
        dist_eye = math.hypot(abs(v.co.x) - 0.155, v.co.z - 0.12)
        if dist_eye < 0.14:
            v.co.y += (0.14 - dist_eye) * 1.25
    # Pinched nose bridge & slit nostrils facing -Y
    if abs(v.co.x) < 0.06 and -0.34 < v.co.y < -0.12 and 0.0 < v.co.z < 0.18:
        v.co.y -= 0.06
        v.co.x *= 0.65
    # Open torn mouth recess
    if v.co.z < 0.02 and v.co.y < -0.10 and abs(v.co.x) < 0.24:
        v.co.y += 0.12
bm_s.to_mesh(mesh_skull)
bm_s.free()
set_smooth(obj_skull)
obj_skull.data.materials.append(mat_face)

# Deep Black Abyssal Mouth Cavity (recessed inside throat)
bpy.ops.mesh.primitive_cylinder_add(radius=0.14, depth=0.32, vertices=14)
throat_void = bpy.context.active_object
throat_void.name = "ThroatVoid"
throat_void.parent = head_pivot
throat_void.rotation_euler = (math.radians(90.0), 0.0, 0.0)
throat_void.location = (0.0, 0.02, -0.05)
throat_void.scale = (1.05, 1.0, 0.85)
throat_void.data.materials.append(mat_maw)

# Unhinged snapped lower jaw (dropping 44 degrees downwards & forward!)
jaw_pivot = bpy.data.objects.new("UnhingedJawPivot", None)
scene.collection.objects.link(jaw_pivot)
jaw_pivot.parent = head_pivot
jaw_pivot.location = (0.0, -0.12, -0.12)
jaw_pivot.rotation_euler = (math.radians(44.0), 0.0, 0.0)

mesh_jaw = bpy.data.meshes.new("LowerJawMesh")
obj_jaw = bpy.data.objects.new("LowerJaw", mesh_jaw)
scene.collection.objects.link(obj_jaw)
obj_jaw.parent = jaw_pivot

bm_j = bmesh.new()
bmesh.ops.create_uvsphere(bm_j, u_segments=18, v_segments=14, radius=0.24)
for v in bm_j.verts:
    v.co.y *= 1.35
    v.co.x *= 1.15
    v.co.z *= 0.72
    # Chin point facing -Y
    if v.co.y < -0.15:
        v.co.z -= 0.05
bm_j.to_mesh(mesh_jaw)
bm_j.free()
obj_jaw.location = (0.0, -0.18, -0.04)
set_smooth(obj_jaw)
obj_jaw.data.materials.append(mat_face)

# ------------------------------------------------------------------
# 5. TRIPLE CONCENTRIC ROWS OF SERRATED RAZOR-SHARK FANGS (60+ TEETH)
# ------------------------------------------------------------------
def build_fang_mesh(name, length=0.14, radius=0.026, curve=0.038):
    m = bpy.data.meshes.new(name)
    bm_f = bmesh.new()
    segs = 6
    rings = []
    for i in range(segs + 1):
        t = i / float(segs)
        r = max(0.001, radius * (1.0 - t) ** 1.35)
        # Length extends along -Z, curving towards +Y (inward)
        z = -t * length
        y = (t * t) * curve
        ring = []
        for a in range(6):
            ang = a * math.pi / 3.0
            ring.append(bm_f.verts.new((math.cos(ang) * r, y + math.sin(ang) * r, z)))
        rings.append(ring)
    for i in range(segs):
        for a in range(6):
            na = (a + 1) % 6
            bm_f.faces.new((rings[i][a], rings[i][na], rings[i + 1][na], rings[i + 1][a]))
    bm_f.faces.new(rings[0][::-1])
    bm_f.to_mesh(m)
    bm_f.free()
    return m

mesh_fang_outer = build_fang_mesh("FangOuter", length=0.16, radius=0.028, curve=0.040)
mesh_fang_mid   = build_fang_mesh("FangMid",   length=0.11, radius=0.022, curve=0.030)
mesh_fang_inner = build_fang_mesh("FangInner", length=0.075, radius=0.016, curve=0.022)

# Upper Jaw: 3 Concentric Rows (pointing down -Z)
for row_idx, (f_mesh, y_off, z_off, count) in enumerate([
    (mesh_fang_outer, -0.44, -0.02, 13), # Outer fangs
    (mesh_fang_mid,   -0.38,  0.03, 11), # Secondary fangs
    (mesh_fang_inner, -0.32,  0.08, 9),  # Inner throat fangs
]):
    for i in range(count):
        if (i == 3 or i == 8) and row_idx == 0:
            continue
        u = (i / float(count - 1) - 0.5) * 2.0
        tx = math.sin(u * 1.1) * (0.22 - row_idx * 0.03)
        ty = y_off + math.cos(u * 1.1) * 0.06
        tz = z_off - math.sin(abs(u) * 0.5) * 0.02

        obj_t = bpy.data.objects.new(f"UpFang_{row_idx}_{i}", f_mesh)
        scene.collection.objects.link(obj_t)
        obj_t.parent = head_pivot
        obj_t.location = (tx, ty, tz)
        obj_t.rotation_euler = (0.0, u * 0.22, 0.0)
        obj_t.data.materials.append(mat_fang)

# Lower Jaw: 2 Concentric Rows on hinged jaw (pointing up +Z)
for row_idx, (f_mesh, y_off, z_off, count) in enumerate([
    (mesh_fang_outer, -0.36, 0.05, 11),
    (mesh_fang_mid,   -0.30, 0.01, 9),
]):
    for i in range(count):
        if i == 5 and row_idx == 0:
            continue
        u = (i / float(count - 1) - 0.5) * 2.0
        tx = math.sin(u * 1.1) * (0.19 - row_idx * 0.025)
        ty = y_off + math.cos(u * 1.1) * 0.05
        tz = z_off

        obj_t = bpy.data.objects.new(f"LowFang_{row_idx}_{i}", f_mesh)
        scene.collection.objects.link(obj_t)
        obj_t.parent = jaw_pivot
        obj_t.location = (tx, ty, tz)
        obj_t.rotation_euler = (math.radians(180.0), u * -0.20, 0.0)
        obj_t.data.materials.append(mat_fang)

# Viscous Saliva Strings between jaws
for sx in [-0.14, -0.06, 0.05, 0.13]:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.0035, depth=0.22, vertices=6)
    sal = bpy.context.active_object
    sal.name = f"SalivaStrand_{sx}"
    sal.parent = head_pivot
    sal.location = (sx, -0.36, -0.16)
    sal.rotation_euler = (math.radians(35.0), 0.0, sx * 0.5)
    sal.data.materials.append(mat_suture)

# ------------------------------------------------------------------
# 6. UNCANNY HUMAN EYES (PSYCHOTIC PINPRICK vs CLOUDED CATARACT)
# ------------------------------------------------------------------
for side, is_cataract in [(-1, False), (1, True)]:
    # Hollow eye socket void
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.095, segments=12, ring_count=10)
    void = bpy.context.active_object
    void.name = f"EyeSocket_{side}"
    void.parent = head_pivot
    void.location = (side * 0.155, -0.28, 0.12)
    void.scale = (1.05, 0.60, 1.15)
    void.data.materials.append(mat_maw)

    # Bloodshot bulging sclera facing -Y
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.076, segments=14, ring_count=12)
    sclera = bpy.context.active_object
    sclera.name = f"Sclera_{side}"
    sclera.parent = head_pivot
    sclera.location = (side * 0.155, -0.32, 0.12)
    sclera.data.materials.append(mat_eye_r if is_cataract else mat_eye_l)

    # Pupil (Left = psychotic pinprick red; Right = milky cataract cloud)
    p_radius = 0.038 if is_cataract else 0.016
    bpy.ops.mesh.primitive_uv_sphere_add(radius=p_radius, segments=10, ring_count=8)
    pupil = bpy.context.active_object
    pupil.name = f"Pupil_{side}"
    pupil.parent = head_pivot
    pupil.location = (side * 0.155, -0.385, 0.12)
    pupil.scale = (1.0, 0.35, 1.0)
    pupil.data.materials.append(mat_pupil_r if is_cataract else mat_pupil_l)

# ------------------------------------------------------------------
# 7. WATER BREACH FOAM & SPLASH RINGS
# ------------------------------------------------------------------
mat_splash = bpy.data.materials.new("WaterSplashFoam")
mat_splash.use_nodes = True
sn = mat_splash.node_tree.nodes
sl = mat_splash.node_tree.links
sn.clear()
s_out = sn.new("ShaderNodeOutputMaterial")
s_bsdf = sn.new("ShaderNodeBsdfPrincipled")
s_bsdf.inputs["Base Color"].default_value = (0.75, 0.82, 0.85, 1.0)
s_bsdf.inputs["Roughness"].default_value = 0.10
s_bsdf.inputs["Transmission Weight"].default_value = 0.65
s_bsdf.inputs["Coat Weight"].default_value = 1.0
sl.new(s_bsdf.outputs["BSDF"], s_out.inputs["Surface"])

bpy.ops.mesh.primitive_torus_add(major_radius=0.92, minor_radius=0.075, major_segments=24, minor_segments=8)
splash_ring = bpy.context.active_object
splash_ring.name = "SplashRing"
splash_ring.location = (0.0, 0.35, 0.06)
splash_ring.scale = (1.0, 1.45, 0.5)
splash_ring.data.materials.append(mat_splash)

# ------------------------------------------------------------------
# 8. LIGHTING & AIMED HORROR CAMERAS
# ------------------------------------------------------------------
# Tactical Flashlight: harsh white spotlight hitting mouth & eyes
light_flash = bpy.data.lights.new("FlashlightBeam", 'SPOT')
light_flash.energy = 480.0
light_flash.spot_size = math.radians(52.0)
light_flash.spot_blend = 0.35
light_flash.color = (0.95, 0.98, 1.0)
head_center = (0.0, -0.58, 0.90)

obj_flash = bpy.data.objects.new("FlashlightBeamObj", light_flash)
scene.collection.objects.link(obj_flash)
obj_flash.location = (0.15, -1.95, 1.15)
f_dir = (Vector(head_center) - Vector(obj_flash.location)).normalized()
obj_flash.rotation_euler = f_dir.to_track_quat('-Z', 'Y').to_euler()

# Overhead Hospital Fluorescent Tube (sickly greenish cast)
light_tube = bpy.data.lights.new("HospitalTube", 'AREA')
light_tube.energy = 180.0
light_tube.size = 2.4
light_tube.size_y = 0.4
light_tube.color = (0.40, 0.82, 0.52)
obj_tube = bpy.data.objects.new("HospitalTubeObj", light_tube)
scene.collection.objects.link(obj_tube)
obj_tube.location = (0.0, 0.2, 2.3)
obj_tube.rotation_euler = (math.radians(180.0), 0.0, 0.0)

# Red Warning Light: rim light on jagged dorsal fin & spine
light_red = bpy.data.lights.new("RedBeacon", 'POINT')
light_red.energy = 240.0
light_red.color = (1.0, 0.04, 0.06)
obj_red = bpy.data.objects.new("RedBeaconObj", light_red)
scene.collection.objects.link(obj_red)
obj_red.location = (-1.2, 1.4, 1.5)

# CAMERA HELPER
def add_aimed_camera(name, loc, target, lens=24.0, fstop=3.5):
    cdata = bpy.data.cameras.new(name)
    cdata.lens = lens
    cdata.clip_start = 0.05
    cobj = bpy.data.objects.new(name + "Obj", cdata)
    scene.collection.objects.link(cobj)
    cobj.location = loc
    direction = (Vector(target) - Vector(loc)).normalized()
    cobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return cobj

# 1. Main Jumpscare POV Cam: point-blank looking up into gaping maw and staring eyes!
cam_jump = add_aimed_camera("JumpscarePOV", (0.05, -1.85, 0.95), head_center, lens=22.0)
scene.camera = cam_jump

# 2. Face Macro Cam: extreme close-up on bloodshot eyes, teeth, and graft sutures
cam_face = add_aimed_camera("FaceMacro", (0.02, -1.25, 0.95), head_center, lens=32.0)

# 3. Profile Breach Cam: showing 3.8m breach silhouette, dorsal fin, and splash
cam_prof = add_aimed_camera("ProfileBreach", (3.2, 0.45, 1.15), (0.0, 0.2, 0.85), lens=30.0)

print("Revised Shark Nightmare scene generated successfully!")
