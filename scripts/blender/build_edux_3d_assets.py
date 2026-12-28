"""Reproducible Blender 5.3 (`bpy`) 3D Educational Asset Studio Pipeline.

Generates 9 production-ready, PBR-shaded, keyframe-animated glTF 2.0 (`.glb`)
models for EduX's interactive Three.js 3D science, mathematics, and logic labs:
  1. solar-system.glb
  2. molecule-h2o.glb
  3. water-cycle-3d.glb
  4. plant-cell.glb
  5. human-heart.glb
  6. geometry-solids.glb
  7. simple-lever.glb
  8. earth-layers.glb
  9. function-machine-3d.glb

Run headless with Blender 5.x:
  blender --background --python scripts/blender/build_edux_3d_assets.py
"""
import math
import os
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Vector

OUT_DIR = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "models"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FPS = 30
LOOP_FRAMES = 120  # 4.0-second seamless animation loop


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = LOOP_FRAMES
    scene.frame_current = 1


def hex_to_rgba(hex_color: str, alpha: float = 1.0):
    h = hex_color.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    # sRGB to linear approximation for physically accurate glTF PBR
    def s2l(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (s2l(r), s2l(g), s2l(b), alpha)


def set_input(node, name: str, value) -> None:
    if name in node.inputs:
        node.inputs[name].default_value = value


def make_pbr_material(
    name: str,
    color_hex: str,
    *,
    roughness: float = 0.35,
    metallic: float = 0.1,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
    transmission: float = 0.0,
    alpha: float = 1.0,
    coat: float = 0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    set_input(bsdf, "Base Color", hex_to_rgba(color_hex, 1.0))
    set_input(bsdf, "Roughness", roughness)
    set_input(bsdf, "Metallic", metallic)
    if emission_hex and emission_strength > 0:
        set_input(bsdf, "Emission Color", hex_to_rgba(emission_hex, 1.0))
        set_input(bsdf, "Emission Strength", emission_strength)
    if transmission > 0:
        set_input(bsdf, "Transmission Weight", transmission)
    if coat > 0:
        set_input(bsdf, "Coat Weight", coat)
    if alpha < 0.999:
        set_input(bsdf, "Alpha", alpha)
        if hasattr(mat, "blend_method"):
            try:
                mat.blend_method = "BLEND"
            except Exception:
                pass
    return mat


def set_smooth(obj) -> None:
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def assign_mat(obj, mat) -> None:
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_bevel(obj, width: float = 0.05, segments: int = 3) -> None:
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(obj)


def join_objects(objs: list, final_name: str):
    """Join multiple mesh objects into a single cleanly named mesh preserving multi-materials."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = final_name
    res.data.name = f"{final_name}_mesh"
    return res


def add_uv_sphere(name: str, radius: float, loc=(0, 0, 0), scale=(1, 1, 1), segs=36, rings=24, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_cylinder(name: str, radius: float, depth: float, loc=(0, 0, 0), rot=(0, 0, 0), verts=32, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_box(name: str, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=3)
    else:
        set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_cone(name: str, r1: float, r2: float, depth: float, loc=(0, 0, 0), rot=(0, 0, 0), verts=36, mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_torus(name: str, major_r: float, minor_r: float, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=56,
        minor_segments=18,
        major_radius=major_r,
        minor_radius=minor_r,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def create_connector_cylinder(name: str, p1: Vector, p2: Vector, radius: float, mat):
    diff = p2 - p1
    length = diff.length
    mid = (p1 + p2) * 0.5
    quat = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=length, location=mid)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = quat
    set_smooth(obj)
    assign_mat(obj, mat)
    return obj


def create_gear(name: str, pitch_r: float, teeth: int, thickness: float, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    """Build a crisp interlocking involute-style 3D mechanical gear with hub & spokes."""
    parts = []
    body = add_cylinder(f"{name}_body", pitch_r * 0.88, thickness, loc=(0, 0, 0), verts=teeth * 2, mat=mat)
    parts.append(body)
    hub_mat = make_pbr_material(f"{name}_hub_mat", "#1E293B", roughness=0.25, metallic=0.85)
    hub = add_cylinder(f"{name}_hub", pitch_r * 0.30, thickness * 1.35, loc=(0, 0, 0), verts=24, mat=hub_mat)
    parts.append(hub)
    tooth_w = (2.0 * math.pi * pitch_r) / (teeth * 2.2)
    tooth_l = pitch_r * 0.24
    for i in range(teeth):
        ang = (i / teeth) * 2.0 * math.pi
        tx = math.cos(ang) * (pitch_r * 0.94)
        ty = math.sin(ang) * (pitch_r * 0.94)
        t_obj = add_box(
            f"{name}_t_{i}",
            size=(tooth_l, tooth_w, thickness * 0.92),
            loc=(tx, ty, 0),
            rot=(0, 0, ang),
            bevel=0.015,
            mat=mat,
        )
        parts.append(t_obj)
    gear = join_objects(parts, name)
    gear.location = loc
    gear.rotation_euler = rot
    return gear


def keyframe_spin(obj, axis_idx: int = 2, turns: float = 1.0, start_f: int = 1, end_f: int = LOOP_FRAMES):
    obj.rotation_mode = "XYZ"
    base = list(obj.rotation_euler)
    steps = 8
    for s in range(steps + 1):
        frac = s / steps
        f = int(round(start_f + frac * (end_f - start_f)))
        rot = list(base)
        rot[axis_idx] = base[axis_idx] + frac * turns * 2.0 * math.pi
        obj.rotation_euler = Euler(rot, "XYZ")
        obj.keyframe_insert(data_path="rotation_euler", frame=f)


def keyframe_orbit(obj, radius: float, start_angle: float, turns: float = 1.0, z_height: float = 0.0):
    steps = 24
    for s in range(steps + 1):
        frac = s / steps
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        ang = start_angle + frac * turns * 2.0 * math.pi
        obj.location = (math.cos(ang) * radius, math.sin(ang) * radius, z_height)
        obj.keyframe_insert(data_path="location", frame=f)


def export_glb(filename: str) -> Path:
    out_path = OUT_DIR / filename
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_materials="EXPORT",
        export_apply=False,
    )
    size_kb = out_path.stat().st_size / 1024.0
    print(f"[EduX Blender Studio] Exported {out_path.name} ({size_kb:.1f} KB)")
    return out_path


# =====================================================================
# 1. SOLAR SYSTEM (Glowing Sun, Textured Planets, Rings, Real Orbits)
# =====================================================================
def build_solar_system():
    reset_scene()
    sun_mat = make_pbr_material("SunMat", "#F59E0B", roughness=0.25, emission_hex="#FBBF24", emission_strength=3.2)
    corona_mat = make_pbr_material("SunCorona", "#FDE68A", roughness=0.4, emission_hex="#F59E0B", emission_strength=1.5, alpha=0.28)
    sun_core = add_uv_sphere("sun_core", 1.25, mat=sun_mat)
    sun_halo = add_torus("sun_corona", 1.48, 0.05, rot=(math.radians(22), 0, 0), mat=corona_mat)
    sun = join_objects([sun_core, sun_halo], "sun")
    keyframe_spin(sun, axis_idx=2, turns=1.0)

    ring_mat = make_pbr_material("OrbitRingMat", "#38BDF8", roughness=0.4, metallic=0.3, emission_hex="#38BDF8", emission_strength=0.35, alpha=0.35)

    planets = [
        ("mercury", 2.1, 0.24, "#94A3B8", 0.55, 0.0, 2.0),
        ("venus", 3.0, 0.38, "#FBBF24", 0.38, 1.1, 1.0),
        ("earth", 4.1, 0.44, "#0284C7", 0.25, 2.2, 1.0),
        ("mars", 5.2, 0.34, "#DC2626", 0.65, 3.6, 1.0),
        ("jupiter", 6.8, 0.82, "#D97706", 0.35, 5.0, 1.0),
    ]

    for pid, radius, size, hex_c, rough, ang0, turns in planets:
        add_torus(f"orbit_{pid}", radius, 0.014, mat=ring_mat)
        p_mat = make_pbr_material(f"{pid}_mat", hex_c, roughness=rough, metallic=0.05, coat=0.25 if pid == "earth" else 0.0)
        body = add_uv_sphere(f"{pid}_body", size, mat=p_mat)
        parts = [body]
        if pid == "earth":
            land_mat = make_pbr_material("EarthLand", "#15803D", roughness=0.55)
            # Stylized continental cap & moonlet
            cap = add_uv_sphere("earth_land", size * 0.72, loc=(size * 0.38, size * 0.2, size * 0.25), scale=(1.1, 0.85, 0.7), segs=20, rings=14, mat=land_mat)
            atmo_mat = make_pbr_material("EarthAtmo", "#38BDF8", roughness=0.1, emission_hex="#38BDF8", emission_strength=0.4, alpha=0.2)
            atmo = add_torus("earth_atmo", size * 1.25, 0.02, rot=(math.radians(23.5), 0, 0), mat=atmo_mat)
            parts.extend([cap, atmo])
        elif pid == "jupiter":
            band_mat = make_pbr_material("JupiterBand", "#FDE68A", roughness=0.4)
            band1 = add_torus("jup_b1", size * 0.99, 0.055, loc=(0, 0, size * 0.22), mat=band_mat)
            band2 = add_torus("jup_b2", size * 0.97, 0.05, loc=(0, 0, -size * 0.24), mat=band_mat)
            ring_j = add_torus("jup_ring", size * 1.45, 0.04, rot=(math.radians(18), 0, 0), mat=make_pbr_material("JupRing", "#FCD34D", roughness=0.45, alpha=0.65))
            parts.extend([band1, band2, ring_j])
        planet_obj = join_objects(parts, pid)
        keyframe_orbit(planet_obj, radius, ang0, turns=turns)
        keyframe_spin(planet_obj, axis_idx=2, turns=2.0)

    export_glb("solar-system.glb")


# =====================================================================
# 2. WATER MOLECULE H2O (104.5° Bent Geometry, Covalent Bonds, Dipoles)
# =====================================================================
def build_molecule_h2o():
    reset_scene()
    oxy_mat = make_pbr_material("OxygenMat", "#DC2626", roughness=0.18, metallic=0.15, coat=0.7, emission_hex="#EF4444", emission_strength=0.25)
    hyd_mat = make_pbr_material("HydrogenMat", "#0284C7", roughness=0.18, metallic=0.12, coat=0.7, emission_hex="#38BDF8", emission_strength=0.28)
    bond_mat = make_pbr_material("CovalentBond", "#CBD5E1", roughness=0.22, metallic=0.82)
    cloud_mat = make_pbr_material("ElectronCloud", "#F59E0B", roughness=0.1, emission_hex="#FBBF24", emission_strength=0.65, alpha=0.25)

    # Exact 104.5° bond angle (in Blender Z-up -> exported as Y-up)
    half_angle = math.radians(104.5 / 2.0)
    bond_len = 1.95
    o_pos = Vector((0.0, 0.0, 0.45))
    h1_pos = Vector((-math.sin(half_angle) * bond_len, 0.0, 0.45 - math.cos(half_angle) * bond_len))
    h2_pos = Vector((math.sin(half_angle) * bond_len, 0.0, 0.45 - math.cos(half_angle) * bond_len))

    oxy_core = add_uv_sphere("oxy_core", 1.05, loc=o_pos, mat=oxy_mat)
    lp1 = add_uv_sphere("lone_pair_1", 0.34, loc=(0.0, 0.65, 1.38), scale=(0.8, 1.15, 0.8), mat=cloud_mat)
    lp2 = add_uv_sphere("lone_pair_2", 0.34, loc=(0.0, -0.65, 1.38), scale=(0.8, 1.15, 0.8), mat=cloud_mat)
    oxy = join_objects([oxy_core, lp1, lp2], "oxygen_atom")

    h1_ball = add_uv_sphere("h1_ball", 0.64, loc=h1_pos, mat=hyd_mat)
    h1_ring = add_torus("h1_ring", 0.78, 0.028, loc=h1_pos, rot=(math.radians(60), 0, 0), mat=cloud_mat)
    b1 = create_connector_cylinder("bond_1", o_pos, h1_pos, 0.14, bond_mat)
    h1 = join_objects([h1_ball, h1_ring, b1], "hydrogen_1")

    h2_ball = add_uv_sphere("h2_ball", 0.64, loc=h2_pos, mat=hyd_mat)
    h2_ring = add_torus("h2_ring", 0.78, 0.028, loc=h2_pos, rot=(math.radians(-60), 0, 0), mat=cloud_mat)
    b2 = create_connector_cylinder("bond_2", o_pos, h2_pos, 0.14, bond_mat)
    h2 = join_objects([h2_ball, h2_ring, b2], "hydrogen_2")

    # Gentle symmetric molecular breathing vibration animation
    for obj, base_loc, dx, dz in [
        (oxy, o_pos, 0.0, 0.06),
        (h1, h1_pos, -0.07, -0.05),
        (h2, h2_pos, 0.07, -0.05),
    ]:
        # Note: after join, origin is at first object's origin; animate small offset
        orig = Vector(obj.location)
        for f, k in [(1, 0.0), (30, 1.0), (60, 0.0), (90, -0.6), (LOOP_FRAMES, 0.0)]:
            obj.location = orig + Vector((dx * k, 0.0, dz * k))
            obj.keyframe_insert(data_path="location", frame=f)

    export_glb("molecule-h2o.glb")


# =====================================================================
# 3. WATER CYCLE 3D (Terrain, Ocean, Sun, Volumetric Cloud, Rising Mist & Rain)
# =====================================================================
def build_water_cycle_3d():
    reset_scene()
    sun_mat = make_pbr_material("WCSun", "#F59E0B", roughness=0.25, emission_hex="#FBBF24", emission_strength=2.8)
    sea_mat = make_pbr_material("WCSea", "#0284C7", roughness=0.12, metallic=0.1, coat=0.85, transmission=0.25)
    seabed_mat = make_pbr_material("WCSeabed", "#D6C5A3", roughness=0.85)
    mtn_mat = make_pbr_material("WCMountain", "#15803D", roughness=0.72)
    peak_mat = make_pbr_material("WCPeak", "#475569", roughness=0.78)
    river_mat = make_pbr_material("WCRiver", "#38BDF8", roughness=0.15, emission_hex="#38BDF8", emission_strength=0.35)
    cloud_mat = make_pbr_material("WCCloud", "#F1F5F9", roughness=0.55, emission_hex="#E2E8F0", emission_strength=0.22)
    rain_mat = make_pbr_material("WCRain", "#38BDF8", roughness=0.1, emission_hex="#0EA5E9", emission_strength=0.7)
    vapour_mat = make_pbr_material("WCVapour", "#BAE6FD", roughness=0.2, emission_hex="#E0F2FE", emission_strength=0.6, alpha=0.65)

    # Sun (Blender Z-up -> Y-up in glTF)
    s_core = add_uv_sphere("sun_core", 0.72, loc=(-3.1, -1.2, 2.7), mat=sun_mat)
    s_ring = add_torus("sun_ring", 0.96, 0.04, loc=(-3.1, -1.2, 2.7), rot=(math.radians(70), 0, 0), mat=sun_mat)
    sun = join_objects([s_core, s_ring], "sun_3d")
    keyframe_spin(sun, axis_idx=2, turns=1.0)

    # Sea Basin + sandy shelf
    sea_top = add_box("sea_top", size=(3.6, 3.2, 0.45), loc=(-1.7, 0.0, -1.0), bevel=0.08, mat=sea_mat)
    sea_base = add_box("sea_base", size=(3.7, 3.3, 0.25), loc=(-1.7, 0.0, -1.3), bevel=0.05, mat=seabed_mat)
    sea = join_objects([sea_top, sea_base], "sea_basin")

    # Western Ghats Ridge (multi-peak sculpted mountains + river channel)
    m_base = add_box("m_base", size=(3.5, 3.3, 0.45), loc=(1.75, 0.0, -1.1), bevel=0.08, mat=mtn_mat)
    p1 = add_cone("m_p1", 1.45, 0.14, 2.45, loc=(2.15, 0.15, 0.25), verts=20, mat=mtn_mat)
    p2 = add_cone("m_p2", 1.15, 0.12, 1.95, loc=(1.35, -0.75, 0.0), verts=18, mat=mtn_mat)
    p3 = add_cone("m_p3", 0.95, 0.10, 1.65, loc=(2.45, 0.85, -0.1), verts=16, mat=peak_mat)
    river = create_connector_cylinder("wc_river", Vector((1.7, 0.1, 0.55)), Vector((-0.1, 0.0, -0.82)), 0.13, river_mat)
    join_objects([m_base, p1, p2, p3, river], "mountain")

    # Volumetric Cloud + Animated Rain & Vapour Droplets
    puffs = [
        add_uv_sphere("cl_1", 0.62, loc=(1.1, 0.0, 2.35), scale=(1.2, 0.9, 0.68), mat=cloud_mat),
        add_uv_sphere("cl_2", 0.52, loc=(0.55, 0.18, 2.25), scale=(1.1, 0.85, 0.65), mat=cloud_mat),
        add_uv_sphere("cl_3", 0.54, loc=(1.68, -0.15, 2.28), scale=(1.15, 0.85, 0.62), mat=cloud_mat),
        add_uv_sphere("cl_4", 0.44, loc=(1.05, 0.2, 2.65), scale=(1.0, 0.85, 0.68), mat=cloud_mat),
    ]
    cloud = join_objects(puffs, "cloud")
    c_orig = Vector(cloud.location)
    for f, dx, dz in [(1, 0.0, 0.0), (60, 0.35, 0.12), (LOOP_FRAMES, 0.0, 0.0)]:
        cloud.location = c_orig + Vector((dx, 0.0, dz))
        cloud.keyframe_insert(data_path="location", frame=f)

    # Animated rising evaporation vapour orbs
    for i, x0 in enumerate([-2.4, -1.6, -0.9]):
        orb = add_uv_sphere(f"vapour_{i+1}", 0.11, loc=(x0, (i - 1) * 0.45, -0.6), mat=vapour_mat)
        for f, z in [(1, -0.65), (60, 0.85), (110, 2.05), (LOOP_FRAMES, -0.65)]:
            orb.location = (x0 + (z + 0.65) * 0.35, (i - 1) * 0.45, z)
            orb.keyframe_insert(data_path="location", frame=f)

    # Animated falling rain droplets
    for i, (rx, ry) in enumerate([(1.0, 0.2), (1.35, -0.25), (1.65, 0.12), (0.8, -0.1)]):
        drop = add_cone(f"rain_{i+1}", 0.075, 0.01, 0.22, loc=(rx, ry, 2.0), mat=rain_mat)
        for f, z in [(1, 2.05 - i * 0.2), (60, 0.85), (112, -0.35), (LOOP_FRAMES, 2.05 - i * 0.2)]:
            drop.location = (rx, ry, z)
            drop.keyframe_insert(data_path="location", frame=f)

    export_glb("water-cycle-3d.glb")


# =====================================================================
# 4. PLANT CELL (Cutaway Botanical Cell Wall, Glass Vacuole, Nucleus, Chloroplasts)
# =====================================================================
def build_plant_cell():
    reset_scene()
    wall_mat = make_pbr_material("CellWallMat", "#166534", roughness=0.45, coat=0.25)
    cyto_mat = make_pbr_material("CytoplasmMat", "#86EFAC", roughness=0.32, alpha=0.88)
    vac_mat = make_pbr_material("VacuoleMat", "#38BDF8", roughness=0.12, transmission=0.55, coat=0.8, alpha=0.82)
    nuc_mat = make_pbr_material("NucleusMat", "#7C3AED", roughness=0.28, coat=0.45)
    nucleolus_mat = make_pbr_material("NucleolusMat", "#EC4899", roughness=0.22, emission_hex="#F472B6", emission_strength=0.6)
    chloro_mat = make_pbr_material("ChloroplastMat", "#22C55E", roughness=0.28, emission_hex="#4ADE80", emission_strength=0.35, coat=0.5)
    grana_mat = make_pbr_material("GranaMat", "#14532D", roughness=0.35)

    # Cutaway tray-style cell wall + inner cytoplasm bed
    floor = add_box("cw_floor", size=(4.4, 3.2, 0.28), loc=(0, 0, -0.35), bevel=0.12, mat=wall_mat)
    wall_back = add_box("cw_back", size=(4.4, 0.26, 0.95), loc=(0, 1.47, 0.1), bevel=0.08, mat=wall_mat)
    wall_left = add_box("cw_left", size=(0.26, 3.2, 0.95), loc=(-2.07, 0, 0.1), bevel=0.08, mat=wall_mat)
    wall_right = add_box("cw_right", size=(0.26, 3.2, 0.95), loc=(2.07, 0, 0.1), bevel=0.08, mat=wall_mat)
    wall_front_lip = add_box("cw_front", size=(4.4, 0.22, 0.36), loc=(0, -1.49, -0.18), bevel=0.06, mat=wall_mat)
    cyto = add_box("cw_cyto", size=(3.9, 2.7, 0.22), loc=(0, 0, -0.12), bevel=0.06, mat=cyto_mat)
    join_objects([floor, wall_back, wall_left, wall_right, wall_front_lip, cyto], "cell_wall")

    # Central Vacuole
    vac = add_box("vacuole", size=(1.95, 1.55, 0.62), loc=(-0.72, 0.05, 0.32), bevel=0.24, mat=vac_mat)
    for f, s in [(1, 1.0), (60, 1.045), (LOOP_FRAMES, 1.0)]:
        vac.scale = (s, s, s)
        vac.keyframe_insert(data_path="scale", frame=f)

    # Nucleus + glowing Nucleolus
    n_outer = add_uv_sphere("n_out", 0.64, loc=(1.15, 0.45, 0.48), mat=nuc_mat)
    n_core = add_uv_sphere("n_in", 0.24, loc=(1.15, 0.2, 0.85), mat=nucleolus_mat)
    nuc = join_objects([n_outer, n_core], "nucleus")
    keyframe_spin(nuc, axis_idx=2, turns=1.0)

    # Chloroplast Cluster with stacked Grana discs
    c_parts = []
    for idx, (cx, cy, cz, rz) in enumerate([
        (1.05, -0.78, 0.36, 0.35),
        (1.48, -0.25, 0.30, -0.5),
        (0.45, -0.92, 0.32, 0.85),
    ]):
        shell = add_uv_sphere(f"chl_s_{idx}", 0.42, loc=(cx, cy, cz), scale=(1.35, 0.72, 0.52), mat=chloro_mat)
        shell.rotation_euler = (0, 0, rz)
        c_parts.append(shell)
        for g in (-0.16, 0.0, 0.16):
            disc = add_cylinder(f"chl_g_{idx}_{g}", 0.12, 0.08, loc=(cx + g, cy, cz + 0.18), verts=16, mat=grana_mat)
            c_parts.append(disc)
    chloro = join_objects(c_parts, "chloroplast")
    for f, s in [(1, 1.0), (40, 1.06), (80, 0.98), (LOOP_FRAMES, 1.0)]:
        chloro.scale = (s, s, s)
        chloro.keyframe_insert(data_path="scale", frame=f)

    export_glb("plant-cell.glb")


# =====================================================================
# 5. HUMAN HEART (Anatomical 4-Chamber Sculpt + Rhythmic Lub-Dub Heartbeat!)
# =====================================================================
def build_human_heart():
    reset_scene()
    lv_mat = make_pbr_material("LeftHeartMat", "#DC2626", roughness=0.28, coat=0.55, emission_hex="#991B1B", emission_strength=0.18)
    rv_mat = make_pbr_material("RightHeartMat", "#0284C7", roughness=0.30, coat=0.50, emission_hex="#0369A1", emission_strength=0.18)
    aorta_mat = make_pbr_material("AortaMat", "#B91C1C", roughness=0.25, coat=0.6)

    # Left Ventricle + Left Atrium
    lv_body = add_uv_sphere("lv_body", 0.95, loc=(0.58, 0.0, -0.35), scale=(0.82, 0.78, 1.38), mat=lv_mat)
    lv_body.rotation_euler = (0, math.radians(-14), 0)
    la_cap = add_uv_sphere("la_cap", 0.62, loc=(0.72, 0.08, 0.72), scale=(0.95, 0.85, 0.85), mat=lv_mat)
    lv = join_objects([lv_body, la_cap], "left_ventricle")

    # Right Ventricle + Right Atrium + Vena Cava
    rv_body = add_uv_sphere("rv_body", 0.88, loc=(-0.55, 0.08, -0.28), scale=(0.80, 0.74, 1.28), mat=rv_mat)
    rv_body.rotation_euler = (0, math.radians(14), 0)
    ra_cap = add_uv_sphere("ra_cap", 0.58, loc=(-0.72, 0.0, 0.68), scale=(0.9, 0.85, 0.85), mat=rv_mat)
    vc = add_cylinder("vena_cava", 0.22, 0.95, loc=(-0.82, -0.05, 1.35), verts=24, mat=rv_mat)
    rv = join_objects([rv_body, ra_cap, vc], "right_ventricle")

    # Aortic Arch + 3 Superior Arterial Branches
    arch = add_torus("aorta_arch", 0.72, 0.23, loc=(0.12, 0.0, 1.05), rot=(math.radians(90), 0, 0), mat=aorta_mat)
    br1 = add_cylinder("a_br1", 0.11, 0.62, loc=(-0.15, 0.0, 1.88), rot=(0, math.radians(12), 0), verts=18, mat=aorta_mat)
    br2 = add_cylinder("a_br2", 0.10, 0.68, loc=(0.14, 0.0, 1.94), verts=18, mat=aorta_mat)
    br3 = add_cylinder("a_br3", 0.10, 0.62, loc=(0.42, 0.0, 1.86), rot=(0, math.radians(-14), 0), verts=18, mat=aorta_mat)
    aorta = join_objects([arch, br1, br2, br3], "aorta")

    # Authentic double-beat Lub-Dub cardiac cycle animation (2 beats per 4s loop)
    beat_keys = [
        (1, 1.00),
        (10, 1.09),   # Lub (atrial-ventricular surge)
        (18, 0.96),   # Systole contraction
        (26, 1.04),   # Dub (valve rebound)
        (36, 1.00),   # Diastole rest
        (61, 1.00),
        (70, 1.09),
        (78, 0.96),
        (86, 1.04),
        (96, 1.00),
        (LOOP_FRAMES, 1.00),
    ]
    for obj in (lv, rv, aorta):
        for f, s in beat_keys:
            obj.scale = (s, s, s)
            obj.keyframe_insert(data_path="scale", frame=f)

    export_glb("human-heart.glb")


# =====================================================================
# 6. GEOMETRY SOLIDS (Beveled Precision Cube, Cylinder, Cone w/ Brass Accents)
# =====================================================================
def build_geometry_solids():
    reset_scene()
    teal_mat = make_pbr_material("GeoCubeMat", "#0F766E", roughness=0.22, metallic=0.18, coat=0.65)
    blue_mat = make_pbr_material("GeoCylMat", "#0284C7", roughness=0.22, metallic=0.18, coat=0.65)
    amber_mat = make_pbr_material("GeoConeMat", "#D97706", roughness=0.22, metallic=0.22, coat=0.65)
    brass_mat = make_pbr_material("GeoBrass", "#F59E0B", roughness=0.20, metallic=0.90)

    # Cube with brass corner vertex markers
    c_body = add_box("c_body", size=(1.55, 1.55, 1.55), loc=(0, 0, 0), bevel=0.07, mat=teal_mat)
    c_parts = [c_body]
    for sx in (-0.77, 0.77):
        for sy in (-0.77, 0.77):
            for sz in (-0.77, 0.77):
                c_parts.append(add_uv_sphere(f"cv_{sx}_{sy}_{sz}", 0.085, loc=(sx, sy, sz), segs=14, rings=10, mat=brass_mat))
    cube = join_objects(c_parts, "cube")
    cube.location = (-2.45, 0.0, 0.0)
    keyframe_spin(cube, axis_idx=2, turns=1.0)

    # Cylinder with top & bottom brass rim rings
    cy_body = add_cylinder("cy_body", 0.82, 1.75, loc=(0, 0, 0), verts=40, mat=blue_mat)
    cy_top = add_torus("cy_top", 0.82, 0.045, loc=(0, 0, 0.87), mat=brass_mat)
    cy_bot = add_torus("cy_bot", 0.82, 0.045, loc=(0, 0, -0.87), mat=brass_mat)
    cyl = join_objects([cy_body, cy_top, cy_bot], "cylinder")
    cyl.location = (0.0, 0.0, 0.0)
    keyframe_spin(cyl, axis_idx=2, turns=-1.0)

    # Cone with apex sphere & base ring
    co_body = add_cone("co_body", 0.96, 0.02, 1.85, loc=(0, 0, 0), verts=40, mat=amber_mat)
    co_ring = add_torus("co_ring", 0.96, 0.045, loc=(0, 0, -0.92), mat=brass_mat)
    co_apex = add_uv_sphere("co_apex", 0.11, loc=(0, 0, 0.94), segs=16, rings=12, mat=brass_mat)
    cone = join_objects([co_body, co_ring, co_apex], "cone")
    cone.location = (2.45, 0.0, 0.0)
    keyframe_spin(cone, axis_idx=2, turns=1.0)

    export_glb("geometry-solids.glb")


# =====================================================================
# 7. SIMPLE LEVER (Machined Fulcrum, Graduated Beam, Animated Physics Seesaw)
# =====================================================================
def build_simple_lever():
    reset_scene()
    slate_mat = make_pbr_material("FulcrumMat", "#475569", roughness=0.35, metallic=0.65)
    teal_mat = make_pbr_material("BeamMat", "#0F766E", roughness=0.28, metallic=0.25, coat=0.45)
    brass_mat = make_pbr_material("LeverBrass", "#D97706", roughness=0.22, metallic=0.88)
    load_mat = make_pbr_material("LoadMat", "#DC2626", roughness=0.32, metallic=0.35)

    # Fulcrum prism + lab baseplate
    base = add_box("fulc_base", size=(3.8, 1.4, 0.16), loc=(0, 0, -1.22), bevel=0.04, mat=slate_mat)
    prism = add_cone("fulc_prism", 0.65, 0.08, 1.05, loc=(0, 0, -0.62), verts=4, mat=slate_mat)
    prism.rotation_euler = (0, 0, math.radians(45))
    pin = add_cylinder("fulc_pin", 0.12, 0.95, loc=(0, 0, -0.1), rot=(math.radians(90), 0, 0), verts=24, mat=brass_mat)
    join_objects([base, prism, pin], "fulcrum")

    # Graduated Beam
    b_bar = add_box("beam_bar", size=(5.2, 0.72, 0.22), loc=(0, 0, 0), bevel=0.04, mat=teal_mat)
    b_parts = [b_bar]
    for x_mark in (-2.0, -1.0, 0.0, 1.0, 2.0):
        b_parts.append(add_box(f"tick_{x_mark}", size=(0.06, 0.74, 0.05), loc=(x_mark, 0, 0.11), mat=brass_mat))
    beam = join_objects(b_parts, "beam")
    beam.location = (0, 0, 0.02)

    # Load Block (parented to beam so it tilts naturally!)
    l_cube = add_box("load_cube", size=(0.88, 0.88, 0.88), loc=(0, 0, 0), bevel=0.06, mat=load_mat)
    l_ring = add_torus("load_ring", 0.22, 0.05, loc=(0, 0, 0.52), rot=(math.radians(90), 0, 0), mat=brass_mat)
    load = join_objects([l_cube, l_ring], "load")
    load.parent = beam
    load.location = (-1.65, 0, 0.55)

    # Effort Cylinder (parented to beam on long arm!)
    e_cyl = add_cylinder("eff_cyl", 0.42, 0.78, loc=(0, 0, 0), verts=32, mat=brass_mat)
    e_cap = add_torus("eff_cap", 0.42, 0.045, loc=(0, 0, 0.38), mat=slate_mat)
    effort = join_objects([e_cyl, e_cap], "effort")
    effort.parent = beam
    effort.location = (2.05, 0, 0.50)

    # Smooth physical teeter-totter animation around Y axis (which tilts X-arm in Z)
    for f, deg in [(1, -9.0), (30, 0.0), (60, 10.0), (90, 0.0), (LOOP_FRAMES, -9.0)]:
        beam.rotation_euler = (0.0, math.radians(deg), 0.0)
        beam.keyframe_insert(data_path="rotation_euler", frame=f)

    export_glb("simple-lever.glb")


# =====================================================================
# 8. EARTH LAYERS (Precision Cutaway Globe: Crust, Mantle, Glowing Core)
# =====================================================================
def _make_cutaway_sphere(name: str, radius: float, mat):
    """Build a 3/4 sphere with the front-right-top octant removed to reveal inner planetary layers."""
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=44, v_segments=28, radius=radius)
    # Remove faces in the front-right-upper cutaway octant (x > 0.02, y < -0.02, z > 0.02)
    to_del = [
        f for f in bm.faces
        if f.calc_center_median().x > 0.02 and f.calc_center_median().y < -0.02 and f.calc_center_median().z > 0.02
    ]
    bmesh.ops.delete(bm, geom=to_del, context="FACES")
    bm.to_mesh(mesh)
    bm.free()

    sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = max(0.06, radius * 0.14)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sol.name)
    set_smooth(obj)
    assign_mat(obj, mat)
    return obj


def build_earth_layers():
    reset_scene()
    crust_mat = make_pbr_material("EarthCrustMat", "#0284C7", roughness=0.25, coat=0.55)
    mantle_mat = make_pbr_material("EarthMantleMat", "#EA580C", roughness=0.45, emission_hex="#F97316", emission_strength=0.65)
    core_mat = make_pbr_material("EarthCoreMat", "#FACC15", roughness=0.20, metallic=0.85, emission_hex="#FDE047", emission_strength=1.9)

    crust = _make_cutaway_sphere("crust", 2.15, crust_mat)
    mantle = _make_cutaway_sphere("mantle", 1.72, mantle_mat)
    core = add_uv_sphere("core", 0.92, mat=core_mat)

    for obj in (crust, mantle):
        keyframe_spin(obj, axis_idx=2, turns=1.0)
    for f, s in [(1, 1.0), (60, 1.08), (LOOP_FRAMES, 1.0)]:
        core.scale = (s, s, s)
        core.keyframe_insert(data_path="scale", frame=f)

    export_glb("earth-layers.glb")


# =====================================================================
# 9. FUNCTION MACHINE 3D (Flagship Logic & Functions Animated Studio Model!)
# =====================================================================
def build_function_machine_3d():
    reset_scene()
    glass_mat = make_pbr_material("FuncGlass", "#0F766E", roughness=0.12, metallic=0.12, transmission=0.62, coat=0.85, alpha=0.72)
    brass_mat = make_pbr_material("FuncBrass", "#F59E0B", roughness=0.22, metallic=0.90)
    teal_gear_mat = make_pbr_material("FuncTealGear", "#14B8A6", roughness=0.25, metallic=0.75)
    slate_mat = make_pbr_material("FuncFrame", "#1E293B", roughness=0.30, metallic=0.78)
    input_mat = make_pbr_material("FuncInput", "#38BDF8", roughness=0.15, emission_hex="#38BDF8", emission_strength=1.6)
    output_mat = make_pbr_material("FuncOutput", "#FACC15", roughness=0.15, emission_hex="#FACC15", emission_strength=1.9)
    logic_glow_mat = make_pbr_material("FuncLogicGlow", "#22C55E", roughness=0.15, emission_hex="#4ADE80", emission_strength=2.2)

    # 1. Input Hopper (left side: accepts x)
    hopper_cone = add_cone("in_funnel", 0.34, 0.78, 0.95, loc=(-2.35, 0, 0.95), verts=32, mat=brass_mat)
    hopper_pipe = add_cylinder("in_pipe", 0.30, 1.25, loc=(-1.85, 0, 0.32), rot=(0, math.radians(65), 0), verts=28, mat=slate_mat)
    hopper_rim = add_torus("in_rim", 0.78, 0.055, loc=(-2.35, 0, 1.42), mat=input_mat)
    join_objects([hopper_cone, hopper_pipe, hopper_rim], "input_hopper")

    # 2. Central Transform Core Chassis (f(x) = 2x + 3)
    base_plate = add_box("core_base", size=(2.6, 1.9, 0.24), loc=(0, 0, -1.15), bevel=0.06, mat=slate_mat)
    top_cap = add_box("core_top", size=(2.45, 1.75, 0.20), loc=(0, 0, 1.05), bevel=0.06, mat=slate_mat)
    glass_box = add_box("core_glass", size=(2.25, 1.55, 1.95), loc=(0, 0, -0.05), bevel=0.12, mat=glass_mat)
    ring_1 = add_torus("core_ring_1", 0.65, 0.045, loc=(0, 0.78, 0.0), rot=(math.radians(90), 0, 0), mat=logic_glow_mat)
    ring_2 = add_torus("core_ring_2", 0.65, 0.045, loc=(0, -0.78, 0.0), rot=(math.radians(90), 0, 0), mat=logic_glow_mat)
    join_objects([base_plate, top_cap, glass_box, ring_1, ring_2], "transform_core")

    # 3. Interlocking Meshed Logic Gears (continuously spinning!)
    g1 = create_gear("gear_primary", 0.54, 12, 0.22, loc=(-0.38, 0.0, 0.22), rot=(math.radians(90), 0, 0), mat=brass_mat)
    g2 = create_gear("gear_secondary", 0.42, 10, 0.22, loc=(0.45, 0.0, -0.22), rot=(math.radians(90), 0, 0.3), mat=teal_gear_mat)
    g3 = create_gear("gear_tertiary", 0.30, 8, 0.22, loc=(0.35, 0.0, 0.56), rot=(math.radians(90), 0, 0.15), mat=brass_mat)
    # Keep each gear as its own animated object under a parent empty named 'gear_cluster'
    gear_parent = bpy.data.objects.new("gear_cluster", None)
    bpy.context.collection.objects.link(gear_parent)
    for g, turns in [(g1, 1.0), (g2, -1.2), (g3, -1.5)]:
        g.parent = gear_parent
        keyframe_spin(g, axis_idx=1, turns=turns)

    # 4. Output Chute (right side: emits f(x))
    out_pipe = add_cylinder("out_pipe", 0.32, 1.45, loc=(1.82, 0, -0.35), rot=(0, math.radians(110), 0), verts=28, mat=slate_mat)
    out_tray = add_box("out_tray", size=(1.15, 0.95, 0.14), loc=(2.55, 0, -0.95), bevel=0.05, mat=brass_mat)
    out_ring = add_torus("out_ring", 0.36, 0.05, loc=(2.46, 0, -0.60), rot=(0, math.radians(70), 0), mat=output_mat)
    join_objects([out_pipe, out_tray, out_ring], "output_chute")

    # 5. Animated Data Orbs flowing Input (x) -> Core -> Output (f(x))
    in_orb = add_uv_sphere("data_input_orb", 0.26, loc=(-2.35, 0, 2.0), mat=input_mat)
    for f, pos, sc in [
        (1, (-2.35, 0, 2.05), 1.0),
        (28, (-2.35, 0, 1.15), 1.0),
        (48, (-1.25, 0, 0.25), 0.75),
        (56, (0.0, 0, 0.0), 0.15),
        (115, (-2.35, 0, 2.05), 0.01),
        (LOOP_FRAMES, (-2.35, 0, 2.05), 1.0),
    ]:
        in_orb.location = pos
        in_orb.scale = (sc, sc, sc)
        in_orb.keyframe_insert(data_path="location", frame=f)
        in_orb.keyframe_insert(data_path="scale", frame=f)

    out_orb = add_uv_sphere("data_output_orb", 0.32, loc=(0.0, 0, 0.0), mat=output_mat)
    for f, pos, sc in [
        (1, (0.0, 0, 0.0), 0.01),
        (58, (0.0, 0, 0.0), 0.15),
        (76, (1.75, 0, -0.35), 0.95),
        (98, (2.58, 0, -0.58), 1.15),
        (114, (2.58, 0, -0.58), 1.15),
        (LOOP_FRAMES, (0.0, 0, 0.0), 0.01),
    ]:
        out_orb.location = pos
        out_orb.scale = (sc, sc, sc)
        out_orb.keyframe_insert(data_path="location", frame=f)
        out_orb.keyframe_insert(data_path="scale", frame=f)

    export_glb("function-machine-3d.glb")


def main():
    builders = [
        build_solar_system,
        build_molecule_h2o,
        build_water_cycle_3d,
        build_plant_cell,
        build_human_heart,
        build_geometry_solids,
        build_simple_lever,
        build_earth_layers,
        build_function_machine_3d,
    ]
    for fn in builders:
        print(f"Building {fn.__name__}...")
        fn()
    print(f"All {len(builders)} Blender 3D GLB assets built in {OUT_DIR}")


if __name__ == "__main__":
    main()
