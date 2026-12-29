"""Reproducible Blender 5.3 (`bpy`) Botanical 3D Asset Pipeline for Photosynthesis: The Secret Life of Plants.

Builds 6 scientifically accurate, organically sculpted, PBR-shaded, keyframe-animated
glTF 2.0 (`.glb`) biological models for EduX's real-time React Three Fiber labs:
  1. living-plant.glb          (Ch 01 & Ch 10: Complete living dicot plant with soil, roots, stem, veined leaves, flower, chlorophyll/cell inset)
  2. plant-water-transport.glb (Ch 02: Cutaway plant with soil water, root hairs, cortex, xylem vessels, leaf veins & upward animated water flow + transpiration)
  3. leaf-cross-section.glb    (Ch 03: Detailed 3D dicot leaf tissue block: cuticle, upper/lower epidermis, palisade & spongy mesophyll, air spaces, vein/xylem/phloem, stomata & guard cells)
  4. chloroplast-3d.glb        (Ch 04 & Ch 05: Detailed cutaway chloroplast: outer/inner membranes, stroma, stacked thylakoids/grana, lamellae, pigment complexes & photon energy flow)
  5. stomata-closeup.glb       (Ch 06: Lower epidermis surface with opening/closing guard cells, stomatal pore, incoming CO2, exiting O2 & escaping H2O vapour)
  6. thylakoid-reactions.glb   (Ch 07A: Thylakoid lipid bilayer with PSII, water-splitting complex, ETC, Cyt b6f, PSI, rotating ATP synthase, proton gradient & O2 release)

Run headless with Blender 5.3:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender/build_photosynthesis_3d_assets.py
"""
import math
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

OUT_DIR = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "models"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FPS = 30
LOOP_FRAMES = 120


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
    roughness: float = 0.42,
    metallic: float = 0.02,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    coat: float = 0.0,
    subsurface: float = 0.0,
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
    if coat > 0:
        set_input(bsdf, "Coat Weight", coat)
        set_input(bsdf, "Coat Roughness", 0.08)
        set_input(bsdf, "Coat IOR", 1.52)
    set_input(bsdf, "Specular IOR Level", 0.58 if coat > 0.2 else 0.48)
    if subsurface > 0:
        set_input(bsdf, "Subsurface Weight", subsurface)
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


def join_objects(objs: list, final_name: str):
    bpy.ops.object.select_all(action="DESELECT")
    valid = [o for o in objs if o is not None]
    for o in valid:
        o.select_set(True)
    bpy.context.view_layer.objects.active = valid[0]
    if len(valid) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = final_name
    res.data.name = f"{final_name}_mesh"
    return res


