import bpy
import bmesh
import math
import random
from mathutils import Vector, Euler

random.seed(108)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0 + 1e-8)))
    return t * t * (3.0 - 2.0 * t)

def make_wet_skin_material():
    mat = bpy.data.materials.new(name="Piranha_Nightmare_Skin")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.15
    bsdf.inputs["IOR"].default_value = 1.42
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.85
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.08

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Object"], sep.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 7.5
    noise.inputs["Detail"].default_value = 12.0
    noise.inputs["Roughness"].default_value = 0.70
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

    fine_noise = nt.nodes.new("ShaderNodeTexNoise")
    fine_noise.inputs["Scale"].default_value = 38.0
    fine_noise.inputs["Detail"].default_value = 8.0
    fine_noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["Object"], fine_noise.inputs["Vector"])

    math_mul = nt.nodes.new("ShaderNodeMath")
    math_mul.operation = "MULTIPLY_ADD"
    math_mul.inputs[1].default_value = -0.85
    math_mul.inputs[2].default_value = 0.50
    nt.links.new(sep.outputs["Z"], math_mul.inputs[0])

    noise_bias = nt.nodes.new("ShaderNodeMath")
    noise_bias.operation = "MULTIPLY_ADD"
    noise_bias.inputs[1].default_value = 0.50
    noise_bias.inputs[2].default_value = -0.22
    nt.links.new(noise.outputs["Fac"], noise_bias.inputs[0])

    math_add = nt.nodes.new("ShaderNodeMath")
    math_add.operation = "ADD"
    nt.links.new(math_mul.outputs["Value"], math_add.inputs[0])
    nt.links.new(noise_bias.outputs["Value"], math_add.inputs[1])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    e_start = cr.elements[0]
    e_end = cr.elements[1]
    e_start.position = 0.14
    e_start.color = (0.015, 0.012, 0.018, 1.0)
    e_end.position = 0.88
    e_end.color = (0.48, 0.032, 0.024, 1.0)
    e_mid1 = cr.elements.new(0.42)
    e_mid1.color = (0.11, 0.016, 0.022, 1.0)
    e_mid2 = cr.elements.new(0.68)
    e_mid2.color = (0.34, 0.018, 0.022, 1.0)

    nt.links.new(math_add.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(fine_noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat

def make_simple_pbr(name, color, roughness=0.3, metallic=0.0, coat=0.0, coat_rough=0.1, subsurf=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if subsurf > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurf
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

def make_human_sclera_material():
    mat = bpy.data.materials.new(name="Piranha_Human_Sclera")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.06
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.03
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.22

    tex = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 26.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.80
    noise.inputs["Distortion"].default_value = 2.8
    nt.links.new(tex.outputs["Object"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    e0 = cr.elements[0]
    e1 = cr.elements[1]
    e0.position = 0.50
    e0.color = (0.58, 0.53, 0.44, 1.0)
    e1.position = 0.74
    e1.color = (0.42, 0.015, 0.018, 1.0)
    e_mid = cr.elements.new(0.62)
    e_mid.color = (0.48, 0.20, 0.16, 1.0)

    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.05
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat

def make_tooth_material():
    mat = bpy.data.materials.new(name="Piranha_Razor_Tooth")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.15
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.88
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.14

    tex = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex.outputs["Generated"], sep.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tex.outputs["Object"], noise.inputs["Vector"])

    add_n = nt.nodes.new("ShaderNodeMath")
    add_n.operation = "MULTIPLY_ADD"
    add_n.inputs[1].default_value = 0.14
    nt.links.new(noise.outputs["Fac"], add_n.inputs[0])
    nt.links.new(sep.outputs["Z"], add_n.inputs[2])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    e0 = cr.elements[0]
    e1 = cr.elements[1]
    e0.position = 0.18
    e0.color = (0.16, 0.008, 0.010, 1.0)
    e1.position = 0.82
    e1.color = (0.86, 0.81, 0.70, 1.0)
    e_mid = cr.elements.new(0.44)
    e_mid.color = (0.52, 0.42, 0.28, 1.0)

    nt.links.new(add_n.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat

def add_subsurf_and_smooth(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    for poly in obj.data.polygons:
        poly.use_smooth = True

def create_clean_quad_sphere(bm, subdivisions=5):
    bmesh.ops.create_cube(bm, size=1.4)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=subdivisions * 4, use_grid_fill=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    for v in bm.verts:
        v.co.normalize()

def torso_half_width(y_norm, z_norm):
    t_tail = smoothstep(-1.05, -0.15, y_norm)
    w = 0.175 + 0.145 * math.sin(max(0.0, min(1.0, (y_norm + 1.0) * 0.5)) * math.pi)
    if y_norm > 0.32:
        w *= 1.0 + 0.18 * smoothstep(0.32, 0.72, y_norm) * (1.0 - 0.32 * smoothstep(0.72, 1.02, y_norm))
    w *= (0.24 + 0.76 * t_tail)
    if z_norm > 0.48:
        w *= 0.60
    elif z_norm < -0.48:
        w *= 0.42
    return w

def build_piranha_body():
    mesh = bpy.data.meshes.new("Piranha_Torso_Mesh")
    obj = bpy.data.objects.new("Piranha_Torso", mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    create_clean_quad_sphere(bm, subdivisions=5)

    for v in bm.verts:
        p = v.co.copy()
        y = p.y
        x = p.x
        z = p.z

        t_tail = smoothstep(-1.05, -0.15, y)
        width_profile = torso_half_width(y, z)

        dorsal_hump = 0.21 * math.exp(-((y - 0.14) ** 2) / 0.15)
        belly_drop = 0.18 * math.exp(-((y - 0.08) ** 2) / 0.18)
        height_profile = (0.12 + 0.34 * math.sin(max(0.0, min(1.0, (y + 1.0) * 0.5)) * math.pi)) * (0.34 + 0.66 * t_tail)

        new_x = x * width_profile
        new_y = y * 0.78

        if z > 0:
            new_z = z * (height_profile + dorsal_hump)
        else:
            new_z = z * (height_profile + belly_drop)

        # Heavy overhanging angry brow ridge above eye socket + fleshy cheekbone shelf
        if y > 0.32 and z > 0.05:
            brow = 0.052 * math.exp(-((new_y - 0.43) ** 2) / 0.009) * smoothstep(0.22, 0.75, abs(x))
            new_x += math.copysign(brow, x)
            new_z += 0.030 * math.exp(-((new_y - 0.43) ** 2) / 0.011)

        # Deep orbital socket craters around (y=0.45, z=0.11) with raised orbital rim around edges
        eye_dist = math.sqrt((new_y - 0.45) ** 2 + (new_z - 0.11) ** 2)
        if eye_dist < 0.095 and abs(x) > 0.32:
            pit = smoothstep(0.080, 0.018, eye_dist)
            rim = math.exp(-((eye_dist - 0.072) ** 2) / 0.0004)
            new_x -= math.copysign(0.055 * pit - 0.018 * rim, x)

        # True cavernous upper mouth hollow
        if new_y > 0.26 and new_z < 0.08:
            lip_rim = smoothstep(0.14, 0.03, abs(new_x))
            mouth_depth = smoothstep(0.26, 0.68, new_y) * smoothstep(0.07, -0.20, new_z)
            if new_z < 0.015:
                new_y -= 0.24 * mouth_depth * lip_rim
                new_z += 0.12 * mouth_depth * lip_rim

        # Deep irregular necrotic bite wound cavity on mid-flank
        flank_d = math.sqrt(((new_y + 0.02) / 0.22) ** 2 + ((new_z + 0.01) / 0.15) ** 2)
        if flank_d < 1.0 and abs(x) > 0.45:
            cavity = smoothstep(1.0, 0.35, flank_d)
            new_x -= math.copysign(0.062 * cavity, x)

        # Deep gill gash behind cheek
        gill_band = math.exp(-((new_y - 0.25) ** 2) / 0.0018) * smoothstep(0.15, 0.72, abs(x)) * smoothstep(0.24, -0.18, new_z)
        new_x -= math.copysign(0.055 * gill_band, x)

        v.co = Vector((new_x, new_y, new_z))

    bmesh.ops.smooth_vert(bm, verts=bm.verts[:], factor=0.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(mesh)
    bm.free()
    add_subsurf_and_smooth(obj, levels=2)
    return obj

def build_hollow_lower_jaw(skin_mat, flesh_mat):
    mesh = bpy.data.meshes.new("Piranha_LowerJaw_Mesh")
    jaw_obj = bpy.data.objects.new("Piranha_LowerJaw", mesh)
    bpy.context.collection.objects.link(jaw_obj)

    bm = bmesh.new()
    segs_u = 24
    segs_v = 12
    rings = []
    for iu in range(segs_u + 1):
        t = iu / segs_u
        ang = -1.42 + 2.84 * t
        cx = math.sin(ang) * 0.142
        cy = 0.12 + math.cos(ang) * 0.232
        chin_scale = 1.0 + 0.42 * math.exp(-(ang ** 2) / 0.35)
        rx = 0.040 * chin_scale
        rz = 0.050 * chin_scale
        tangent = Vector((math.cos(ang) * 0.142, -math.sin(ang) * 0.232, 0.0)).normalized()
        normal_out = Vector((tangent.y, -tangent.x, 0.0)).normalized()
        up = Vector((0.0, 0.0, 1.0))

        ring = []
        for iv in range(segs_v):
            phi = (2.0 * math.pi * iv) / segs_v
            pt = Vector((cx, cy, 0.0)) + normal_out * (math.cos(phi) * rx) + up * (math.sin(phi) * rz)
            if abs(ang) < 0.45 and math.sin(phi) < 0:
                pt.y += 0.025 * (1.0 - abs(ang) / 0.45)
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    for iu in range(segs_u):
        for iv in range(segs_v):
            iv_next = (iv + 1) % segs_v
            bm.faces.new((rings[iu][iv], rings[iu + 1][iv], rings[iu + 1][iv_next], rings[iu][iv_next]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    jaw_obj.location = (0.0, 0.32, -0.075)
    jaw_obj.rotation_euler = Euler((math.radians(-50.0), 0.0, 0.0), "XYZ")
    jaw_obj.data.materials.append(skin_mat)
    add_subsurf_and_smooth(jaw_obj, levels=2)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.092, location=(0.0, 0.18, -0.01))
    tongue = bpy.context.active_object
    tongue.name = "LowerJaw_Tongue"
    tongue.parent = jaw_obj
    tongue.scale = (0.70, 1.32, 0.32)
    tongue.data.materials.append(flesh_mat)

    return jaw_obj

def build_razor_teeth(lower_jaw_obj, tooth_mat):
    teeth_objs = []

    def create_piranha_shear_tooth(name, width, height, thickness, recurve=0.016):
        mesh = bpy.data.meshes.new(name + "_Mesh")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        v_tip = bm.verts.new((0.0, -recurve, height))
        v_bl = bm.verts.new((-width * 0.52, 0.0, -0.028))
        v_br = bm.verts.new((width * 0.52, 0.0, -0.028))
        v_mf = bm.verts.new((0.0, thickness * 0.52, -0.028))
        v_mb = bm.verts.new((0.0, -thickness * 0.52, -0.028))
        v_sl = bm.verts.new((-width * 0.24, -recurve * 0.38, height * 0.45))
        v_sr = bm.verts.new((width * 0.24, -recurve * 0.38, height * 0.45))
        for fv in [
            (v_bl, v_mf, v_sl), (v_sl, v_mf, v_tip),
            (v_mf, v_br, v_sr), (v_mf, v_sr, v_tip),
            (v_br, v_mb, v_sr), (v_sr, v_mb, v_tip),
            (v_mb, v_bl, v_sl), (v_mb, v_sl, v_tip),
            (v_bl, v_br, v_mf), (v_br, v_bl, v_mb),
        ]:
            try:
                bm.faces.new(fv)
            except ValueError:
                pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        obj.data.materials.append(tooth_mat)
        for p in obj.data.polygons:
            p.use_smooth = False
        return obj

    n_up = 13
    for i in range(n_up):
        ang = -1.25 + (2.50 * i) / (n_up - 1) + random.uniform(-0.02, 0.02)
        x = math.sin(ang) * 0.132
        y = 0.44 + math.cos(ang) * 0.21
        z = -0.004 + abs(ang) * 0.012
        is_big = (i % 2 == 0)
        w = (0.040 if is_big else 0.028) * (0.95 - 0.14 * abs(ang))
        h = (0.088 if is_big else 0.060) * random.uniform(0.92, 1.15)
        t = create_piranha_shear_tooth(f"UpperTooth_{i}", w, h, 0.016, recurve=0.020)
        t.location = (x, y, z)
        t.rotation_euler = Euler((math.radians(172.0 + random.uniform(-5, 5)), random.uniform(-0.08, 0.08), -ang), "XYZ")
        teeth_objs.append(t)

    n_low = 13
    for i in range(n_low):
        ang = -1.22 + (2.44 * i) / (n_low - 1) + random.uniform(-0.02, 0.02)
        lx = math.sin(ang) * 0.138
        ly = 0.12 + math.cos(ang) * 0.226
        lz = 0.038
        is_big = (i % 2 == 1)
        w = (0.044 if is_big else 0.030) * (0.95 - 0.14 * abs(ang))
        h = (0.102 if is_big else 0.072) * random.uniform(0.92, 1.16)
        t = create_piranha_shear_tooth(f"LowerTooth_{i}", w, h, 0.018, recurve=0.024)
        t.parent = lower_jaw_obj
        t.location = (lx, ly, lz)
        t.rotation_euler = Euler((math.radians(12.0 + random.uniform(-6, 6)), random.uniform(-0.08, 0.08), -ang), "XYZ")
        teeth_objs.append(t)

    for k in range(10):
        ang = -0.85 + (1.70 * k) / 9.0
        t = create_piranha_shear_tooth(f"ThroatFang_{k}", 0.016, 0.058, 0.010, recurve=0.014)
        t.location = (math.sin(ang) * 0.065, 0.36 + math.cos(ang) * 0.04, 0.02 - abs(ang) * 0.025)
        t.rotation_euler = Euler((math.radians(-115.0), 0.0, -ang * 0.4), "XYZ")
        teeth_objs.append(t)

    return teeth_objs

def build_human_eyes_in_sockets(torso_obj, sclera_mat, iris_mat, pupil_mat, socket_mat):
    objs = []
    bpy.context.view_layer.update()
    for sx in [-1.0, 1.0]:
        side_name = "L" if sx < 0 else "R"
        # Raycast inward from outside the skull to find exact orbital pit floor surface!
        ok, hit_loc, _, _ = torso_obj.ray_cast(Vector((sx * 0.8, 0.455, 0.112)), Vector((-sx, 0.0, 0.0)))
        pit_x = hit_loc.x if ok else (sx * 0.155)
        r_ball = 0.045
        # Seat eyeball half-sunken into socket floor so anterior hemisphere glares menacingly forward
        eye_center = Vector((pit_x - sx * 0.010, 0.455, 0.112))
        aim_dir = Vector((sx * 0.44, 0.89, 0.02)).normalized()

        # Dark bruised recessed socket shadow ring framing the eyeball flush with skull rim
        bpy.ops.mesh.primitive_torus_add(
            major_segments=24,
            minor_segments=10,
            major_radius=r_ball * 1.04,
            minor_radius=0.011,
            location=eye_center + aim_dir * 0.016
        )
        socket_ring = bpy.context.active_object
        socket_ring.name = f"Eye_SocketShadow_{side_name}"
        socket_ring.rotation_euler = aim_dir.to_track_quat('Z', 'Y').to_euler()
        socket_ring.scale = (1.06, 0.80, 0.65)
        socket_ring.data.materials.append(socket_mat)
        for p in socket_ring.data.polygons:
            p.use_smooth = True
        objs.append(socket_ring)

        # Bloodshot jaundiced human eyeball seated snugly inside socket
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=r_ball, location=eye_center)
        sclera = bpy.context.active_object
        sclera.name = f"Eye_Sclera_{side_name}"
        sclera.data.materials.append(sclera_mat)
        for p in sclera.data.polygons:
            p.use_smooth = True
        objs.append(sclera)

        # Dead pale ghostly icy-gray iris + tiny black pinprick pupil glaring forward!
        iris_pos = eye_center + aim_dir * (r_ball * 0.82)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.0145, location=iris_pos)
        iris = bpy.context.active_object
        iris.name = f"Eye_Iris_{side_name}"
        iris.data.materials.append(iris_mat)
        for p in iris.data.polygons:
            p.use_smooth = True
        objs.append(iris)

        pupil_pos = eye_center + aim_dir * (r_ball * 1.02)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.0068, location=pupil_pos)
        pupil = bpy.context.active_object
        pupil.name = f"Eye_Pupil_{side_name}"
        pupil.data.materials.append(pupil_mat)
        objs.append(pupil)
    return objs

def build_rayed_fin(name, spine_pts, ray_count, thickness, membrane_mat, ray_mat, location=(0, 0, 0), rotation=(0, 0, 0)):
    objs = []
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    lv = [bm.verts.new((-thickness * (0.42 if i in (0, len(spine_pts) - 1) else 0.14), p[0], p[1])) for i, p in enumerate(spine_pts)]
    rv = [bm.verts.new((thickness * (0.42 if i in (0, len(spine_pts) - 1) else 0.14), p[0], p[1])) for i, p in enumerate(spine_pts)]
    try:
        bm.faces.new(lv)
        bm.faces.new(list(reversed(rv)))
        n = len(spine_pts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((lv[i], lv[j], rv[j], rv[i]))
    except ValueError:
        pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj.location = location
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.data.materials.append(membrane_mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    objs.append(obj)

    p_base = Vector((0.0, spine_pts[0][0] * 0.4 + spine_pts[-1][0] * 0.4, spine_pts[0][1] * 0.5 + spine_pts[-1][1] * 0.5))
    for i in range(1, len(spine_pts) - 1):
        if i % max(1, (len(spine_pts) - 2) // ray_count) != 0 and len(spine_pts) > 5:
            continue
        p_tip = Vector((0.0, spine_pts[i][0], spine_pts[i][1]))
        vec = p_tip - p_base
        length = vec.length
        if length < 0.04:
            continue
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=thickness * 0.36, radius2=0.0012, depth=length * 1.04)
        ray = bpy.context.active_object
        ray.name = f"{name}_Ray_{i}"
        ray.parent = obj
        ray.location = (p_base + p_tip) * 0.5
        ray.rotation_euler = vec.normalized().to_track_quat('Z', 'X').to_euler()
        ray.data.materials.append(ray_mat)
        objs.append(ray)

    return objs

def build_horror_details(skin_mat, flesh_mat, bone_mat, stained_ray_mat, fin_mat):
    objs = []

    for sx in [-1.0, 1.0]:
        for t_idx in range(3):
            p0 = Vector((sx * (0.125 - t_idx * 0.010), 0.34 + t_idx * 0.042, 0.01))
            p1 = Vector((sx * (0.118 - t_idx * 0.010), 0.39 + t_idx * 0.036, -0.15 - t_idx * 0.025))
            mid = (p0 + p1) * 0.5 + Vector((-sx * 0.015, -0.028, 0.0))
            curve_data = bpy.data.curves.new(f"JawTendon_{sx}_{t_idx}", type="CURVE")
            curve_data.dimensions = "3D"
            curve_data.bevel_depth = 0.008 - t_idx * 0.0018
            curve_data.bevel_resolution = 4
            spline = curve_data.splines.new("BEZIER")
            spline.bezier_points.add(2)
            for idx_pt, co in enumerate([p0, mid, p1]):
                bp = spline.bezier_points[idx_pt]
                bp.co = co
                bp.handle_left_type = "AUTO"
                bp.handle_right_type = "AUTO"
            t_obj = bpy.data.objects.new(f"JawTendon_{sx}_{t_idx}", curve_data)
            bpy.context.collection.objects.link(t_obj)
            t_obj.data.materials.append(flesh_mat)
            objs.append(t_obj)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.145, location=(0.0, 0.25, -0.01))
    gullet = bpy.context.active_object
    gullet.name = "Mouth_Gullet"
    gullet.scale = (0.78, 1.45, 1.05)
    gullet.data.materials.append(make_simple_pbr("Gullet_BlackRed", (0.015, 0.001, 0.002), roughness=0.10, coat=0.9))
    objs.append(gullet)

    for s in range(9):
        t = s / 8.0
        y = 0.16 - t * 0.84
        z_base = 0.44 - 0.36 * t + 0.05 * math.sin(t * math.pi)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.014, radius2=0.0015, depth=0.105 - 0.04 * t, location=(0.0, y, z_base))
        spine = bpy.context.active_object
        spine.name = f"DorsalSpine_{s}"
        spine.rotation_euler = Euler((math.radians(-30.0 - t * 18.0), 0.0, 0.0), "XYZ")
        spine.data.materials.append(stained_ray_mat)
        objs.append(spine)

    for sx in [-1.0, 1.0]:
        w_wound = torso_half_width(-0.02 / 0.78, 0.0)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.14, location=(sx * (w_wound - 0.072), -0.02, -0.01))
        wound = bpy.context.active_object
        wound.name = f"FlankWound_{sx}"
        wound.scale = (0.36, 1.56, 1.02)
        wound.data.materials.append(flesh_mat)
        objs.append(wound)

        for r in range(6):
            y_w = 0.10 - r * 0.048 + random.uniform(-0.006, 0.006)
            y_norm = y_w / 0.78
            w_top = torso_half_width(y_norm, 0.25)
            w_mid = torso_half_width(y_norm, 0.0)
            w_bot = torso_half_width(y_norm, -0.30)
            curve_data = bpy.data.curves.new(f"ExposedRib_{sx}_{r}", type="CURVE")
            curve_data.dimensions = "3D"
            curve_data.bevel_depth = 0.0075
            curve_data.bevel_resolution = 4
            spline = curve_data.splines.new("BEZIER")
            spline.bezier_points.add(2)
            bot_z = -0.04 if r == 2 else -0.11
            pts = [
                Vector((sx * (w_top - 0.036), y_w + 0.028, 0.10)),
                Vector((sx * (w_mid - 0.028), y_w - 0.032, 0.00)),
                Vector((sx * (w_bot - 0.036), y_w - 0.075, bot_z)),
            ]
            for idx_pt, co in enumerate(pts):
                bp = spline.bezier_points[idx_pt]
                bp.co = co
                bp.handle_left_type = "AUTO"
                bp.handle_right_type = "AUTO"
                bp.radius = 0.35 if idx_pt in (0, 2) else 1.15
            rib_obj = bpy.data.objects.new(f"ExposedRib_{sx}_{r}", curve_data)
            bpy.context.collection.objects.link(rib_obj)
            rib_obj.data.materials.append(bone_mat)
            objs.append(rib_obj)

        w_gill = torso_half_width(0.25 / 0.78, 0.0)
        for g in range(4):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * (w_gill - 0.025 + g * 0.003), 0.245 - g * 0.012, 0.01))
            gf = bpy.context.active_object
            gf.name = f"GillFilament_{sx}_{g}"
            gf.scale = (0.014, 0.010, 0.15)
            gf.rotation_euler = Euler((0.18, sx * 0.14, 0.0), "XYZ")
            gf.data.materials.append(flesh_mat)
            objs.append(gf)

        objs.extend(build_rayed_fin(
            f"GillOperculum_{sx}",
            [(0.02, 0.15), (-0.10, 0.10), (-0.13, -0.04), (-0.07, -0.17), (0.02, -0.13)],
            2, 0.013, skin_mat, stained_ray_mat,
            location=(sx * (w_gill + 0.004), 0.26, 0.01),
            rotation=(0.0, 0.0, sx * -0.24),
        ))

    for k in range(11):
        t = k / 10.0
        y = 0.22 - t * 0.68
        z = -0.40 + 0.18 * (t ** 1.35)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.022, radius2=0.002, depth=0.072, location=(0.0, y, z))
        scute = bpy.context.active_object
        scute.name = f"VentralKeelSaw_{k}"
        scute.scale = (0.36, 1.15, 1.0)
        scute.rotation_euler = Euler((math.radians(150.0), 0.0, 0.0), "XYZ")
        scute.data.materials.append(stained_ray_mat)
        objs.append(scute)

    objs.extend(build_rayed_fin(
        "Dorsal_Fin",
        [(0.02, -0.02), (-0.10, 0.34), (-0.18, 0.21), (-0.27, 0.32), (-0.36, 0.17), (-0.47, 0.26), (-0.54, -0.02)],
        5, 0.012, fin_mat, stained_ray_mat, location=(0.0, 0.02, 0.39)
    ))
    objs.extend(build_rayed_fin(
        "Caudal_Tail_Fin",
        [
            (0.06, 0.05), (-0.36, 0.44), (-0.25, 0.27), (-0.34, 0.18),
            (-0.16, 0.02), (-0.31, -0.15), (-0.22, -0.26), (-0.35, -0.40),
            (0.06, -0.05)
        ],
        6, 0.012, fin_mat, stained_ray_mat, location=(0.0, -0.74, 0.02)
    ))
    objs.extend(build_rayed_fin(
        "Anal_Fin",
        [(0.02, 0.02), (-0.08, -0.24), (-0.19, -0.15), (-0.28, -0.21), (-0.42, -0.01)],
        4, 0.011, fin_mat, stained_ray_mat, location=(0.0, -0.24, -0.26)
    ))
    for sx in [-1.0, 1.0]:
        w_pec = torso_half_width(0.20 / 0.78, -0.2)
        objs.extend(build_rayed_fin(
            f"Pectoral_Fin_{sx}",
            [(0.0, 0.0), (-0.26, -0.07), (-0.17, -0.14), (-0.24, -0.22), (-0.04, -0.10)],
            4, 0.010, fin_mat, stained_ray_mat,
            location=(sx * (w_pec + 0.006), 0.20, -0.14),
            rotation=(0.0, sx * 0.35, sx * -0.48),
        ))
        objs.extend(build_rayed_fin(
            f"Pelvic_Fin_{sx}",
            [(0.0, 0.0), (-0.15, -0.10), (-0.08, -0.15), (-0.02, -0.05)],
            3, 0.009, fin_mat, stained_ray_mat,
            location=(sx * 0.085, -0.04, -0.34),
            rotation=(0.0, sx * 0.25, sx * -0.35),
        ))

    return objs

def setup_horror_environment_and_lights():
    bpy.ops.mesh.primitive_plane_add(size=16.0, location=(0.0, 0.0, -0.62))
    floor = bpy.context.active_object
    floor.name = "Bloody_Water_Floor"
    floor.data.materials.append(make_simple_pbr("Water_Floor", (0.015, 0.006, 0.009), roughness=0.10, metallic=0.10, coat=0.9, coat_rough=0.06))

    world = bpy.data.worlds.new("Nightmare_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.012, 0.016, 1.0)
    bg.inputs["Strength"].default_value = 0.65

    key_data = bpy.data.lights.new(name="Hospital_Key", type="SPOT")
    key_data.energy = 260.0
    key_data.spot_size = math.radians(68.0)
    key_data.spot_blend = 0.55
    key_data.shadow_soft_size = 0.16
    key_data.color = (0.78, 0.94, 0.96)
    key_obj = bpy.data.objects.new(name="Hospital_Key", object_data=key_data)
    bpy.context.collection.objects.link(key_obj)
    key_obj.location = (-1.65, 1.15, 1.75)
    key_obj.rotation_euler = (Vector((0, 0.05, 0)) - key_obj.location).to_track_quat('-Z', 'Y').to_euler()

    rim_data = bpy.data.lights.new(name="Crimson_Rim", type="SPOT")
    rim_data.energy = 320.0
    rim_data.spot_size = math.radians(72.0)
    rim_data.spot_blend = 0.50
    rim_data.shadow_soft_size = 0.20
    rim_data.color = (1.0, 0.12, 0.10)
    rim_obj = bpy.data.objects.new(name="Crimson_Rim", object_data=rim_data)
    bpy.context.collection.objects.link(rim_obj)
    rim_obj.location = (1.65, -1.35, 0.95)
    rim_obj.rotation_euler = (Vector((0, 0.0, 0)) - rim_obj.location).to_track_quat('-Z', 'Y').to_euler()

    fill_data = bpy.data.lights.new(name="Flashlight_Fill", type="SPOT")
    fill_data.energy = 125.0
    fill_data.spot_size = math.radians(56.0)
    fill_data.spot_blend = 0.45
    fill_data.shadow_soft_size = 0.10
    fill_data.color = (0.86, 0.92, 0.96)
    fill_obj = bpy.data.objects.new(name="Flashlight_Fill", object_data=fill_data)
    bpy.context.collection.objects.link(fill_obj)
    fill_obj.location = (0.18, 2.25, 0.10)
    fill_obj.rotation_euler = (Vector((0, 0.36, 0.02)) - fill_obj.location).to_track_quat('-Z', 'Y').to_euler()

def add_camera(name, loc, target, lens=40.0):
    cam_data = bpy.data.cameras.new(name=name)
    cam_data.lens = lens
    cam_obj = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = Vector(loc)
    cam_obj.rotation_euler = (Vector(target) - cam_obj.location).to_track_quat('-Z', 'Y').to_euler()
    return cam_obj

def main():
    clear_scene()
    skin_mat = make_wet_skin_material()
    flesh_mat = make_simple_pbr("Raw_Arterial_Flesh", (0.20, 0.008, 0.012), roughness=0.14, coat=0.95, coat_rough=0.10, subsurf=0.22)
    bone_mat = make_simple_pbr("Bloody_Bone", (0.36, 0.22, 0.16), roughness=0.38, coat=0.45, coat_rough=0.16, subsurf=0.12)
    stained_ray_mat = make_simple_pbr("BloodStained_FinRay", (0.20, 0.05, 0.04), roughness=0.32, coat=0.6, coat_rough=0.14)
    fin_mat = make_simple_pbr("Tattered_Fin_Membrane", (0.12, 0.014, 0.018), roughness=0.26, coat=0.72, coat_rough=0.14, subsurf=0.24)
    socket_mat = make_simple_pbr("Bruised_Socket", (0.04, 0.006, 0.010), roughness=0.28, coat=0.75, coat_rough=0.15)
    sclera_mat = make_human_sclera_material()
    iris_mat = make_simple_pbr("Ghostly_Corpse_Iris", (0.58, 0.62, 0.56), roughness=0.05, coat=1.0, emission=(0.32, 0.36, 0.34), emission_strength=0.16)
    pupil_mat = make_simple_pbr("Pinprick_Pupil", (0.002, 0.002, 0.004), roughness=0.02, coat=1.0)
    tooth_mat = make_tooth_material()

    torso = build_piranha_body()
    torso.data.materials.append(skin_mat)

    lower_jaw = build_hollow_lower_jaw(skin_mat, flesh_mat)
    build_razor_teeth(lower_jaw, tooth_mat)
    build_human_eyes_in_sockets(torso, sclera_mat, iris_mat, pupil_mat, socket_mat)
    build_horror_details(skin_mat, flesh_mat, bone_mat, stained_ray_mat, fin_mat)

    setup_horror_environment_and_lights()

    cam_side = add_camera("Cam_SideFullBody", (-2.65, 0.55, 0.22), (0.0, -0.10, 0.02), lens=36.0)
    add_camera("Cam_JumpscarePOV", (0.16, 1.48, 0.06), (0.0, 0.34, 0.02), lens=32.0)
    add_camera("Cam_JawMacro", (-0.72, 1.12, 0.16), (0.0, 0.38, 0.02), lens=46.0)

    scene = bpy.context.scene
    scene.camera = cam_side
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 640

    bpy.ops.wm.save_as_mainfile(filepath="/work/piranha_nightmare.blend")
    print("Nightmare full-body Piranha v5 built & saved to /work/piranha_nightmare.blend!")

main()
