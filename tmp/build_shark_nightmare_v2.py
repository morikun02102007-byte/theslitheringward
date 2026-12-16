import bpy
import bmesh
import math
import random
from mathutils import Vector, Euler

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def ensure_collection(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)

def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for p in obj.data.polygons:
        p.use_smooth = True

def make_shark_body_mat():
    mat = bpy.data.materials.new("CrimsonSharkSkin")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    texcoord = nt.nodes.new('ShaderNodeTexCoord')

    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 6.0
    noise.inputs['Detail'].default_value = 10.0
    noise.inputs['Roughness'].default_value = 0.72
    nt.links.new(texcoord.outputs['Object'], noise.inputs['Vector'])

    mix_col = nt.nodes.new('ShaderNodeMix')
    mix_col.data_type = 'RGBA'
    mix_col.inputs[6].default_value = (0.13, 0.003, 0.005, 1.0)
    mix_col.inputs[7].default_value = (0.028, 0.001, 0.002, 1.0)
    nt.links.new(noise.outputs['Fac'], mix_col.inputs['Factor'])

    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'DIAGONAL'
    wave.inputs['Scale'].default_value = 5.5
    wave.inputs['Distortion'].default_value = 14.0
    wave.inputs['Detail'].default_value = 8.0
    nt.links.new(texcoord.outputs['Object'], wave.inputs['Vector'])

    ramp_v = nt.nodes.new('ShaderNodeValToRGB')
    ramp_v.color_ramp.elements[0].position = 0.0
    ramp_v.color_ramp.elements[0].color = (0.62, 0.62, 0.62, 1.0)
    ramp_v.color_ramp.elements[1].position = 0.065
    ramp_v.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(wave.outputs['Fac'], ramp_v.inputs['Fac'])

    mix_vein = nt.nodes.new('ShaderNodeMix')
    mix_vein.data_type = 'RGBA'
    mix_vein.inputs[7].default_value = (0.010, 0.001, 0.001, 1.0)
    nt.links.new(ramp_v.outputs['Color'], mix_vein.inputs['Factor'])
    nt.links.new(mix_col.outputs[2], mix_vein.inputs[6])
    nt.links.new(mix_vein.outputs[2], bsdf.inputs['Base Color'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.24
    bump.inputs['Distance'].default_value = 0.015
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    bsdf.inputs['Roughness'].default_value = 0.17
    bsdf.inputs['Coat Weight'].default_value = 1.0
    bsdf.inputs['Coat Roughness'].default_value = 0.045
    if 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = 0.14
        bsdf.inputs['Subsurface Radius'].default_value = (0.8, 0.08, 0.08)
    return mat

def make_corpse_face_mat():
    mat = bpy.data.materials.new("DrownedCorpseFace")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    texcoord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(texcoord.outputs['Object'], sep.inputs['Vector'])

    noise_macro = nt.nodes.new('ShaderNodeTexNoise')
    noise_macro.inputs['Scale'].default_value = 4.6
    noise_macro.inputs['Detail'].default_value = 7.0
    noise_macro.inputs['Roughness'].default_value = 0.68
    nt.links.new(texcoord.outputs['Object'], noise_macro.inputs['Vector'])

    ramp_skin = nt.nodes.new('ShaderNodeValToRGB')
    ramp_skin.color_ramp.elements[0].position = 0.25
    ramp_skin.color_ramp.elements[0].color = (0.22, 0.19, 0.19, 1.0)
    e_mid = ramp_skin.color_ramp.elements.new(0.55)
    e_mid.color = (0.43, 0.40, 0.37, 1.0)
    ramp_skin.color_ramp.elements[1].position = 0.85
    ramp_skin.color_ramp.elements[1].color = (0.55, 0.51, 0.46, 1.0)
    nt.links.new(noise_macro.outputs['Fac'], ramp_skin.inputs['Fac'])

    # Bruised dark purple-black hollows around eye sockets (based on Z & X)
    # Plus dried blood smears around mouth & surgical neck collar
    map_y = nt.nodes.new('ShaderNodeMapRange')
    map_y.inputs['From Min'].default_value = -0.24
    map_y.inputs['From Max'].default_value = 0.02
    nt.links.new(sep.outputs['Y'], map_y.inputs['Value'])

    ramp_graft = nt.nodes.new('ShaderNodeValToRGB')
    ramp_graft.color_ramp.elements[0].position = 0.0
    ramp_graft.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    ramp_graft.color_ramp.elements[1].position = 0.55
    ramp_graft.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(map_y.outputs['Result'], ramp_graft.inputs['Fac'])

    mix_graft = nt.nodes.new('ShaderNodeMix')
    mix_graft.data_type = 'RGBA'
    mix_graft.inputs[7].default_value = (0.11, 0.008, 0.011, 1.0)
    nt.links.new(ramp_graft.outputs['Color'], mix_graft.inputs['Factor'])
    nt.links.new(ramp_skin.outputs['Color'], mix_graft.inputs[6])

    # Fine delicate capillaries
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.inputs['Scale'].default_value = 11.0
    wave.inputs['Distortion'].default_value = 16.0
    wave.inputs['Detail'].default_value = 8.0
    nt.links.new(texcoord.outputs['Object'], wave.inputs['Vector'])

    ramp_cap = nt.nodes.new('ShaderNodeValToRGB')
    ramp_cap.color_ramp.elements[0].position = 0.0
    ramp_cap.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    ramp_cap.color_ramp.elements[1].position = 0.028
    ramp_cap.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(wave.outputs['Fac'], ramp_cap.inputs['Fac'])

    mix_cap = nt.nodes.new('ShaderNodeMix')
    mix_cap.data_type = 'RGBA'
    mix_cap.inputs[7].default_value = (0.14, 0.025, 0.032, 1.0)
    nt.links.new(ramp_cap.outputs['Color'], mix_cap.inputs['Factor'])
    nt.links.new(mix_graft.outputs[2], mix_cap.inputs[6])
    nt.links.new(mix_cap.outputs[2], bsdf.inputs['Base Color'])

    noise_pore = nt.nodes.new('ShaderNodeTexNoise')
    noise_pore.inputs['Scale'].default_value = 60.0
    noise_pore.inputs['Detail'].default_value = 8.0
    nt.links.new(texcoord.outputs['Object'], noise_pore.inputs['Vector'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.18
    bump.inputs['Distance'].default_value = 0.008
    nt.links.new(noise_pore.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    bsdf.inputs['Roughness'].default_value = 0.44
    bsdf.inputs['Coat Weight'].default_value = 0.22
    bsdf.inputs['Coat Roughness'].default_value = 0.16
    if 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = 0.22
        bsdf.inputs['Subsurface Radius'].default_value = (0.4, 0.16, 0.14)
    return mat

def make_wet_meat_mat():
    mat = bpy.data.materials.new("RawWetMeat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    texcoord = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 20.0
    noise.inputs['Detail'].default_value = 8.0
    nt.links.new(texcoord.outputs['Object'], noise.inputs['Vector'])

    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    # Dark dried/clotted blood meat — NOT bright red lipstick!
    mix.inputs[6].default_value = (0.065, 0.003, 0.005, 1.0)
    mix.inputs[7].default_value = (0.022, 0.001, 0.002, 1.0)
    nt.links.new(noise.outputs['Fac'], mix.inputs['Factor'])
    nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.22
    bump.inputs['Distance'].default_value = 0.012
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    bsdf.inputs['Roughness'].default_value = 0.11
    bsdf.inputs['Coat Weight'].default_value = 1.0
    bsdf.inputs['Coat Roughness'].default_value = 0.03
    if 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = 0.15
    return mat

def make_nightmare_eye_mat(name, is_cataract=False):
    """
    Terrifying pinprick predator stare (radius = 0.040):
    - TINY constricted black pupil (r_norm < 0.065)
    - Pale ghostly ice-blue / blood-rimmed iris (0.065 .. 0.20) so the pinpoint black dot is chillingly stark!
    - Bloodshot jaundiced sclera with thin creeping vessels from corners
    """
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    texcoord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(texcoord.outputs['Object'], sep.inputs['Vector'])

    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], comb.inputs['X'])
    nt.links.new(sep.outputs['Z'], comb.inputs['Z'])
    vlen = nt.nodes.new('ShaderNodeVectorMath')
    vlen.operation = 'LENGTH'
    nt.links.new(comb.outputs['Vector'], vlen.inputs[0])

    div = nt.nodes.new('ShaderNodeMath')
    div.operation = 'DIVIDE'
    div.inputs[1].default_value = 0.040
    nt.links.new(vlen.outputs['Value'], div.inputs[0])

    # Sclera: pale corpse yellow-white -> deep crimson rim
    ramp_sclera = nt.nodes.new('ShaderNodeValToRGB')
    ramp_sclera.color_ramp.elements[0].position = 0.22
    ramp_sclera.color_ramp.elements[0].color = (0.72, 0.68, 0.58, 1.0) if not is_cataract else (0.50, 0.50, 0.46, 1.0)
    ramp_sclera.color_ramp.elements[1].position = 0.88
    ramp_sclera.color_ramp.elements[1].color = (0.22, 0.008, 0.010, 1.0)
    nt.links.new(div.outputs['Value'], ramp_sclera.inputs['Fac'])

    # Fine delicate capillaries using thin Noise-distorted radial bands
    noise_cap = nt.nodes.new('ShaderNodeTexNoise')
    noise_cap.inputs['Scale'].default_value = 65.0
    noise_cap.inputs['Detail'].default_value = 8.0
    noise_cap.inputs['Roughness'].default_value = 0.8
    nt.links.new(texcoord.outputs['Object'], noise_cap.inputs['Vector'])

    ramp_cap = nt.nodes.new('ShaderNodeValToRGB')
    ramp_cap.color_ramp.elements[0].position = 0.47
    ramp_cap.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    e_mid = ramp_cap.color_ramp.elements.new(0.50)
    e_mid.color = (0.65, 0.65, 0.65, 1.0)
    ramp_cap.color_ramp.elements[1].position = 0.53
    ramp_cap.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(noise_cap.outputs['Fac'], ramp_cap.inputs['Fac'])

    mix_blood = nt.nodes.new('ShaderNodeMix')
    mix_blood.data_type = 'RGBA'
    mix_blood.inputs[7].default_value = (0.34, 0.010, 0.012, 1.0)
    nt.links.new(ramp_cap.outputs['Color'], mix_blood.inputs['Factor'])
    nt.links.new(ramp_sclera.outputs['Color'], mix_blood.inputs[6])

    # Tiny pinpoint pupil + bright dead icy ring
    ramp_iris = nt.nodes.new('ShaderNodeValToRGB')
    ramp_iris.color_ramp.elements[0].position = 0.0
    ramp_iris.color_ramp.elements[0].color = (0.003, 0.001, 0.001, 1.0)  # tiny pinprick black pupil
    e_pu = ramp_iris.color_ramp.elements.new(0.068)
    e_pu.color = (0.003, 0.001, 0.001, 1.0)
    e_rim = ramp_iris.color_ramp.elements.new(0.088)
    e_rim.color = (0.62, 0.08, 0.06, 1.0) if not is_cataract else (0.45, 0.47, 0.44, 1.0)
    e_ir = ramp_iris.color_ramp.elements.new(0.185)
    e_ir.color = (0.56, 0.64, 0.66, 1.0) if not is_cataract else (0.52, 0.54, 0.50, 1.0)  # cold pale icy iris
    ramp_iris.color_ramp.elements[1].position = 0.22
    ramp_iris.color_ramp.elements[1].color = (0.025, 0.008, 0.008, 1.0)  # sharp dark limbal ring
    nt.links.new(div.outputs['Value'], ramp_iris.inputs['Fac'])

    gt_front = nt.nodes.new('ShaderNodeMath')
    gt_front.operation = 'GREATER_THAN'
    gt_front.inputs[1].default_value = 0.008
    nt.links.new(sep.outputs['Y'], gt_front.inputs[0])

    lt_rad = nt.nodes.new('ShaderNodeMath')
    lt_rad.operation = 'LESS_THAN'
    lt_rad.inputs[1].default_value = 0.225
    nt.links.new(div.outputs['Value'], lt_rad.inputs[0])

    iris_mask = nt.nodes.new('ShaderNodeMath')
    iris_mask.operation = 'MULTIPLY'
    nt.links.new(gt_front.outputs['Value'], iris_mask.inputs[0])
    nt.links.new(lt_rad.outputs['Value'], iris_mask.inputs[1])

    mix_final = nt.nodes.new('ShaderNodeMix')
    mix_final.data_type = 'RGBA'
    nt.links.new(iris_mask.outputs['Value'], mix_final.inputs['Factor'])
    nt.links.new(mix_blood.outputs[2], mix_final.inputs[6])
    nt.links.new(ramp_iris.outputs['Color'], mix_final.inputs[7])

    nt.links.new(mix_final.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.02 if not is_cataract else 0.28
    bsdf.inputs['Coat Weight'].default_value = 1.0
    bsdf.inputs['Coat Roughness'].default_value = 0.01
    return mat

def make_tooth_mat():
    mat = bpy.data.materials.new("StainedSharkTooth")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    texcoord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(texcoord.outputs['Generated'], sep.inputs['Vector'])

    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.10, 0.005, 0.008, 1.0)
    e1 = ramp.color_ramp.elements.new(0.22)
    e1.color = (0.56, 0.42, 0.30, 1.0)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (0.86, 0.82, 0.72, 1.0)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])

    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.15
    bsdf.inputs['Coat Weight'].default_value = 0.92
    bsdf.inputs['Coat Roughness'].default_value = 0.035
    if 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = 0.24
    return mat

def spine_x(y):
    """Aggressive S-curve predator lunge along spine."""
    return 0.16 * math.sin((y - 1.5) * 1.15)

def build_shark_torso(col, mat_shark, mat_gills):
    bm = bmesh.new()
    slices = [
        (-2.50, 0.04, 0.075, 0.18, 0.0),
        (-2.12, 0.085, 0.135, 0.17, 0.04),
        (-1.65, 0.165, 0.23,  0.16, 0.05),
        (-1.10, 0.285, 0.35,  0.18, 0.02),
        (-0.50, 0.42,  0.49,  0.20, 0.0),
        ( 0.08, 0.51,  0.57,  0.22, 0.0),
        ( 0.65, 0.52,  0.55,  0.24, 0.0),
        ( 1.08, 0.43,  0.46,  0.28, 0.0),
        ( 1.36, 0.33,  0.35,  0.34, 0.0),
        ( 1.52, 0.25,  0.27,  0.37, 0.0),
    ]
    n_radial = 32
    rings = []
    for s_idx, (y, rx, rz, zc, keel) in enumerate(slices):
        sx = spine_x(y)
        ring = []
        for i in range(n_radial):
            ang = (i / n_radial) * math.pi * 2.0
            ca = math.cos(ang)
            sa = math.sin(ang)
            ridge = 0.042 * max(0.0, sa) ** 5 if 2 <= s_idx <= 7 else 0.0
            lat_keel = keel * (abs(ca) ** 4)
            x = sx + ca * (rx + lat_keel)
            z = zc + sa * (rz + ridge)
            if sa < 0:
                z += (-sa) * 0.05 * rz
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)

    for r in range(len(rings) - 1):
        r0 = rings[r]
        r1 = rings[r + 1]
        for i in range(n_radial):
            ni = (i + 1) % n_radial
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    tail_c = bm.verts.new((spine_x(-2.55), -2.56, 0.18))
    for i in range(n_radial):
        ni = (i + 1) % n_radial
        bm.faces.new((rings[0][ni], rings[0][i], tail_c))

    neck_c = bm.verts.new((spine_x(1.55), 1.56, 0.37))
    for i in range(n_radial):
        ni = (i + 1) % n_radial
        bm.faces.new((rings[-1][i], rings[-1][ni], neck_c))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("SharkTorsoMesh")
    bm.to_mesh(mesh)
    bm.free()

    torso = bpy.data.objects.new("SharkTorso", mesh)
    torso.data.materials.append(mat_shark)
    set_smooth(torso)
    link_obj(torso, col)

    # 5 Prominent Deep Gaping Gill Cavities sitting right on the curved crimson flank
    for side in (-1, 1):
        for g in range(5):
            yg = 0.96 - g * 0.12
            sx = spine_x(yg)
            # Interpolated flank radius at yg
            rad_x = 0.45 + (0.96 - yg) * 0.12
            bm_g = bmesh.new()
            bmesh.ops.create_icosphere(bm_g, subdivisions=2, radius=1.0)
            for v in bm_g.verts:
                zt = v.co.z
                taper = max(0.15, 1.0 - zt * zt)
                v.co.x *= 0.040 * taper
                v.co.y *= 0.024 * taper
                v.co.z *= 0.21
                v.co.y -= (1.0 - taper) * 0.026
            mg = bpy.data.meshes.new(f"Gill_{side}_{g}")
            bm_g.to_mesh(mg)
            bm_g.free()
            go = bpy.data.objects.new(f"Gill_{side}_{g}", mg)
            go.location = (sx + side * rad_x, yg, 0.25)
            go.rotation_euler = (0.12, side * 0.06, side * -0.16)
            go.data.materials.append(mat_gills)
            set_smooth(go)
            link_obj(go, col)

    return torso

def build_fin_mesh(name, profile_pts, thickness_base, thickness_tip, col, mat):
    bm = bmesh.new()
    front_verts = []
    back_verts = []
    max_z = max(abs(p[1]) for p in profile_pts) or 1.0
    for y, z in profile_pts:
        t = min(1.0, abs(z) / max_z)
        half_w = (thickness_base * (1.0 - t) + thickness_tip * t) * 0.5
        front_verts.append(bm.verts.new((-half_w, y, z)))
        back_verts.append(bm.verts.new((half_w, y, z)))
    bm.faces.new(front_verts)
    bm.faces.new(list(reversed(back_verts)))
    n = len(profile_pts)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((front_verts[i], back_verts[i], back_verts[ni], front_verts[ni]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    # Use bevel modifier or light subsurf with crease feel -> clean sharp fin edges
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = 0.008
    mod.segments = 2
    obj.data.materials.append(mat)
    set_smooth(obj)
    link_obj(obj, col)
    return obj

def build_fins(col, mat_shark):
    dorsal = build_fin_mesh(
        "DorsalFin",
        [
            (0.36, -0.05),
            (0.10, 0.48),
            (-0.18, 0.90),
            (-0.26, 0.84),
            (-0.17, 0.60),
            (-0.28, 0.48),
            (-0.20, 0.30),
            (-0.32, 0.14),
            (-0.32, -0.05),
        ],
        0.10, 0.012, col, mat_shark
    )
    dorsal.location = (spine_x(0.08), 0.08, 0.77)

    for side in (-1, 1):
        pec = build_fin_mesh(
            f"PectoralFin_{side}",
            [
                (0.28, 0.0),
                (0.06, -0.34),
                (-0.28, -0.84),
                (-0.36, -0.78),
                (-0.20, -0.44),
                (-0.28, -0.32),
                (-0.15, -0.08),
            ],
            0.075, 0.010, col, mat_shark
        )
        pec.location = (spine_x(0.58) + side * 0.45, 0.58, 0.12)
        pec.rotation_euler = (0.06, side * -1.16, side * 0.22)

    caudal = build_fin_mesh(
        "CaudalFin",
        [
            (0.08, 0.06),
            (-0.14, 0.58),
            (-0.48, 0.94),
            (-0.42, 0.60),
            (-0.24, 0.16),
            (-0.32, 0.02),
            (-0.22, -0.14),
            (-0.40, -0.62),
            (-0.12, -0.35),
            (0.06, -0.06),
        ],
        0.09, 0.012, col, mat_shark
    )
    caudal.location = (spine_x(-2.48), -2.48, 0.18)
    caudal.rotation_euler = (0.0, 0.0, 0.22)

def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)

def build_grafted_skull_and_jaw(col, mat_face, mat_socket, mat_meat, mat_staple):
    head_empty = bpy.data.objects.new("HeadRigRoot", None)
    head_empty.location = (spine_x(1.52), 1.52, 0.39)
    link_obj(head_empty, col)

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=44, radius=0.32)
    for v in bm.verts:
        p = v.co
        p.x *= 0.85
        p.z *= 1.15
        p.y *= 1.05

        if p.y > -0.02:
            ny = smoothstep(-0.02, 0.26, p.y)

            # Emaciated temples
            temple_w = math.exp(-((p.z - 0.12) / 0.075) ** 2) * smoothstep(0.08, 0.20, abs(p.x))
            p.x *= (1.0 - 0.18 * temple_w * ny)
            p.y -= 0.040 * temple_w * ny

            # Prominent furious overhanging brow + deep vertical glabellar scowl furrow
            brow_band = math.exp(-((p.z - 0.165) / 0.042) ** 2) * smoothstep(0.24, 0.04, abs(p.x))
            furrow = -0.036 * math.exp(-(p.x / 0.036) ** 2)
            p.y += (0.074 + furrow) * brow_band * ny
            p.z -= 0.026 * brow_band * ny

            # Deep sunken orbital caves
            for sx in (-1, 1):
                dx = (p.x - sx * 0.098) / 0.056
                dz = (p.z - 0.086) / 0.045
                r2 = dx * dx + dz * dz
                if r2 < 2.2:
                    depth = math.exp(-r2 * 1.55)
                    p.y -= 0.115 * depth * ny

            # High gaunt zygomatic cheekbones
            for sx in (-1, 1):
                dx = (p.x - sx * 0.142) / 0.070
                dz = (p.z - 0.008) / 0.042
                r2 = dx * dx + dz * dz
                p.y += 0.044 * math.exp(-r2 * 1.6) * ny
                p.x += sx * 0.020 * math.exp(-r2 * 1.6) * ny

            # Hollowed corpse cheeks
            for sx in (-1, 1):
                dx = (p.x - sx * 0.148) / 0.075
                dz = (p.z + 0.075) / 0.070
                r2 = dx * dx + dz * dz
                p.x -= sx * 0.052 * math.exp(-r2 * 1.4) * ny
                p.y -= 0.028 * math.exp(-r2 * 1.4) * ny

            # Sharp skeletal human nasal bridge jutting forward, then collapsing into nostril cavity
            r_bridge = (p.x / 0.028) ** 2 + ((p.z - 0.058) / 0.044) ** 2
            p.y += 0.048 * math.exp(-r_bridge * 1.4) * ny
            # Slight concave nasal cavity below bridge
            r_narc = (p.x / 0.030) ** 2 + ((p.z - 0.012) / 0.022) ** 2
            p.y -= 0.035 * math.exp(-r_narc * 1.8) * ny

            # Receded upper mouth arch (NO bulky upper lip!)
            if p.z < -0.015:
                mouth_open = smoothstep(-0.015, -0.13, p.z) * smoothstep(0.21, 0.02, abs(p.x))
                p.y -= 0.17 * mouth_open * ny
                p.z += 0.055 * mouth_open * ny

        if p.y < -0.08:
            neck_blend = smoothstep(-0.08, -0.32, p.y)
            p.x *= (1.0 + 0.12 * neck_blend)
            p.y -= 0.06 * neck_blend

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    skull_mesh = bpy.data.meshes.new("HumanSkullMesh")
    bm.to_mesh(skull_mesh)
    bm.free()

    skull = bpy.data.objects.new("HumanSkull", skull_mesh)
    skull.parent = head_empty
    skull.data.materials.append(mat_face)
    mod_s = skull.modifiers.new("Subsurf", 'SUBSURF')
    mod_s.levels = 1
    mod_s.render_levels = 1
    set_smooth(skull)
    link_obj(skull, col)

    # Exposed dark twin skeletal nostrils clearly visible on front of nasal cavity!
    for sx in (-1, 1):
        bm_n = bmesh.new()
        bmesh.ops.create_icosphere(bm_n, subdivisions=2, radius=0.016)
        for v in bm_n.verts:
            v.co.x *= 0.52
            v.co.z *= 1.65
            v.co.y *= 1.3
        mn = bpy.data.meshes.new(f"Nostril_{sx}")
        bm_n.to_mesh(mn)
        bm_n.free()
        no = bpy.data.objects.new(f"Nostril_{sx}", mn)
        no.parent = head_empty
        no.location = (sx * 0.015, 0.326, 0.016)
        no.rotation_euler = (0.28, sx * 0.18, 0.0)
        no.data.materials.append(mat_socket)
        set_smooth(no)
        link_obj(no, col)

    # Sunken dark orbital backing tucked cleanly INSIDE socket + full bruised corpse eyelid rim
    for sx in (-1, 1):
        bm_s = bmesh.new()
        bmesh.ops.create_icosphere(bm_s, subdivisions=2, radius=0.054)
        for v in bm_s.verts:
            v.co.y *= 0.45
            v.co.x *= 1.05
            v.co.z *= 0.85
        ms = bpy.data.meshes.new(f"EyeSocket_{sx}")
        bm_s.to_mesh(ms)
        bm_s.free()
        so = bpy.data.objects.new(f"EyeSocket_{sx}", ms)
        so.parent = head_empty
        so.location = (sx * 0.098, 0.222, 0.086)
        so.data.materials.append(mat_socket)
        set_smooth(so)
        link_obj(so, col)

        # Full closed loop of bruised wrinkled eyelid skin framing each eyeball tightly!
        for lid_dir in (1, -1):
            bm_l = bmesh.new()
            n_u = 18
            n_v = 8
            grid = []
            for iu in range(n_u):
                tu = (iu / (n_u - 1)) * 2.0 - 1.0
                ang_x = tu * 1.28
                ex = math.sin(ang_x) * 0.050
                ey = math.cos(ang_x) * 0.038
                ez = lid_dir * (0.026 * math.cos(tu * 1.48))
                row = []
                for iv in range(n_v):
                    tv = (iv / n_v) * math.pi * 2.0
                    thick = 0.010 * (1.0 - 0.25 * abs(tu))
                    row.append(bm_l.verts.new((
                        ex,
                        ey + math.sin(tv) * thick * 1.2,
                        ez + lid_dir * math.cos(tv) * thick * 0.9,
                    )))
                grid.append(row)
            for iu in range(n_u - 1):
                for iv in range(n_v):
                    niv = (iv + 1) % n_v
                    bm_l.faces.new((grid[iu][iv], grid[iu+1][iv], grid[iu+1][niv], grid[iu][niv]))
            bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
            ml = bpy.data.meshes.new(f"Eyelid_{sx}_{lid_dir}")
            bm_l.to_mesh(ml)
            bm_l.free()
            lo = bpy.data.objects.new(f"Eyelid_{sx}_{lid_dir}", ml)
            lo.parent = head_empty
            lo.location = (sx * 0.098, 0.232, 0.086)
            lo.data.materials.append(mat_face)
            set_smooth(lo)
            link_obj(lo, col)

    # Abyssal dark screaming gullet
    bm_m = bmesh.new()
    bmesh.ops.create_cone(bm_m, segments=22, radius1=0.175, radius2=0.070, depth=0.48)
    for v in bm_m.verts:
        v.co.y, v.co.z = v.co.z, -v.co.y
    mm = bpy.data.meshes.new("GulletMesh")
    bm_m.to_mesh(mm)
    bm_m.free()
    maw = bpy.data.objects.new("GulletMaw", mm)
    maw.parent = head_empty
    maw.location = (0.0, 0.06, -0.09)
    maw.rotation_euler = (-0.28, 0.0, 0.0)
    maw.data.materials.append(mat_socket)
    set_smooth(maw)
    link_obj(maw, col)

    # Recessed dark coagulated upper gum line TUCKED UNDER the pale skull bone (no clown lips!)
    bm_ug = bmesh.new()
    n_arc = 24
    n_tube = 10
    g_rows = []
    for ia in range(n_arc):
        ta = (ia / (n_arc - 1)) * 2.0 - 1.0
        ang = ta * 1.35
        gx = math.sin(ang) * 0.142
        gy = 0.115 + math.cos(ang) * 0.155
        row = []
        for it in range(n_tube):
            tt = (it / n_tube) * math.pi * 2.0
            r_gum = 0.015 * (1.0 - 0.18 * abs(ta))
            row.append(bm_ug.verts.new((
                gx + math.sin(ang) * math.cos(tt) * r_gum,
                gy + math.cos(ang) * math.cos(tt) * r_gum,
                -0.046 + math.sin(tt) * r_gum * 1.15,
            )))
        g_rows.append(row)
    for ia in range(n_arc - 1):
        for it in range(n_tube):
            nit = (it + 1) % n_tube
            bm_ug.faces.new((g_rows[ia][it], g_rows[ia+1][it], g_rows[ia+1][nit], g_rows[ia][nit]))
    bmesh.ops.recalc_face_normals(bm_ug, faces=bm_ug.faces)
    mug = bpy.data.meshes.new("UpperGumsMesh")
    bm_ug.to_mesh(mug)
    bm_ug.free()
    ugums = bpy.data.objects.new("UpperGums", mug)
    ugums.parent = head_empty
    ugums.data.materials.append(mat_meat)
    set_smooth(ugums)
    link_obj(ugums, col)

    # --- Hinged Unhinged Lower Jaw (Screaming Wide Open 54 deg!) ---
    jaw_pivot = bpy.data.objects.new("JawPivot", None)
    jaw_pivot.parent = head_empty
    jaw_pivot.location = (0.0, 0.03, -0.075)
    jaw_pivot.rotation_euler = (-0.94, 0.0, 0.035)
    link_obj(jaw_pivot, col)

    bm_j = bmesh.new()
    n_arc = 26
    n_sec = 12
    j_rows = []
    for ia in range(n_arc):
        ta = (ia / (n_arc - 1)) * 2.0 - 1.0
        ang = ta * 1.48
        cx = math.sin(ang) * 0.165
        cy = 0.04 + math.cos(ang) * 0.232
        chin_pull = 0.036 * math.exp(-(ta / 0.25) ** 2)
        cy += chin_pull
        cz = -0.068 - 0.048 * math.exp(-(ta / 0.35) ** 2)
        row = []
        for isec in range(n_sec):
            ts = (isec / n_sec) * math.pi * 2.0
            rx = 0.042 * (1.0 - 0.22 * abs(ta))
            rz = 0.072 * (1.0 - 0.15 * abs(ta)) + chin_pull * 0.6
            row.append(bm_j.verts.new((
                cx + math.sin(ang) * math.cos(ts) * rx,
                cy + math.cos(ang) * math.cos(ts) * rx,
                cz + math.sin(ts) * rz,
            )))
        j_rows.append(row)
    for ia in range(n_arc - 1):
        for isec in range(n_sec):
            nis = (isec + 1) % n_sec
            bm_j.faces.new((j_rows[ia][isec], j_rows[ia+1][isec], j_rows[ia+1][nis], j_rows[ia][nis]))
    bmesh.ops.recalc_face_normals(bm_j, faces=bm_j.faces)
    mj = bpy.data.meshes.new("LowerJawMesh")
    bm_j.to_mesh(mj)
    bm_j.free()
    jaw = bpy.data.objects.new("LowerJaw", mj)
    jaw.parent = jaw_pivot
    jaw.data.materials.append(mat_face)
    set_smooth(jaw)
    link_obj(jaw, col)

    # Thin recessed Lower Gum line (NOT protruding red lips!)
    bm_lg = bmesh.new()
    lg_rows = []
    for ia in range(n_arc):
        ta = (ia / (n_arc - 1)) * 2.0 - 1.0
        ang = ta * 1.35
        gx = math.sin(ang) * 0.146
        gy = 0.07 + math.cos(ang) * 0.198
        row = []
        for it in range(n_tube):
            tt = (it / n_tube) * math.pi * 2.0
            r_gum = 0.017 * (1.0 - 0.18 * abs(ta))
            row.append(bm_lg.verts.new((
                gx + math.sin(ang) * math.cos(tt) * r_gum,
                gy + math.cos(ang) * math.cos(tt) * r_gum,
                -0.008 + math.sin(tt) * r_gum * 1.1,
            )))
        lg_rows.append(row)
    for ia in range(n_arc - 1):
        for it in range(n_tube):
            nit = (it + 1) % n_tube
            bm_lg.faces.new((lg_rows[ia][it], lg_rows[ia+1][it], lg_rows[ia+1][nit], lg_rows[ia][nit]))
    bmesh.ops.recalc_face_normals(bm_lg, faces=bm_lg.faces)
    mlg = bpy.data.meshes.new("LowerGumsMesh")
    bm_lg.to_mesh(mlg)
    bm_lg.free()
    lgums = bpy.data.objects.new("LowerGums", mlg)
    lgums.parent = jaw_pivot
    lgums.data.materials.append(mat_meat)
    set_smooth(lgums)
    link_obj(lgums, col)

    # Stretched Torn Cheek Tendons
    for sx in (-1, 1):
        for k in range(3):
            bm_t = bmesh.new()
            pts = [
                Vector((sx * (0.148 + k * 0.010), 0.15 - k * 0.025, -0.02)),
                Vector((sx * (0.132 + k * 0.008), 0.17 - k * 0.022, -0.14)),
                Vector((sx * (0.145 + k * 0.010), 0.11 - k * 0.024, -0.26)),
            ]
            t_rows = []
            for idx, pt in enumerate(pts):
                rad = 0.014 if idx != 1 else 0.007
                row = []
                for j in range(8):
                    ang = (j / 8) * math.pi * 2.0
                    row.append(bm_t.verts.new((pt.x + math.cos(ang)*rad, pt.y + math.sin(ang)*rad, pt.z)))
                t_rows.append(row)
            for ir in range(2):
                for j in range(8):
                    nj = (j + 1) % 8
                    bm_t.faces.new((t_rows[ir][j], t_rows[ir+1][j], t_rows[ir+1][nj], t_rows[ir][nj]))
            bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
            mt = bpy.data.meshes.new(f"CheekTendon_{sx}_{k}")
            bm_t.to_mesh(mt)
            bm_t.free()
            to = bpy.data.objects.new(f"CheekTendon_{sx}_{k}", mt)
            to.parent = head_empty
            to.data.materials.append(mat_meat)
            set_smooth(to)
            link_obj(to, col)

    # Lolling Dark Necrotic Tongue (tucked down into lower jaw so throat fangs stay visible)
    bm_ton = bmesh.new()
    bmesh.ops.create_icosphere(bm_ton, subdivisions=3, radius=0.042)
    for v in bm_ton.verts:
        v.co.y = (v.co.y + 0.04) * 1.8
        v.co.x *= 0.80
        v.co.z *= 0.34
        t_len = max(0.0, v.co.y / 0.16)
        v.co.z -= 0.045 * (t_len ** 1.8)
    m_ton = bpy.data.meshes.new("TongueMesh")
    bm_ton.to_mesh(m_ton)
    bm_ton.free()
    tongue = bpy.data.objects.new("Tongue", m_ton)
    tongue.parent = jaw_pivot
    tongue.location = (0.010, 0.03, 0.002)
    tongue.rotation_euler = (-0.18, 0.08, 0.0)
    tongue.data.materials.append(mat_socket)
    set_smooth(tongue)
    link_obj(tongue, col)

    # Surgical Graft Collar Staples & Peeled Skin Flaps
    rng = random.Random(404)
    n_flaps = 14
    for f in range(n_flaps):
        ang = (f / n_flaps) * math.pi * 2.0
        rx, rz = 0.245, 0.270
        bm_fl = bmesh.new()
        bmesh.ops.create_cube(bm_fl, size=1.0)
        bmesh.ops.subdivide_edges(bm_fl, edges=bm_fl.edges, cuts=2, use_grid_fill=True)
        for v in bm_fl.verts:
            v.co.x *= 0.085 + rng.uniform(-0.015, 0.025)
            v.co.y *= 0.14 + rng.uniform(-0.02, 0.03)
            v.co.z *= 0.012
            if v.co.y < -0.02:
                v.co.z += 0.022 * ((-v.co.y) / 0.10)
        mfl = bpy.data.meshes.new(f"GraftFlap_{f}")
        bm_fl.to_mesh(mfl)
        bm_fl.free()
        fo = bpy.data.objects.new(f"GraftFlap_{f}", mfl)
        fo.parent = head_empty
        fo.location = (math.sin(ang) * rx, -0.15 + rng.uniform(-0.02, 0.02), math.cos(ang) * rz)
        fo.rotation_euler = Euler((math.pi / 2, 0.0, -ang), 'XYZ')
        fo.data.materials.append(mat_face)
        set_smooth(fo)
        link_obj(fo, col)

        bm_st = bmesh.new()
        bmesh.ops.create_cube(bm_st, size=1.0)
        for v in bm_st.verts:
            v.co.x *= 0.011
            v.co.y *= 0.052
            v.co.z *= 0.011
        mst = bpy.data.meshes.new(f"Staple_{f}")
        bm_st.to_mesh(mst)
        bm_st.free()
        sto = bpy.data.objects.new(f"Staple_{f}", mst)
        sto.parent = head_empty
        sto.location = (math.sin(ang) * (rx + 0.015), -0.14, math.cos(ang) * (rz + 0.015))
        sto.rotation_euler = Euler((math.pi / 2 + rng.uniform(-0.18, 0.18), rng.uniform(-0.18, 0.18), -ang), 'XYZ')
        sto.data.materials.append(mat_staple)
        link_obj(sto, col)

    return head_empty, jaw_pivot

def build_eyes(head_empty, col, mat_eye_left, mat_eye_right):
    for sx, mat_e, off_yaw, off_pitch in [
        (-1, mat_eye_left,  0.02,  0.01),
        ( 1, mat_eye_right, -0.16, -0.09),
    ]:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=20, radius=0.040)
        mesh = bpy.data.meshes.new(f"Eyeball_{sx}")
        bm.to_mesh(mesh)
        bm.free()
        eye = bpy.data.objects.new(f"Eyeball_{sx}", mesh)
        eye.parent = head_empty
        eye.location = (sx * 0.098, 0.232, 0.086)
        eye.rotation_euler = (off_pitch, 0.0, off_yaw)
        eye.data.materials.append(mat_e)
        set_smooth(eye)
        link_obj(eye, col)