def add_uv_sphere(name: str, radius: float, loc=(0, 0, 0), scale=(1, 1, 1), segs=28, rings=18, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_cylinder(name: str, radius: float, depth: float, loc=(0, 0, 0), rot=(0, 0, 0), verts=28, mat=None):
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
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 3
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_torus(name: str, major_r: float, minor_r: float, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, maj_seg=44, min_seg=14):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=maj_seg,
        minor_segments=min_seg,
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


def create_tube_along_points(name: str, points: list[tuple[float, float, float]], radii: list[float], mat, segs: int = 12):
    """Build a smooth organic tapered tube (stems, roots, veins, petioles, xylem vessels)."""
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()

    rings = []
    n = len(points)
    prev_up = Vector((0, 1, 0))
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        if tangent.length < 1e-6:
            tangent = Vector((0, 0, 1))

        ref = Vector((1, 0, 0)) if abs(tangent.dot(prev_up)) > 0.92 else prev_up
        side = tangent.cross(ref).normalized()
        up = side.cross(tangent).normalized()
        prev_up = up

        r = radii[i]
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2.0 * math.pi
            vpos = p + (side * math.cos(ang) + up * math.sin(ang)) * r
            ring.append(bm.verts.new(vpos))
        rings.append(ring)

    for i in range(n - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    # Cap ends
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bm.to_mesh(mesh)
    bm.free()
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def create_sculpted_leaf_blade(
    name: str,
    length: float = 1.55,
    max_width: float = 0.78,
    arch: float = 0.28,
    thickness: float = 0.028,
    leaf_mat=None,
    vein_mat=None,
):
    """Create a realistic sculpted dicot leaf blade with organic curvature, serrated-feel margin,
    raised midrib, and branching lateral veins. Returns (blade_obj, veins_obj)."""
    mesh = bpy.data.meshes.new(f"{name}_blade_mesh")
    blade = bpy.data.objects.new(f"{name}_blade", mesh)
    bpy.context.collection.objects.link(blade)
    bm = bmesh.new()

    u_steps = 16  # along length (0 = petiole base, 1 = apex tip)
    v_steps = 8   # across width (-1 = left margin, +1 = right margin)

    top_grid = []
    bot_grid = []
    for iu in range(u_steps + 1):
        u = iu / u_steps
        # Realistic ovate-lanceolate leaf profile
        width_profile = math.sin(math.pow(u, 0.78) * math.pi)
        # Subtle natural margin undulation
        w_half = max_width * 0.5 * width_profile * (1.0 + 0.03 * math.sin(u * 18.0))
        # Natural botanical droop arch along length
        z_arch = math.sin(u * math.pi * 0.82) * arch - (u * u * arch * 0.65)
        y_pos = u * length

        top_row = []
        bot_row = []
        for iv in range(v_steps + 1):
            v = -1.0 + 2.0 * (iv / v_steps)  # -1..+1
            x_pos = v * w_half
            # Gentle V-fold upward from midrib + subtle vein rib wave
            v_fold = abs(v) * 0.075 * width_profile
            t_local = thickness * (1.0 - 0.68 * abs(v)) * (0.45 + 0.55 * width_profile)
            z_mid = z_arch + v_fold
            top_row.append(bm.verts.new((x_pos, y_pos, z_mid + t_local * 0.5)))
            bot_row.append(bm.verts.new((x_pos, y_pos, z_mid - t_local * 0.5)))
        top_grid.append(top_row)
        bot_grid.append(bot_row)

    for iu in range(u_steps):
        for iv in range(v_steps):
            # Top surface
            bm.faces.new((
                top_grid[iu][iv],
                top_grid[iu][iv + 1],
                top_grid[iu + 1][iv + 1],
                top_grid[iu + 1][iv],
            ))
            # Bottom surface (reversed winding)
            bm.faces.new((
                bot_grid[iu][iv],
                bot_grid[iu + 1][iv],
                bot_grid[iu + 1][iv + 1],
                bot_grid[iu][iv + 1],
            ))

    # Stitch left & right margins
    for iu in range(u_steps):
        bm.faces.new((top_grid[iu][0], top_grid[iu + 1][0], bot_grid[iu + 1][0], bot_grid[iu][0]))
        bm.faces.new((top_grid[iu][v_steps], bot_grid[iu][v_steps], bot_grid[iu + 1][v_steps], top_grid[iu + 1][v_steps]))

    bm.to_mesh(mesh)
    bm.free()
    set_smooth(blade)
    if leaf_mat:
        assign_mat(blade, leaf_mat)

    # Raised Midrib + Lateral Veins
    vein_parts = []
    mid_pts = []
    mid_r = []
    for iu in range(11):
        u = iu / 10.0
        z_arch = math.sin(u * math.pi * 0.82) * arch - (u * u * arch * 0.65)
        mid_pts.append((0.0, u * length * 0.96, z_arch - 0.004))
        mid_r.append(0.024 * (1.0 - 0.72 * u) + 0.005)
    vein_parts.append(create_tube_along_points(f"{name}_midrib", mid_pts, mid_r, vein_mat, segs=8))

    # 5 pairs of pinnate lateral veins curving gently towards the apex
    for k in range(5):
        u0 = 0.16 + k * 0.155
        u1 = min(0.92, u0 + 0.14)
        w1 = max_width * 0.44 * math.sin(math.pow(u1, 0.78) * math.pi)
        z0 = math.sin(u0 * math.pi * 0.82) * arch - (u0 * u0 * arch * 0.65)
        z1 = math.sin(u1 * math.pi * 0.82) * arch - (u1 * u1 * arch * 0.65) + 0.055 * math.sin(u1 * math.pi)
        for sign in (-1.0, 1.0):
            pts = [
                (0.0, u0 * length, z0),
                (sign * w1 * 0.55, (u0 + 0.06) * length, (z0 + z1) * 0.5 + 0.015),
                (sign * w1, u1 * length, z1),
            ]
            vein_parts.append(
                create_tube_along_points(
                    f"{name}_v_{k}_{'L' if sign < 0 else 'R'}",
                    pts,
                    [0.011, 0.008, 0.004],
                    vein_mat,
                    segs=6,
                )
            )
    veins_obj = join_objects(vein_parts, f"{name}_veins")
    return blade, veins_obj


def transform_object(obj, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def keyframe_loop_path(obj, waypoints: list[tuple[float, float, float]], phase_offset: float = 0.0, scale_val: float = 1.0):
    """Animate a particle smoothly along a biological path and wrap cleanly across LOOP_FRAMES."""
    n = len(waypoints)
    steps = 16
    for s in range(steps + 1):
        frac = ((s / steps) + phase_offset) % 1.0
        f = int(round(1 + (s / steps) * (LOOP_FRAMES - 1)))
        idx_f = frac * (n - 1)
        i0 = min(n - 2, int(idx_f))
        local_t = idx_f - i0
        p0 = Vector(waypoints[i0])
        p1 = Vector(waypoints[i0 + 1])
        pos = p0.lerp(p1, local_t)
        # Smooth fade scale at entry/exit ends so wrap has zero visual pop
        edge = min(frac * 8.0, (1.0 - frac) * 8.0, 1.0)
        sc = max(0.02, scale_val * edge)
        obj.location = pos
        obj.scale = (sc, sc, sc)
        obj.keyframe_insert(data_path="location", frame=f)
        obj.keyframe_insert(data_path="scale", frame=f)


def keyframe_gentle_sway(obj, amp_x: float = 0.035, amp_y: float = 0.025):
    base = list(obj.rotation_euler)
    for step in range(9):
        frac = step / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        ang = frac * 2.0 * math.pi
        obj.rotation_euler = (
            base[0] + math.sin(ang) * amp_x,
            base[1] + math.cos(ang) * amp_y,
            base[2],
        )
        obj.keyframe_insert(data_path="rotation_euler", frame=f)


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
    print(f"[Photosynthesis Blender Studio] Exported {out_path.name} ({size_kb:.1f} KB)")
    return out_path


# ==============================================================================
# 1. LIVING PLANT (Chapter 01 & Chapter 10)
# Parts: roots, stem, leaves, leaf_veins, flower, chlorophyll, plant_cells
# ==============================================================================
def build_living_plant():
    reset_scene()

    soil_mat = make_pbr_material("SoilHumus", "#3D2B1F", roughness=0.92, metallic=0.0)
    soil_rim_mat = make_pbr_material("SoilSubsoil", "#5C4033", roughness=0.88)
    root_mat = make_pbr_material("RootCortex", "#D6B78C", roughness=0.72)
    root_hair_mat = make_pbr_material("RootHairMat", "#F2E2C4", roughness=0.55)
    stem_mat = make_pbr_material("StemHerbaceous", "#2F6D34", roughness=0.45, coat=0.18)
    leaf_mat = make_pbr_material("LeafBladeChlorophyll", "#216E39", roughness=0.32, coat=0.35, subsurface=0.12)
    vein_mat = make_pbr_material("LeafVeinMat", "#68B04D", roughness=0.4)
    sepal_mat = make_pbr_material("SepalMat", "#2E7D32", roughness=0.45)
    petal_mat = make_pbr_material("FlowerPetalMat", "#F59E0B", roughness=0.38, subsurface=0.15)
    stamen_mat = make_pbr_material("FlowerCenterMat", "#92400E", roughness=0.55)
    chloro_mat = make_pbr_material("ChlorophyllGlow", "#10B981", roughness=0.22, emission_hex="#34D399", emission_strength=0.65)
    cell_wall_mat = make_pbr_material("PlantCellWall", "#15803D", roughness=0.35, alpha=0.78)
    vacuole_mat = make_pbr_material("CellVacuole", "#38BDF8", roughness=0.15, alpha=0.6)

    # 1. NATURAL REALISTIC BOTANICAL MATERIALS FOR LIVING PLANT
    soil_pebble_mat = make_pbr_material("SoilPebble", "#5C4738", roughness=0.88)
    dew_mat = make_pbr_material("MorningDew", "#E0F2FE", roughness=0.04, coat=1.0, alpha=0.72)
    anther_mat = make_pbr_material("FlowerAnther", "#D97706", roughness=0.35, coat=0.2)

    # Natural soil mound (half-cutaway in front so roots are clearly visible!)
    soil_back = add_cylinder("soil_mound", 1.55, 1.15, loc=(0, 0.25, -0.78), verts=40, mat=soil_mat)
    soil_back.scale = (1.0, 0.65, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    soil_top = add_uv_sphere("soil_moss", 1.48, loc=(0, 0.12, -0.24), scale=(1.0, 0.68, 0.14), segs=32, rings=16, mat=soil_rim_mat)
    soil_extras = [soil_back, soil_top]
    for p_i in range(14):
        ang = (p_i / 14.0) * 2.0 * math.pi + 0.3
        rad = 0.45 + (p_i % 4) * 0.24
        soil_extras.append(
            add_uv_sphere(
                f"soil_clod_{p_i}",
                0.065 + (p_i % 3) * 0.022,
                loc=(math.cos(ang) * rad, math.sin(ang) * rad * 0.55 + 0.15, -0.18),
                scale=(1.2, 0.9, 0.55),
                segs=10,
                rings=8,
                mat=soil_pebble_mat,
            )
        )
    join_objects(soil_extras, "soil_base")

    # 1. ROOTS (Taproot + lateral branches + root hairs)
    root_parts = []
    tap = create_tube_along_points(
        "taproot",
        [(0, 0, -0.15), (0.04, -0.04, -0.55), (-0.03, -0.08, -1.05), (0.02, -0.05, -1.48)],
        [0.11, 0.085, 0.05, 0.015],
        root_mat,
        segs=10,
    )
    root_parts.append(tap)
    lateral_specs = [
        [(0, -0.02, -0.35), (-0.38, -0.22, -0.58), (-0.82, -0.35, -0.92), (-1.05, -0.32, -1.18)],
        [(0, -0.02, -0.42), (0.42, -0.20, -0.68), (0.86, -0.28, -0.98), (1.10, -0.22, -1.25)],
        [(0, -0.04, -0.62), (-0.32, 0.28, -0.92), (-0.68, 0.45, -1.28)],
        [(0, -0.04, -0.70), (0.35, 0.25, -1.02), (0.72, 0.36, -1.32)],
        [(0, -0.05, -0.88), (-0.25, -0.38, -1.22), (-0.42, -0.52, -1.46)],
        [(0, -0.05, -0.92), (0.28, -0.34, -1.24), (0.48, -0.44, -1.45)],
    ]
    for i, pts in enumerate(lateral_specs):
        radii = [0.055 * (1.0 - 0.72 * (j / max(1, len(pts) - 1))) for j in range(len(pts))]
        root_parts.append(create_tube_along_points(f"lat_root_{i}", pts, radii, root_mat, segs=8))
        # Fine root hairs radiating from lateral roots
        for j in range(1, len(pts)):
            bx, by, bz = pts[j]
            for h in range(3):
                ang = (i * 1.3 + j * 2.1 + h * 2.1)
                ex = bx + math.cos(ang) * 0.16
                ey = by + math.sin(ang) * 0.16
                ez = bz - 0.06
                root_parts.append(
                    create_tube_along_points(f"rh_{i}_{j}_{h}", [(bx, by, bz), (ex, ey, ez)], [0.008, 0.003], root_hair_mat, segs=5)
                )
    join_objects(root_parts, "roots")

    # 2. STEM (Natural curving herbaceous main stem + petioles)
    stem_pts = [
        (0.0, 0.0, -0.20),
        (0.03, 0.02, 0.35),
        (-0.04, -0.02, 0.95),
        (0.02, 0.03, 1.55),
        (0.0, 0.0, 2.05),
    ]
    stem_main = create_tube_along_points("stem_main", stem_pts, [0.115, 0.10, 0.088, 0.072, 0.052], stem_mat, segs=14)
    # Nodal rings
    nodes = [
        add_torus("node_1", 0.098, 0.018, loc=(0.01, 0.01, 0.45), mat=stem_mat, maj_seg=18, min_seg=8),
        add_torus("node_2", 0.086, 0.016, loc=(-0.03, -0.01, 1.02), mat=stem_mat, maj_seg=18, min_seg=8),
        add_torus("node_3", 0.074, 0.015, loc=(0.01, 0.02, 1.50), mat=stem_mat, maj_seg=18, min_seg=8),
    ]
    join_objects([stem_main, *nodes], "stem")

    # 3 & 4. LEAVES & LEAF VEINS (6 lush phyllotactic dicot leaves at natural angles)
    leaf_blades = []
    leaf_veins_all = []
    leaf_configs = [
        # (z, yaw_deg, pitch_deg, length, width)
        (0.46, 35, 22, 1.48, 0.78),
        (0.56, 205, 24, 1.44, 0.76),
        (1.02, 118, 18, 1.58, 0.84),
        (1.12, 295, 16, 1.52, 0.82),
        (1.48, 52, 12, 1.24, 0.66),
        (1.56, 228, 14, 1.18, 0.62),
    ]
    for idx, (lz, yaw_deg, pitch_deg, llen, lwid) in enumerate(leaf_configs):
        blade, veins = create_sculpted_leaf_blade(
            f"leaf_{idx}",
            length=llen,
            max_width=lwid,
            arch=0.26,
            thickness=0.026,
            leaf_mat=leaf_mat,
            vein_mat=vein_mat,
        )
        # Add petiole onto veins/stem connection
        pet = create_tube_along_points(
            f"petiole_{idx}",
            [(0.0, -0.22, -0.04), (0.0, 0.05, 0.0)],
            [0.028, 0.022],
            vein_mat,
            segs=8,
        )
        veins_with_pet = join_objects([veins, pet], f"leaf_veins_{idx}")
        yaw = math.radians(yaw_deg)
        pitch = math.radians(pitch_deg)
        offset_x = -math.sin(yaw) * 0.24
        offset_y = math.cos(yaw) * 0.24
        for part in (blade, veins_with_pet):
            transform_object(part, loc=(offset_x, offset_y, lz), rot=(pitch, 0.0, yaw))
        leaf_blades.append(blade)
        leaf_veins_all.append(veins_with_pet)

    leaves_obj = join_objects(leaf_blades, "leaves")
    veins_obj = join_objects(leaf_veins_all, "leaf_veins")
    keyframe_gentle_sway(leaves_obj, amp_x=0.022, amp_y=0.018)
    keyframe_gentle_sway(veins_obj, amp_x=0.022, amp_y=0.018)

    # 5. FLOWER (Realistic radial dicot blossom at apex with sepals, 8 curved petals, golden center)
    flower_parts = []
    fz = 2.08
    flower_parts.append(add_uv_sphere("flower_receptacle", 0.16, loc=(0, 0, fz), scale=(1.1, 1.1, 0.72), mat=sepal_mat))
    for i in range(5):
        a = (i / 5.0) * 2.0 * math.pi
        sep = add_uv_sphere(f"sepal_{i}", 0.14, loc=(math.cos(a) * 0.22, math.sin(a) * 0.22, fz - 0.04), scale=(1.5, 0.55, 0.22), mat=sepal_mat)
        sep.rotation_euler = (0, 0.25, a)
        flower_parts.append(sep)
    for i in range(8):
        a = (i / 8.0) * 2.0 * math.pi
        pet = add_uv_sphere(
            f"petal_{i}",
            0.26,
            loc=(math.cos(a) * 0.34, math.sin(a) * 0.34, fz + 0.12),
            scale=(1.45, 0.62, 0.16),
            segs=18,
            rings=12,
            mat=petal_mat,
        )
        pet.rotation_euler = (0, -0.35, a)
        flower_parts.append(pet)
    flower_parts.append(add_uv_sphere("flower_disk", 0.20, loc=(0, 0, fz + 0.14), scale=(1.0, 1.0, 0.55), segs=24, rings=14, mat=stamen_mat))
    for st_i in range(12):
        sa = (st_i / 12.0) * 2.0 * math.pi
        flower_parts.append(
            add_uv_sphere(
                f"anther_{st_i}",
                0.032,
                loc=(math.cos(sa) * 0.15, math.sin(sa) * 0.15, fz + 0.23),
                scale=(1.1, 0.85, 1.3),
                segs=10,
                rings=8,
                mat=anther_mat,
            )
        )
    # Add glistening morning dewdrops onto leaf canopy
    for di, (dx, dy, dz) in enumerate([(-0.48, 0.42, 0.72), (0.56, -0.28, 1.24), (-0.32, -0.45, 1.58)]):
        dew = add_uv_sphere(f"dewdrop_{di}", 0.042, loc=(dx, dy, dz), scale=(1.15, 1.15, 0.75), segs=14, rings=10, mat=dew_mat)
        flower_parts.append(dew)
    flower_obj = join_objects(flower_parts, "flower")
    keyframe_gentle_sway(flower_obj, amp_x=0.03, amp_y=0.02)

    # 6. PLANT CELLS & 7. CHLOROPHYLL (Floating microscopic callout cluster right beside the main leaf)
    cell_parts = []
    cell_center = Vector((1.55, -0.45, 1.18))
    cell_box = add_box("cell_wall_frame", size=(0.56, 0.42, 0.68), loc=cell_center, bevel=0.06, mat=cell_wall_mat)
    cell_vac = add_uv_sphere("cell_vacuole", 0.15, loc=cell_center + Vector((0, 0, -0.04)), scale=(1.1, 0.85, 1.35), mat=vacuole_mat)
    cell_parts.extend([cell_box, cell_vac])
    join_objects(cell_parts, "plant_cells")

    chloro_parts = []
    for k in range(6):
        ang = (k / 6.0) * 2.0 * math.pi
        cp = cell_center + Vector((math.cos(ang) * 0.18, math.sin(ang) * 0.13, -0.18 + (k % 3) * 0.18))
        chloro_parts.append(add_uv_sphere(f"chl_{k}", 0.065, loc=cp, scale=(1.4, 0.85, 0.72), segs=14, rings=10, mat=chloro_mat))
    chl_obj = join_objects(chloro_parts, "chlorophyll")
    keyframe_gentle_sway(chl_obj, amp_x=0.04, amp_y=0.04)

    export_glb("living-plant.glb")


# ==============================================================================
# 2. WATER TRANSPORT THROUGH A PLANT (Chapter 02)
# Parts: soil_water, root_hairs, root_cortex, xylem, stem_cutaway, leaf_veins, leaf_mesophyll, transpiration, water_flow
# ==============================================================================
def build_plant_water_transport():
    reset_scene()

    soil_mat = make_pbr_material("SoilBlockMat", "#3E2A1E", roughness=0.92)
    soil_water_mat = make_pbr_material("SoilWaterMat", "#0284C7", roughness=0.12, emission_hex="#38BDF8", emission_strength=0.45, alpha=0.82)
    root_cortex_mat = make_pbr_material("RootCortexCut", "#D7B98E", roughness=0.65)
    root_hair_mat = make_pbr_material("RootHairBright", "#F5E6CA", roughness=0.45)
    xylem_wall_mat = make_pbr_material("XylemVesselMat", "#0369A1", roughness=0.28, emission_hex="#0EA5E9", emission_strength=0.35, alpha=0.85)
    stem_outer_mat = make_pbr_material("StemCutawayMat", "#2E6F3A", roughness=0.45, coat=0.2)
    leaf_mat = make_pbr_material("LeafTissueMat", "#1F7A3F", roughness=0.35, coat=0.3, alpha=0.88)
    vein_mat = make_pbr_material("XylemLeafVein", "#38BDF8", roughness=0.25, emission_hex="#0EA5E9", emission_strength=0.4)
    vapour_mat = make_pbr_material("TranspirationVapour", "#7DD3FC", roughness=0.18, emission_hex="#BAE6FD", emission_strength=0.7, alpha=0.62)
    droplet_mat = make_pbr_material("WaterMoleculeBlue", "#0EA5E9", roughness=0.08, emission_hex="#38BDF8", emission_strength=0.95, coat=0.5)

    # 1. SOIL WATER (Cutaway soil block + glowing blue soil water film droplets)
    soil_block = add_box("soil_block", size=(3.1, 1.35, 1.35), loc=(0, 0.25, -1.25), bevel=0.06, mat=soil_mat)
    soil_drops = [soil_block]
    for i in range(14):
        sx = -1.25 + (i % 7) * 0.42
        sz = -0.82 - (i // 7) * 0.52 + (i % 3) * 0.08
        sy = -0.44
        soil_drops.append(add_uv_sphere(f"sw_{i}", 0.075, loc=(sx, sy, sz), scale=(1.2, 0.7, 0.9), segs=12, rings=8, mat=soil_water_mat))
    join_objects(soil_drops, "soil_water")

    # 2. ROOT HAIRS (Prominent microscopic tubular extensions reaching into soil water)
    rh_parts = []
    rh_anchors = [
        ((-0.26, -0.18, -0.88), (-0.88, -0.35, -0.96)),
        ((-0.34, -0.22, -1.16), (-1.02, -0.38, -1.24)),
        ((-0.20, -0.15, -1.42), (-0.78, -0.32, -1.52)),
        ((0.26, -0.18, -0.92), (0.92, -0.34, -1.00)),
        ((0.32, -0.22, -1.22), (1.04, -0.36, -1.30)),
        ((0.18, -0.16, -1.48), (0.76, -0.30, -1.56)),
    ]
    for idx, (p0, p1) in enumerate(rh_anchors):
        mid = ((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5 - 0.04, (p0[2] + p1[2]) * 0.5 - 0.02)
        rh_parts.append(create_tube_along_points(f"root_hair_{idx}", [p0, mid, p1], [0.038, 0.024, 0.012], root_hair_mat, segs=10))
    join_objects(rh_parts, "root_hairs")

    # 3. ROOT CORTEX (Cutaway main root body surrounding central stele/xylem)
    rc_main = add_cylinder("rc_main", 0.28, 1.32, loc=(0, 0.06, -1.18), verts=20, mat=root_cortex_mat)
    rc_lat_l = create_tube_along_points("rc_l", [(-0.1, 0, -0.85), (-0.42, -0.12, -1.12), (-0.65, -0.18, -1.45)], [0.11, 0.08, 0.04], root_cortex_mat, segs=10)
    rc_lat_r = create_tube_along_points("rc_r", [(0.1, 0, -0.90), (0.44, -0.10, -1.18), (0.68, -0.16, -1.48)], [0.11, 0.08, 0.04], root_cortex_mat, segs=10)
    join_objects([rc_main, rc_lat_l, rc_lat_r], "root_cortex")

    # 4. STEM CUTAWAY (Half-cylinder green stem shell opening forward so internal xylem is visible)
    stem_back = add_cylinder("stem_shell", 0.26, 2.55, loc=(0, 0.14, 0.72), verts=24, mat=stem_outer_mat)
    stem_back.scale = (1.05, 0.55, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    stem_back.name = "stem_cutaway"

    # 5. XYLEM VESSELS (Continuous vertical hollow conduits from root stele -> stem -> petioles)
    xylem_parts = []
    for x_off in (-0.075, 0.0, 0.075):
        pts = [(x_off * 0.7, -0.06, -1.62), (x_off, -0.08, -0.35), (x_off, -0.08, 0.85), (x_off, -0.06, 1.92)]
        xylem_parts.append(create_tube_along_points(f"xylem_tube_{x_off:.2f}", pts, [0.026, 0.032, 0.032, 0.026], xylem_wall_mat, segs=10))
    # Branching xylem entering left & right leaf petioles
    xylem_parts.append(create_tube_along_points("xyl_br_l", [(-0.06, -0.08, 1.15), (-0.52, -0.08, 1.38), (-1.28, -0.06, 1.56)], [0.026, 0.022, 0.012], xylem_wall_mat, segs=8))
    xylem_parts.append(create_tube_along_points("xyl_br_r", [(0.06, -0.08, 1.48), (0.55, -0.08, 1.72), (1.35, -0.06, 1.90)], [0.026, 0.022, 0.012], xylem_wall_mat, segs=8))
    join_objects(xylem_parts, "xylem")

    # 6 & 7. LEAF MESOPHYLL & LEAF VEINS (Left and Right sculpted leaves showing vascular water delivery)
    l_blade, l_veins = create_sculpted_leaf_blade("wt_leaf_l", length=1.55, max_width=0.82, arch=0.22, leaf_mat=leaf_mat, vein_mat=vein_mat)
    r_blade, r_veins = create_sculpted_leaf_blade("wt_leaf_r", length=1.62, max_width=0.86, arch=0.22, leaf_mat=leaf_mat, vein_mat=vein_mat)
    for o in (l_blade, l_veins):
        transform_object(o, loc=(-0.16, -0.06, 1.24), rot=(math.radians(16), 0, math.radians(84)))
    for o in (r_blade, r_veins):
        transform_object(o, loc=(0.16, -0.06, 1.56), rot=(math.radians(14), 0, math.radians(-84)))
    join_objects([l_blade, r_blade], "leaf_mesophyll")
    join_objects([l_veins, r_veins], "leaf_veins")

    # 8. ANIMATED UPWARD WATER MOLECULES (soil -> root hair -> xylem -> stem -> leaf veins!)
    left_path = [
        (-0.92, -0.35, -1.00),
        (-0.32, -0.18, -0.90),
        (-0.07, -0.10, -0.50),
        (-0.07, -0.10, 0.35),
        (-0.07, -0.10, 1.15),
        (-0.62, -0.10, 1.42),
        (-1.32, -0.08, 1.58),
    ]
    right_path = [
        (0.95, -0.34, -1.04),
        (0.30, -0.18, -0.94),
        (0.07, -0.10, -0.45),
        (0.07, -0.10, 0.55),
        (0.07, -0.10, 1.48),
        (0.68, -0.10, 1.75),
        (1.38, -0.08, 1.92),
    ]
    flow_parent = bpy.data.objects.new("water_flow", None)
    bpy.context.collection.objects.link(flow_parent)
    for k in range(5):
        d_l = add_uv_sphere(f"h2o_l_{k}", 0.068, mat=droplet_mat, segs=12, rings=8)
        d_l.parent = flow_parent
        keyframe_loop_path(d_l, left_path, phase_offset=k / 5.0, scale_val=1.0)
        d_r = add_uv_sphere(f"h2o_r_{k}", 0.068, mat=droplet_mat, segs=12, rings=8)
        d_r.parent = flow_parent
        keyframe_loop_path(d_r, right_path, phase_offset=(k + 0.5) / 5.0, scale_val=1.0)

    # 9. TRANSPIRATION (Water vapour escaping outward & upward from leaf undersides)
    transp_parent = bpy.data.objects.new("transpiration", None)
    bpy.context.collection.objects.link(transp_parent)
    for k in range(4):
        vl = add_uv_sphere(f"vap_l_{k}", 0.075, mat=vapour_mat, segs=10, rings=8)
        vl.parent = transp_parent
        keyframe_loop_path(
            vl,
            [(-0.95 - k * 0.12, -0.10, 1.38), (-1.15 - k * 0.14, -0.18, 1.75), (-1.35 - k * 0.15, -0.22, 2.30)],
            phase_offset=k / 4.0,
            scale_val=1.0,
        )
        vr = add_uv_sphere(f"vap_r_{k}", 0.075, mat=vapour_mat, segs=10, rings=8)
        vr.parent = transp_parent
        keyframe_loop_path(
            vr,
            [(0.95 + k * 0.12, -0.10, 1.70), (1.18 + k * 0.14, -0.18, 2.08), (1.40 + k * 0.15, -0.22, 2.58)],
            phase_offset=(k + 0.35) / 4.0,
            scale_val=1.0,
        )

    export_glb("plant-water-transport.glb")


# ==============================================================================
# 3. INSIDE THE LEAF — ANATOMICAL 3D CROSS-SECTION (Chapter 03)
# Parts: cuticle, upper_epidermis, palisade_mesophyll, spongy_mesophyll,
#        air_spaces, vein, xylem, phloem, lower_epidermis, guard_cells, stomata
# ==============================================================================
def build_leaf_cross_section():
    reset_scene()

    cuticle_mat = make_pbr_material("CuticleWax", "#D9F99D", roughness=0.14, coat=0.75, alpha=0.58)
    epi_mat = make_pbr_material("EpidermisCell", "#BBF7D0", roughness=0.32, alpha=0.82)
    palisade_mat = make_pbr_material("PalisadeCell", "#15803D", roughness=0.35, coat=0.18)
    chloro_dot_mat = make_pbr_material("MesophyllChloroplast", "#059669", roughness=0.22, emission_hex="#10B981", emission_strength=0.35)
    spongy_mat = make_pbr_material("SpongyCell", "#4ADE80", roughness=0.45)
    air_mat = make_pbr_material("AirSpaceTint", "#BAE6FD", roughness=0.2, emission_hex="#7DD3FC", emission_strength=0.25, alpha=0.32)
    sheath_mat = make_pbr_material("BundleSheath", "#86EFAC", roughness=0.42, alpha=0.82)
    xylem_mat = make_pbr_material("LeafXylem", "#0284C7", roughness=0.28, emission_hex="#38BDF8", emission_strength=0.3)
    phloem_mat = make_pbr_material("LeafPhloem", "#D97706", roughness=0.35, emission_hex="#F59E0B", emission_strength=0.28)
    guard_mat = make_pbr_material("GuardCellMat", "#16A34A", roughness=0.28, coat=0.25)
    stoma_glow_mat = make_pbr_material("StomaPoreAir", "#38BDF8", roughness=0.15, emission_hex="#38BDF8", emission_strength=0.65, alpha=0.65)

    # Dimensions: X = -2.2..2.2 (width 4.4), Y = -0.9..0.9 (depth 1.8), Z = -1.35..1.35 (thickness)

    # 1. WAXY CUTICLE (top protective translucent sheen)
    add_box("cuticle", size=(4.48, 1.84, 0.11), loc=(0, 0, 1.32), bevel=0.03, mat=cuticle_mat)

    # 2. UPPER EPIDERMIS (Row of tightly interlocked flattened brick-like cells)
    ue_parts = []
    for ix in range(8):
        for iy in range(3):
            x = -1.92 + ix * 0.55
            y = -0.58 + iy * 0.58
            ue_parts.append(add_box(f"ue_{ix}_{iy}", size=(0.51, 0.54, 0.28), loc=(x, y, 1.09), bevel=0.04, mat=epi_mat))
    join_objects(ue_parts, "upper_epidermis")

    # 3. PALISADE MESOPHYLL (Tightly packed vertical columnar cells rich in chloroplasts!)
    pal_parts = []
    for ix in range(9):
        for iy in range(3):
            x = -1.96 + ix * 0.49
            y = -0.56 + iy * 0.56
            col = add_cylinder(f"pal_{ix}_{iy}", 0.21, 0.96, loc=(x, y, 0.44), verts=16, mat=palisade_mat)
            pal_parts.append(col)
            # Visible chloroplasts lining the front face of front-row palisade cells
            if iy == 0:
                for c in range(4):
                    cz = 0.10 + c * 0.22
                    cx = x + (-0.11 if c % 2 == 0 else 0.11)
                    pal_parts.append(add_uv_sphere(f"pchl_{ix}_{c}", 0.055, loc=(cx, y - 0.19, cz), scale=(1.2, 0.6, 0.8), segs=10, rings=8, mat=chloro_dot_mat))
    join_objects(pal_parts, "palisade_mesophyll")

    # 4. SPONGY MESOPHYLL (Irregularly packed rounded cells around air chambers; leaving center-right clear for vein)
    sp_parts = []
    spongy_coords = [
        (-1.82, -0.45, -0.30), (-1.22, -0.30, -0.24), (-0.65, -0.50, -0.35),
        (-1.60, 0.35, -0.32), (-0.98, 0.40, -0.28), (-0.35, 0.32, -0.48),
        (-1.75, -0.20, -0.78), (-1.05, -0.42, -0.76), (-0.35, -0.35, -0.82),
        (0.28, -0.48, -0.78), (1.72, -0.40, -0.32), (1.80, 0.35, -0.40),
        (1.68, -0.32, -0.80), (1.15, 0.42, -0.78),
    ]
    for i, (sx, sy, sz) in enumerate(spongy_coords):
        sp_parts.append(add_uv_sphere(f"sp_{i}", 0.24, loc=(sx, sy, sz), scale=(1.18, 0.92, 0.88), segs=14, rings=10, mat=spongy_mat))
    join_objects(sp_parts, "spongy_mesophyll")

    # 5. AIR SPACES (Subtle translucent sky-blue gas diffusion chambers between spongy cells above stomata)
    air_parts = [
        add_uv_sphere("air_1", 0.26, loc=(-0.70, -0.15, -0.58), scale=(1.4, 0.8, 0.9), segs=14, rings=10, mat=air_mat),
        add_uv_sphere("air_2", 0.24, loc=(0.02, -0.28, -0.62), scale=(1.2, 0.85, 0.85), segs=14, rings=10, mat=air_mat),
        add_uv_sphere("air_3", 0.22, loc=(-1.38, -0.05, -0.56), scale=(1.1, 0.8, 0.85), segs=12, rings=8, mat=air_mat),
    ]
    join_objects(air_parts, "air_spaces")

    # 6, 7, 8. VASCULAR BUNDLE (VEIN): Bundle sheath ring + Xylem (upper/adaxial) + Phloem (lower/abaxial)
    vx, vz = 0.92, -0.28
    # Bundle sheath (ring of cells around vascular bundle)
    sheath_parts = []
    for k in range(10):
        ang = (k / 10.0) * 2.0 * math.pi
        sx = vx + math.cos(ang) * 0.56
        sz = vz + math.sin(ang) * 0.52
        sheath_parts.append(add_cylinder(f"bs_{k}", 0.15, 1.88, loc=(sx, 0, sz), rot=(math.radians(90), 0, 0), verts=12, mat=sheath_mat))
    join_objects(sheath_parts, "vein")

    # Xylem (top/adaxial thick-walled blue water-conducting vessels inside vein)
    xyl_parts = []
    for ox, oz, r in [(-0.18, 0.16, 0.13), (0.05, 0.22, 0.14), (0.24, 0.12, 0.11), (-0.06, 0.04, 0.11)]:
        xyl_parts.append(add_cylinder(f"lx_{ox}", r, 1.98, loc=(vx + ox, 0, vz + oz), rot=(math.radians(90), 0, 0), verts=16, mat=xylem_mat))
    join_objects(xyl_parts, "xylem")

    # Phloem (bottom/abaxial amber sugar-transport sieve tubes inside vein)
    phl_parts = []
    for ox, oz, r in [(-0.20, -0.15, 0.10), (-0.02, -0.22, 0.11), (0.16, -0.18, 0.10), (0.06, -0.06, 0.09)]:
        phl_parts.append(add_cylinder(f"lp_{ox}", r, 1.98, loc=(vx + ox, 0, vz + oz), rot=(math.radians(90), 0, 0), verts=14, mat=phloem_mat))
    join_objects(phl_parts, "phloem")

    # 9. LOWER EPIDERMIS (Interlocked bottom epidermal layer with gap at X = -0.35..0.35 for stoma!)
    le_parts = []
    for ix in range(8):
        x = -1.92 + ix * 0.55
        if -0.45 < x < 0.45:
            continue  # Leave opening for stomata & guard cells!
        for iy in range(3):
            y = -0.58 + iy * 0.58
            le_parts.append(add_box(f"le_{ix}_{iy}", size=(0.51, 0.54, 0.26), loc=(x, y, -1.16), bevel=0.04, mat=epi_mat))
    join_objects(le_parts, "lower_epidermis")

    # 10. GUARD CELLS (Paired kidney-shaped green cells framing the lower stomatal pore)
    gc_l = add_uv_sphere("gc_left", 0.22, loc=(-0.26, -0.15, -1.17), scale=(0.82, 1.65, 0.68), segs=18, rings=12, mat=guard_mat)
    gc_r = add_uv_sphere("gc_right", 0.22, loc=(0.26, -0.15, -1.17), scale=(0.82, 1.65, 0.68), segs=18, rings=12, mat=guard_mat)
    join_objects([gc_l, gc_r], "guard_cells")

    # 11. STOMATA (Open stomatal pore with animated gas molecules entering/exiting)
    stoma_parent = bpy.data.objects.new("stomata", None)
    bpy.context.collection.objects.link(stoma_parent)
    pore_ring = add_torus("stoma_pore_ring", 0.14, 0.025, loc=(0.0, -0.15, -1.20), mat=stoma_glow_mat, maj_seg=24, min_seg=10)
    pore_ring.parent = stoma_parent
    for k in range(3):
        mol = add_uv_sphere(f"stoma_gas_{k}", 0.055, mat=stoma_glow_mat, segs=10, rings=8)
        mol.parent = stoma_parent
        keyframe_loop_path(
            mol,
            [(0.0, -0.18, -1.72), (0.0, -0.18, -1.18), (-0.12 + k * 0.12, -0.18, -0.62)],
            phase_offset=k / 3.0,
            scale_val=1.0,
        )

    export_glb("leaf-cross-section.glb")


# ==============================================================================
# 4. THE CHLOROPLAST — DETAILED 3D ORGANELLE CUTAWAY (Chapter 04 & 05)
# Parts: outer_membrane, inner_membrane, stroma, thylakoids, grana,
#        thylakoid_membrane, photosynthetic_pigments
# ==============================================================================
def build_chloroplast_3d():
    reset_scene()

    outer_mat = make_pbr_material("ChlOuterMem", "#165E32", roughness=0.22, coat=0.72, alpha=0.88)
    inner_mat = make_pbr_material("ChlInnerMem", "#2B8A4E", roughness=0.28, coat=0.45, alpha=0.78)
    stroma_mat = make_pbr_material("ChlStroma", "#F5E9A3", roughness=0.22, coat=0.3, alpha=0.28)
    thyl_mat = make_pbr_material("ThylakoidDisc", "#146B34", roughness=0.22, coat=0.58)
    grana_rim_mat = make_pbr_material("GranaRim", "#1D8F4B", roughness=0.20, coat=0.5)
    lamella_mat = make_pbr_material("StromalLamella", "#3AA360", roughness=0.26, coat=0.35)
    pigment_mat = make_pbr_material("PigmentComplex", "#EAB308", roughness=0.14, coat=0.6, emission_hex="#FDE047", emission_strength=0.95)
    ribosome_mat = make_pbr_material("ChlRibosome", "#57534E", roughness=0.42)
    lipid_mat = make_pbr_material("LipidDroplet", "#D97706", roughness=0.12, coat=0.88)
    starch_mat = make_pbr_material("StarchGranule", "#F7F5EE", roughness=0.36, coat=0.25)

    def make_cutaway_ellipsoid(name: str, rx: float, ry: float, rz: float, mat):
        """Build a clean open-front hemispherical/cutaway lens shell so internal grana are unobstructed."""
        mesh = bpy.data.meshes.new(f"{name}_mesh")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        u_segs = 32
        v_segs = 18
        grid = []
        # Sweep phi from -0.15*pi to 1.15*pi (leaves front -Y window cleanly open!)
        for iv in range(v_segs + 1):
            theta = (iv / v_segs) * math.pi  # 0 (top) to pi (bottom)
            row = []
            for iu in range(u_segs + 1):
                phi = -0.12 * math.pi + (iu / u_segs) * (1.24 * math.pi)
                x = rx * math.sin(theta) * math.cos(phi)
                y = ry * math.sin(theta) * math.sin(phi)
                z = rz * math.cos(theta)
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for iv in range(v_segs):
            for iu in range(u_segs):
                bm.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
        bm.to_mesh(mesh)
        bm.free()
        # Give realistic membrane thickness via Solidify modifier
        mod = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
        mod.thickness = 0.065
        mod.offset = 0.0
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
        set_smooth(obj)
        assign_mat(obj, mat)
        return obj

    # 1. OUTER MEMBRANE & 2. INNER MEMBRANE (Double-membrane envelope with cutaway!)
    make_cutaway_ellipsoid("outer_membrane", 2.45, 1.55, 1.25, outer_mat)
    make_cutaway_ellipsoid("inner_membrane", 2.26, 1.38, 1.10, inner_mat)

    # 3. STROMA (Enzyme-rich matrix + NCERT Fig 11.2 ribosomes, starch granules, and lipid droplets!)
    stroma_bed = add_uv_sphere("stroma_fluid", 1.0, loc=(0, 0.15, -0.45), scale=(2.05, 1.15, 0.36), segs=32, rings=16, mat=stroma_mat)
    starch_1 = add_uv_sphere("starch_1", 0.22, loc=(-1.35, -0.10, -0.34), scale=(1.42, 0.92, 0.68), segs=18, rings=12, mat=starch_mat)
    starch_2 = add_uv_sphere("starch_2", 0.17, loc=(0.92, -0.22, -0.42), scale=(1.35, 0.88, 0.64), segs=16, rings=10, mat=starch_mat)
    lipid_1 = add_uv_sphere("lipid_1", 0.11, loc=(1.38, -0.14, -0.26), segs=16, rings=12, mat=lipid_mat)
    lipid_2 = add_uv_sphere("lipid_2", 0.085, loc=(-0.82, -0.32, -0.44), segs=14, rings=10, mat=lipid_mat)
    stroma_objs = [stroma_bed, starch_1, starch_2, lipid_1, lipid_2]
    # 70S chloroplast ribosomes scattered across the stroma (matching NCERT Figure 11.2)
    rib_coords = [
        (-1.62, 0.12, -0.12), (-1.45, -0.35, -0.18), (-0.92, -0.42, -0.28),
        (-0.15, -0.45, -0.38), (0.35, -0.38, -0.34), (0.78, -0.34, -0.12),
        (1.48, 0.08, -0.18), (1.15, -0.36, -0.25), (-0.52, 0.42, -0.35), (0.48, 0.48, -0.32),
    ]
    for ri, rpos in enumerate(rib_coords):
        stroma_objs.append(add_uv_sphere(f"ribosome_{ri}", 0.036, loc=rpos, segs=10, rings=8, mat=ribosome_mat))
    join_objects(stroma_objs, "stroma")

    # 4 & 5. GRANA (Stacks of coin-like thylakoids) & THYLAKOIDS (individual prominent front discs)
    grana_positions = [
        (-1.18, 0.12, -0.25, 6),
        (-0.35, -0.08, -0.28, 7),
        (0.55, 0.08, -0.22, 6),
        (1.22, 0.25, -0.20, 5),
        (-0.78, 0.58, -0.22, 5),
        (0.18, 0.62, -0.24, 6),
    ]
    grana_parts = []
    thylakoid_featured = []
    for g_idx, (gx, gy, gz_base, count) in enumerate(grana_positions):
        for d in range(count):
            dz = gz_base + d * 0.145
            disc = add_cylinder(f"gr_{g_idx}_{d}", 0.34, 0.10, loc=(gx, gy, dz), verts=24, mat=thyl_mat)
            rim = add_torus(f"gr_rim_{g_idx}_{d}", 0.34, 0.022, loc=(gx, gy, dz), mat=grana_rim_mat, maj_seg=24, min_seg=8)
            if g_idx == 1 and d >= 4:
                # Top discs of central front granum are dedicated selectable 'thylakoids'
                thylakoid_featured.extend([disc, rim])
            else:
                grana_parts.extend([disc, rim])
    join_objects(grana_parts, "grana")
    join_objects(thylakoid_featured, "thylakoids")

    # 6. THYLAKOID MEMBRANE / STROMAL LAMELLAE (Bridging tubular membranes linking grana)
    lam_parts = []
    bridges = [
        ((-1.18, 0.12, 0.04), (-0.35, -0.08, 0.02)),
        ((-1.18, 0.12, 0.33), (-0.35, -0.08, 0.31)),
        ((-0.35, -0.08, 0.16), (0.55, 0.08, 0.20)),
        ((-0.35, -0.08, 0.45), (0.55, 0.08, 0.49)),
        ((0.55, 0.08, 0.06), (1.22, 0.25, 0.08)),
        ((-0.78, 0.58, 0.18), (0.18, 0.62, 0.20)),
        ((-0.35, -0.08, 0.02), (0.18, 0.62, 0.05)),
    ]
    for idx, (p0, p1) in enumerate(bridges):
        lam_parts.append(create_tube_along_points(f"lam_{idx}", [p0, p1], [0.045, 0.045], lamella_mat, segs=10))
    join_objects(lam_parts, "thylakoid_membrane")

    # 7. PHOTOSYNTHETIC PIGMENTS + ANIMATED LIGHT ENERGY PHOTONS
    pig_parent = bpy.data.objects.new("photosynthetic_pigments", None)
    bpy.context.collection.objects.link(pig_parent)
    # Embedded glowing chlorophyll antenna complexes on the front grana
    pig_spots = [
        (-0.35, -0.43, 0.30), (-0.12, -0.38, 0.44), (-0.58, -0.36, 0.16),
        (0.55, -0.27, 0.22), (0.38, -0.24, 0.50), (-1.18, -0.23, 0.18),
    ]
    pig_objs = []
    for i, loc in enumerate(pig_spots):
        p = add_uv_sphere(f"pigment_{i}", 0.058, loc=loc, segs=12, rings=8, mat=pigment_mat)
        pig_objs.append(p)
    pig_cluster = join_objects(pig_objs, "pigment_antennas")
    pig_cluster.parent = pig_parent

    # Animated incoming sunlight photons striking grana pigment complexes!
    for k in range(4):
        ph = add_uv_sphere(f"photon_{k}", 0.068, mat=pigment_mat, segs=12, rings=8)
        ph.parent = pig_parent
        target = pig_spots[k]
        start = (target[0] - 0.55, target[1] - 1.35, target[2] + 1.15)
        keyframe_loop_path(ph, [start, target], phase_offset=k / 4.0, scale_val=1.0)

    export_glb("chloroplast-3d.glb")


# ==============================================================================
# 5. STOMATA MICROSCOPIC CLOSE-UP (Chapter 06)
# Parts: epidermis, guard_cells, stomatal_pore, co2_in, o2_out, water_vapour
# ==============================================================================
def build_stomata_closeup():
    reset_scene()

    epi_mat = make_pbr_material("LowerEpiSurface", "#86EFAC", roughness=0.45, coat=0.15)
    guard_mat = make_pbr_material("GuardCellTurgid", "#15803D", roughness=0.28, coat=0.35)
    guard_wall_mat = make_pbr_material("InnerThickWall", "#064E3B", roughness=0.32)
    guard_chl_mat = make_pbr_material("GuardChloroplast", "#10B981", roughness=0.22, emission_hex="#34D399", emission_strength=0.35)
    pore_mat = make_pbr_material("SubStomatalCavity", "#0F172A", roughness=0.85)
    co2_mat = make_pbr_material("CO2Particle", "#94A3B8", roughness=0.25, emission_hex="#CBD5E1", emission_strength=0.6)
    o2_mat = make_pbr_material("O2Particle", "#10B981", roughness=0.2, emission_hex="#34D399", emission_strength=0.95)
    h2o_mat = make_pbr_material("WaterVapourPart", "#38BDF8", roughness=0.15, emission_hex="#7DD3FC", emission_strength=0.85, alpha=0.8)

    # 1. EPIDERMAL PAVEMENT CELLS surrounding the central stoma
    epi_parts = []
    for k in range(10):
        ang = (k / 10.0) * 2.0 * math.pi
        ex = math.cos(ang) * 1.95
        ey = math.sin(ang) * 1.65
        cell = add_uv_sphere(f"epi_pave_{k}", 0.72, loc=(ex, ey, -0.15), scale=(1.15, 0.92, 0.34), segs=16, rings=10, mat=epi_mat)
        epi_parts.append(cell)
    join_objects(epi_parts, "epidermis")

    # 2. STOMATAL PORE (Dark sub-stomatal cavity beneath the guard cells)
    add_cylinder("stomatal_pore", 0.55, 0.45, loc=(0, 0, -0.32), verts=24, mat=pore_mat)

    # 3. GUARD CELLS (Paired kidney-shaped cells animated gently breathing open & slightly narrower!)
    def build_guard_half(side: float, name: str):
        pts = []
        radii = []
        for s in range(11):
            t = s / 10.0
            ang = -math.pi * 0.46 + t * math.pi * 0.92
            gx = side * (0.28 + 0.58 * math.cos(ang))
            gy = 1.18 * math.sin(ang)
            pts.append((gx, gy, 0.08))
            radii.append(0.24 + 0.14 * math.sin(t * math.pi))
        body = create_tube_along_points(f"{name}_body", pts, radii, guard_mat, segs=14)
        # Inner thickened wall lip facing the pore
        lip_pts = [(p[0] - side * 0.14, p[1] * 0.82, 0.12) for p in pts[2:-2]]
        lip = create_tube_along_points(f"{name}_lip", lip_pts, [0.06] * len(lip_pts), guard_wall_mat, segs=8)
        # Chloroplasts visible inside each guard cell!
        chls = [body, lip]
        for idx in (2, 4, 6, 8):
            px, py, pz = pts[idx]
            chls.append(add_uv_sphere(f"{name}_c_{idx}", 0.08, loc=(px + side * 0.06, py, pz + 0.22), scale=(1.2, 0.85, 0.6), segs=10, rings=8, mat=guard_chl_mat))
        return join_objects(chls, name)

    gc_parent = bpy.data.objects.new("guard_cells", None)
    bpy.context.collection.objects.link(gc_parent)
    gc_l = build_guard_half(-1.0, "guard_left")
    gc_r = build_guard_half(1.0, "guard_right")
    gc_l.parent = gc_parent
    gc_r.parent = gc_parent

    # Animate stomatal opening/closing cycle across LOOP_FRAMES
    for step in range(9):
        frac = step / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        # Open wide during first half, partially narrow in second half
        open_shift = 0.14 * (0.5 + 0.5 * math.sin(frac * 2.0 * math.pi))
        gc_l.location = (-open_shift, 0, 0)
        gc_r.location = (open_shift, 0, 0)
        gc_l.keyframe_insert(data_path="location", frame=f)
        gc_r.keyframe_insert(data_path="location", frame=f)

    # 4. CO2 ENTERING (downward into stomatal pore)
    co2_parent = bpy.data.objects.new("co2_in", None)
    bpy.context.collection.objects.link(co2_parent)
    for k in range(3):
        mol = add_uv_sphere(f"co2_{k}", 0.09, mat=co2_mat, segs=12, rings=8)
        mol.parent = co2_parent
        keyframe_loop_path(
            mol,
            [(-0.35 + k * 0.35, -0.30, 1.55), (-0.10 + k * 0.10, -0.05, 0.45), (0.0, 0.0, -0.45)],
            phase_offset=k / 3.0,
            scale_val=1.0,
        )

    # 5. O2 LEAVING (upward & outward from stomatal pore)
    o2_parent = bpy.data.objects.new("o2_out", None)
    bpy.context.collection.objects.link(o2_parent)
    for k in range(3):
        mol = add_uv_sphere(f"o2_{k}", 0.085, mat=o2_mat, segs=12, rings=8)
        mol.parent = o2_parent
        keyframe_loop_path(
            mol,
            [(0.0, 0.05, -0.40), (0.12 - k * 0.08, 0.25, 0.48), (0.45 - k * 0.25, 0.65, 1.55)],
            phase_offset=(k + 0.2) / 3.0,
            scale_val=1.0,
        )

    # 6. WATER VAPOUR ESCAPING (faster, higher particle flux — illustrating real transpiration rate!)
    h2o_parent = bpy.data.objects.new("water_vapour", None)
    bpy.context.collection.objects.link(h2o_parent)
    for k in range(6):
        mol = add_uv_sphere(f"h2o_v_{k}", 0.072, mat=h2o_mat, segs=10, rings=8)
        mol.parent = h2o_parent
        ang = (k / 6.0) * 2.0 * math.pi
        keyframe_loop_path(
            mol,
            [(0.0, 0.0, -0.35), (math.cos(ang) * 0.18, math.sin(ang) * 0.18, 0.42), (math.cos(ang) * 0.72, math.sin(ang) * 0.62, 1.65)],
            phase_offset=k / 6.0,
            scale_val=1.0,
        )

    export_glb("stomata-closeup.glb")


# ==============================================================================
# 6. THYLAKOID MEMBRANE — LIGHT-DEPENDENT REACTIONS (Chapter 07A)
# Parts: thylakoid_bilayer, psii, water_splitting, etc, psi, proton_gradient,
#        atp_synthase, nadph_production, oxygen_release
# ==============================================================================
def build_thylakoid_reactions():
    reset_scene()

    lipid_head_mat = make_pbr_material("LipidHead", "#F59E0B", roughness=0.38)
    lipid_tail_mat = make_pbr_material("LipidTail", "#FEF3C7", roughness=0.55, alpha=0.72)
    psii_mat = make_pbr_material("PSII_Complex", "#15803D", roughness=0.25, coat=0.35, emission_hex="#22C55E", emission_strength=0.25)
    water_split_mat = make_pbr_material("MnCluster", "#0284C7", roughness=0.22, emission_hex="#38BDF8", emission_strength=0.65)
    etc_mat = make_pbr_material("CytochromeB6f", "#7C3AED", roughness=0.28, coat=0.25)
    psi_mat = make_pbr_material("PSI_Complex", "#0D9488", roughness=0.25, coat=0.35, emission_hex="#2DD4BF", emission_strength=0.25)
    atp_mat = make_pbr_material("ATPSynthase", "#EA580C", roughness=0.26, coat=0.35, emission_hex="#FB923C", emission_strength=0.22)
    nadph_mat = make_pbr_material("NADPHMat", "#2563EB", roughness=0.22, emission_hex="#60A5FA", emission_strength=0.55)
    electron_mat = make_pbr_material("ElectronSpark", "#FDE047", roughness=0.1, emission_hex="#FACC15", emission_strength=2.2)
    proton_mat = make_pbr_material("ProtonHPlus", "#F43F5E", roughness=0.18, emission_hex="#FB7185", emission_strength=1.2)
    o2_mat = make_pbr_material("OxygenRelease", "#34D399", roughness=0.15, emission_hex="#6EE7B7", emission_strength=1.0)

    # 1. THYLAKOID PHOSPHOLIPID BILAYER (horizontal membrane at Z = 0; Stroma above Z > 0, Lumen below Z < 0)
    bilayer_parts = []
    bilayer_parts.append(add_box("bilayer_core", size=(5.6, 1.05, 0.56), loc=(0, 0, 0), bevel=0.04, mat=lipid_tail_mat))
    for ix in range(18):
        x = -2.65 + ix * 0.31
        for iy in (-0.36, 0.0, 0.36):
            bilayer_parts.append(add_uv_sphere(f"lh_t_{ix}_{iy}", 0.085, loc=(x, iy, 0.34), segs=10, rings=8, mat=lipid_head_mat))
            bilayer_parts.append(add_uv_sphere(f"lh_b_{ix}_{iy}", 0.085, loc=(x, iy, -0.34), segs=10, rings=8, mat=lipid_head_mat))
    join_objects(bilayer_parts, "thylakoid_bilayer")

    # 2. PHOTOSYSTEM II (PSII) embedded at X = -1.95
    psii_body = add_cylinder("psii_body", 0.44, 1.18, loc=(-1.95, 0, 0.04), verts=22, mat=psii_mat)
    psii_ant = add_torus("psii_ant", 0.46, 0.065, loc=(-1.95, 0, 0.48), mat=psii_mat, maj_seg=24, min_seg=10)
    join_objects([psii_body, psii_ant], "psii")

    # 3. WATER-SPLITTING COMPLEX (Lumen side of PSII)
    add_uv_sphere("water_splitting", 0.24, loc=(-1.95, -0.12, -0.72), scale=(1.25, 0.9, 0.85), segs=16, rings=12, mat=water_split_mat)

    # 4. ELECTRON TRANSPORT CHAIN (PQ -> Cytochrome b6f -> PC) + animated electrons!
    etc_parent = bpy.data.objects.new("etc", None)
    bpy.context.collection.objects.link(etc_parent)
    pq = add_uv_sphere("pq_carrier", 0.16, loc=(-1.28, -0.18, 0.02), segs=14, rings=10, mat=etc_mat)
    cyt = add_cylinder("cyt_b6f", 0.36, 1.24, loc=(-0.62, 0, 0.0), verts=20, mat=etc_mat)
    pc = add_uv_sphere("pc_carrier", 0.15, loc=(0.05, -0.16, -0.52), segs=14, rings=10, mat=etc_mat)
    etc_mesh = join_objects([pq, cyt, pc], "etc_proteins")
    etc_mesh.parent = etc_parent

    e_path = [
        (-1.95, -0.25, -0.55),
        (-1.95, -0.25, 0.45),
        (-1.28, -0.28, 0.05),
        (-0.62, -0.28, 0.02),
        (0.05, -0.28, -0.52),
        (0.68, -0.25, 0.45),
        (1.22, -0.22, 0.82),
    ]
    for k in range(4):
        el = add_uv_sphere(f"electron_{k}", 0.075, mat=electron_mat, segs=10, rings=8)
        el.parent = etc_parent
        keyframe_loop_path(el, e_path, phase_offset=k / 4.0, scale_val=1.0)

    # 5. PHOTOSYSTEM I (PSI) embedded at X = 0.68
    psi_body = add_cylinder("psi_body", 0.42, 1.16, loc=(0.68, 0, 0.06), verts=22, mat=psi_mat)
    psi_ant = add_torus("psi_ant", 0.44, 0.06, loc=(0.68, 0, 0.48), mat=psi_mat, maj_seg=24, min_seg=10)
    join_objects([psi_body, psi_ant], "psi")

    # 6. NADPH PRODUCTION (Ferredoxin + NADP+ Reductase on stroma side of PSI)
    fd = add_uv_sphere("ferredoxin", 0.17, loc=(1.08, -0.10, 0.72), segs=14, rings=10, mat=nadph_mat)
    fnr = add_cylinder("nadp_reductase", 0.24, 0.48, loc=(1.34, 0, 0.68), verts=16, mat=nadph_mat)
    join_objects([fd, fnr], "nadph_production")

    # 7. ATP SYNTHASE (Rotating F0-F1 molecular turbine at X = 2.15)
    atp_parent = bpy.data.objects.new("atp_synthase", None)
    bpy.context.collection.objects.link(atp_parent)
    f0 = add_cylinder("atp_f0", 0.30, 0.84, loc=(2.15, 0, -0.04), verts=18, mat=atp_mat)
    stalk = add_cylinder("atp_stalk", 0.12, 0.56, loc=(2.15, 0, 0.58), verts=14, mat=atp_mat)
    f1_parts = [f0, stalk]
    for k in range(6):
        ang = (k / 6.0) * 2.0 * math.pi
        lobe = add_uv_sphere(f"f1_lobe_{k}", 0.18, loc=(2.15 + math.cos(ang) * 0.24, math.sin(ang) * 0.24, 0.98), scale=(0.9, 0.9, 1.25), segs=12, rings=8, mat=atp_mat)
        f1_parts.append(lobe)
    atp_rotor = join_objects(f1_parts, "atp_rotor")
    # Pivot cleanly around ATP synthase axis
    bpy.context.scene.cursor.location = (2.15, 0, 0.4)
    bpy.ops.object.select_all(action="DESELECT")
    atp_rotor.select_set(True)
    bpy.context.view_layer.objects.active = atp_rotor
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    atp_rotor.parent = atp_parent
    # Spin 2 full rotations per loop!
    atp_rotor.rotation_mode = "XYZ"
    for s in range(9):
        frac = s / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        atp_rotor.rotation_euler = (0, 0, frac * 2.0 * 2.0 * math.pi)
        atp_rotor.keyframe_insert(data_path="rotation_euler", frame=f)

    # 8. PROTON GRADIENT (H+ pumped into lumen via Cyt b6f & flowing back up through ATP synthase!)
    h_parent = bpy.data.objects.new("proton_gradient", None)
    bpy.context.collection.objects.link(h_parent)
    for k in range(4):
        hp = add_uv_sphere(f"h_pump_{k}", 0.068, mat=proton_mat, segs=10, rings=8)
        hp.parent = h_parent
        keyframe_loop_path(
            hp,
            [(-0.62, -0.35, 0.95), (-0.62, -0.35, 0.0), (-0.62, -0.35, -1.02), (0.80, -0.30, -1.08), (2.15, -0.28, -0.88), (2.15, -0.28, 0.05), (2.15, -0.28, 1.28)],
            phase_offset=k / 4.0,
            scale_val=1.0,
        )

    # 9. OXYGEN RELEASE (O2 bubbles drifting out from water-splitting complex)
    o2_parent = bpy.data.objects.new("oxygen_release", None)
    bpy.context.collection.objects.link(o2_parent)
    for k in range(3):
        ob = add_uv_sphere(f"o2_rel_{k}", 0.095, mat=o2_mat, segs=12, rings=8)
        ob.parent = o2_parent
        keyframe_loop_path(
            ob,
            [(-1.95, -0.20, -0.80), (-2.35, -0.38, -1.05), (-2.65, -0.45, -1.35)],
            phase_offset=k / 3.0,
            scale_val=1.0,
        )

    export_glb("thylakoid-reactions.glb")


def main():
    builders = [
        build_living_plant,
        build_plant_water_transport,
        build_leaf_cross_section,
        build_chloroplast_3d,
        build_stomata_closeup,
        build_thylakoid_reactions,
    ]
    for fn in builders:
        print(f"Building {fn.__name__}...")
        fn()
    print(f"All {len(builders)} Photosynthesis Blender 3D GLB assets built in {OUT_DIR}")


if __name__ == "__main__":
    main()
