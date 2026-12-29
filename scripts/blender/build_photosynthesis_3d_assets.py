"""Reproducible Blender 5.3 (`bpy` / `bmesh`) Botanical 3D Asset Pipeline for Photosynthesis.

Authored and visually verified via the official Blender MCP server in live Blender 5.3.1.
Builds 6 anatomically and macromolecularly accurate, PBR-shaded, keyframe-animated glTF 2.0
(`.glb`) biological models for EduX's real-time React Three Fiber labs:

  1. chloroplast-3d.glb        (NCERT Fig. 11.2: Boolean-sculpted biconvex double-membrane cutaway,
                                stroma matrix with starch granules, plastoglobules, 70S ribosomes,
                                circular cpDNA, 7 multi-disc grana stacks, flat stromal lamellae
                                ribbon sheets, LHC pigment arrays & incoming photons)
  2. leaf-cross-section.glb    (Dicot leaf histological block: cell-domed waxy cuticle, vacuolated
                                upper/lower epidermis, 30 columnar palisade mesophyll cells with
                                central vacuoles & peripheral chloroplasts, interconnected spongy
                                mesophyll network around air spaces, 14-cell bundle sheath collar,
                                hollow adaxial xylem & abaxial phloem sieve tubes, flush horizontal
                                kidney-bean guard cells & stomatal gas stream)
  3. thylakoid-reactions.glb   (NCERT Fig. 11.7: Curved dual-leaflet phospholipid bilayer wrapping
                                transmembrane proteins, dimeric PS II + LHCII trimers, lumenal
                                Mn4CaO5 OEC + diatomic O2 release, mobile PQ, dimeric Cyt b6f,
                                lumenal PC, PS I + LHCI crescent, stromal Fd + bilobed FNR, and
                                macromolecular rotary CF0-CF1 ATP synthase + H+ proton gradient)
  4. stomata-closeup.glb       (SEM-accurate sinuous Voronoi jigsaw epidermal sheet, deep stomatal
                                pore cavity, paired kidney guard cells with ventral cuticular lips,
                                radial cellulose microfibril hoops & internal chloroplasts, plus
                                CPK 3D triatomic CO2, diatomic O2 & bent 104.5-deg H2O streams)
  5. living-plant.glb          (Cutaway soil terrarium exposing taproot, branching lateral roots &
                                root hairs, herbaceous stem with nodes & axillary buds, 6 spiral-
                                phyllotaxis serrated reticulate-veined dicot leaves, 5-merous flower
                                with sepals/petals/pistil/10 stamens, and translucent hexagonal
                                plant cell + biconvex chloroplast callout)
  6. plant-water-transport.glb (Front-cutaway soil loam horizon with mineral grains & capillary
                                water menisci, epidermal root hairs, longitudinal cutaway root
                                cortex + Casparian strip endodermis + root cap, open-front stem
                                cutaway, annular-ringed lignified xylem conduits, serrated leaves,
                                and ascending bent H2O triads + stomatal transpiration stream)

Run headless with Blender 5.3:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender/build_photosynthesis_3d_assets.py
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

OUT_DIR = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "models"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FPS = 30
LOOP_FRAMES = 120


def reset_scene() -> None:
    """Clear scene objects & orphan datablocks cleanly without resetting Blender addon state."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in (
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.curves,
        bpy.data.actions,
        bpy.data.lights,
        bpy.data.cameras,
    ):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = LOOP_FRAMES
    scene.frame_current = 1


def hex_rgba(h: str, a: float = 1.0):
    h = h.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], a)


def make_mat(
    name: str,
    color_hex: str,
    *,
    roughness: float = 0.38,
    metallic: float = 0.0,
    coat: float = 0.0,
    coat_roughness: float = 0.12,
    subsurface: float = 0.0,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = hex_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    if "Subsurface Weight" in bsdf.inputs and subsurface > 0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
    if emission_hex and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            try:
                mat.blend_method = "BLEND"
            except Exception:
                pass
    mat.diffuse_color = hex_rgba(color_hex, alpha)
    return mat


def smooth_obj(obj) -> None:
    if obj.type == "MESH" and obj.data.polygons:
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        obj.data.update()


def assign_mat(obj, mat) -> None:
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def join_objs(objs: list, name: str):
    valid = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in valid:
        o.select_set(True)
    bpy.context.view_layer.objects.active = valid[0]
    if len(valid) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = name
    res.data.name = f"{name}_mesh"
    return res


def create_tube(name: str, points: list[tuple[float, float, float]], radii: list[float], mat, segs: int = 12):
    mesh = bpy.data.meshes.new(f"{name}_m")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    rings = []
    n = len(points)
    prev_up = Vector((0, 1, 0))
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tang = (Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tang = (p - Vector(points[i - 1])).normalized()
        else:
            tang = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        if tang.length < 1e-6:
            tang = Vector((0, 0, 1))
        ref = Vector((1, 0, 0)) if abs(tang.dot(prev_up)) > 0.92 else prev_up
        side = tang.cross(ref).normalized()
        up = side.cross(tang).normalized()
        prev_up = up
        r = radii[i]
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2.0 * math.pi
            ring.append(bm.verts.new(p + (side * math.cos(ang) + up * math.sin(ang)) * r))
        rings.append(ring)
    for i in range(n - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bm.to_mesh(mesh)
    bm.free()
    smooth_obj(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def transform_apply(obj, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)) -> None:
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def keyframe_loop(obj, waypoints: list[tuple[float, float, float]], phase: float = 0.0, steps: int = 20, edge_mult: float = 7.5) -> None:
    n = len(waypoints)
    for s in range(steps + 1):
        frac = ((s / steps) + phase) % 1.0
        f = int(round(1 + (s / steps) * (LOOP_FRAMES - 1)))
        idx_f = frac * (n - 1)
        i0 = min(n - 2, int(idx_f))
        pos = Vector(waypoints[i0]).lerp(Vector(waypoints[i0 + 1]), idx_f - i0)
        sc = max(0.02, min(frac * edge_mult, (1.0 - frac) * edge_mult, 1.0))
        obj.location = pos
        obj.scale = (sc, sc, sc)
        obj.keyframe_insert(data_path="location", frame=f)
        obj.keyframe_insert(data_path="scale", frame=f)


def keyframe_sway(obj, ax: float = 0.02, ay: float = 0.016) -> None:
    base = list(obj.rotation_euler)
    for step in range(9):
        frac = step / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        ang = frac * 2.0 * math.pi
        obj.rotation_euler = (base[0] + math.sin(ang) * ax, base[1] + math.cos(ang) * ay, base[2])
        obj.keyframe_insert(data_path="rotation_euler", frame=f)


def export_glb(filename: str) -> Path:
    for o in list(bpy.data.objects):
        if o.name.startswith("_preview") or o.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(o, do_unlink=True)
    out_path = OUT_DIR / filename
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_materials="EXPORT",
        export_apply=False,
    )
    print(f"[Blender MCP Botanical Pipeline] Exported {out_path.name} ({out_path.stat().st_size / 1024.0:.1f} KB)")
    return out_path


# ==============================================================================
# 1. THE CHLOROPLAST — NCERT FIG. 11.2 ULTRASTRUCTURE (chloroplast-3d.glb)
# Parts: outer_membrane, inner_membrane, stroma, grana, thylakoids,
#        thylakoid_membrane, photosynthetic_pigments
# ==============================================================================
def build_chloroplast_3d() -> None:
    reset_scene()

    def build_cutaway_shell(name, rx, ry, rz, thickness, cut_z_top, cut_y_front, mat):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=36, radius=1.0, location=(0, 0, 0))
        shell = bpy.context.active_object
        shell.name = name
        bm = bmesh.new()
        bm.from_mesh(shell.data)
        for v in bm.verts:
            x, y, z = v.co.x, v.co.y, v.co.z
            r_xy = math.sqrt(x * x + y * y)
            lens_taper = 1.0 - 0.14 * (r_xy**2)
            v.co.x = x * rx
            v.co.y = y * ry
            v.co.z = z * rz * max(0.55, lens_taper)
        bm.to_mesh(shell.data)
        bm.free()

        sol = shell.modifiers.new("Solidify", "SOLIDIFY")
        sol.thickness = thickness
        sol.offset = -1.0
        bpy.context.view_layer.objects.active = shell
        bpy.ops.object.modifier_apply(modifier=sol.name)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, cut_y_front - 1.55, cut_z_top + 1.15))
        cutter = bpy.context.active_object
        cutter.scale = (5.4, 3.3, 2.5)
        cutter.rotation_euler = (math.radians(16), 0, 0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

        boolean = shell.modifiers.new("Cutaway", "BOOLEAN")
        boolean.operation = "DIFFERENCE"
        boolean.solver = "EXACT"
        boolean.object = cutter
        bpy.context.view_layer.objects.active = shell
        bpy.ops.object.modifier_apply(modifier=boolean.name)
        bpy.data.objects.remove(cutter, do_unlink=True)

        bev = shell.modifiers.new("RimBevel", "BEVEL")
        bev.width = 0.015
        bev.segments = 2
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(42)
        bpy.context.view_layer.objects.active = shell
        bpy.ops.object.modifier_apply(modifier=bev.name)

        smooth_obj(shell)
        assign_mat(shell, mat)
        return shell

    outer_mat = make_mat("ChlOuterEnvelope", "#4A7C38", roughness=0.34, coat=0.32, subsurface=0.15)
    inner_mat = make_mat("ChlInnerEnvelope", "#6E9E4F", roughness=0.38, coat=0.20, subsurface=0.12)
    stroma_gel_mat = make_mat("ChlStromaMatrix", "#B9D8A2", roughness=0.18, coat=0.4, alpha=0.34)
    thyl_disc_mat = make_mat("ThylakoidMembraneDisc", "#236B33", roughness=0.26, coat=0.35, subsurface=0.08)
    thyl_featured_mat = make_mat("ThylakoidFeatured", "#2D823F", roughness=0.24, coat=0.4)
    lamella_sheet_mat = make_mat("StromalLamellaSheet", "#3B8E4A", roughness=0.30, coat=0.25)
    starch_mat = make_mat("StarchGranuleIvory", "#F4EFE0", roughness=0.30, coat=0.22, subsurface=0.25)
    lipid_mat = make_mat("PlastoglobuleAmber", "#D98A1C", roughness=0.12, coat=0.85)
    ribo_mat = make_mat("Ribosome70S", "#2D4A36", roughness=0.45)
    dna_mat = make_mat("ChloroplastCircularDNA", "#74B882", roughness=0.35, emission_hex="#86EFAC", emission_strength=0.18)
    pigment_mat = make_mat("PhotosystemAntenna", "#D4E83A", roughness=0.18, coat=0.5, emission_hex="#C5E000", emission_strength=0.55)
    photon_mat = make_mat("SunlightPhoton", "#FACC15", roughness=0.1, emission_hex="#FDE047", emission_strength=1.4)

    build_cutaway_shell("outer_membrane", rx=2.55, ry=1.52, rz=1.12, thickness=0.085, cut_z_top=-0.10, cut_y_front=0.42, mat=outer_mat)
    build_cutaway_shell("inner_membrane", rx=2.41, ry=1.39, rz=0.99, thickness=0.065, cut_z_top=-0.14, cut_y_front=0.38, mat=inner_mat)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0, location=(0, 0.02, -0.34))
    stroma_pool = bpy.context.active_object
    stroma_pool.scale = (2.22, 1.24, 0.44)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm = bmesh.new()
    bm.from_mesh(stroma_pool.data)
    for v in bm.verts:
        if v.co.z > -0.16:
            v.co.z = -0.16 + (v.co.z + 0.16) * 0.08
    bm.to_mesh(stroma_pool.data)
    bm.free()
    smooth_obj(stroma_pool)
    assign_mat(stroma_pool, stroma_gel_mat)

    stroma_parts = [stroma_pool]
    for idx, (loc, rot_z, sc) in enumerate([
        ((-0.82, -0.06, -0.06), 0.38, (0.42, 0.24, 0.19)),
        ((0.78, 0.12, -0.04), -0.32, (0.38, 0.22, 0.17)),
    ]):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=1.0, location=loc, rotation=(0.12, 0, rot_z))
        sg = bpy.context.active_object
        sg.name = f"starch_grain_{idx}"
        sg.scale = sc
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(sg)
        assign_mat(sg, starch_mat)
        stroma_parts.append(sg)

    for lx, ly, lz, lr in [
        (-1.42, -0.36, -0.08, 0.088), (-1.28, -0.48, -0.14, 0.058),
        (0.08, -0.56, -0.10, 0.095), (0.24, -0.62, -0.15, 0.054),
        (1.42, -0.22, -0.09, 0.082), (1.55, -0.30, -0.14, 0.052),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=lr, location=(lx, ly, lz))
        ld = bpy.context.active_object
        smooth_obj(ld)
        assign_mat(ld, lipid_mat)
        stroma_parts.append(ld)

    for rc in [
        (-1.72, -0.10, -0.13), (-1.62, -0.22, -0.14), (-1.54, -0.06, -0.13),
        (-0.95, -0.52, -0.14), (-0.82, -0.58, -0.14), (-0.42, -0.48, -0.13),
        (0.55, -0.46, -0.13), (0.68, -0.52, -0.14), (1.12, -0.44, -0.13),
        (1.68, 0.05, -0.12), (-0.15, 0.36, -0.12), (0.85, 0.56, -0.11),
        (-1.05, 0.48, -0.12), (0.32, -0.15, -0.14), (-0.38, 0.14, -0.13),
    ]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.026, location=rc)
        rb = bpy.context.active_object
        smooth_obj(rb)
        assign_mat(rb, ribo_mat)
        stroma_parts.append(rb)

    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=8, major_radius=0.16, minor_radius=0.012, location=(-0.18, -0.36, -0.12), rotation=(0.15, -0.1, 0.4))
    cpdna = bpy.context.active_object
    smooth_obj(cpdna)
    assign_mat(cpdna, dna_mat)
    stroma_parts.append(cpdna)
    join_objs(stroma_parts, "stroma")

    def make_thylakoid_disc(name, loc, radius=0.30, height=0.058, mat=thyl_disc_mat):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=height, location=loc)
        d = bpy.context.active_object
        d.name = name
        bev = d.modifiers.new("CisternaEdge", "BEVEL")
        bev.width = height * 0.42
        bev.segments = 3
        bpy.context.view_layer.objects.active = d
        bpy.ops.object.modifier_apply(modifier=bev.name)
        smooth_obj(d)
        assign_mat(d, mat)
        return d

    grana_specs = [
        (-1.48, 0.14, -0.28, 8, 0.28),
        (-0.92, 0.56, -0.24, 9, 0.29),
        (-0.36, -0.08, -0.32, 10, 0.31),
        (-0.08, 0.64, -0.22, 9, 0.30),
        (0.46, -0.22, -0.30, 8, 0.29),
        (0.92, 0.48, -0.24, 9, 0.30),
        (1.46, 0.08, -0.28, 7, 0.27),
    ]
    grana_objs, thylakoid_objs = [], []
    for gi, (gx, gy, gz0, count, rad) in enumerate(grana_specs):
        for di in range(count):
            dz = gz0 + di * 0.072
            is_feat = gi == 2 and di >= count - 3
            disc = make_thylakoid_disc(
                f"granum_{gi}_disc_{di}",
                loc=(gx, gy, dz),
                radius=rad * (0.97 if di in (0, count - 1) else 1.0),
                height=0.056,
                mat=thyl_featured_mat if is_feat else thyl_disc_mat,
            )
            (thylakoid_objs if is_feat else grana_objs).append(disc)
    join_objs(grana_objs, "grana")
    join_objs(thylakoid_objs, "thylakoids")

    def make_lamella_ribbon(name, p0, p1, width=0.19, thickness=0.024):
        v0, v1 = Vector(p0), Vector(p1)
        mid = (v0 + v1) * 0.5
        diff = v1 - v0
        length = diff.length
        yaw = math.atan2(diff.y, diff.x)
        pitch = -math.asin(max(-1.0, min(1.0, diff.z / max(1e-5, length))))
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=mid)
        rib = bpy.context.active_object
        rib.name = name
        rib.scale = (length, width, thickness)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        rib.rotation_euler = (0, pitch, yaw)
        bev = rib.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.009
        bev.segments = 2
        bpy.context.view_layer.objects.active = rib
        bpy.ops.object.modifier_apply(modifier=bev.name)
        smooth_obj(rib)
        assign_mat(rib, lamella_sheet_mat)
        return rib

    bridge_pairs = [
        ((-1.48, 0.14, -0.06), (-0.36, -0.08, -0.03), 0.18),
        ((-1.48, 0.14, 0.15), (-0.92, 0.56, 0.18), 0.17),
        ((-0.92, 0.56, 0.04), (-0.36, -0.08, 0.04), 0.19),
        ((-0.92, 0.56, 0.26), (-0.08, 0.64, 0.26), 0.18),
        ((-0.36, -0.08, 0.11), (0.46, -0.22, 0.08), 0.20),
        ((-0.36, -0.08, 0.26), (-0.08, 0.64, 0.19), 0.18),
        ((-0.08, 0.64, 0.12), (0.92, 0.48, 0.12), 0.19),
        ((0.46, -0.22, -0.02), (1.46, 0.08, -0.02), 0.18),
        ((0.46, -0.22, 0.16), (0.92, 0.48, 0.22), 0.17),
        ((0.92, 0.48, 0.05), (1.46, 0.08, 0.05), 0.17),
    ]
    join_objs([make_lamella_ribbon(f"lamella_{i}", a, b, w) for i, (a, b, w) in enumerate(bridge_pairs)], "thylakoid_membrane")

    pig_parent = bpy.data.objects.new("photosynthetic_pigments", None)
    bpy.context.collection.objects.link(pig_parent)
    lhc_anchors = [
        (-0.36, -0.08, 0.36), (-0.50, -0.20, 0.36), (-0.22, -0.18, 0.36),
        (0.46, -0.22, 0.24), (0.36, -0.34, 0.24),
        (-1.48, 0.14, 0.26), (0.92, 0.48, 0.37), (-0.08, 0.64, 0.39),
    ]
    lhc_clusters = []
    for loc in lhc_anchors:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.042, location=loc)
        p = bpy.context.active_object
        p.scale = (1.15, 1.15, 0.65)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(p)
        assign_mat(p, pigment_mat)
        lhc_clusters.append(p)
    lhc_mesh = join_objs(lhc_clusters, "lhc_antenna_arrays")
    lhc_mesh.parent = pig_parent

    for k in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.045)
        ph = bpy.context.active_object
        ph.name = f"photon_wave_{k}"
        smooth_obj(ph)
        assign_mat(ph, photon_mat)
        ph.parent = pig_parent
        tgt = Vector(lhc_anchors[k * 2])
        start = tgt + Vector((-0.45, -0.95, 0.95))
        keyframe_loop(ph, [tuple(start), tuple(tgt)], phase=k / 3.0, steps=16, edge_mult=7.0)

    export_glb("chloroplast-3d.glb")