def create_curved_tooth_mesh(name, height, width, thickness, curve_back=0.020):
    bm = bmesh.new()
    n_seg = 5
    rings = []
    for iseg in range(n_seg):
        t = iseg / (n_seg - 1)
        w = width * (1.0 - t ** 0.82)
        th = thickness * (1.0 - t ** 0.88)
        y_off = -curve_back * (t ** 1.65)
        z = t * height
        if t > 0.98:
            rings.append([bm.verts.new((0.0, y_off, z))])
        else:
            v0 = bm.verts.new((0.0, y_off + th * 0.65, z))
            v1 = bm.verts.new((w * 0.5, y_off, z))
            v2 = bm.verts.new((0.0, y_off - th * 0.45, z))
            v3 = bm.verts.new((-w * 0.5, y_off, z))
            rings.append([v0, v1, v2, v3])
    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        if len(r1) == 1:
            tip = r1[0]
            for j in range(4):
                nj = (j + 1) % 4
                bm.faces.new((r0[j], r0[nj], tip))
        else:
            for j in range(4):
                nj = (j + 1) % 4
                bm.faces.new((r0[j], r0[nj], r1[nj], r1[j]))
    bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh

def build_jagged_teeth(head_empty, jaw_pivot, col, mat_tooth):
    rng = random.Random(913)
    blade_mesh = create_curved_tooth_mesh("GreatWhiteBladeTooth", 0.084, 0.036, 0.013, curve_back=0.018)
    fang_mesh  = create_curved_tooth_mesh("NeedleFangTooth", 0.090, 0.018, 0.015, curve_back=0.028)

    for row_idx, (rad_x, rad_y, z_base, tilt_x, count, is_fang) in enumerate([
        (0.148, 0.168, -0.042, math.pi + 0.10, 15, False),
        (0.128, 0.148, -0.025, math.pi + 0.34, 13, True),
        (0.108, 0.128, -0.010, math.pi + 0.55, 10, True),
    ]):
        for i in range(count):
            if row_idx == 0 and i in (3, 11):
                continue
            ta = (i / (count - 1)) * 2.0 - 1.0
            ang = ta * 1.25 + rng.uniform(-0.04, 0.04)
            x = math.sin(ang) * rad_x
            y = 0.125 + math.cos(ang) * rad_y
            sc = (1.12 - 0.30 * abs(ta)) * rng.uniform(0.84, 1.18)
            to = bpy.data.objects.new(f"UpTooth_{row_idx}_{i}", fang_mesh if is_fang else blade_mesh)
            to.parent = head_empty
            to.location = (x, y, z_base)
            to.scale = (sc, sc, sc * rng.uniform(0.92, 1.25))
            to.rotation_euler = Euler((tilt_x + rng.uniform(-0.10, 0.10), rng.uniform(-0.15, 0.15), -ang), 'XYZ')
            to.data.materials.append(mat_tooth)
            link_obj(to, col)

    for row_idx, (rad_x, rad_y, z_base, tilt_x, count, is_fang) in enumerate([
        (0.146, 0.198, -0.008, -0.12, 15, True),
        (0.124, 0.172, -0.015, -0.38, 12, True),
    ]):
        for i in range(count):
            if row_idx == 0 and i == 6:
                continue
            ta = (i / (count - 1)) * 2.0 - 1.0
            ang = ta * 1.25 + rng.uniform(-0.04, 0.04)
            x = math.sin(ang) * rad_x
            y = 0.07 + math.cos(ang) * rad_y
            sc = (1.08 - 0.26 * abs(ta)) * rng.uniform(0.85, 1.22)
            to = bpy.data.objects.new(f"LowTooth_{row_idx}_{i}", fang_mesh if is_fang else blade_mesh)
            to.parent = jaw_pivot
            to.location = (x, y, z_base)
            to.scale = (sc, sc, sc * rng.uniform(0.92, 1.24))
            to.rotation_euler = Euler((tilt_x + rng.uniform(-0.12, 0.12), rng.uniform(-0.16, 0.16), -ang), 'XYZ')
            to.data.materials.append(mat_tooth)
            link_obj(to, col)

    for i in range(10):
        ang = (i / 10.0) * math.pi * 2.0
        to = bpy.data.objects.new(f"ThroatFang_{i}", fang_mesh)
        to.parent = head_empty
        to.location = (math.cos(ang) * 0.078, 0.02 + rng.uniform(-0.04, 0.04), -0.09 + math.sin(ang) * 0.068)
        to.scale = (0.75, 0.75, 0.95)
        to.rotation_euler = Euler((math.pi * 0.45, 0.0, ang + math.pi / 2), 'XYZ')
        to.data.materials.append(mat_tooth)
        link_obj(to, col)