# ==============================================================================
# 2. DICOT LEAF HISTOLOGICAL BLOCK (leaf-cross-section.glb)
# Parts: cuticle, upper_epidermis, palisade_mesophyll, spongy_mesophyll,
#        air_spaces, vein, xylem, phloem, lower_epidermis, guard_cells, stomata
# ==============================================================================
def build_leaf_cross_section() -> None:
    reset_scene()

    def make_hollow_tube(name, radius, wall_t, length, loc, rot_x90=True, mat=None, verts=22):
        mesh = bpy.data.meshes.new(f"{name}_m")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        r_out = radius
        r_in = max(0.015, radius - wall_t)
        half = length * 0.5
        rings = []
        for y_val in (-half, half):
            outer_ring, inner_ring = [], []
            for i in range(verts):
                a = (i / verts) * 2.0 * math.pi
                ca, sa = math.cos(a), math.sin(a)
                if rot_x90:
                    outer_ring.append(bm.verts.new((loc[0] + ca * r_out, loc[1] + y_val, loc[2] + sa * r_out)))
                    inner_ring.append(bm.verts.new((loc[0] + ca * r_in, loc[1] + y_val, loc[2] + sa * r_in)))
                else:
                    outer_ring.append(bm.verts.new((loc[0] + ca * r_out, loc[1] + sa * r_out, loc[2] + y_val)))
                    inner_ring.append(bm.verts.new((loc[0] + ca * r_in, loc[1] + sa * r_in, loc[2] + y_val)))
            rings.append((outer_ring, inner_ring))
        (o0, i0), (o1, i1) = rings
        for k in range(verts):
            kn = (k + 1) % verts
            bm.faces.new((o0[k], o0[kn], o1[kn], o1[k]))
            bm.faces.new((i0[k], i1[k], i1[kn], i0[kn]))
            bm.faces.new((o0[kn], o0[k], i0[k], i0[kn]))
            bm.faces.new((o1[k], o1[kn], i1[kn], i1[k]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(obj)
        if mat:
            assign_mat(obj, mat)
        return obj

    cuticle_mat = make_mat("WaxyCuticleSheet", "#D8ECB8", roughness=0.10, coat=0.92, coat_roughness=0.08, alpha=0.55)
    epi_wall_mat = make_mat("EpidermalCellWall", "#C2DCAC", roughness=0.32, coat=0.2, coat_roughness=0.08, alpha=0.82)
    epi_lumen_mat = make_mat("EpidermalVacuole", "#E6F0DC", roughness=0.22, alpha=0.55)
    pal_wall_mat = make_mat("PalisadeCellBody", "#5D9B42", roughness=0.34, subsurface=0.15, alpha=0.86)
    pal_vac_mat = make_mat("PalisadeVacuole", "#CFE6BC", roughness=0.22, alpha=0.65)
    chl_lentil_mat = make_mat("ChloroplastBody", "#23682B", roughness=0.26, coat=0.25, coat_roughness=0.08)
    spongy_mat = make_mat("SpongyChlorenchyma", "#6AA84F", roughness=0.38, subsurface=0.14)
    air_chamber_mat = make_mat("SubStomatalAir", "#D4ECF7", roughness=0.20, alpha=0.24)
    sheath_mat = make_mat("BundleSheathCollar", "#9AC47C", roughness=0.36, subsurface=0.1)
    xylem_mat = make_mat("XylemTrachearyVessel", "#4F83B8", roughness=0.28, coat=0.25, coat_roughness=0.08)
    phloem_mat = make_mat("PhloemSieveTube", "#D69E4E", roughness=0.34, coat=0.18, coat_roughness=0.08)
    guard_mat = make_mat("GuardCellTurgid", "#488E38", roughness=0.28, coat=0.32, coat_roughness=0.08)
    stoma_gas_mat = make_mat("StomatalGasFlow", "#5BB5E5", roughness=0.18, emission_hex="#7DD3FC", emission_strength=0.45, alpha=0.78)

    mesh_cut = bpy.data.meshes.new("cuticle_m")
    cut_obj = bpy.data.objects.new("cuticle", mesh_cut)
    bpy.context.collection.objects.link(cut_obj)
    bm = bmesh.new()
    nx, ny = 36, 16
    W, D = 4.4, 1.84
    top_g, bot_g = [], []
    for ix in range(nx + 1):
        x = -W * 0.5 + (ix / nx) * W
        t_row, b_row = [], []
        for iy in range(ny + 1):
            y = -D * 0.5 + (iy / ny) * D
            dome = 0.024 * abs(math.cos((x / 0.55) * math.pi)) * abs(math.cos((y / 0.61) * math.pi))
            z_base = 1.25 + dome
            t_row.append(bm.verts.new((x, y, z_base + 0.065)))
            b_row.append(bm.verts.new((x, y, z_base)))
        top_g.append(t_row)
        bot_g.append(b_row)
    for ix in range(nx):
        for iy in range(ny):
            bm.faces.new((top_g[ix][iy], top_g[ix + 1][iy], top_g[ix + 1][iy + 1], top_g[ix][iy + 1]))
            bm.faces.new((bot_g[ix][iy], bot_g[ix][iy + 1], bot_g[ix + 1][iy + 1], bot_g[ix + 1][iy]))
    for ix in range(nx):
        bm.faces.new((top_g[ix][0], bot_g[ix][0], bot_g[ix + 1][0], top_g[ix + 1][0]))
        bm.faces.new((top_g[ix][ny], top_g[ix + 1][ny], bot_g[ix + 1][ny], bot_g[ix][ny]))
    for iy in range(ny):
        bm.faces.new((top_g[0][iy], top_g[0][iy + 1], bot_g[0][iy + 1], bot_g[0][iy]))
        bm.faces.new((top_g[nx][iy], bot_g[nx][iy], bot_g[nx][iy + 1], top_g[nx][iy + 1]))
    bm.to_mesh(mesh_cut)
    bm.free()
    smooth_obj(cut_obj)
    assign_mat(cut_obj, cuticle_mat)

    ue_objs = []
    for ix in range(8):
        for iy in range(3):
            x = -1.925 + ix * 0.55
            y = -0.61 + iy * 0.61
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, 1.10))
            cell = bpy.context.active_object
            cell.scale = (0.535, 0.595, 0.28)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            bev = cell.modifiers.new("B", "BEVEL")
            bev.width = 0.048
            bev.segments = 3
            bpy.context.view_layer.objects.active = cell
            bpy.ops.object.modifier_apply(modifier=bev.name)
            smooth_obj(cell)
            assign_mat(cell, epi_wall_mat)
            ue_objs.append(cell)
            if iy == 0:
                bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y - 0.16, 1.10))
                vac = bpy.context.active_object
                vac.scale = (0.39, 0.29, 0.18)
                bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
                b2 = vac.modifiers.new("B", "BEVEL")
                b2.width = 0.04
                b2.segments = 2
                bpy.context.view_layer.objects.active = vac
                bpy.ops.object.modifier_apply(modifier=b2.name)
                smooth_obj(vac)
                assign_mat(vac, epi_lumen_mat)
                ue_objs.append(vac)
    join_objs(ue_objs, "upper_epidermis")

    pal_objs = []
    for ix in range(10):
        for iy in range(3):
            x = -1.98 + ix * 0.44
            y = -0.60 + iy * 0.60
            over_vein = 0.18 < x < 1.38
            h_cell = 0.64 if over_vein else 0.88
            z_c = 0.94 - h_cell * 0.5
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, z_c))
            pc = bpy.context.active_object
            pc.scale = (0.422, 0.575, h_cell)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            bev = pc.modifiers.new("B", "BEVEL")
            bev.width = 0.105
            bev.segments = 4
            bpy.context.view_layer.objects.active = pc
            bpy.ops.object.modifier_apply(modifier=bev.name)
            smooth_obj(pc)
            assign_mat(pc, pal_wall_mat)
            pal_objs.append(pc)
            if iy == 0:
                bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.11, depth=h_cell * 0.66, location=(x, y - 0.22, z_c))
                pvac = bpy.context.active_object
                pvac.scale = (1.0, 0.5, 1.0)
                bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
                smooth_obj(pvac)
                assign_mat(pvac, pal_vac_mat)
                pal_objs.append(pvac)
                n_chl = 3 if over_vein else 4
                for ci in range(n_chl):
                    cz = (z_c - h_cell * 0.32) + (ci / max(1, n_chl - 1)) * (h_cell * 0.64)
                    for side in (-1, 1):
                        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.044, location=(x + side * 0.145, y - 0.25, cz))
                        ch = bpy.context.active_object
                        ch.scale = (0.65, 0.55, 1.35)
                        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
                        smooth_obj(ch)
                        assign_mat(ch, chl_lentil_mat)
                        pal_objs.append(ch)
    join_objs(pal_objs, "palisade_mesophyll")

    vx, vz = 0.78, -0.22
    sheath_objs = []
    for k in range(14):
        a = (k / 14.0) * 2.0 * math.pi
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.145, depth=1.82, location=(vx + math.cos(a) * 0.58, 0.0, vz + math.sin(a) * 0.56), rotation=(math.radians(90), 0, 0))
        bsc = bpy.context.active_object
        bev = bsc.modifiers.new("B", "BEVEL")
        bev.width = 0.035
        bev.segments = 2
        bpy.context.view_layer.objects.active = bsc
        bpy.ops.object.modifier_apply(modifier=bev.name)
        smooth_obj(bsc)
        assign_mat(bsc, sheath_mat)
        sheath_objs.append(bsc)
    join_objs(sheath_objs, "vein")

    xylem_specs = [
        (-0.24, 0.16, 0.125), (0.0, 0.22, 0.135), (0.24, 0.16, 0.125),
        (-0.14, 0.01, 0.105), (0.14, 0.01, 0.105), (0.0, 0.36, 0.085),
        (-0.32, 0.02, 0.078), (0.32, 0.02, 0.078),
    ]
    join_objs(
        [make_hollow_tube(f"xylem_v_{i}", r, wall_t=r * 0.28, length=1.84, loc=(vx + ox, 0.0, vz + oz), rot_x90=True, mat=xylem_mat) for i, (ox, oz, r) in enumerate(xylem_specs)],
        "xylem",
    )

    phloem_specs = [
        (-0.22, -0.15, 0.088), (-0.06, -0.16, 0.092), (0.11, -0.15, 0.092), (0.26, -0.14, 0.084),
        (-0.15, -0.30, 0.084), (0.02, -0.32, 0.088), (0.18, -0.29, 0.082),
    ]
    phl_objs = []
    for i, (ox, oz, r) in enumerate(phloem_specs):
        phl_objs.append(make_hollow_tube(f"phloem_v_{i}", r, wall_t=r * 0.24, length=1.84, loc=(vx + ox, 0.0, vz + oz), rot_x90=True, mat=phloem_mat))
        if i % 2 == 0:
            bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r * 0.78, depth=0.02, location=(vx + ox, -0.89, vz + oz), rotation=(math.radians(90), 0, 0))
            sp_disc = bpy.context.active_object
            assign_mat(sp_disc, phloem_mat)
            phl_objs.append(sp_disc)
    join_objs(phl_objs, "phloem")

    spongy_nodes = [
        (-1.88, -0.58, -0.12, 0.23), (-1.38, -0.58, -0.06, 0.22), (-0.84, -0.58, -0.18, 0.23), (-0.28, -0.58, -0.08, 0.21),
        (-1.82, -0.58, -0.56, 0.22), (-1.18, -0.58, -0.52, 0.22), (-0.54, -0.58, -0.62, 0.21),
        (-1.56, -0.58, -0.88, 0.20), (0.38, -0.58, -0.92, 0.19),
        (1.66, -0.58, -0.12, 0.23), (1.96, -0.58, -0.45, 0.22), (1.58, -0.58, -0.68, 0.22), (1.88, -0.58, -0.88, 0.20),
        (-1.82, 0.02, -0.22, 0.25), (-1.15, 0.04, -0.34, 0.25), (-0.45, 0.02, -0.30, 0.24), (1.72, 0.02, -0.28, 0.25), (1.68, 0.02, -0.78, 0.23),
        (-1.85, 0.58, -0.18, 0.24), (-1.25, 0.58, -0.28, 0.24), (-0.62, 0.58, -0.24, 0.23), (-1.52, 0.58, -0.75, 0.23), (-0.75, 0.58, -0.78, 0.22),
        (1.68, 0.58, -0.22, 0.24), (1.82, 0.58, -0.74, 0.23),
    ]
    sp_objs = []
    for sx, sy, sz, sr in spongy_nodes:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=sr, location=(sx, sy, sz))
        scell = bpy.context.active_object
        scell.scale = (1.18, 1.05, 0.92)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(scell)
        assign_mat(scell, spongy_mat)
        sp_objs.append(scell)
        if sy < -0.4:
            for ca in (0.4, 2.2, 4.1):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.038, location=(sx + math.cos(ca) * sr * 0.6, sy - sr * 0.86, sz + math.sin(ca) * sr * 0.5))
                sch = bpy.context.active_object
                smooth_obj(sch)
                assign_mat(sch, chl_lentil_mat)
                sp_objs.append(sch)

    for i in range(len(spongy_nodes)):
        p0 = Vector(spongy_nodes[i][:3])
        for j in range(i + 1, len(spongy_nodes)):
            p1 = Vector(spongy_nodes[j][:3])
            dist = (p1 - p0).length
            if 0.34 < dist < 0.72:
                diff = p1 - p0
                bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.095, depth=dist * 0.85, location=(p0 + p1) * 0.5)
                arm = bpy.context.active_object
                arm.rotation_mode = "QUATERNION"
                arm.rotation_quaternion = diff.to_track_quat("Z", "Y")
                arm.rotation_mode = "XYZ"
                smooth_obj(arm)
                assign_mat(arm, spongy_mat)
                sp_objs.append(arm)
    join_objs(sp_objs, "spongy_mesophyll")

    air_objs = []
    for ax, ay, az, asc in [
        (-0.92, -0.25, -0.82, (0.45, 0.52, 0.28)),
        (-0.42, -0.20, -0.38, (0.34, 0.48, 0.25)),
        (1.28, -0.22, -0.86, (0.36, 0.48, 0.24)),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=1.0, location=(ax, ay, az))
        ao = bpy.context.active_object
        ao.scale = asc
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(ao)
        assign_mat(ao, air_chamber_mat)
        air_objs.append(ao)
    join_objs(air_objs, "air_spaces")

    le_objs = []
    stoma_xs = (-0.92, 1.28)
    for ix in range(9):
        x = -1.96 + ix * 0.49
        for iy in range(3):
            y = -0.61 + iy * 0.61
            if iy <= 1 and any(abs(x - sx) < 0.36 for sx in stoma_xs):
                continue
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, -1.16))
            cell = bpy.context.active_object
            cell.scale = (0.475, 0.595, 0.25)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            bev = cell.modifiers.new("B", "BEVEL")
            bev.width = 0.044
            bev.segments = 3
            bpy.context.view_layer.objects.active = cell
            bpy.ops.object.modifier_apply(modifier=bev.name)
            smooth_obj(cell)
            assign_mat(cell, epi_wall_mat)
            le_objs.append(cell)
    join_objs(le_objs, "lower_epidermis")

    def build_flush_guard_bean(name, sx, side):
        mesh = bpy.data.meshes.new(f"{name}_m")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        segs_len, segs_ring = 14, 12
        rings = []
        for i in range(segs_len + 1):
            t = i / segs_len
            ang = -0.46 * math.pi + t * 0.92 * math.pi
            cx = sx + side * (0.075 + 0.145 * math.cos(ang))
            cy = -0.30 + 0.42 * math.sin(ang)
            cz = -1.16
            r_xy = 0.085 + 0.045 * math.sin(t * math.pi)
            r_z = 0.115 * (0.72 + 0.28 * math.sin(t * math.pi))
            tang = Vector((-side * 0.145 * math.sin(ang), 0.42 * math.cos(ang), 0.0)).normalized()
            perp = Vector((tang.y, -tang.x, 0.0)).normalized()
            ring = [
                bm.verts.new(Vector((cx, cy, cz)) + perp * (math.cos((k / segs_ring) * 2.0 * math.pi) * r_xy) + Vector((0, 0, math.sin((k / segs_ring) * 2.0 * math.pi) * r_z)))
                for k in range(segs_ring)
            ]
            rings.append(ring)
        for i in range(segs_len):
            for k in range(segs_ring):
                kn = (k + 1) % segs_ring
                bm.faces.new((rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k]))
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(obj)
        assign_mat(obj, guard_mat)
        return obj

    join_objs([build_flush_guard_bean(f"gc_bean_{si}_{side}", sx, side) for si, sx in enumerate(stoma_xs) for side in (-1.0, 1.0)], "guard_cells")

    stoma_parent = bpy.data.objects.new("stomata", None)
    bpy.context.collection.objects.link(stoma_parent)
    for si, sx in enumerate(stoma_xs):
        for k in range(2):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.046)
            mol = bpy.context.active_object
            smooth_obj(mol)
            assign_mat(mol, stoma_gas_mat)
            mol.parent = stoma_parent
            p_a, p_b = (sx, -0.35, -1.58), (sx, -0.35, -0.78)
            if si == 1:
                p_a, p_b = p_b, p_a
            keyframe_loop(mol, [p_a, p_b], phase=k * 0.5, steps=16, edge_mult=6.0)

    export_glb("leaf-cross-section.glb")


# ==============================================================================
# 3. MACROMOLECULAR THYLAKOID MEMBRANE (thylakoid-reactions.glb)
# Parts: thylakoid_bilayer, psii, water_splitting, etc, psi, proton_gradient,
#        atp_synthase, nadph_production, oxygen_release
# ==============================================================================
def build_thylakoid_reactions() -> None:
    reset_scene()

    def z_mem(x: float) -> float:
        return 0.14 * math.cos((x / 3.1) * (math.pi * 0.5)) - 0.08

    head_mat = make_mat("PhospholipidHead", "#E0B66B", roughness=0.34, coat=0.25)
    tail_mat = make_mat("FattyAcylTail", "#CBD5C0", roughness=0.48, alpha=0.82)
    core_mat = make_mat("BilayerHydrophobicCore", "#EFEAD8", roughness=0.45, alpha=0.38)
    psii_mat = make_mat("PSII_Supercomplex", "#1D7A42", roughness=0.28, coat=0.35, subsurface=0.14)
    lhc_mat = make_mat("LHCII_Trimer", "#46A758", roughness=0.30, coat=0.25)
    oec_mat = make_mat("Mn4CaO5_OEC", "#0284C7", roughness=0.24, coat=0.45, emission_hex="#38BDF8", emission_strength=0.25)
    cyt_mat = make_mat("Cytochrome_b6f_Dimer", "#B45309", roughness=0.30, coat=0.32, subsurface=0.1)
    pq_mat = make_mat("PlastoquinoneCarrier", "#D97706", roughness=0.26, coat=0.4)
    pc_mat = make_mat("PlastocyaninCu", "#0891B2", roughness=0.24, coat=0.45)
    psi_mat = make_mat("PSI_LHCI_Complex", "#0F766E", roughness=0.28, coat=0.35, subsurface=0.12)
    fnr_mat = make_mat("Fd_FNR_Reductase", "#3B5BDB", roughness=0.28, coat=0.3)
    atp_ring_mat = make_mat("CF0_cRing", "#C2410C", roughness=0.30, coat=0.35)
    atp_head_mat = make_mat("CF1_AlphaBetaHexamer", "#EA580C", roughness=0.26, coat=0.38, subsurface=0.1)
    atp_stalk_mat = make_mat("ATP_GammaStator", "#F59E0B", roughness=0.30, coat=0.28)
    elec_mat = make_mat("ExcitedElectron", "#FACC15", roughness=0.1, emission_hex="#FDE047", emission_strength=1.8)
    prot_mat = make_mat("HydrogenIonProton", "#E11D48", roughness=0.18, emission_hex="#FB7185", emission_strength=0.9)
    o2_mat = make_mat("DiatomicOxygen", "#10B981", roughness=0.18, coat=0.5, emission_hex="#34D399", emission_strength=0.45)

    bilayer_objs = []
    mesh_core = bpy.data.meshes.new("bcore_m")
    bcore = bpy.data.objects.new("bcore", mesh_core)
    bpy.context.collection.objects.link(bcore)
    bm = bmesh.new()
    nx_c, ny_c = 28, 6
    tg, bg_g = [], []
    for ix in range(nx_c + 1):
        x = -2.85 + (ix / nx_c) * 5.7
        zc = z_mem(x)
        tr, br = [], []
        for iy in range(ny_c + 1):
            y = -0.52 + (iy / ny_c) * 1.04
            tr.append(bm.verts.new((x, y, zc + 0.25)))
            br.append(bm.verts.new((x, y, zc - 0.25)))
        tg.append(tr)
        bg_g.append(br)
    for ix in range(nx_c):
        for iy in range(ny_c):
            bm.faces.new((tg[ix][iy], tg[ix + 1][iy], tg[ix + 1][iy + 1], tg[ix][iy + 1]))
            bm.faces.new((bg_g[ix][iy], bg_g[ix][iy + 1], bg_g[ix + 1][iy + 1], bg_g[ix + 1][iy]))
    bm.to_mesh(mesh_core)
    bm.free()
    smooth_obj(bcore)
    assign_mat(bcore, core_mat)
    bilayer_objs.append(bcore)

    protein_xs = [(-2.0, 0.48), (-0.65, 0.40), (0.68, 0.46), (2.15, 0.36)]
    for ix in range(29):
        x = -2.80 + ix * 0.20
        zc = z_mem(x)
        for iy in range(5):
            y = -0.44 + iy * 0.22
            if any(((x - px) ** 2 + y**2) < (pr**2) for px, pr in protein_xs):
                continue
            for sign in (1.0, -1.0):
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.068, location=(x, y, zc + sign * 0.30))
                hd = bpy.context.active_object
                smooth_obj(hd)
                assign_mat(hd, head_mat)
                bilayer_objs.append(hd)
                if iy in (0, 4) or ix in (0, 28):
                    for t_off in (-0.024, 0.024):
                        bpy.ops.mesh.primitive_cylinder_add(
                            vertices=7,
                            radius=0.014,
                            depth=0.22,
                            location=(x + t_off, y, zc + sign * 0.14),
                            rotation=(0, sign * t_off * 3.5, 0),
                        )
                        tl = bpy.context.active_object
                        smooth_obj(tl)
                        assign_mat(tl, tail_mat)
                        bilayer_objs.append(tl)
    join_objs(bilayer_objs, "thylakoid_bilayer")

    psii_objs = []
    z_psii = z_mem(-2.0)
    for sx, sy, r, h, m in [
        (-2.14, -0.06, 0.24, 0.88, psii_mat), (-1.86, 0.06, 0.24, 0.88, psii_mat),
        (-2.00, 0.18, 0.21, 0.82, psii_mat), (-2.00, -0.18, 0.21, 0.82, psii_mat),
        (-2.34, 0.14, 0.17, 0.72, lhc_mat), (-1.66, -0.14, 0.17, 0.72, lhc_mat),
        (-2.26, -0.24, 0.15, 0.68, lhc_mat), (-1.74, 0.24, 0.15, 0.68, lhc_mat),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1.0, location=(sx, sy, z_psii + 0.04))
        sub = bpy.context.active_object
        sub.scale = (r, r, h * 0.58)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(sub)
        assign_mat(sub, m)
        psii_objs.append(sub)
    join_objs(psii_objs, "psii")

    oec_objs = []
    for ox, oy, oz, orad in [
        (-2.08, -0.08, z_psii - 0.54, 0.18),
        (-1.90, 0.05, z_psii - 0.52, 0.17),
        (-1.99, -0.16, z_psii - 0.62, 0.14),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=orad, location=(ox, oy, oz))
        oo = bpy.context.active_object
        smooth_obj(oo)
        assign_mat(oo, oec_mat)
        oec_objs.append(oo)
    join_objs(oec_objs, "water_splitting")

    etc_parent = bpy.data.objects.new("etc", None)
    bpy.context.collection.objects.link(etc_parent)
    z_cyt = z_mem(-0.65)
    cyt_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.13, location=(-1.32, -0.22, z_mem(-1.32) + 0.06))
    pq_obj = bpy.context.active_object
    pq_obj.scale = (1.25, 0.85, 0.75)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(pq_obj)
    assign_mat(pq_obj, pq_mat)
    cyt_parts.append(pq_obj)

    for dx, dy, dz, sc in [
        (-0.78, -0.05, z_cyt, (0.21, 0.25, 0.48)),
        (-0.52, 0.05, z_cyt, (0.21, 0.25, 0.48)),
        (-0.65, -0.08, z_cyt - 0.42, (0.28, 0.22, 0.18)),
        (-0.65, 0.0, z_cyt + 0.34, (0.24, 0.20, 0.14)),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1.0, location=(dx, dy, dz))
        cb = bpy.context.active_object
        cb.scale = sc
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(cb)
        assign_mat(cb, cyt_mat)
        cyt_parts.append(cb)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.14, location=(0.04, -0.18, z_mem(0.04) - 0.48))
    pc_obj = bpy.context.active_object
    pc_obj.scale = (1.2, 0.9, 0.85)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(pc_obj)
    assign_mat(pc_obj, pc_mat)
    cyt_parts.append(pc_obj)

    etc_mesh = join_objs(cyt_parts, "etc_complexes")
    etc_mesh.parent = etc_parent

    e_waypoints = [
        (-2.00, -0.26, z_psii - 0.52),
        (-2.00, -0.28, z_psii + 0.36),
        (-1.32, -0.26, z_mem(-1.32) + 0.06),
        (-0.65, -0.28, z_cyt - 0.08),
        (0.04, -0.24, z_mem(0.04) - 0.48),
        (0.68, -0.26, z_mem(0.68) - 0.32),
        (0.68, -0.26, z_mem(0.68) + 0.42),
        (1.22, -0.18, z_mem(1.22) + 0.72),
    ]
    for k in range(4):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.058)
        el = bpy.context.active_object
        smooth_obj(el)
        assign_mat(el, elec_mat)
        el.parent = etc_parent
        keyframe_loop(el, e_waypoints, phase=k / 4.0)

    z_psi = z_mem(0.68)
    psi_objs = []
    for sx, sy, sz, sc, m in [
        (0.68, 0.0, z_psi + 0.05, (0.30, 0.28, 0.48), psi_mat),
        (0.68, -0.04, z_psi + 0.42, (0.20, 0.18, 0.16), psi_mat),
        (0.42, 0.18, z_psi + 0.02, (0.15, 0.15, 0.38), lhc_mat),
        (0.56, 0.26, z_psi + 0.02, (0.15, 0.15, 0.38), lhc_mat),
        (0.82, 0.24, z_psi + 0.02, (0.15, 0.15, 0.38), lhc_mat),
        (0.94, 0.12, z_psi + 0.02, (0.15, 0.15, 0.38), lhc_mat),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1.0, location=(sx, sy, sz))
        po = bpy.context.active_object
        po.scale = sc
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(po)
        assign_mat(po, m)
        psi_objs.append(po)
    join_objs(psi_objs, "psi")

    fnr_objs = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.12, location=(0.95, -0.10, z_psi + 0.56))
    fd = bpy.context.active_object
    smooth_obj(fd)
    assign_mat(fd, pc_mat)
    fnr_objs.append(fd)
    for lx, ly, lz, sc in [
        (1.24, -0.05, z_mem(1.24) + 0.56, (0.19, 0.17, 0.18)),
        (1.38, 0.06, z_mem(1.38) + 0.70, (0.17, 0.16, 0.16)),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=1.0, location=(lx, ly, lz))
        fb = bpy.context.active_object
        fb.scale = sc
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(fb)
        assign_mat(fb, fnr_mat)
        fnr_objs.append(fb)
    join_objs(fnr_objs, "nadph_production")

    z_atp = z_mem(2.15)
    atp_parent = bpy.data.objects.new("atp_synthase", None)
    bpy.context.collection.objects.link(atp_parent)

    stator_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=1.0, location=(1.82, 0.08, z_atp))
    a_sub = bpy.context.active_object
    a_sub.scale = (0.13, 0.16, 0.34)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(a_sub)
    assign_mat(a_sub, atp_stalk_mat)
    stator_parts.append(a_sub)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.042, depth=1.18, location=(1.76, 0.08, z_atp + 0.58), rotation=(0, math.radians(6), 0))
    b_arm = bpy.context.active_object
    smooth_obj(b_arm)
    assign_mat(b_arm, atp_stalk_mat)
    stator_parts.append(b_arm)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.11, location=(2.15, 0.02, z_atp + 1.22))
    d_cap = bpy.context.active_object
    d_cap.scale = (1.6, 0.9, 0.65)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(d_cap)
    assign_mat(d_cap, atp_stalk_mat)
    stator_parts.append(d_cap)

    for k in range(6):
        ang = (k / 6.0) * 2.0 * math.pi
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=1.0, location=(2.15 + math.cos(ang) * 0.23, math.sin(ang) * 0.23, z_atp + 0.94))
        lobe = bpy.context.active_object
        lobe.scale = (0.145, 0.145, 0.235 if k % 2 == 0 else 0.215)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(lobe)
        assign_mat(lobe, atp_head_mat if k % 2 == 0 else atp_stalk_mat)
        stator_parts.append(lobe)
    atp_stator = join_objs(stator_parts, "atp_cf1_stator")
    atp_stator.parent = atp_parent

    rotor_parts = []
    for k in range(10):
        ang = (k / 10.0) * 2.0 * math.pi
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.056, depth=0.68, location=(2.15 + math.cos(ang) * 0.175, math.sin(ang) * 0.175, z_atp))
        c_sub = bpy.context.active_object
        smooth_obj(c_sub)
        assign_mat(c_sub, atp_ring_mat)
        rotor_parts.append(c_sub)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.072, depth=0.82, location=(2.15, 0.0, z_atp + 0.56))
    g_shaft = bpy.context.active_object
    smooth_obj(g_shaft)
    assign_mat(g_shaft, atp_ring_mat)
    rotor_parts.append(g_shaft)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.11, location=(2.20, 0.0, z_atp + 0.42))
    eps_bulge = bpy.context.active_object
    smooth_obj(eps_bulge)
    assign_mat(eps_bulge, atp_stalk_mat)
    rotor_parts.append(eps_bulge)

    atp_rotor = join_objs(rotor_parts, "atp_cf0_gamma_rotor")
    bpy.context.scene.cursor.location = (2.15, 0.0, z_atp + 0.3)
    bpy.ops.object.select_all(action="DESELECT")
    atp_rotor.select_set(True)
    bpy.context.view_layer.objects.active = atp_rotor
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    atp_rotor.parent = atp_parent
    atp_rotor.rotation_mode = "XYZ"
    for s in range(9):
        frac = s / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        atp_rotor.rotation_euler = (0, 0, frac * 4.0 * math.pi)
        atp_rotor.keyframe_insert(data_path="rotation_euler", frame=f)

    h_parent = bpy.data.objects.new("proton_gradient", None)
    bpy.context.collection.objects.link(h_parent)
    h_path = [
        (-0.95, -0.32, z_cyt + 0.72),
        (-0.65, -0.32, z_cyt - 0.05),
        (-0.65, -0.30, z_cyt - 0.85),
        (0.65, -0.26, -0.92),
        (1.88, -0.18, z_atp - 0.72),
        (2.15, -0.18, z_atp + 0.05),
        (2.15, -0.22, z_atp + 1.38),
    ]
    for k in range(5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.052)
        hp = bpy.context.active_object
        smooth_obj(hp)
        assign_mat(hp, prot_mat)
        hp.parent = h_parent
        keyframe_loop(hp, h_path, phase=k / 5.0)

    o2_parent = bpy.data.objects.new("oxygen_release", None)
    bpy.context.collection.objects.link(o2_parent)
    for k in range(3):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.068, location=(-0.048, 0, 0))
        a1 = bpy.context.active_object
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.068, location=(0.048, 0, 0))
        a2 = bpy.context.active_object
        o2_mol = join_objs([a1, a2], f"o2_dumbbell_{k}")
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        smooth_obj(o2_mol)
        assign_mat(o2_mol, o2_mat)
        o2_mol.parent = o2_parent
        keyframe_loop(o2_mol, [(-2.00, -0.18, z_psii - 0.68), (-2.32, -0.28, z_psii - 0.98), (-2.68, -0.35, z_psii - 1.32)], phase=k / 3.0)

    export_glb("thylakoid-reactions.glb")