def build_environment(col):
    bm_f = bmesh.new()
    bmesh.ops.create_grid(bm_f, x_segments=64, y_segments=64, size=10.0)
    for v in bm_f.verts:
        r = math.sqrt((v.co.x - spine_x(1.1)) ** 2 + (v.co.y - 1.1) ** 2)
        v.co.z = -0.06 + 0.022 * math.sin(r * 16.0) * math.exp(-r * 0.55)
    bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
    mf = bpy.data.meshes.new("BloodWaterFloorMesh")
    bm_f.to_mesh(mf)
    bm_f.free()

    mat_water = bpy.data.materials.new("BloodWaterMat")
    mat_water.use_nodes = True
    bsdf = mat_water.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.032, 0.003, 0.005, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.24  # softly rippled dark water (no giant mirror rectangle!)
    bsdf.inputs["Coat Weight"].default_value = 0.65
    bsdf.inputs["Coat Roughness"].default_value = 0.16

    floor = bpy.data.objects.new("BloodWaterFloor", mf)
    floor.data.materials.append(mat_water)
    set_smooth(floor)
    link_obj(floor, col)

    mat_wall = bpy.data.materials.new("HospitalTileWall")
    mat_wall.use_nodes = True
    bw = mat_wall.node_tree.nodes["Principled BSDF"]
    bw.inputs["Base Color"].default_value = (0.045, 0.068, 0.060, 1.0)
    bw.inputs["Roughness"].default_value = 0.52

    for sx in (-1, 1):
        bm_w = bmesh.new()
        bmesh.ops.create_cube(bm_w, size=1.0)
        for v in bm_w.verts:
            v.co.x *= 0.25
            v.co.y *= 16.0
            v.co.z *= 4.5
        mw = bpy.data.meshes.new(f"Wall_{sx}")
        bm_w.to_mesh(mw)
        bm_w.free()
        wo = bpy.data.objects.new(f"Wall_{sx}", mw)
        wo.location = (sx * 3.6, 0.5, 1.6)
        wo.data.materials.append(mat_wall)
        link_obj(wo, col)

    world = bpy.data.worlds.new("NightmareWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.008, 0.010, 0.012, 1.0)
    bg.inputs["Strength"].default_value = 0.18

    ld1 = bpy.data.lights.new("HospitalFluorescent", type='AREA')
    ld1.shape = 'RECTANGLE'
    ld1.size = 0.28
    ld1.size_y = 2.2
    ld1.energy = 68.0
    ld1.color = (0.72, 0.90, 0.84)
    l1 = bpy.data.objects.new("HospitalFluorescent", ld1)
    l1.location = (0.12, 1.85, 2.35)
    l1.rotation_euler = (0.14, 0.0, 0.0)
    link_obj(l1, col)

    ld2 = bpy.data.lights.new("FlashlightKey", type='SPOT')
    ld2.energy = 52.0
    ld2.spot_size = math.radians(42)
    ld2.spot_blend = 0.50
    ld2.color = (0.98, 0.92, 0.82)
    l2 = bpy.data.objects.new("FlashlightKey", ld2)
    l2.location = (-0.52, 3.05, 0.32)
    direction = Vector((spine_x(1.52), 1.54, 0.36)) - l2.location
    l2.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    link_obj(l2, col)

    ld3 = bpy.data.lights.new("CrimsonRim", type='SPOT')
    ld3.energy = 110.0
    ld3.spot_size = math.radians(78)
    ld3.spot_blend = 0.60
    ld3.color = (1.0, 0.05, 0.07)
    l3 = bpy.data.objects.new("CrimsonRim", ld3)
    l3.location = (1.85, -0.25, 1.45)
    dir3 = Vector((0.0, 0.15, 0.35)) - l3.location
    l3.rotation_euler = dir3.to_track_quat('-Z', 'Y').to_euler()
    link_obj(l3, col)

def add_camera(name, loc, target, lens=35.0, col=None):
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    cam_data.clip_start = 0.03
    cam_obj = bpy.data.objects.new(name, cam_data)
    cam_obj.location = Vector(loc)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    link_obj(cam_obj, col)
    return cam_obj

def main():
    clear_scene()
    col_shark = ensure_collection("CrimsonShark")
    col_env = ensure_collection("Environment")

    mat_shark = make_shark_body_mat()
    mat_face = make_corpse_face_mat()
    mat_meat = make_wet_meat_mat()

    mat_socket = bpy.data.materials.new("AbyssalBlack")
    mat_socket.use_nodes = True
    bs = mat_socket.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = (0.004, 0.001, 0.001, 1.0)
    bs.inputs["Roughness"].default_value = 0.35

    mat_staple = bpy.data.materials.new("RustedStaple")
    mat_staple.use_nodes = True
    bst = mat_staple.node_tree.nodes["Principled BSDF"]
    bst.inputs["Base Color"].default_value = (0.14, 0.11, 0.10, 1.0)
    bst.inputs["Metallic"].default_value = 0.90
    bst.inputs["Roughness"].default_value = 0.38

    mat_eye_l = make_nightmare_eye_mat("NightmareEyeLeft", is_cataract=False)
    mat_eye_r = make_nightmare_eye_mat("NightmareEyeRight", is_cataract=True)
    mat_tooth = make_tooth_mat()

    build_shark_torso(col_shark, mat_shark, mat_socket)
    build_fins(col_shark, mat_shark)
    head_empty, jaw_pivot = build_grafted_skull_and_jaw(
        col_shark, mat_face, mat_socket, mat_meat, mat_staple
    )
    build_eyes(head_empty, col_shark, mat_eye_l, mat_eye_r)
    build_jagged_teeth(head_empty, jaw_pivot, col_shark, mat_tooth)
    build_environment(col_env)

    head_empty.rotation_euler = (-0.06, 0.16, -0.10)

    hx = spine_x(1.52)
    add_camera("Cam_JumpscarePOV", (hx - 0.34, 2.55, 0.48), (hx, 1.54, 0.36), lens=26.0, col=col_env)
    add_camera("Cam_FaceMacro",    (hx + 0.16, 2.34, 0.45), (hx, 1.56, 0.39), lens=44.0, col=col_env)
    add_camera("Cam_ProfileBreach",(2.75, 1.25, 0.92), (0.0, -0.25, 0.32), lens=28.0, col=col_env)

    scene = bpy.context.scene
    scene.camera = bpy.data.objects["Cam_JumpscarePOV"]
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    if hasattr(scene, "eevee"):
        scene.eevee.use_shadows = True

    print("SHARK_NIGHTMARE_V4_BUILT_OK")

main()