# ==============================================================================
# 4. SEM-ACCURATE STOMATAL APPARATUS & CPK GAS EXCHANGE (stomata-closeup.glb)
# Parts: epidermis, guard_cells, stomatal_pore, co2_in, o2_out, water_vapour
# ==============================================================================
def build_stomata_closeup() -> None:
    reset_scene()

    epi_mat = make_mat("EpidermalPavementSheet", "#4E8B46", roughness=0.40, coat=0.28, subsurface=0.18)
    guard_outer_mat = make_mat("GuardCellTurgidWall", "#2D7A36", roughness=0.26, coat=0.45, subsurface=0.15, alpha=0.88)
    guard_lip_mat = make_mat("VentralThickCelluloseLip", "#8CC665", roughness=0.28, coat=0.55)
    guard_fibril_mat = make_mat("RadialCelluloseFibrils", "#A3D977", roughness=0.32)
    guard_chl_mat = make_mat("GuardCellChloroplast", "#14532D", roughness=0.22, coat=0.3)
    pore_mat = make_mat("SubStomatalDarkChamber", "#0D1F14", roughness=0.92)
    carbon_mat = make_mat("CPK_Carbon", "#334155", roughness=0.28, coat=0.3)
    oxygen_red_mat = make_mat("CPK_OxygenRed", "#DC2626", roughness=0.24, coat=0.35)
    o2_emerald_mat = make_mat("O2_Released", "#10B981", roughness=0.20, coat=0.45, emission_hex="#34D399", emission_strength=0.35)
    h2o_blue_mat = make_mat("H2O_OxygenBlue", "#0284C7", roughness=0.18, coat=0.5, emission_hex="#38BDF8", emission_strength=0.3)
    h2o_white_mat = make_mat("H2O_HydrogenWhite", "#F8FAFC", roughness=0.25, coat=0.3)

    cell_seeds = [
        (-1.95, -1.45), (-0.65, -1.62), (0.72, -1.58), (1.98, -1.42),
        (-2.25, -0.15), (2.22, -0.10),
        (-1.88, 1.38), (-0.58, 1.58), (0.68, 1.55), (1.92, 1.35),
        (-1.22, -0.62), (1.22, -0.62), (-1.20, 0.65), (1.20, 0.65),
    ]
    mesh_epi = bpy.data.meshes.new("epidermis_m")
    epi_obj = bpy.data.objects.new("epidermis", mesh_epi)
    bpy.context.collection.objects.link(epi_obj)
    bm = bmesh.new()
    nr, na = 28, 72
    top_rings, bot_rings = [], []
    for ir in range(nr + 1):
        t = ir / nr
        rx = 0.90 + t * 1.95
        ry = 1.20 + t * 1.28
        t_ring, b_ring = [], []
        for ia in range(na):
            ang = (ia / na) * 2.0 * math.pi
            x, y = rx * math.cos(ang), ry * math.sin(ang)
            wx = x + 0.16 * math.sin(y * 3.6)
            wy = y + 0.16 * math.cos(x * 3.4)
            dists = sorted(((wx - sx) ** 2 + (wy - sy) ** 2) ** 0.5 for sx, sy in cell_seeds)
            border_dist = min(0.45, dists[1] - dists[0])
            pillow = 0.16 * (1.0 - math.exp(-border_dist * 6.5))
            cuticle_ridges = 0.014 * math.sin(wx * 14.0 + wy * 9.0)
            rim_lift = 0.08 * math.exp(-t * 3.2)
            t_ring.append(bm.verts.new((x, y, -0.06 + pillow + cuticle_ridges + rim_lift)))
            b_ring.append(bm.verts.new((x, y, -0.34)))
        top_rings.append(t_ring)
        bot_rings.append(b_ring)
    for ir in range(nr):
        for ia in range(na):
            ian = (ia + 1) % na
            bm.faces.new((top_rings[ir][ia], top_rings[ir + 1][ia], top_rings[ir + 1][ian], top_rings[ir][ian]))
            bm.faces.new((bot_rings[ir][ia], bot_rings[ir][ian], bot_rings[ir + 1][ian], bot_rings[ir + 1][ia]))
    for ia in range(na):
        ian = (ia + 1) % na
        bm.faces.new((top_rings[0][ia], top_rings[0][ian], bot_rings[0][ian], bot_rings[0][ia]))
        bm.faces.new((top_rings[nr][ia], bot_rings[nr][ia], bot_rings[nr][ian], top_rings[nr][ian]))
    bm.to_mesh(mesh_epi)
    bm.free()
    smooth_obj(epi_obj)
    assign_mat(epi_obj, epi_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.95, depth=0.45, location=(0, 0, -0.46))
    pore_cav = bpy.context.active_object
    pore_cav.name = "stomatal_pore"
    pore_cav.scale = (0.95, 1.25, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(pore_cav)
    assign_mat(pore_cav, pore_mat)

    def build_accurate_guard_cell(side, name):
        parts = []
        mesh = bpy.data.meshes.new(f"{name}_body_m")
        body = bpy.data.objects.new(f"{name}_body", mesh)
        bpy.context.collection.objects.link(body)
        bm = bmesh.new()
        n_u, n_v = 28, 18
        rings = []
        for iu in range(n_u + 1):
            u = iu / n_u
            theta = -0.5 * math.pi + u * math.pi
            cx = side * (0.11 + 0.44 * (math.cos(theta) ** 1.15))
            cy = 1.14 * math.sin(theta)
            cz = 0.09 + 0.04 * math.cos(theta)
            rx_tube = 0.23 + 0.14 * math.cos(theta)
            rz_tube = 0.20 + 0.10 * math.cos(theta)
            tang = Vector((-side * 0.44 * math.sin(theta), 1.14 * math.cos(theta), 0.0)).normalized()
            normal_xy = Vector((tang.y, -tang.x, 0.0)).normalized()
            rings.append([
                bm.verts.new(Vector((cx, cy, cz)) + normal_xy * (math.cos((iv / n_v) * 2.0 * math.pi) * rx_tube) + Vector((0, 0, math.sin((iv / n_v) * 2.0 * math.pi) * rz_tube)))
                for iv in range(n_v)
            ])
        for iu in range(n_u):
            for iv in range(n_v):
                ivn = (iv + 1) % n_v
                bm.faces.new((rings[iu][iv], rings[iu][ivn], rings[iu + 1][ivn], rings[iu + 1][iv]))
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(body)
        assign_mat(body, guard_outer_mat)
        parts.append(body)

        mesh_lip = bpy.data.meshes.new(f"{name}_lip_m")
        lip = bpy.data.objects.new(f"{name}_lip", mesh_lip)
        bpy.context.collection.objects.link(lip)
        bm_l = bmesh.new()
        l_rings = []
        for iu in range(21):
            u = iu / 20.0
            theta = -0.42 * math.pi + u * 0.84 * math.pi
            lx = side * (0.045 + 0.22 * (math.cos(theta) ** 1.3))
            ly = 0.94 * math.sin(theta)
            lz = 0.14
            r_lip = 0.045 + 0.032 * math.cos(theta)
            tang = Vector((-side * 0.22 * math.sin(theta), 0.94 * math.cos(theta), 0.0)).normalized()
            nxy = Vector((tang.y, -tang.x, 0.0)).normalized()
            l_rings.append([
                bm_l.verts.new(Vector((lx, ly, lz)) + nxy * (math.cos((iv / 10.0) * 2.0 * math.pi) * r_lip) + Vector((0, 0, math.sin((iv / 10.0) * 2.0 * math.pi) * r_lip * 1.2)))
                for iv in range(10)
            ])
        for iu in range(20):
            for iv in range(10):
                ivn = (iv + 1) % 10
                bm_l.faces.new((l_rings[iu][iv], l_rings[iu][ivn], l_rings[iu + 1][ivn], l_rings[iu + 1][iv]))
        bm_l.faces.new(list(reversed(l_rings[0])))
        bm_l.faces.new(l_rings[-1])
        bm_l.to_mesh(mesh_lip)
        bm_l.free()
        smooth_obj(lip)
        assign_mat(lip, guard_lip_mat)
        parts.append(lip)

        for frac_u in (0.18, 0.34, 0.50, 0.66, 0.82):
            theta = -0.5 * math.pi + frac_u * math.pi
            cx = side * (0.11 + 0.44 * (math.cos(theta) ** 1.15))
            cy = 1.14 * math.sin(theta)
            cz = 0.09 + 0.04 * math.cos(theta)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.082, location=(cx + side * 0.04, cy, cz + 0.05))
            ch = bpy.context.active_object
            ch.scale = (1.25, 0.85, 0.65)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            smooth_obj(ch)
            assign_mat(ch, guard_chl_mat)
            parts.append(ch)

            tang_ang = math.atan2(1.14 * math.cos(theta), -side * 0.44 * math.sin(theta))
            bpy.ops.mesh.primitive_torus_add(
                major_segments=20,
                minor_segments=8,
                major_radius=0.22 + 0.12 * math.cos(theta),
                minor_radius=0.012,
                location=(cx, cy, cz),
                rotation=(math.radians(90), 0, tang_ang - math.radians(90)),
            )
            hoop = bpy.context.active_object
            smooth_obj(hoop)
            assign_mat(hoop, guard_fibril_mat)
            parts.append(hoop)

        joined = join_objs(parts, name)
        # Seamlessly fuse polar tips (|y| > 0.78)
        bm_p = bmesh.new()
        bm_p.from_mesh(joined.data)
        for v in bm_p.verts:
            pole_t = max(0.0, (abs(v.co.y) - 0.78) / 0.45)
            if pole_t > 0:
                v.co.x -= side * min(0.11, 0.11 * pole_t)
        bm_p.to_mesh(joined.data)
        bm_p.free()
        joined.data.update()
        return joined

    gc_parent = bpy.data.objects.new("guard_cells", None)
    bpy.context.collection.objects.link(gc_parent)
    gc_l = build_accurate_guard_cell(-1.0, "guard_cell_left")
    gc_r = build_accurate_guard_cell(1.0, "guard_cell_right")
    gc_l.parent = gc_parent
    gc_r.parent = gc_parent

    for step in range(9):
        frac = step / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        shift = 0.11 * (0.5 + 0.5 * math.sin(frac * 2.0 * math.pi))
        gc_l.location = (-shift, 0, 0)
        gc_r.location = (shift, 0, 0)
        gc_l.keyframe_insert(data_path="location", frame=f)
        gc_r.keyframe_insert(data_path="location", frame=f)

    def make_co2_molecule(name):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.068, location=(0, 0, 0))
        c = bpy.context.active_object
        assign_mat(c, carbon_mat)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.060, location=(-0.105, 0, 0))
        o1 = bpy.context.active_object
        assign_mat(o1, oxygen_red_mat)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.060, location=(0.105, 0, 0))
        o2 = bpy.context.active_object
        assign_mat(o2, oxygen_red_mat)
        m = join_objs([c, o1, o2], name)
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        smooth_obj(m)
        return m

    def make_o2_molecule(name):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.064, location=(-0.052, 0, 0))
        o1 = bpy.context.active_object
        assign_mat(o1, o2_emerald_mat)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.064, location=(0.052, 0, 0))
        o2 = bpy.context.active_object
        assign_mat(o2, o2_emerald_mat)
        m = join_objs([o1, o2], name)
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        smooth_obj(m)
        return m

    def make_h2o_molecule(name):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.062, location=(0, 0, 0))
        ox = bpy.context.active_object
        assign_mat(ox, h2o_blue_mat)
        half_ang = math.radians(52.25)
        d = 0.082
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.042, location=(-math.sin(half_ang) * d, 0, math.cos(half_ang) * d))
        h1 = bpy.context.active_object
        assign_mat(h1, h2o_white_mat)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.042, location=(math.sin(half_ang) * d, 0, math.cos(half_ang) * d))
        h2 = bpy.context.active_object
        assign_mat(h2, h2o_white_mat)
        m = join_objs([ox, h1, h2], name)
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        smooth_obj(m)
        return m

    co2_parent = bpy.data.objects.new("co2_in", None)
    bpy.context.collection.objects.link(co2_parent)
    for k in range(3):
        mol = make_co2_molecule(f"co2_mol_{k}")
        mol.parent = co2_parent
        keyframe_loop(mol, [(-0.32 + k * 0.32, -0.35, 1.48), (-0.08 + k * 0.08, -0.10, 0.45), (0.0, 0.0, -0.38)], phase=k / 3.0, steps=18, edge_mult=7.0)

    o2_parent = bpy.data.objects.new("o2_out", None)
    bpy.context.collection.objects.link(o2_parent)
    for k in range(3):
        mol = make_o2_molecule(f"o2_mol_{k}")
        mol.parent = o2_parent
        keyframe_loop(mol, [(0.0, 0.08, -0.36), (0.10 - k * 0.08, 0.24, 0.48), (0.42 - k * 0.24, 0.62, 1.52)], phase=(k + 0.25) / 3.0, steps=18, edge_mult=7.0)

    h2o_parent = bpy.data.objects.new("water_vapour", None)
    bpy.context.collection.objects.link(h2o_parent)
    for k in range(6):
        mol = make_h2o_molecule(f"h2o_mol_{k}")
        mol.parent = h2o_parent
        ang = (k / 6.0) * 2.0 * math.pi
        keyframe_loop(mol, [(0.0, 0.0, -0.34), (math.cos(ang) * 0.14, math.sin(ang) * 0.22, 0.42), (math.cos(ang) * 0.68, math.sin(ang) * 0.58, 1.62)], phase=k / 6.0, steps=18, edge_mult=7.0)

    export_glb("stomata-closeup.glb")


# ==============================================================================
# SHARED STOMATA-GRADE SCULPTED 3D SUN BUILDER (`sun` + golden photon packets)
# ==============================================================================
def build_sculpted_sun(sun_pos: tuple[float, float, float], sun_radius: float, target_points: list[tuple[float, float, float]]):
    """Build a Voronoi/convection-granule displaced 3D Sun with coronal prominence loops
    and keyframe-animated golden 3D photon wave-packets streaming onto leaf blades."""
    photo_mat = make_mat(
        "SolarPhotosphere",
        "#D97706",
        roughness=0.28,
        coat=0.25,
        emission_hex="#EA580C",
        emission_strength=0.42,
    )
    granule_mat = make_mat(
        "SolarGranuleCore",
        "#FBBF24",
        roughness=0.22,
        emission_hex="#F59E0B",
        emission_strength=0.68,
    )
    sunspot_mat = make_mat(
        "SolarUmbraSpot",
        "#9A3412",
        roughness=0.45,
        emission_hex="#C2410C",
        emission_strength=0.22,
    )
    corona_loop_mat = make_mat(
        "SolarProminenceLoop",
        "#EA580C",
        roughness=0.22,
        emission_hex="#F59E0B",
        emission_strength=0.72,
    )
    halo_inner_mat = make_mat(
        "SolarCoronaInner",
        "#F59E0B",
        roughness=0.2,
        emission_hex="#F59E0B",
        emission_strength=0.35,
        alpha=0.14,
    )
    halo_outer_mat = make_mat(
        "SolarCoronaOuter",
        "#FDE68A",
        roughness=0.2,
        emission_hex="#FBBF24",
        emission_strength=0.25,
        alpha=0.07,
    )
    photon_mat = make_mat(
        "SolarPhotonPacket",
        "#F59E0B",
        roughness=0.12,
        coat=0.4,
        emission_hex="#FBBF24",
        emission_strength=0.92,
    )

    sx, sy, sz = sun_pos
    sun_parent = bpy.data.objects.new("sun", None)
    bpy.context.collection.objects.link(sun_parent)

    # Displaced granulated photosphere (cellular organic relief matching stomata-closeup)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=56, ring_count=36, radius=sun_radius, location=(0, 0, 0))
    core = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(core.data)
    for v in bm.verts:
        p = v.co.normalized()
        convection = (
            0.048 * math.sin(p.x * 13.0 + p.y * 9.0) * math.cos(p.z * 11.0)
            + 0.028 * math.cos(p.y * 19.0 - p.z * 15.0)
            + 0.016 * math.sin(p.x * 23.0 + p.z * 17.0)
        )
        v.co *= 1.0 + convection
    bm.to_mesh(core.data)
    bm.free()
    smooth_obj(core)
    assign_mat(core, photo_mat)

    parts = [core]
    # Surface-aligned golden convection granules + darker amber sunspot dimples
    for k in range(28):
        phi = math.acos(1.0 - 2.0 * ((k + 0.5) / 28.0))
        theta = k * 2.39996
        normal = Vector((
            math.sin(phi) * math.cos(theta),
            math.sin(phi) * math.sin(theta),
            math.cos(phi),
        )).normalized()
        is_spot = (k % 7 == 0)
        r_nod = sun_radius * (0.14 if is_spot else (0.11 + (k % 3) * 0.028))
        pos = normal * (sun_radius * (0.94 if is_spot else 0.955))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r_nod, location=pos)
        nod = bpy.context.active_object
        # Flatten along the sphere surface normal so granules hug the curvature smoothly
        rot_q = Vector((0, 0, 1)).rotation_difference(normal)
        nod.rotation_mode = "QUATERNION"
        nod.rotation_quaternion = rot_q
        nod.scale = (1.15, 0.92, 0.32)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(nod)
        assign_mat(nod, sunspot_mat if is_spot else granule_mat)
        parts.append(nod)

    # Sculpted tapered solar corona rays & delicate flare filaments radiating from limb
    for k in range(14):
        ang = (k / 14.0) * 2.0 * math.pi + 0.14
        dir_x = math.cos(ang)
        dir_z = math.sin(ang)
        is_long = (k % 2 == 0)
        ray_len = sun_radius * (0.46 if is_long else 0.28)
        base_r = sun_radius * 0.98
        mid_r = sun_radius + ray_len * 0.52
        tip_r = sun_radius + ray_len
        pts = [
            (dir_x * base_r, 0.0, dir_z * base_r),
            (dir_x * mid_r + math.sin(k) * 0.035, 0.0, dir_z * mid_r + math.cos(k) * 0.035),
            (dir_x * tip_r, 0.0, dir_z * tip_r),
        ]
        radii = [sun_radius * 0.068, sun_radius * 0.036, sun_radius * 0.006]
        ray = create_tube(f"sun_flare_{k}", pts, radii, corona_loop_mat if is_long else granule_mat, segs=8)
        parts.append(ray)

    sun_mesh = join_objs(parts, "sun_photosphere")
    sun_mesh.location = sun_pos
    sun_mesh.parent = sun_parent

    # Gentle solar axial rotation + magnetic pulse
    for step in range(9):
        frac = step / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        sun_mesh.rotation_euler = (0.0, 0.0, frac * 2.0 * math.pi * 0.35)
        sc = 1.0 + 0.025 * math.sin(frac * 2.0 * math.pi)
        sun_mesh.scale = (sc, sc, sc)
        sun_mesh.keyframe_insert(data_path="rotation_euler", frame=f)
        sun_mesh.keyframe_insert(data_path="scale", frame=f)

    # Dual feathered soft corona glow shells (avoids hard ring edge on light backdrop)
    for label, mult, mat in (
        ("sun_corona_inner", 1.24, halo_inner_mat),
        ("sun_corona_outer", 1.56, halo_outer_mat),
    ):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=30, ring_count=20, radius=sun_radius * mult, location=sun_pos)
        halo = bpy.context.active_object
        halo.name = label
        smooth_obj(halo)
        assign_mat(halo, mat)
        halo.parent = sun_parent

    # Animated 3D golden photon wave-packets streaming from photosphere straight to leaf blades
    for idx, tgt in enumerate(target_points):
        for wave in range(2):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.048)
            ph = bpy.context.active_object
            ph.name = f"sun_photon_{idx}_{wave}"
            smooth_obj(ph)
            assign_mat(ph, photon_mat)
            ph.parent = sun_parent
            dir_v = (Vector(tgt) - Vector(sun_pos)).normalized()
            start_pt = tuple(Vector(sun_pos) + dir_v * (sun_radius * 1.12))
            mid_pt = tuple(Vector(start_pt).lerp(Vector(tgt), 0.5) + Vector((0.0, -0.06, 0.05)))
            keyframe_loop(ph, [start_pt, mid_pt, tgt], phase=(idx * 0.27 + wave * 0.5) % 1.0, steps=18, edge_mult=7.0)

    return sun_parent


# ==============================================================================
# 5. LIVING DICOT PLANT ANATOMY (living-plant.glb) — Stomata-Grade + 3D Sun
# Parts: sun, soil_base, roots, stem, leaves, leaf_veins, flower, plant_cells, chlorophyll
# ==============================================================================
def build_living_plant() -> None:
    reset_scene()

    def build_botanical_dicot_leaf(name, length=1.45, max_width=0.76, arch=0.28, twist_deg=7.0, leaf_mat=None, vein_mat=None):
        mesh = bpy.data.meshes.new(f"{name}_b_m")
        blade = bpy.data.objects.new(f"{name}_b", mesh)
        bpy.context.collection.objects.link(blade)
        bm = bmesh.new()
        u_steps, v_steps = 30, 14
        top_g, bot_g = [], []
        twist_rad = math.radians(twist_deg)

        def z_curve(u):
            return math.sin(u * math.pi * 0.80) * arch - (u**2.1) * (arch * 0.85)

        def half_w(u):
            base_prof = math.sin(math.pow(max(0.0, min(1.0, u)), 0.72) * math.pi) * (1.0 - 0.18 * u)
            teeth = 0.042 * math.sin(u * 15.0 * 2.0 * math.pi) * math.sin(u * math.pi) if 0.08 < u < 0.94 else 0.0
            return max_width * 0.5 * max(0.005, base_prof + teeth * base_prof)

        for iu in range(u_steps + 1):
            u = iu / u_steps
            w_h = half_w(u)
            zc = z_curve(u)
            y = u * length
            tw = twist_rad * u
            ct, st = math.cos(tw), math.sin(tw)
            tr, br = [], []
            for iv in range(v_steps + 1):
                v = -1.0 + 2.0 * (iv / v_steps)
                av = abs(v)
                x_raw = v * w_h
                midrib_groove = -0.018 * math.exp(-((av * 7.5) ** 2)) * math.sin(u * math.pi)
                intervein_pillow = 0.012 * abs(math.sin((u * 7.0 - av * 1.4) * math.pi)) * (1.0 - av * 0.5) * math.sin(u * math.pi)
                v_fold = (av**1.25) * 0.075 * math.sin(u * math.pi)
                z_local = midrib_groove + intervein_pillow + v_fold
                thick = 0.022 * (1.0 - 0.65 * av) * (0.4 + 0.6 * math.sin(u * math.pi))
                xr = x_raw * ct - z_local * st
                zr_mid = zc + x_raw * st + z_local * ct
                tr.append(bm.verts.new((xr, y, zr_mid + thick * 0.5)))
                br.append(bm.verts.new((xr, y, zr_mid - thick * 0.5)))
            top_g.append(tr)
            bot_g.append(br)
        for iu in range(u_steps):
            for iv in range(v_steps):
                bm.faces.new((top_g[iu][iv], top_g[iu][iv + 1], top_g[iu + 1][iv + 1], top_g[iu + 1][iv]))
                bm.faces.new((bot_g[iu][iv], bot_g[iu + 1][iv], bot_g[iu + 1][iv + 1], bot_g[iu][iv + 1]))
        for iu in range(u_steps):
            bm.faces.new((top_g[iu][0], top_g[iu + 1][0], bot_g[iu + 1][0], bot_g[iu][0]))
            bm.faces.new((top_g[iu][v_steps], bot_g[iu][v_steps], bot_g[iu + 1][v_steps], top_g[iu + 1][v_steps]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(blade)
        if leaf_mat:
            assign_mat(blade, leaf_mat)

        vein_parts = []
        mid_pts = [(0.0, (k / 12.0) * 0.96 * length, z_curve((k / 12.0) * 0.96) - 0.012) for k in range(13)]
        mid_rad = [0.024 * (1.0 - 0.78 * (k / 12.0) * 0.96) + 0.004 for k in range(13)]
        vein_parts.append(create_tube(f"{name}_mid", mid_pts, mid_rad, vein_mat, segs=8))
        for k in range(6):
            u0 = 0.12 + k * 0.135
            u_mid = min(0.92, u0 + 0.08)
            u1 = min(0.95, u0 + 0.16)
            w1 = half_w(u1) * 0.88
            w_m = half_w(u_mid) * 0.48
            for sign in (-1.0, 1.0):
                tw_m, tw_1 = twist_rad * u_mid, twist_rad * u1
                xm, zm = sign * w_m, z_curve(u_mid) + 0.022
                x1, z1 = sign * w1, z_curve(u1) + 0.052
                p0 = (0.0, u0 * length, z_curve(u0) - 0.010)
                pm = (xm * math.cos(tw_m), u_mid * length, zm + xm * math.sin(tw_m))
                p1 = (x1 * math.cos(tw_1), u1 * length, z1 + x1 * math.sin(tw_1))
                vein_parts.append(create_tube(f"{name}_sec_{k}_{sign}", [p0, pm, p1], [0.012, 0.0085, 0.004], vein_mat, segs=6))
                u_t = min(0.94, u_mid + 0.03)
                xt, zt = sign * half_w(u_t) * 0.70, z_curve(u_t) + 0.036
                pt = (xt * math.cos(twist_rad * u_t), u_t * length, zt + xt * math.sin(twist_rad * u_t))
                vein_parts.append(create_tube(f"{name}_tert_{k}_{sign}", [pm, pt], [0.006, 0.003], vein_mat, segs=5))
        return blade, join_objs(vein_parts, f"{name}_veins")

    soil_dark_mat = make_mat("HumusLoamSoil", "#3B281D", roughness=0.92)
    root_mat = make_mat("TaprootCortex", "#CFA97E", roughness=0.68, subsurface=0.1)
    root_hair_mat = make_mat("FineRootHairs", "#EFE0C6", roughness=0.52)
    stem_mat = make_mat("HerbaceousStem", "#2D6A32", roughness=0.40, coat=0.20, subsurface=0.14)
    leaf_mat = make_mat("DicotLaminaChlorophyll", "#1E6631", roughness=0.30, coat=0.28, subsurface=0.22)
    vein_mat = make_mat("VascularLeafVeins", "#6BB34B", roughness=0.36, subsurface=0.12)
    sepal_mat = make_mat("CalyxSepal", "#2D7233", roughness=0.38, subsurface=0.12)
    petal_mat = make_mat("CorollaPetalGold", "#F59E0B", roughness=0.32, coat=0.18, subsurface=0.26)
    pistil_mat = make_mat("GynoeciumPistil", "#65A30D", roughness=0.34, coat=0.3)
    anther_mat = make_mat("PollenAnther", "#D97706", roughness=0.42)
    filament_mat = make_mat("StamenFilament", "#FDE047", roughness=0.35)
    cell_wall_mat = make_mat("CelluloseHexWall", "#4C9A56", roughness=0.28, coat=0.3, alpha=0.42)
    vacuole_mat = make_mat("CentralTurgorVacuole", "#93C5FD", roughness=0.14, coat=0.5, alpha=0.48)
    chloro_mat = make_mat("CellChloroplastOrganelle", "#15803D", roughness=0.24, coat=0.35)

    # Sculpted 3D Sun radiating golden photon streams onto the dicot leaf canopy
    build_sculpted_sun(
        sun_pos=(-1.55, -0.15, 2.02),
        sun_radius=0.38,
        target_points=[
            (-0.68, -0.22, 1.38),
            (-0.22, -0.10, 1.06),
            (0.65, -0.05, 1.15),
            (0.32, 0.12, 0.62),
        ],
    )

    # Richly subdivided Voronoi-clodded soil terrarium mound (matches stomata-closeup organic relief)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.42, depth=1.22, location=(0, 0.0, -0.80))
    soil_cyl = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(soil_cyl.data)
    for v in bm.verts:
        r = math.sqrt(v.co.x**2 + v.co.y**2)
        if v.co.z > -0.3:
            clod = (
                0.048 * math.sin(v.co.x * 7.5 + v.co.y * 5.2)
                + 0.032 * math.cos(v.co.x * 13.0 - v.co.y * 11.0)
            )
            v.co.z += 0.12 * math.cos((r / 1.45) * (math.pi * 0.5)) + clod
        else:
            v.co.x *= 0.88
            v.co.y *= 0.88
    bm.to_mesh(soil_cyl.data)
    bm.free()

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.88, -0.82))
    soil_cut = bpy.context.active_object
    soil_cut.scale = (3.2, 1.64, 1.55)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bmod = soil_cyl.modifiers.new("FrontRootWindow", "BOOLEAN")
    bmod.operation = "DIFFERENCE"
    bmod.solver = "EXACT"
    bmod.object = soil_cut
    bpy.context.view_layer.objects.active = soil_cyl
    bpy.ops.object.modifier_apply(modifier=bmod.name)
    bpy.data.objects.remove(soil_cut, do_unlink=True)
    soil_parts = [soil_cyl]
    smooth_obj(soil_cyl)
    assign_mat(soil_cyl, soil_dark_mat)

    # Embedded mineral soil pebbles & glossy capillary H2O menisci in front cutaway
    pebble_mat = make_mat("SoilMineralPebble", "#6F5947", roughness=0.72, coat=0.15)
    water_film_mat = make_mat("CapillaryWaterMeniscus", "#0284C7", roughness=0.12, coat=0.8, emission_hex="#38BDF8", emission_strength=0.35, alpha=0.68)
    for idx, (px, py, pz, pr) in enumerate([
        (-0.92, -0.10, -0.78, 0.085), (-0.54, -0.09, -1.04, 0.072),
        (0.46, -0.10, -0.90, 0.082), (0.86, -0.09, -0.76, 0.076),
        (-0.34, -0.10, -0.62, 0.064), (0.28, -0.10, -1.16, 0.068),
    ]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=pr, location=(px, py, pz))
        peb = bpy.context.active_object
        peb.scale = (1.25, 0.65, 0.85)
        peb.rotation_euler = (idx * 0.6, idx * 0.4, idx * 0.9)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(peb)
        assign_mat(peb, pebble_mat)
        soil_parts.append(peb)

        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=pr * 1.42, location=(px, py - 0.01, pz))
        wf = bpy.context.active_object
        wf.scale = (1.22, 0.58, 0.92)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(wf)
        assign_mat(wf, water_film_mat)
        soil_parts.append(wf)
    join_objs(soil_parts, "soil_base")

    root_parts = [create_tube("taproot", [(0, 0, -0.14), (0.03, -0.05, -0.52), (-0.03, -0.07, -0.98), (0.02, -0.06, -1.36)], [0.095, 0.072, 0.042, 0.012], root_mat, segs=12)]
    lat_roots = [
        [(0, -0.03, -0.32), (-0.36, -0.08, -0.54), (-0.78, -0.10, -0.86), (-1.06, -0.08, -1.16)],
        [(0, -0.03, -0.38), (0.38, -0.08, -0.60), (0.82, -0.10, -0.90), (1.08, -0.07, -1.20)],
        [(-0.02, -0.05, -0.62), (-0.28, -0.09, -0.88), (-0.58, -0.10, -1.24)],
        [(0.02, -0.05, -0.66), (0.30, -0.09, -0.92), (0.62, -0.10, -1.26)],
        [(0, -0.03, -0.45), (-0.34, 0.36, -0.78), (-0.72, 0.62, -1.15)],
        [(0, -0.03, -0.50), (0.36, 0.34, -0.82), (0.74, 0.58, -1.18)],
    ]
    for i, pts in enumerate(lat_roots):
        rads = [0.044 * (1.0 - 0.76 * (j / (len(pts) - 1))) for j in range(len(pts))]
        root_parts.append(create_tube(f"lat_r_{i}", pts, rads, root_mat, segs=8))
        for j in range(1, len(pts)):
            bx, by, bz = pts[j]
            for h in range(4):
                ang = i * 1.7 + j * 2.3 + h * 1.55
                ex = bx + math.cos(ang) * 0.14
                ey = min(by + abs(math.sin(ang)) * 0.10, 0.6) if by > 0 else by - abs(math.sin(ang)) * 0.06
                ez = bz - 0.055
                root_parts.append(create_tube(f"rh_{i}_{j}_{h}", [(bx, by, bz), ((bx + ex) * 0.5, (by + ey) * 0.5, bz - 0.02), (ex, ey, ez)], [0.007, 0.005, 0.002], root_hair_mat, segs=5))
    join_objs(root_parts, "roots")

    stem_objs = [create_tube("stem_axis", [(0.0, 0.0, -0.18), (0.02, 0.01, 0.32), (-0.03, -0.02, 0.88), (0.02, 0.02, 1.44), (0.0, 0.0, 1.98)], [0.098, 0.086, 0.074, 0.060, 0.044], stem_mat, segs=16)]
    for nz, nx_o, ny_o in [(0.42, 0.01, 0.01), (0.96, -0.02, -0.01), (1.46, 0.02, 0.02)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.086, location=(nx_o, ny_o, nz))
        sw = bpy.context.active_object
        sw.scale = (1.05, 1.05, 0.45)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(sw)
        assign_mat(sw, stem_mat)
        stem_objs.append(sw)
    join_objs(stem_objs, "stem")

    leaf_blades, leaf_veins = [], []
    for idx, (lz, yaw_d, pitch_d, llen, lwid, tw_d) in enumerate([
        (0.42, 28, 18, 1.42, 0.76, 8.0),
        (0.52, 204, 20, 1.38, 0.74, -7.0),
        (0.95, 114, 14, 1.50, 0.80, 6.0),
        (1.06, 294, 15, 1.46, 0.78, -6.5),
        (1.44, 54, 10, 1.18, 0.62, 5.5),
        (1.52, 234, 11, 1.14, 0.60, -5.0),
    ]):
        bl, vn = build_botanical_dicot_leaf(f"dicot_leaf_{idx}", length=llen, max_width=lwid, arch=0.25, twist_deg=tw_d, leaf_mat=leaf_mat, vein_mat=vein_mat)
        pet = create_tube(f"pet_{idx}", [(0.0, -0.26, -0.07), (0.0, -0.12, -0.02), (0.0, 0.03, 0.0)], [0.028, 0.024, 0.021], stem_mat, segs=10)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.032, location=(0.0, -0.22, -0.01), rotation=(-0.4, 0, 0))
        bud = bpy.context.active_object
        bud.scale = (0.8, 1.3, 1.5)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(bud)
        assign_mat(bud, vein_mat)
        vn_full = join_objs([vn, pet, bud], f"veins_full_{idx}")
        yaw, pitch = math.radians(yaw_d), math.radians(pitch_d)
        ox, oy = -math.sin(yaw) * 0.25, math.cos(yaw) * 0.25
        for part in (bl, vn_full):
            transform_apply(part, loc=(ox, oy, lz), rot=(pitch, 0.0, yaw))
        leaf_blades.append(bl)
        leaf_veins.append(vn_full)

    leaves_joined = join_objs(leaf_blades, "leaves")
    veins_joined = join_objs(leaf_veins, "leaf_veins")
    keyframe_sway(leaves_joined, 0.068, 0.052)
    keyframe_sway(veins_joined, 0.068, 0.052)

    def make_sculpted_petal(name, length=0.44, width=0.30, cup=0.06, mat=petal_mat):
        mesh = bpy.data.meshes.new(f"{name}_m")
        pet = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(pet)
        bm = bmesh.new()
        nu, nv = 14, 10
        tg, bg_p = [], []
        for iu in range(nu + 1):
            u = iu / nu
            w = width * 0.5 * math.sin(math.pow(u, 0.58) * math.pi * 0.94)
            notch = -0.018 * math.exp(-(((u - 1.0) * 8) ** 2))
            y = u * length + notch
            z_arch = math.sin(u * math.pi * 0.72) * 0.11 - (u**2.4) * 0.06
            tr, br = [], []
            for iv in range(nv + 1):
                v = -1.0 + 2.0 * (iv / nv)
                x = v * w
                z_cup = (v * v) * cup * math.sin(u * math.pi)
                th = 0.012 * (1.0 - 0.5 * abs(v))
                tr.append(bm.verts.new((x, y, z_arch + z_cup + th * 0.5)))
                br.append(bm.verts.new((x, y, z_arch + z_cup - th * 0.5)))
            tg.append(tr)
            bg_p.append(br)
        for iu in range(nu):
            for iv in range(nv):
                bm.faces.new((tg[iu][iv], tg[iu][iv + 1], tg[iu + 1][iv + 1], tg[iu + 1][iv]))
                bm.faces.new((bg_p[iu][iv], bg_p[iu + 1][iv], bg_p[iu + 1][iv + 1], bg_p[iu][iv + 1]))
        for iu in range(nu):
            bm.faces.new((tg[iu][0], tg[iu + 1][0], bg_p[iu + 1][0], bg_p[iu][0]))
            bm.faces.new((tg[iu][nv], bg_p[iu][nv], bg_p[iu + 1][nv], tg[iu + 1][nv]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(pet)
        assign_mat(pet, mat)
        return pet

    fz = 1.98
    fl_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.11, location=(0, 0, fz))
    rec = bpy.context.active_object
    rec.scale = (1.1, 1.1, 0.85)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(rec)
    assign_mat(rec, sepal_mat)
    fl_parts.append(rec)

    for k in range(5):
        sep = make_sculpted_petal(f"sepal_{k}", length=0.26, width=0.12, cup=0.03, mat=sepal_mat)
        transform_apply(sep, loc=(0, 0, fz - 0.01), rot=(math.radians(8), 0, (k / 5.0) * 2.0 * math.pi + math.pi / 5.0))
        fl_parts.append(sep)
        pet = make_sculpted_petal(f"petal_{k}", length=0.46, width=0.34, cup=0.065, mat=petal_mat)
        transform_apply(pet, loc=(0, 0, fz + 0.03), rot=(math.radians(24), math.radians(5), (k / 5.0) * 2.0 * math.pi))
        fl_parts.append(pet)

    fl_parts.append(create_tube("pistil_style", [(0, 0, fz + 0.02), (0, 0, fz + 0.24)], [0.048, 0.022], pistil_mat, segs=12))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.038, location=(0, 0, fz + 0.25))
    stig = bpy.context.active_object
    stig.scale = (1.2, 1.2, 0.7)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(stig)
    assign_mat(stig, pistil_mat)
    fl_parts.append(stig)

    for k in range(10):
        a_st = (k / 10.0) * 2.0 * math.pi + 0.15
        r_tip = 0.14 + (k % 2) * 0.03
        z_tip = fz + 0.21 + (k % 2) * 0.03
        p0 = (math.cos(a_st) * 0.055, math.sin(a_st) * 0.055, fz + 0.04)
        pm = (math.cos(a_st) * (r_tip * 0.75), math.sin(a_st) * (r_tip * 0.75), fz + 0.14)
        p1 = (math.cos(a_st) * r_tip, math.sin(a_st) * r_tip, z_tip)
        fl_parts.append(create_tube(f"fil_{k}", [p0, pm, p1], [0.010, 0.008, 0.006], filament_mat, segs=6))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.024, location=p1, rotation=(0, 0, a_st))
        anth = bpy.context.active_object
        anth.scale = (0.75, 1.45, 0.85)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(anth)
        assign_mat(anth, anther_mat)
        fl_parts.append(anth)

    fl_obj = join_objs(fl_parts, "flower")
    keyframe_sway(fl_obj, 0.075, 0.062)

    # Sculpted rounded cutaway mesophyll cell cluster (replaces clunky floating green cube!)
    cc = Vector((1.52, -0.25, 1.08))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=20, radius=0.34, location=cc)
    cell_outer = bpy.context.active_object
    cell_outer.scale = (1.12, 0.78, 1.24)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # Flatten front face slightly for crisp anatomical lens-cutaway window
    bm_co = bmesh.new()
    bm_co.from_mesh(cell_outer.data)
    for v in bm_co.verts:
        if v.co.y < cc.y - 0.14:
            v.co.y = cc.y - 0.14
    bm_co.to_mesh(cell_outer.data)
    bm_co.free()
    smooth_obj(cell_outer)
    assign_mat(cell_outer, cell_wall_mat)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=16, radius=0.18, location=cc + Vector((0, 0.03, -0.02)))
    cvac = bpy.context.active_object
    cvac.scale = (1.02, 0.76, 1.25)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(cvac)
    assign_mat(cvac, vacuole_mat)
    # Thin curved petiole-lens tether connecting cell inset cleanly toward the upper right leaf
    cell_tether = create_tube(
        "cell_tether",
        [(0.96, -0.02, 1.12), (1.18, -0.14, 1.10), (1.28, -0.22, 1.08)],
        [0.014, 0.012, 0.010],
        vein_mat,
        segs=8,
    )
    join_objs([cell_outer, cvac, cell_tether], "plant_cells")

    chl_parent = bpy.data.objects.new("chlorophyll", None)
    bpy.context.collection.objects.link(chl_parent)
    chl_objs = []
    for k in range(8):
        ang = (k / 8.0) * 2.0 * math.pi
        pos = cc + Vector((math.cos(ang) * 0.22, -0.08 + math.sin(ang) * 0.10, math.sin(ang * 2.0) * 0.18))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.048, location=pos, rotation=(0.3, 0, ang))
        co = bpy.context.active_object
        co.scale = (1.35, 0.85, 0.55)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(co)
        assign_mat(co, chloro_mat)
        chl_objs.append(co)
    chl_mesh = join_objs(chl_objs, "chlorophyll_organelles")
    chl_mesh.parent = chl_parent
    # Subtle cytoplasmic streaming orbit around central vacuole
    bpy.context.scene.cursor.location = cc
    bpy.ops.object.select_all(action="DESELECT")
    chl_mesh.select_set(True)
    bpy.context.view_layer.objects.active = chl_mesh
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    for s in range(9):
        frac = s / 8.0
        f = int(round(1 + frac * (LOOP_FRAMES - 1)))
        chl_mesh.rotation_euler = (0.0, frac * 2.0 * math.pi * 0.35, 0.0)
        chl_mesh.keyframe_insert(data_path="rotation_euler", frame=f)

    export_glb("living-plant.glb")


# ==============================================================================
# 6. PLANT WATER TRANSPORT CUTAWAY (plant-water-transport.glb)
# Parts: soil_water, root_hairs, root_cortex, xylem, stem_cutaway, leaf_veins,
#        leaf_mesophyll, transpiration, water_flow
# ==============================================================================
def build_plant_water_transport() -> None:
    reset_scene()

    def make_half_shell_cylinder(name, r_out, r_in, z0, z1, mat, segs=22):
        mesh = bpy.data.meshes.new(f"{name}_m")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        o_bot, o_top, i_bot, i_top = [], [], [], []
        for k in range(segs + 1):
            phi = -0.08 * math.pi + (k / segs) * 1.16 * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            o_bot.append(bm.verts.new((cp * r_out, sp * r_out, z0)))
            o_top.append(bm.verts.new((cp * r_out, sp * r_out, z1)))
            i_bot.append(bm.verts.new((cp * r_in, sp * r_in, z0)))
            i_top.append(bm.verts.new((cp * r_in, sp * r_in, z1)))
        for k in range(segs):
            bm.faces.new((o_bot[k], o_bot[k + 1], o_top[k + 1], o_top[k]))
            bm.faces.new((i_bot[k], i_top[k], i_top[k + 1], i_bot[k + 1]))
            bm.faces.new((o_top[k], o_top[k + 1], i_top[k + 1], i_top[k]))
            bm.faces.new((o_bot[k], i_bot[k], i_bot[k + 1], o_bot[k + 1]))
        bm.faces.new((o_bot[0], o_top[0], i_top[0], i_bot[0]))
        bm.faces.new((o_bot[segs], i_bot[segs], i_top[segs], o_top[segs]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(obj)
        assign_mat(obj, mat)
        return obj

    def create_tapered_half_tube(name, z_bot, z_top, r_outer, r_inner, mat, segs=20):
        mesh = bpy.data.meshes.new(f"{name}_m")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        z_steps = 10
        out_g, in_g = [], []
        for iz in range(z_steps + 1):
            fz = iz / z_steps
            z = z_bot + fz * (z_top - z_bot)
            taper = 0.55 + 0.45 * min(1.0, fz * 3.0)
            ro, ri = r_outer * taper, r_inner * taper
            orow, irow = [], []
            for ip in range(segs + 1):
                phi = -0.04 * math.pi + (ip / segs) * 1.08 * math.pi
                orow.append(bm.verts.new((ro * math.cos(phi), ro * math.sin(phi), z)))
                irow.append(bm.verts.new((ri * math.cos(phi), ri * math.sin(phi), z)))
            out_g.append(orow)
            in_g.append(irow)
        for iz in range(z_steps):
            for ip in range(segs):
                bm.faces.new((out_g[iz][ip], out_g[iz][ip + 1], out_g[iz + 1][ip + 1], out_g[iz + 1][ip]))
                bm.faces.new((in_g[iz][ip], in_g[iz + 1][ip], in_g[iz + 1][ip + 1], in_g[iz][ip + 1]))
            bm.faces.new((in_g[iz][0], out_g[iz][0], out_g[iz + 1][0], in_g[iz + 1][0]))
            bm.faces.new((out_g[iz][segs], in_g[iz][segs], in_g[iz + 1][segs], out_g[iz + 1][segs]))
        for ip in range(segs):
            bm.faces.new((in_g[z_steps][ip], in_g[z_steps][ip + 1], out_g[z_steps][ip + 1], out_g[z_steps][ip]))
            bm.faces.new((out_g[0][ip], out_g[0][ip + 1], in_g[0][ip + 1], in_g[0][ip]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(obj)
        assign_mat(obj, mat)
        return obj

    soil_mat = make_mat("SoilLoamBlock", "#3B281C", roughness=0.92)
    topsoil_mat = make_mat("TopsoilHumus", "#4E3626", roughness=0.88)
    grain_mat = make_mat("MineralSoilGrain", "#7C6450", roughness=0.78)
    water_film_mat = make_mat("SoilWaterMeniscus", "#0284C7", roughness=0.10, coat=0.7, emission_hex="#38BDF8", emission_strength=0.35, alpha=0.68)
    cortex_mat = make_mat("RootCortexParenchyma", "#DEC094", roughness=0.62, subsurface=0.12)
    endo_mat = make_mat("EndodermisCasparian", "#B45309", roughness=0.42, coat=0.25)
    hair_mat = make_mat("EpidermalRootHairs", "#F7EAD2", roughness=0.42)
    stem_cut_mat = make_mat("HerbaceousStemShell", "#2D6E36", roughness=0.38, coat=0.22, subsurface=0.14)
    pith_mat = make_mat("StemPithCortex", "#A7D49B", roughness=0.48)
    xylem_mat = make_mat("LignifiedXylemVessel", "#0369A1", roughness=0.26, coat=0.35, emission_hex="#0EA5E9", emission_strength=0.22)
    lignin_ring_mat = make_mat("AnnularLigninRings", "#7DD3FC", roughness=0.30)
    leaf_mat = make_mat("CutawayLeafLamina", "#1F6E34", roughness=0.32, coat=0.26, subsurface=0.20, alpha=0.86)
    vein_mat = make_mat("XylemLeafVenation", "#0EA5E9", roughness=0.24, coat=0.35, emission_hex="#38BDF8", emission_strength=0.3)
    h2o_ox_mat = make_mat("WaterMolOxygen", "#0284C7", roughness=0.14, coat=0.6, emission_hex="#38BDF8", emission_strength=0.55)
    h2o_hy_mat = make_mat("WaterMolHydrogen", "#F8FAFC", roughness=0.22)
    vapour_mat = make_mat("TranspirationMist", "#7DD3FC", roughness=0.16, emission_hex="#BAE6FD", emission_strength=0.5, alpha=0.68)

    # 0. Sculpted 3D Sun driving stomatal opening & transpiration pull
    build_sculpted_sun(
        sun_pos=(-1.42, -0.12, 2.38),
        sun_radius=0.35,
        target_points=[
            (-0.92, -0.08, 1.48),
            (-0.36, -0.06, 1.28),
            (0.96, -0.08, 1.76),
        ],
    )

    # 1. SOIL_WATER behind Y = +0.05 so front cutaway root cortex, Casparian endodermis & root hairs are unobstructed
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.48, -1.20))
    soil_blk = bpy.context.active_object
    soil_blk.scale = (3.10, 0.84, 1.36)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = soil_blk.modifiers.new("Bevel", "BEVEL")
    mod.width = 0.045
    mod.segments = 3
    bpy.context.view_layer.objects.active = soil_blk
    bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth_obj(soil_blk)
    assign_mat(soil_blk, soil_mat)

    soil_parts = [soil_blk]
    for i in range(9):
        tx = -1.32 + i * 0.33
        ty = 0.26 if abs(tx) < 0.28 else (0.14 + (i % 2) * 0.05)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.20, location=(tx, ty, -0.53))
        clod = bpy.context.active_object
        clod.scale = (1.15, 0.75, 0.32)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(clod)
        assign_mat(clod, topsoil_mat)
        soil_parts.append(clod)

    grain_coords = [
        (-1.26, 0.03, -0.82), (-0.88, 0.02, -0.90), (-0.54, 0.02, -0.86),
        (-1.12, 0.03, -1.16), (-0.72, 0.02, -1.18), (-1.28, 0.03, -1.52), (-0.86, 0.02, -1.48), (-0.50, 0.02, -1.44),
        (1.26, 0.03, -0.84), (0.90, 0.02, -0.92), (0.54, 0.02, -0.88),
        (1.14, 0.03, -1.20), (0.74, 0.02, -1.22), (1.28, 0.03, -1.54), (0.88, 0.02, -1.50), (0.52, 0.02, -1.46),
    ]
    for idx, (gx, gy, gz) in enumerate(grain_coords):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.072, location=(gx, gy, gz))
        gr = bpy.context.active_object
        gr.scale = (1.18, 0.65, 0.92)
        gr.rotation_euler = (idx * 0.5, idx * 0.8, idx * 0.3)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        smooth_obj(gr)
        assign_mat(gr, grain_mat)
        soil_parts.append(gr)

        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.105, location=(gx, gy - 0.01, gz))
        wf = bpy.context.active_object
        wf.scale = (1.22, 0.62, 0.95)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        smooth_obj(wf)
        assign_mat(wf, water_film_mat)
        soil_parts.append(wf)
    join_objs(soil_parts, "soil_water")

    # 2. ROOT_CORTEX: Cutaway root cortex + Casparian endodermis + root cap + lateral roots
    cortex_shell = create_tapered_half_tube("rc_outer", -1.78, -0.48, 0.25, 0.13, cortex_mat, segs=20)
    endo_shell = create_tapered_half_tube("rc_endodermis", -1.74, -0.48, 0.128, 0.092, endo_mat, segs=18)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.135, location=(0.0, 0.04, -1.80))
    rcap = bpy.context.active_object
    rcap.scale = (1.0, 0.72, 1.35)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_obj(rcap)
    assign_mat(rcap, cortex_mat)
    lat_l1 = create_tube("rc_lat_l1", [(-0.20, 0.02, -0.86), (-0.42, 0.01, -0.96), (-0.68, 0.01, -1.12)], [0.055, 0.038, 0.016], cortex_mat, segs=8)
    lat_l2 = create_tube("rc_lat_l2", [(-0.18, 0.02, -1.32), (-0.40, 0.01, -1.42), (-0.62, 0.01, -1.56)], [0.048, 0.032, 0.014], cortex_mat, segs=8)
    lat_r1 = create_tube("rc_lat_r1", [(0.20, 0.02, -0.90), (0.44, 0.01, -1.00), (0.70, 0.01, -1.16)], [0.055, 0.038, 0.016], cortex_mat, segs=8)
    lat_r2 = create_tube("rc_lat_r2", [(0.18, 0.02, -1.36), (0.40, 0.01, -1.46), (0.64, 0.01, -1.60)], [0.048, 0.032, 0.014], cortex_mat, segs=8)
    join_objs([cortex_shell, endo_shell, rcap, lat_l1, lat_l2, lat_r1, lat_r2], "root_cortex")

    # 3. ROOT_HAIRS reaching into capillary water films
    hair_specs = [
        ((-0.23, -0.01, -0.78), (-0.56, -0.03, -0.82), (-0.90, -0.02, -0.89)),
        ((-0.24, -0.01, -0.96), (-0.62, -0.04, -1.04), (-1.08, -0.02, -1.15)),
        ((-0.23, -0.01, -1.14), (-0.52, -0.03, -1.18), (-0.75, -0.02, -1.19)),
        ((-0.22, -0.01, -1.30), (-0.56, -0.04, -1.38), (-0.88, -0.02, -1.47)),
        ((-0.20, -0.01, -1.48), (-0.42, -0.03, -1.50), (-0.54, -0.02, -1.46)),
        ((0.23, -0.01, -0.80), (0.56, -0.03, -0.84), (0.91, -0.02, -0.91)),
        ((0.24, -0.01, -0.98), (0.64, -0.04, -1.08), (1.12, -0.02, -1.19)),
        ((0.23, -0.01, -1.16), (0.54, -0.03, -1.20), (0.76, -0.02, -1.22)),
        ((0.22, -0.01, -1.34), (0.56, -0.04, -1.42), (0.89, -0.02, -1.49)),
        ((0.20, -0.01, -1.50), (0.42, -0.03, -1.52), (0.54, -0.02, -1.47)),
    ]
    join_objs([create_tube(f"rh_{idx}", [p0, p1, p2], [0.024, 0.016, 0.008], hair_mat, segs=8) for idx, (p0, p1, p2) in enumerate(hair_specs)], "root_hairs")

    # 4. STEM_CUTAWAY
    st_outer = make_half_shell_cylinder("st_outer", r_out=0.23, r_in=0.16, z0=-0.52, z1=1.95, mat=stem_cut_mat)
    st_pith = make_half_shell_cylinder("st_pith", r_out=0.158, r_in=0.105, z0=-0.52, z1=1.92, mat=pith_mat)
    join_objs([st_outer, st_pith], "stem_cutaway")

    # 5. XYLEM with annular lignin reinforcement rings
    xyl_parts = []
    for x_off in (-0.068, 0.0, 0.068):
        xyl_parts.append(
            create_tube(
                f"xylem_pipe_{x_off:.2f}",
                [(x_off * 0.75, -0.02, -1.66), (x_off, -0.03, -0.45), (x_off, -0.03, 0.85), (x_off, -0.02, 1.88)],
                [0.022, 0.027, 0.027, 0.021],
                xylem_mat,
                segs=10,
            )
        )
        if x_off != 0.0:
            for rz_i in range(14):
                bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=6, major_radius=0.030, minor_radius=0.0055, location=(x_off, -0.03, -1.45 + rz_i * 0.23))
                ring = bpy.context.active_object
                smooth_obj(ring)
                assign_mat(ring, lignin_ring_mat)
                xyl_parts.append(ring)
    xyl_parts.append(create_tube("x_br_l", [(-0.068, -0.03, 1.12), (-0.42, -0.04, 1.32), (-1.18, -0.04, 1.48)], [0.024, 0.020, 0.010], xylem_mat, segs=8))
    xyl_parts.append(create_tube("x_br_r", [(0.068, -0.03, 1.46), (0.45, -0.04, 1.66), (1.24, -0.04, 1.82)], [0.024, 0.020, 0.010], xylem_mat, segs=8))
    join_objs(xyl_parts, "xylem")

    # 6 & 7. SERRATED LEAVES & LEAF VEINS
    def build_wt_leaf(name, length=1.48, max_width=0.78, arch=0.20):
        mesh = bpy.data.meshes.new(f"{name}_m")
        bl = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(bl)
        bm = bmesh.new()
        nu, nv = 24, 12
        tg, bg_l = [], []
        for iu in range(nu + 1):
            u = iu / nu
            base_p = math.sin(math.pow(u, 0.72) * math.pi) * (1.0 - 0.16 * u)
            teeth = 0.038 * math.sin(u * 13.0 * 2.0 * math.pi) * math.sin(u * math.pi) if 0.1 < u < 0.94 else 0.0
            wh = max_width * 0.5 * max(0.005, base_p + teeth * base_p)
            zc = math.sin(u * math.pi * 0.80) * arch - (u**2) * arch * 0.72
            y = u * length
            tr, br = [], []
            for iv in range(nv + 1):
                v = -1.0 + 2.0 * (iv / nv)
                x = v * wh
                zf = zc + (abs(v) ** 1.2) * 0.065 * math.sin(u * math.pi)
                th = 0.022 * (1.0 - 0.6 * abs(v))
                tr.append(bm.verts.new((x, y, zf + th * 0.5)))
                br.append(bm.verts.new((x, y, zf - th * 0.5)))
            tg.append(tr)
            bg_l.append(br)
        for iu in range(nu):
            for iv in range(nv):
                bm.faces.new((tg[iu][iv], tg[iu][iv + 1], tg[iu + 1][iv + 1], tg[iu + 1][iv]))
                bm.faces.new((bg_l[iu][iv], bg_l[iu + 1][iv], bg_l[iu + 1][iv + 1], bg_l[iu][iv + 1]))
        for iu in range(nu):
            bm.faces.new((tg[iu][0], tg[iu + 1][0], bg_l[iu + 1][0], bg_l[iu][0]))
            bm.faces.new((tg[iu][nv], bg_l[iu][nv], bg_l[iu + 1][nv], tg[iu + 1][nv]))
        bm.to_mesh(mesh)
        bm.free()
        smooth_obj(bl)
        assign_mat(bl, leaf_mat)

        vns = []
        mpts = [(0, (k / 10.0) * length * 0.95, math.sin((k / 10.0) * math.pi * 0.8) * arch - ((k / 10.0) ** 2) * arch * 0.72 - 0.008) for k in range(11)]
        mrads = [0.022 * (1.0 - 0.72 * (k / 10.0)) + 0.004 for k in range(11)]
        vns.append(create_tube(f"{name}_mid", mpts, mrads, vein_mat, segs=8))
        for k in range(5):
            u0 = 0.16 + k * 0.15
            u1 = min(0.92, u0 + 0.14)
            w1 = max_width * 0.43 * math.sin(math.pow(u1, 0.72) * math.pi)
            z0 = math.sin(u0 * math.pi * 0.8) * arch - (u0**2) * arch * 0.72
            z1 = math.sin(u1 * math.pi * 0.8) * arch - (u1**2) * arch * 0.72 + 0.048 * math.sin(u1 * math.pi)
            for sgn in (-1.0, 1.0):
                vns.append(create_tube(f"{name}_sv_{k}_{sgn}", [(0, u0 * length, z0), (sgn * w1 * 0.55, (u0 + 0.07) * length, (z0 + z1) * 0.5 + 0.01), (sgn * w1, u1 * length, z1)], [0.011, 0.008, 0.004], vein_mat, segs=6))
        return bl, join_objs(vns, f"{name}_veins")

    lb_l, lv_l = build_wt_leaf("wt_l", length=1.48, max_width=0.78)
    lb_r, lv_r = build_wt_leaf("wt_r", length=1.54, max_width=0.82)
    for o in (lb_l, lv_l):
        transform_apply(o, loc=(-0.18, -0.04, 1.18), rot=(math.radians(15), 0, math.radians(86)))
    for o in (lb_r, lv_r):
        transform_apply(o, loc=(0.18, -0.04, 1.50), rot=(math.radians(14), 0, math.radians(-86)))
    join_objs([lb_l, lb_r], "leaf_mesophyll")
    join_objs([lv_l, lv_r], "leaf_veins")

    def make_h2o_triad(name, ox_mat=h2o_ox_mat):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.052, location=(0, 0, 0))
        ox = bpy.context.active_object
        assign_mat(ox, ox_mat)
        ha, d = math.radians(52.25), 0.068
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.034, location=(-math.sin(ha) * d, 0, math.cos(ha) * d))
        h1 = bpy.context.active_object
        assign_mat(h1, h2o_hy_mat)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.034, location=(math.sin(ha) * d, 0, math.cos(ha) * d))
        h2 = bpy.context.active_object
        assign_mat(h2, h2o_hy_mat)
        m = join_objs([ox, h1, h2], name)
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        smooth_obj(m)
        return m

    flow_parent = bpy.data.objects.new("water_flow", None)
    bpy.context.collection.objects.link(flow_parent)
    l_path = [(-0.96, -0.05, -0.84), (-0.24, -0.06, -0.82), (-0.068, -0.06, -0.45), (-0.068, -0.06, 0.35), (-0.068, -0.06, 1.12), (-0.60, -0.06, 1.38), (-1.28, -0.05, 1.52)]
    r_path = [(0.98, -0.05, -0.88), (0.24, -0.06, -0.86), (0.068, -0.06, -0.40), (0.068, -0.06, 0.55), (0.068, -0.06, 1.46), (0.64, -0.06, 1.72), (1.34, -0.05, 1.86)]
    for k in range(5):
        ml = make_h2o_triad(f"wf_l_{k}")
        ml.parent = flow_parent
        keyframe_loop(ml, l_path, phase=k / 5.0)
        mr = make_h2o_triad(f"wf_r_{k}")
        mr.parent = flow_parent
        keyframe_loop(mr, r_path, phase=(k + 0.5) / 5.0)

    tr_parent = bpy.data.objects.new("transpiration", None)
    bpy.context.collection.objects.link(tr_parent)
    for k in range(4):
        vl = make_h2o_triad(f"tr_l_{k}", ox_mat=vapour_mat)
        vl.parent = tr_parent
        keyframe_loop(vl, [(-0.92 - k * 0.12, -0.08, 1.36), (-1.12 - k * 0.14, -0.14, 1.74), (-1.32 - k * 0.15, -0.18, 2.24)], phase=k / 4.0)
        vr = make_h2o_triad(f"tr_r_{k}", ox_mat=vapour_mat)
        vr.parent = tr_parent
        keyframe_loop(vr, [(0.96 + k * 0.12, -0.08, 1.68), (1.16 + k * 0.14, -0.14, 2.05), (1.36 + k * 0.15, -0.18, 2.52)], phase=(k + 0.35) / 4.0)

    export_glb("plant-water-transport.glb")


def main() -> None:
    import sys
    only = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else set()
    builders = [
        ("chloroplast-3d", build_chloroplast_3d),
        ("leaf-cross-section", build_leaf_cross_section),
        ("thylakoid-reactions", build_thylakoid_reactions),
        ("stomata-closeup", build_stomata_closeup),
        ("living-plant", build_living_plant),
        ("plant-water-transport", build_plant_water_transport),
    ]
    ran = 0
    for name, fn in builders:
        if only and name not in only:
            continue
        print(f"Building {fn.__name__}...")
        fn()
        ran += 1
    print(f"Built {ran} Photosynthesis Blender 3D GLB assets in {OUT_DIR}")


if __name__ == "__main__":
    main()
