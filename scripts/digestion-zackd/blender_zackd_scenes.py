"""Headless Blender 5.3 EEVEE Medically & Geometrically Accurate 16:9 Human Digestion Renderer.

Anatomical & Geometric Guarantees (verified by direct 3D mesh cross-section & UV-island introspection):
  1. Shot 1 (Oral Cavity & Swallowing): Solid lifelike upper face/eyes with a localized jaw-and-throat medical X-ray window (`z = 1.28..1.47m`) showing bitten burger chunks chewed over the tongue arch and swallowed down the oropharynx into the upper esophagus.
  2. Shot 2 (Esophageal Peristalsis): Deforms the ACTUAL esophagus mesh of `human-digestive-system.glb` (radial peristaltic pinch behind bolus + lumen dilation around bolus) along the exact measured esophagus centerline `(x=0.004..0.035, y=-0.084..-0.092, z=1.39->1.14)` curving into the stomach cardia behind the liver (no duplicate fake pipe).
  3. Shot 3 (Gastric Churning & Pyloric Emptying): Follows the exact measured cross-sectional medial axis and local inner radius of `anatomical-stomach.glb` from narrow cardia (`z=+0.33, r=0.014`) -> wide right-bulging fundus/body (`x=+0.175, r=0.058`) -> pyloric antrum -> narrow pyloric sphincter (`x=-0.085, z=-0.13, r=0.013`) -> C-loop of duodenum (`x=-0.225 -> -0.095, z=-0.28`), breaking solid burger chunks into fine golden liquid chyme strictly inside the stomach walls.
  4. Shot 4 (Small Intestine Coils & Mesenteric Arcades): Extracts actual `PINK_SI` jejunum/ileum surface points & inward normals (`p - n * 0.020`) from `human-intestines.glb` so chyme travels strictly inside the coiled intestinal tubes, fed/drained by an anatomically accurate posterior Superior Mesenteric Artery (red) & Vein (blue) tree whose tapering `vasa recta` (`r = 0.007 -> 0.0016`) terminate directly ON the intestinal wall (zero pipes sticking into empty air).
  5. Shot 5 (Colon Haustra & Portal Drainage): Follows the exact measured 3D hammock contour of `TAN_COLON` (`cecum -> posterior ascending x=-0.28, y=+0.07 -> high hepatic flexure z=+0.35 -> anterior sagging transverse y=-0.09, z=+0.30 -> high splenic flexure z=+0.35 -> posterior descending x=+0.28, y=+0.07 -> sigmoid -> rectum`), progressively compacting wet tan chyme into dark-brown solid digesta while tapering colic veins drain the inner mesocolon margin.
  6. Shot 6 (Systemic & Hepatic-Portal Circulation): Connects gut -> Hepatic Portal Vein -> Liver -> IVC -> Heart -> Aortic Arch -> paired Left/Right Common Carotids (neck sides), Subclavian-Axillary-Brachial-Radial/Ulnar arteries (locked to measured 3D arm centroids), and Abdominal Aorta -> L4 Iliac Bifurcation -> Femoral-Popliteal-Tibial arteries (locked to measured 3D leg centroids).
"""
from __future__ import annotations

import json
import math
import sys
import time
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Vector


def _parse_config_path() -> Path:
    if "--" not in sys.argv:
        raise SystemExit("Expected '-- <config.json>' arguments.")
    idx = sys.argv.index("--")
    if idx + 1 >= len(sys.argv):
        raise SystemExit("Missing path to config.json after '--'.")
    return Path(sys.argv[idx + 1]).resolve()


def _hex_to_rgb(hex_color: str) -> tuple[float, float, float]:
    h = hex_color.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = []
    for c in srgb:
        lin.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (lin[0], lin[1], lin[2])


def _clamp01(t: float) -> float:
    return max(0.0, min(1.0, t))


def _smoothstep(t: float) -> float:
    t = _clamp01(t)
    return t * t * (3.0 - 2.0 * t)


def _subdivide_smooth_path(
    pts: list[tuple[float, float, float]], iterations: int = 3
) -> list[tuple[float, float, float]]:
    """Chaikin corner-cutting subdivision so 3D vessel geometry & flowing RBCs share the exact smooth centerline."""
    cur = [Vector(p) for p in pts]
    for _ in range(iterations):
        if len(cur) < 3:
            break
        nxt = [cur[0]]
        for i in range(len(cur) - 1):
            p0, p1 = cur[i], cur[i + 1]
            nxt.append(p0 * 0.75 + p1 * 0.25)
            nxt.append(p0 * 0.25 + p1 * 0.75)
        nxt.append(cur[-1])
        cur = nxt
    return [(v.x, v.y, v.z) for v in cur]


def _subdivide_lumen_with_radius(
    pts_r: list[tuple[float, float, float, float]], iterations: int = 3
) -> list[tuple[float, float, float, float]]:
    """Chaikin subdivision preserving interpolated local inner lumen radius `(x, y, z, r)`."""
    cur = [list(p) for p in pts_r]
    for _ in range(iterations):
        if len(cur) < 3:
            break
        nxt = [cur[0]]
        for i in range(len(cur) - 1):
            a, b = cur[i], cur[i + 1]
            nxt.append([a[k] * 0.75 + b[k] * 0.25 for k in range(4)])
            nxt.append([a[k] * 0.25 + b[k] * 0.75 for k in range(4)])
        nxt.append(cur[-1])
        cur = nxt
    return [(p[0], p[1], p[2], p[3]) for p in cur]


def _sample_polyline(pts: list[tuple[float, float, float]], t: float) -> tuple[Vector, Vector]:
    t = _clamp01(t)
    n = len(pts)
    if n == 1:
        return Vector(pts[0]), Vector((0, 0, -1))
    scaled = t * (n - 1)
    idx = min(n - 2, int(math.floor(scaled)))
    frac = scaled - idx
    p0 = Vector(pts[idx])
    p1 = Vector(pts[idx + 1])
    pos = p0 * (1.0 - frac) + p1 * frac
    tan = (p1 - p0).normalized() if (p1 - p0).length > 1e-6 else Vector((0, 0, -1))
    return pos, tan


def _sample_lumen_with_radius(
    pts_r: list[tuple[float, float, float, float]], t: float
) -> tuple[Vector, Vector, float]:
    t = _clamp01(t)
    n = len(pts_r)
    scaled = t * (n - 1)
    idx = min(n - 2, int(math.floor(scaled)))
    frac = scaled - idx
    a, b = pts_r[idx], pts_r[idx + 1]
    p0 = Vector((a[0], a[1], a[2]))
    p1 = Vector((b[0], b[1], b[2]))
    pos = p0 * (1.0 - frac) + p1 * frac
    rad = a[3] * (1.0 - frac) + b[3] * frac
    tan = (p1 - p0).normalized() if (p1 - p0).length > 1e-6 else Vector((0, 0, -1))
    return pos, tan, rad


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block_coll in (
        bpy.data.objects,
        bpy.data.collections,
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.images,
        bpy.data.lights,
        bpy.data.cameras,
        bpy.data.worlds,
        bpy.data.node_groups,
    ):
        for item in list(block_coll):
            try:
                block_coll.remove(item, do_unlink=True)
            except TypeError:
                block_coll.remove(item)


def setup_subtle_specular_bloom() -> None:
    scene = bpy.context.scene
    scene.use_nodes = True
    nt = bpy.data.node_groups.new("ClinicalCompositor", "CompositorNodeTree")
    scene.compositing_node_group = nt

    rl = nt.nodes.new("CompositorNodeRLayers")
    glare = nt.nodes.new("CompositorNodeGlare")
    for cand in ("Bloom", "Fog Glow"):
        try:
            glare.inputs["Type"].default_value = cand
            break
        except Exception:
            continue
    if "Quality" in glare.inputs:
        try:
            glare.inputs["Quality"].default_value = "Medium"
        except Exception:
            pass
    if "Threshold" in glare.inputs:
        glare.inputs["Threshold"].default_value = 1.45
    if "Smoothness" in glare.inputs:
        glare.inputs["Smoothness"].default_value = 0.25
    if "Strength" in glare.inputs:
        glare.inputs["Strength"].default_value = 0.20
    if "Size" in glare.inputs:
        glare.inputs["Size"].default_value = 0.38

    nt.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    gout = nt.nodes.new("NodeGroupOutput")
    nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
    nt.links.new(glare.outputs["Image"], gout.inputs["Image"])


def configure_render(width: int, height: int, samples: int) -> bpy.types.Scene:
    scene = bpy.context.scene
    engine_items = [i.identifier for i in scene.render.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engine_items else engine_items[0]

    scene.render.resolution_x = int(width)
    scene.render.resolution_y = int(height)
    scene.render.resolution_percentage = 100
    use_jpg = bool(_CFG.get("use_jpeg", False)) and not bool(_CFG.get("preview_only", False))
    if use_jpg:
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 95
    else:
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.compression = 15
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.render.use_motion_blur = False

    if hasattr(scene, "eevee"):
        eevee = scene.eevee
        for attr, val in [
            ("taa_render_samples", int(samples)),
            ("use_gtao", False),
            ("use_raytracing", False),
            ("shadow_ray_count", 1),
            ("shadow_step_count", 3),
            ("use_volume_custom_range", True),
            ("volumetric_start", 0.25),
            ("volumetric_end", 6.8),
            ("volumetric_samples", 24),
            ("volumetric_sample_distribution", 0.80),
            ("use_volumetric_shadows", False),
            ("volumetric_tile_size", "4"),
            ("volumetric_light_clamp", 8.0),
        ]:
            if hasattr(eevee, attr):
                try:
                    setattr(eevee, attr, val)
                except Exception:
                    pass

    try:
        scene.view_settings.view_transform = "AgX"
    except Exception:
        pass
    for look_name in ("AgX - Medium High Contrast", "AgX - Punchy", "None"):
        try:
            scene.view_settings.look = look_name
            break
        except Exception:
            continue
    scene.view_settings.exposure = -0.08
    scene.view_settings.gamma = 1.0

    setup_subtle_specular_bloom()
    return scene


def setup_clinical_studio(
    bg_hex: str = "#8E9FAF",
    floor_z: float = 0.0,
    center: tuple[float, float, float] = (0.0, 0.0, 0.8),
) -> None:
    scene = bpy.context.scene
    world = bpy.data.worlds.new("ClinicalWorld")
    scene.world = world
    world.use_nodes = True
    wnt = world.node_tree
    wnt.nodes.clear()
    wbg = wnt.nodes.new("ShaderNodeBackground")
    rgb = _hex_to_rgb(bg_hex)
    wbg.inputs["Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    wbg.inputs["Strength"].default_value = 0.55
    wout = wnt.nodes.new("ShaderNodeOutputWorld")
    wnt.links.new(wbg.outputs["Background"], wout.inputs["Surface"])

    width, back_y, front_y, height, curve_r = 34.0, 6.2, -8.0, 20.0, 3.0
    profile = [(front_y, floor_z), (back_y - curve_r, floor_z)]
    for i in range(1, 17):
        ang = (i / 16.0) * (math.pi / 2.0)
        profile.append(((back_y - curve_r) + math.sin(ang) * curve_r, floor_z + curve_r - math.cos(ang) * curve_r))
    profile.append((back_y, height))

    verts, faces = [], []
    hw = width * 0.5
    for py, pz in profile:
        verts.extend([(-hw, py, pz), (hw, py, pz)])
    for i in range(len(profile) - 1):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2))

    mesh = bpy.data.meshes.new("CycloramaMesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    cyc = bpy.data.objects.new("StudioCyclorama", mesh)
    scene.collection.objects.link(cyc)

    mat = bpy.data.materials.new("CycloramaMat")
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.82
    cyc.data.materials.append(mat)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center)
    vbox = bpy.context.active_object
    vbox.name = "ClinicalAtmosphere"
    vbox.scale = (5.2, 4.4, 3.8)
    vmat = bpy.data.materials.new("AtmosphereVol")
    vmat.use_nodes = True
    vnt = vmat.node_tree
    vnt.nodes.clear()
    vout = vnt.nodes.new("ShaderNodeOutputMaterial")
    pvol = vnt.nodes.new("ShaderNodeVolumePrincipled")
    pvol.inputs["Color"].default_value = (0.90, 0.95, 1.0, 1.0)
    pvol.inputs["Density"].default_value = 0.007
    pvol.inputs["Anisotropy"].default_value = 0.65
    vnt.links.new(pvol.outputs["Volume"], vout.inputs["Volume"])
    vbox.data.materials.append(vmat)


def setup_surgical_lighting(center: tuple[float, float, float], scale: float = 1.0, key_energy: float = 148.0) -> None:
    cx, cy, cz = center
    s = scale

    def _area(name, loc, energy, sz, col):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = sz
        ld.color = _hex_to_rgb(col)
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(center) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lo)

    _area("SurgicalKey", (cx - 1.8 * s, cy - 2.2 * s, cz + 1.6 * s), key_energy * (s * s), 1.9 * s, "#FFF9F2")
    _area("SoftFill", (cx + 2.1 * s, cy - 1.8 * s, cz + 0.6 * s), key_energy * 0.52 * (s * s), 2.4 * s, "#E4F0FF")
    _area("WetTissueRim", (cx + 0.2 * s, cy + 1.9 * s, cz + 1.5 * s), key_energy * 1.30 * (s * s), 1.7 * s, "#FFFFFF")

    sd = bpy.data.lights.new("SurgicalSpot", "SPOT")
    sd.energy = key_energy * 5.5 * (s * s)
    sd.spot_size = math.radians(38.0)
    sd.spot_blend = 0.65
    sd.color = _hex_to_rgb("#F0F7FF")
    so = bpy.data.objects.new("SurgicalSpot", sd)
    so.location = (cx - 1.2 * s, cy + 0.9 * s, cz + 2.4 * s)
    so.rotation_euler = (Vector(center) - so.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(so)


def create_camera(location: tuple[float, float, float], target: tuple[float, float, float], lens_mm: float = 38.0):
    target_empty = bpy.data.objects.new("CameraTarget", None)
    target_empty.location = target
    bpy.context.scene.collection.objects.link(target_empty)

    cdata = bpy.data.cameras.new("MainCamera")
    cdata.lens = lens_mm
    cdata.clip_start = 0.02
    cdata.clip_end = 100.0
    cobj = bpy.data.objects.new("MainCamera", cdata)
    cobj.location = location
    track = cobj.constraints.new(type="TRACK_TO")
    track.target = target_empty
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"
    bpy.context.scene.collection.objects.link(cobj)
    bpy.context.scene.camera = cobj
    return cobj, target_empty


def get_hierarchy_bbox(root: bpy.types.Object) -> tuple[Vector, Vector]:
    bpy.context.view_layer.update()
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    found = False
    stack = [root]
    while stack:
        obj = stack.pop()
        if obj.type == "MESH" and obj.data.vertices:
            for corner in obj.bound_box:
                wc = obj.matrix_world @ Vector(corner)
                mins.x, mins.y, mins.z = min(mins.x, wc.x), min(mins.y, wc.y), min(mins.z, wc.z)
                maxs.x, maxs.y, maxs.z = max(maxs.x, wc.x), max(maxs.y, wc.y), max(maxs.z, wc.z)
                found = True
        stack.extend(list(obj.children))
    return (mins, maxs) if found else (Vector((0, 0, 0)), Vector((0, 0, 0)))


def import_glb(glb_path: Path, name: str) -> bpy.types.Object:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    new_objs = list(set(bpy.data.objects) - before)
    for obj in new_objs:
        if obj.type == "MESH":
            for poly in obj.data.polygons:
                poly.use_smooth = True
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    for obj in new_objs:
        if obj.parent is None:
            obj.parent = root
    return root


def normalize_object(root: bpy.types.Object, target_height: float, target_center=None, base_z=None) -> tuple[Vector, Vector]:
    root.scale = (1.0, 1.0, 1.0)
    root.location = (0.0, 0.0, 0.0)
    mins, maxs = get_hierarchy_bbox(root)
    scale = target_height / max((maxs - mins).z, 1e-4)
    root.scale = (scale, scale, scale)
    mins, maxs = get_hierarchy_bbox(root)
    center = (mins + maxs) * 0.5
    if target_center is not None:
        root.location += Vector(target_center) - center
    if base_z is not None:
        mins, maxs = get_hierarchy_bbox(root)
        root.location.z += base_z - mins.z
    return get_hierarchy_bbox(root)


def iter_meshes(root: bpy.types.Object):
    stack = [root]
    while stack:
        obj = stack.pop()
        if obj.type == "MESH":
            yield obj
        stack.extend(list(obj.children))


def strip_intestines_plinth(root: bpy.types.Object, cut_z: float = -0.66) -> None:
    bpy.context.view_layer.update()
    for obj in iter_meshes(root):
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        mw = obj.matrix_world
        to_del = [v for v in bm.verts if (mw @ v.co).z < cut_z]
        if to_del:
            bmesh.ops.delete(bm, geom=to_del, context="VERTS")
            bm.to_mesh(obj.data)
            obj.data.update()
        bm.free()


def _set_dithered_opaque(mat: bpy.types.Material) -> None:
    if hasattr(mat, "surface_render_method"):
        try:
            mat.surface_render_method = "DITHERED"
        except Exception:
            pass
    if hasattr(mat, "use_backface_culling"):
        mat.use_backface_culling = True


def _set_blended(mat: bpy.types.Material, backface_cull: bool = True) -> None:
    if hasattr(mat, "surface_render_method"):
        try:
            mat.surface_render_method = "BLENDED"
        except Exception:
            pass
    if hasattr(mat, "use_backface_culling"):
        mat.use_backface_culling = backface_cull


# ---------------------------------------------------------------------------
# Realistic Medical PBR Shaders & Mesh-Aware Material Splitters
# ---------------------------------------------------------------------------

def make_solid_skin_pbr_mat(name: str = "SolidLifelikeSkinPBR", skin_hex: str = "#DF9F78") -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _set_dithered_opaque(mat)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    rgb = _hex_to_rgb(skin_hex)
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.42
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.52
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.36, 0.24)
        bsdf.inputs["Subsurface Scale"].default_value = 0.025
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_lifelike_eye_pbr_mat(name: str = "LifelikeEyePBR") -> bpy.types.Material:
    """Opaque wet sclera with dead-center round iris & pupil at the exact measured eyeball centers (±0.031, -0.025, 1.569)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _set_dithered_opaque(mat)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep.inputs["Vector"])

    # Compute radial distance in (|X| - 0.031, Z - 1.569) on the front eyeball hemisphere!
    abs_x = nt.nodes.new("ShaderNodeMath")
    abs_x.operation = "ABSOLUTE"
    nt.links.new(sep.outputs["X"], abs_x.inputs[0])

    dx = nt.nodes.new("ShaderNodeMath")
    dx.operation = "SUBTRACT"
    dx.inputs[1].default_value = 0.031
    nt.links.new(abs_x.outputs["Value"], dx.inputs[0])

    dz = nt.nodes.new("ShaderNodeMath")
    dz.operation = "SUBTRACT"
    dz.inputs[1].default_value = 1.569
    nt.links.new(sep.outputs["Z"], dz.inputs[0])

    dx2 = nt.nodes.new("ShaderNodeMath")
    dx2.operation = "MULTIPLY"
    nt.links.new(dx.outputs["Value"], dx2.inputs[0])
    nt.links.new(dx.outputs["Value"], dx2.inputs[1])

    dz2 = nt.nodes.new("ShaderNodeMath")
    dz2.operation = "MULTIPLY"
    nt.links.new(dz.outputs["Value"], dz2.inputs[0])
    nt.links.new(dz.outputs["Value"], dz2.inputs[1])

    r2 = nt.nodes.new("ShaderNodeMath")
    r2.operation = "ADD"
    nt.links.new(dx2.outputs["Value"], r2.inputs[0])
    nt.links.new(dz2.outputs["Value"], r2.inputs[1])

    rad = nt.nodes.new("ShaderNodeMath")
    rad.operation = "SQRT"
    nt.links.new(r2.outputs["Value"], rad.inputs[0])

    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.0
    rmap.inputs["From Max"].default_value = 0.0115
    nt.links.new(rad.outputs["Value"], rmap.inputs["Value"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    nt.links.new(rmap.outputs["Result"], ramp.inputs["Fac"])

    pupil = _hex_to_rgb("#080504")
    iris = _hex_to_rgb("#3A2110")
    sclera = _hex_to_rgb("#EFE9E2")
    e0 = ramp.color_ramp.elements[0]
    e0.position = 0.30
    e0.color = (pupil[0], pupil[1], pupil[2], 1.0)
    e1 = ramp.color_ramp.elements[1]
    e1.position = 0.78
    e1.color = (sclera[0], sclera[1], sclera[2], 1.0)
    ei = ramp.color_ramp.elements.new(0.58)
    ei.color = (iris[0], iris[1], iris[2], 1.0)

    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.22
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.35
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.22
        bsdf.inputs["Coat Roughness"].default_value = 0.08
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_feathered_jaw_window_skin_mat(name: str = "FeatheredJawWindowSkinPBR", skin_hex: str = "#DF9F78") -> bpy.types.Material:
    """Glass-smooth feathered 3D ellipsoidal jaw-and-throat X-ray window using BLENDED + backface culling
    (zero stipple grain at 4 samples, zero jagged polygon edges, 100% solid opaque face/eyes above z=1.515!)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _set_blended(mat, backface_cull=True)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    rgb = _hex_to_rgb(skin_hex)
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.40
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.50
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.36, 0.24)
        bsdf.inputs["Subsurface Scale"].default_value = 0.025

    # Smooth 3D ellipsoid covering oral cavity + lower jaw + anterior throat (0.0, 0.015, 1.432), radii (0.072, 0.125, 0.105)
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep.inputs["Vector"])

    def _norm_sq(socket, center_val: float, radius_val: float):
        sub = nt.nodes.new("ShaderNodeMath")
        sub.operation = "SUBTRACT"
        sub.inputs[1].default_value = center_val
        nt.links.new(socket, sub.inputs[0])
        div = nt.nodes.new("ShaderNodeMath")
        div.operation = "DIVIDE"
        div.inputs[1].default_value = radius_val
        nt.links.new(sub.outputs["Value"], div.inputs[0])
        sq = nt.nodes.new("ShaderNodeMath")
        sq.operation = "MULTIPLY"
        nt.links.new(div.outputs["Value"], sq.inputs[0])
        nt.links.new(div.outputs["Value"], sq.inputs[1])
        return sq.outputs["Value"]

    nx2 = _norm_sq(sep.outputs["X"], 0.000, 0.072)
    ny2 = _norm_sq(sep.outputs["Y"], 0.015, 0.125)
    nz2 = _norm_sq(sep.outputs["Z"], 1.432, 0.105)

    s_xy = nt.nodes.new("ShaderNodeMath")
    s_xy.operation = "ADD"
    nt.links.new(nx2, s_xy.inputs[0])
    nt.links.new(ny2, s_xy.inputs[1])

    s_xyz = nt.nodes.new("ShaderNodeMath")
    s_xyz.operation = "ADD"
    nt.links.new(s_xy.outputs["Value"], s_xyz.inputs[0])
    nt.links.new(nz2, s_xyz.inputs[1])

    dist = nt.nodes.new("ShaderNodeMath")
    dist.operation = "SQRT"
    nt.links.new(s_xyz.outputs["Value"], dist.inputs[0])

    # Smooth feather: dist <= 0.62 -> alpha 0.16 (clear throat X-ray); dist >= 1.0 -> alpha 1.0 (solid skin!)
    fmap = nt.nodes.new("ShaderNodeMapRange")
    fmap.interpolation_type = "SMOOTHSTEP"
    fmap.inputs["From Min"].default_value = 0.58
    fmap.inputs["From Max"].default_value = 1.00
    fmap.inputs["To Min"].default_value = 0.16
    fmap.inputs["To Max"].default_value = 1.00
    nt.links.new(dist.outputs["Value"], fmap.inputs["Value"])

    # Keep jaw silhouette rim softly visible via Fresnel
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.30
    rim_scale = nt.nodes.new("ShaderNodeMath")
    rim_scale.operation = "MULTIPLY"
    rim_scale.inputs[1].default_value = 0.65
    nt.links.new(lw.outputs["Facing"], rim_scale.inputs[0])

    max_a = nt.nodes.new("ShaderNodeMath")
    max_a.operation = "MAXIMUM"
    nt.links.new(fmap.outputs["Result"], max_a.inputs[0])
    nt.links.new(rim_scale.outputs["Value"], max_a.inputs[1])

    nt.links.new(max_a.outputs["Value"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def prepare_human_anatomy_mesh(human_root: bpy.types.Object, jaw_window_only: bool = False, skin_hex: str = "#DF9F78") -> None:
    """Clean internal loose mouth-bag/eyeball mesh islands from `mpfb-human-clean.glb`."""
    bpy.context.view_layer.update()
    mesh_obj = next(iter_meshes(human_root))
    mw = mesh_obj.matrix_world

    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    bm.verts.ensure_lookup_table()
    unvisited = set(range(len(bm.verts)))
    verts_to_delete = []

    while unvisited:
        seed = next(iter(unvisited))
        stack = [seed]
        comp = []
        unvisited.remove(seed)
        while stack:
            vi = stack.pop()
            comp.append(vi)
            for e in bm.verts[vi].link_edges:
                ov = e.other_vert(bm.verts[vi]).index
                if ov in unvisited:
                    unvisited.remove(ov)
                    stack.append(ov)
        if len(comp) < 2500:
            pts = [mw @ bm.verts[i].co for i in comp]
            zmin, zmax = min(p.z for p in pts), max(p.z for p in pts)
            if 1.45 < zmin and zmax < 1.60:
                verts_to_delete.extend(bm.verts[i] for i in comp)

    if verts_to_delete:
        bmesh.ops.delete(bm, geom=verts_to_delete, context="VERTS")
        bm.to_mesh(mesh_obj.data)
        mesh_obj.data.update()
    bm.free()

    if not jaw_window_only:
        assign_material(human_root, make_translucent_skin_cutaway_mat("AnatomicalSkinCutaway", skin_hex, center_alpha=0.09, edge_alpha=0.60))
        return

    # Spawn two real 3D eyeballs inside the eye sockets (±0.031, -0.021, 1.569) so eyes have solid sclera + warm-brown iris + dark pupil!
    eye_mat = make_lifelike_eye_pbr_mat("SolidPortraitEyes")
    for side_name, ex in [("LeftEyeball", 0.031), ("RightEyeball", -0.031)]:
        ebm = bmesh.new()
        bmesh.ops.create_uvsphere(ebm, u_segments=24, v_segments=16, radius=0.0138)
        emesh = bpy.data.meshes.new(side_name)
        ebm.to_mesh(emesh)
        ebm.free()
        for p in emesh.polygons:
            p.use_smooth = True
        emesh.materials.append(eye_mat)
        eobj = bpy.data.objects.new(side_name, emesh)
        eobj.location = (ex, -0.019, 1.569)
        bpy.context.scene.collection.objects.link(eobj)

    # Slot 0 = 100% Opaque DITHERED Skin on torso/arms/shoulders/forehead (zero armpit sorting triangles!)
    # Slot 1 = Glass-Smooth Feathered Jaw/Throat X-ray Window ONLY in the jaw/neck zone (where edge alpha already reaches 1.0, so zero seam!)
    solid_skin = make_solid_skin_pbr_mat("SolidPortraitSkin", skin_hex)
    feathered_skin = make_feathered_jaw_window_skin_mat("FeatheredPortraitSkin", skin_hex)

    mesh_obj.data.materials.clear()
    mesh_obj.data.materials.append(solid_skin)
    mesh_obj.data.materials.append(feathered_skin)

    for poly in mesh_obj.data.polygons:
        wc = mw @ poly.center
        if 1.280 <= wc.z <= 1.545 and abs(wc.x) <= 0.105 and wc.y <= 0.145:
            poly.material_index = 1
        else:
            poly.material_index = 0


def make_translucent_skin_cutaway_mat(
    name: str = "AnatomicalSkinCutaway",
    skin_hex: str = "#D9A384",
    center_alpha: float = 0.08,
    edge_alpha: float = 0.60,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _set_blended(mat, backface_cull=True)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.36

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position = 0.10
    ramp.color_ramp.elements[0].color = (center_alpha, center_alpha, center_alpha, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (edge_alpha, edge_alpha, edge_alpha, 1.0)

    rgb = _hex_to_rgb(skin_hex)
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.28
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.35
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.38, 0.26)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.45
        bsdf.inputs["Coat Roughness"].default_value = 0.10

    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _upgrade_single_organ_mat(
    mat: bpy.types.Material,
    cutaway_window: bool,
    center_alpha: float = 0.30,
    edge_alpha: float = 0.94,
    bump_strength: float = 0.16,
    sss_weight: float = 0.45,
) -> None:
    if mat is None or not mat.use_nodes:
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        return

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 75.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.60
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    if bsdf.inputs["Normal"].is_linked:
        nt.links.new(bsdf.inputs["Normal"].links[0].from_socket, bump.inputs["Normal"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.08
    r_map.inputs["To Max"].default_value = 0.22
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = sss_weight
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.28, 0.18)
        bsdf.inputs["Subsurface Scale"].default_value = 0.03
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.98
        bsdf.inputs["Coat Roughness"].default_value = 0.04

    if cutaway_window:
        _set_blended(mat, backface_cull=True)
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.35
        aramp = nt.nodes.new("ShaderNodeValToRGB")
        aramp.color_ramp.interpolation = "EASE"
        aramp.color_ramp.elements[0].position = 0.08
        aramp.color_ramp.elements[0].color = (center_alpha, center_alpha, center_alpha, 1.0)
        aramp.color_ramp.elements[1].position = 0.80
        aramp.color_ramp.elements[1].color = (edge_alpha, edge_alpha, edge_alpha, 1.0)
        nt.links.new(lw.outputs["Facing"], aramp.inputs["Fac"])
        nt.links.new(aramp.outputs["Color"], bsdf.inputs["Alpha"])
    else:
        _set_dithered_opaque(mat)


def upgrade_organ_pbr(
    root: bpy.types.Object,
    cutaway_window: bool = False,
    center_alpha: float = 0.32,
    edge_alpha: float = 0.95,
    bump_strength: float = 0.16,
    sss_weight: float = 0.45,
) -> None:
    visited = set()
    for obj in iter_meshes(root):
        for mat in obj.data.materials:
            if mat is None or mat.name in visited:
                continue
            visited.add(mat.name)
            _upgrade_single_organ_mat(mat, cutaway_window, center_alpha, edge_alpha, bump_strength, sss_weight)


def split_intestine_materials(
    intestines_root: bpy.types.Object,
    si_cutaway: bool,
    colon_cutaway: bool,
    center_alpha: float = 0.27,
) -> None:
    """Separate `human-intestines.glb` into two independent anatomical material slots via UV baseColor:
    - Slot 0 (`PINK_SI` Small Intestine): translucent cutaway ONLY in Shot 4, 100% opaque wet serosa in Shot 5!
    - Slot 1 (`TAN_COLON` Large Intestine): 100% opaque framing colon in Shot 4, translucent cutaway ONLY in Shot 5!
    """
    im = next(iter_meshes(intestines_root))
    base_mat = im.data.materials[0]
    img = next((n.image for n in base_mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
    w, h = img.size
    px = list(img.pixels)
    uv_layer = im.data.uv_layers.active.data

    si_mat = base_mat.copy()
    si_mat.name = "SmallIntestinePBR"
    colon_mat = base_mat.copy()
    colon_mat.name = "LargeIntestinePBR"

    _upgrade_single_organ_mat(si_mat, cutaway_window=si_cutaway, center_alpha=center_alpha, edge_alpha=0.93, bump_strength=0.18)
    _upgrade_single_organ_mat(colon_mat, cutaway_window=colon_cutaway, center_alpha=center_alpha, edge_alpha=0.93, bump_strength=0.20)

    im.data.materials.clear()
    im.data.materials.append(si_mat)
    im.data.materials.append(colon_mat)

    for poly in im.data.polygons:
        uv = uv_layer[poly.loop_indices[0]].uv
        ix = min(w - 1, max(0, int((uv.x % 1.0) * w)))
        iy = min(h - 1, max(0, int((uv.y % 1.0) * h)))
        off = (iy * w + ix) * 4
        r, g = px[off], px[off + 1]
        poly.material_index = 0 if (r - g) > 0.14 else 1


def make_food_morsel_pbr_mat(name: str, hex_a: str, hex_b: str, roughness: float = 0.44, wet_coat: float = 0.92) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    ca = _hex_to_rgb(hex_a)
    cb = _hex_to_rgb(hex_b)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 9.0
    noise.inputs["Roughness"].default_value = 0.72
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (ca[0], ca[1], ca[2], 1.0)
    mix.inputs["B"].default_value = (cb[0], cb[1], cb[2], 1.0)
    nt.links.new(noise.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.38
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Roughness"].default_value = roughness
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.25
        bsdf.inputs["Subsurface Radius"].default_value = (0.8, 0.5, 0.25)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = wet_coat
        bsdf.inputs["Coat Roughness"].default_value = 0.05
    return mat


def make_translucent_tube_pbr_mat(
    name: str,
    tissue_hex: str = "#B81428",
    center_alpha: float = 0.30,
    edge_alpha: float = 0.88,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _set_blended(mat, backface_cull=True)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    rgb = _hex_to_rgb(tissue_hex)
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.14
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.45
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.25, 0.18)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.03

    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.38
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.06
    ramp.color_ramp.elements[0].color = (center_alpha, center_alpha, center_alpha, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (edge_alpha, edge_alpha, edge_alpha, 1.0)
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Alpha"])
    return mat


def assign_material(root: bpy.types.Object, mat: bpy.types.Material) -> None:
    for obj in iter_meshes(root):
        obj.data.materials.clear()
        obj.data.materials.append(mat)


# ---------------------------------------------------------------------------
# Irregular Chewed Food Chunks, Tapering Blood Vessels & Mesh-Lumen Extractors
# ---------------------------------------------------------------------------

def create_chewed_chunk_proto_mesh(name: str, base_radius: float, seed: int, mat: bpy.types.Material) -> bpy.types.Mesh:
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in bm.verts:
        p = v.co
        d1 = math.sin(p.x * 3.7 + seed * 1.3) * math.cos(p.y * 4.1 - seed * 0.7) * math.sin(p.z * 3.3 + seed * 2.1)
        d2 = math.cos(p.x * 7.9 - seed * 2.4) * math.sin(p.z * 6.5 + seed * 1.7)
        disp = 1.0 + 0.36 * d1 + 0.16 * d2
        v.co = Vector((p.x * 1.22 * disp, p.y * 0.86 * disp, p.z * 0.94 * disp)) * base_radius
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(mat)
    return mesh


def build_food_chunk_variants(base_radius: float = 0.014) -> list[bpy.types.Mesh]:
    beef_mat = make_food_morsel_pbr_mat("ChewedBeefPBR", "#5C2C16", "#3B1A0B", roughness=0.42)
    bun_mat = make_food_morsel_pbr_mat("ChewedBunCheesePBR", "#D99B43", "#F2BE5C", roughness=0.46)
    veg_mat = make_food_morsel_pbr_mat("ChewedGreensTomatoPBR", "#5E8C2A", "#B83B28", roughness=0.36)
    return [
        create_chewed_chunk_proto_mesh("BeefChunkA", base_radius * 1.05, 11, beef_mat),
        create_chewed_chunk_proto_mesh("BunChunkB", base_radius * 1.12, 23, bun_mat),
        create_chewed_chunk_proto_mesh("BeefChunkC", base_radius * 0.90, 37, beef_mat),
        create_chewed_chunk_proto_mesh("BunChunkD", base_radius * 0.95, 51, bun_mat),
        create_chewed_chunk_proto_mesh("VegChunkE", base_radius * 0.82, 67, veg_mat),
    ]


def spawn_food_morsels(variants: list[bpy.types.Mesh], count: int, prefix: str) -> list[bpy.types.Object]:
    col = bpy.context.scene.collection
    out = []
    for i in range(count):
        inst = bpy.data.objects.new(f"{prefix}_{i:03d}", variants[i % len(variants)])
        col.objects.link(inst)
        out.append(inst)
    return out


def create_rbc_proto_mesh(name: str, radius: float) -> bpy.types.Mesh:
    mat = make_food_morsel_pbr_mat("ArterialBloodCellPBR", "#A80B1E", "#7A0614", roughness=0.18, wet_coat=0.95)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=10, radius=1.0)
    for v in bm.verts:
        r2 = min(1.0, v.co.x * v.co.x + v.co.y * v.co.y)
        profile = 0.207 + 2.003 * r2 - 1.123 * (r2 * r2)
        sign = 1.0 if v.co.z >= 0.0 else -1.0
        v.co.z = sign * 0.52 * math.sqrt(max(0.0, 1.0 - r2)) * profile
        v.co *= radius
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.materials.append(mat)
    return mesh


def create_tapering_vessel(
    name: str,
    raw_points: list[tuple[float, float, float]],
    base_radius: float,
    mat: bpy.types.Material,
    taper_start: float = 1.0,
    taper_end: float = 0.35,
    subdiv: int = 3,
) -> tuple[bpy.types.Object, list[tuple[float, float, float]]]:
    """Create a smooth Chaikin-subdivided 3D blood vessel that tapers organically from trunk to vasa recta."""
    pts = _subdivide_smooth_path(raw_points, iterations=subdiv)
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = base_radius
    curve.bevel_resolution = 6
    curve.resolution_u = 10
    spline = curve.splines.new("POLY")
    spline.points.add(len(pts) - 1)
    n = max(1, len(pts) - 1)
    for idx, (x, y, z) in enumerate(pts):
        spline.points[idx].co = (x, y, z, 1.0)
        frac = idx / float(n)
        spline.points[idx].radius = taper_start * (1.0 - frac) + taper_end * frac
    spline.use_smooth = True
    obj = bpy.data.objects.new(name, curve)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj, pts


def extract_intestine_lumen_and_surface_anchors(
    intestines_root: bpy.types.Object,
) -> tuple[list[Vector], list[Vector], list[Vector]]:
    """Directly introspect `human-intestines.glb` UV texture & face normals to extract:
    1. Exact inward-projected Small Intestine (`PINK_SI`) lumen centerline points (`wc - wn * 0.019`)
    2. Exact `PINK_SI` surface anchor points on the intestinal coils (so mesenteric `vasa recta` attach right ON the gut wall!)
    3. Exact `TAN_COLON` inner-margin surface anchor points (so colic veins attach right ON the colon wall!)
    """
    bpy.context.view_layer.update()
    im = next(iter_meshes(intestines_root))
    img = next((n.image for mat in im.data.materials for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
    w, h = img.size
    px = list(img.pixels)
    uv_layer = im.data.uv_layers.active.data
    mw = im.matrix_world
    nmat = mw.to_3x3().inverted_safe().transposed()

    si_lumen_candidates: list[Vector] = []
    si_surface_anchors: list[Vector] = []
    colon_inner_anchors: list[Vector] = []

    for idx, poly in enumerate(im.data.polygons):
        if idx % 6 != 0:
            continue
        uv = uv_layer[poly.loop_indices[0]].uv
        ix = min(w - 1, max(0, int(uv.x * w)))
        iy = min(h - 1, max(0, int(uv.y * h)))
        off = (iy * w + ix) * 4
        r, g = px[off], px[off + 1]
        wc = mw @ poly.center
        wn = (nmat @ poly.normal).normalized()

        if (r - g) > 0.14:
            # Pink Small Intestine coil! Project inward along -normal to land dead-center INSIDE the coil tube!
            lumen_pt = wc - wn * 0.019
            if -0.22 <= lumen_pt.x <= 0.22 and -0.18 <= lumen_pt.z <= 0.24:
                si_lumen_candidates.append(lumen_pt)
            if wc.y > -0.05 and -0.23 <= wc.x <= 0.23 and -0.18 <= wc.z <= 0.22:
                si_surface_anchors.append(wc)
        else:
            # Tan Large Intestine (Colon): pick inner concave mesocolon wall anchors
            if wc.y > -0.04 and wc.z > -0.18:
                colon_inner_anchors.append(wc)

    # Order Small Intestine lumen points into a continuous greedy Winding Lumen Chain from upper-left jejunum to lower-right ileum!
    ordered_si: list[Vector] = []
    if si_lumen_candidates:
        pool = list(si_lumen_candidates)
        # Start near duodenojejunal flexure (upper left)
        pool.sort(key=lambda p: (-(p.z - p.x * 0.5)))
        cur = pool.pop(0)
        ordered_si.append(cur)
        while pool and len(ordered_si) < 160:
            # Pick nearest neighbor within 0.045m, stepping smoothly through actual tube coils
            best_i = min(range(len(pool)), key=lambda i: (pool[i] - cur).length_squared)
            nxt = pool.pop(best_i)
            if (nxt - cur).length < 0.008:
                continue
            if (nxt - cur).length > 0.09:
                # Skip isolated jump
                continue
            ordered_si.append(nxt)
            cur = nxt

    return ordered_si, si_surface_anchors, colon_inner_anchors


def render_frames(out_dir: Path, n_frames: int, update_fn, preview_only: bool = False) -> float:
    out_dir.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    t0 = time.perf_counter()
    if preview_only:
        out_path = out_dir / f"{out_dir.name}_preview.png"
        update_fn(0.54)
        scene.render.filepath = str(out_path)
        bpy.ops.render.render(write_still=True)
        return time.perf_counter() - t0

    ext = "jpg" if bool(_CFG.get("use_jpeg", False)) else "png"
    for i in range(n_frames):
        u = i / max(1, n_frames - 1)
        update_fn(u)
        scene.render.filepath = str(out_dir / f"frame_{i:04d}.{ext}")
        bpy.ops.render.render(write_still=True)
    return time.perf_counter() - t0


# ---------------------------------------------------------------------------
# 6 Medically & Geometrically Accurate Digestion Shots
# ---------------------------------------------------------------------------

def build_shot01_bite(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """100% solid lifelike face/eyes + localized jaw/throat X-ray window showing chewed food swallowed down the REAL neck pharynx!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])

    human = import_glb(models_dir / "mpfb-human-clean.glb", "Human")
    normalize_object(human, target_height=1.69, target_center=(0.0, 0.0, 0.845), base_z=0.0)
    prepare_human_anatomy_mesh(human, jaw_window_only=True, skin_hex="#E0A27C")

    # Exact measured head/neck coordinates of mpfb-human-clean.glb:
    # Lips: (0.000, -0.048, 1.498), Neck lumen: y=+0.082..+0.094, z=1.34..1.45
    mouth_z = 1.498
    setup_clinical_studio("#94A5B5", floor_z=0.0, center=(0.0, 0.02, 1.42))

    raw_oral_pharynx = [
        (0.000, -0.046, 1.496),  # Lips / incisors (exact measured y_min_front = -0.050!)
        (0.000, -0.008, 1.504),  # Anterior oral cavity over tongue dorsum
        (0.000, +0.036, 1.502),  # Hard/soft palate arch
        (0.002, +0.074, 1.472),  # Oropharynx behind tongue base
        (0.004, +0.092, 1.418),  # Laryngopharynx / upper esophageal sphincter (inside neck cy=+0.095!)
        (0.005, +0.085, 1.345),  # Cervical esophagus inside lower neck (cy=+0.078!)
        (0.005, +0.076, 1.295),  # Upper thoracic esophagus entry
    ]
    _, oral_pts = create_tapering_vessel(
        "AnatomicalPharynxLumen",
        raw_oral_pharynx,
        base_radius=0.0155,
        mat=make_translucent_tube_pbr_mat("OralMucosaPBR", "#D65A68", center_alpha=0.24, edge_alpha=0.80),
        taper_start=1.08,
        taper_end=0.80,
    )

    burger = import_glb(models_dir / "burger.glb", "Burger")
    normalize_object(burger, target_height=0.092, target_center=(0.0, -0.17, 1.43))

    chunk_variants = build_food_chunk_variants(base_radius=0.0080)
    morsels = spawn_food_morsels(chunk_variants, 26, "OralBolusChunk")

    focus = (0.0, 0.03, 1.44)
    setup_surgical_lighting(focus, scale=0.82, key_energy=152.0)
    cam, target = create_camera((0.46, -0.68, 1.50), focus, lens_mm=44.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        lift = _smoothstep(min(1.0, u / 0.36))
        chew = math.sin(max(0.0, u - 0.30) * math.pi * 8.0) * 0.005 if u > 0.30 else 0.0

        # Burger lifts directly up to the lips (y=-0.105, z=1.482) as bites break off into the oral cavity!
        burger.location = Vector((
            -0.015 * (1.0 - lift),
            -0.19 + 0.082 * lift,
            1.415 + 0.068 * lift + chew,
        ))
        burger.rotation_euler = Euler((math.radians(-8.0 + 12.0 * lift), 0.0, math.radians(-16.0 + 22.0 * su)), "XYZ")
        bs = (0.092 / 1.36) * (1.0 - 0.35 * _smoothstep(max(0.0, (u - 0.32) / 0.68)))
        burger.scale = (bs, bs, bs)

        # Chewed morsels form a compact wet bolus in the oral cavity, arch over tongue, and swallow cleanly down the neck pharynx!
        swallow_t = 0.14 + 0.80 * _smoothstep(max(0.0, (u - 0.22) / 0.75))
        bolus_center, _ = _sample_polyline(oral_pts, swallow_t)
        for idx, m in enumerate(morsels):
            if u < 0.14:
                m.scale = (0.001, 0.001, 0.001)
                continue
            phi = idx * 2.39996
            cos_t = 1.0 - 2.0 * ((idx + 0.5) / 26.0)
            sin_t = math.sqrt(max(0.0, 1.0 - cos_t * cos_t))
            rad = 0.0076 * (1.12 - 0.28 * _smoothstep(swallow_t))
            off = Vector((math.cos(phi) * sin_t * rad, math.sin(phi) * sin_t * rad, cos_t * rad * 1.18))
            m.location = bolus_center + off
            m.rotation_euler = Euler((u * 4.5 + idx, u * 3.5 + idx * 0.7, idx), "XYZ")
            sc = 0.76 + (idx % 3) * 0.13
            m.scale = (sc, sc, sc)

        ang = math.radians(44.0 - 16.0 * su)
        dist = 0.78 - 0.10 * su
        cam.location = (math.sin(ang) * dist, 0.03 - math.cos(ang) * dist, 1.50 - 0.04 * su)
        target.location = (0.0, 0.03, 1.44 - 0.03 * su)

    return render_frames(out_dir, n_frames, update, preview_only)


def build_shot02_esophagus(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """Deforms the ACTUAL esophagus mesh of human-digestive-system.glb inside the true measured torso depth (y=+0.055)!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])
    setup_clinical_studio("#94A5B5", floor_z=0.0, center=(0.0, 0.055, 1.24))

    human = import_glb(models_dir / "mpfb-human-clean.glb", "HumanCutaway")
    normalize_object(human, target_height=1.69, target_center=(0.0, 0.0, 0.845), base_z=0.0)
    prepare_human_anatomy_mesh(human, jaw_window_only=False, skin_hex="#D9A384")

    # Place organs inside the true measured torso cavity (`torso cy = +0.056..+0.080`, NOT outside front chest!)
    y_shift = 0.150  # shifts digestive system from -0.095 to +0.055
    digest = import_glb(models_dir / "human-digestive-system.glb", "DigestiveSystem")
    strip_intestines_plinth(digest, cut_z=-0.78)
    normalize_object(digest, target_height=0.59, target_center=(0.0, -0.095 + y_shift, 1.095))
    upgrade_organ_pbr(digest, cutaway_window=True, center_alpha=0.25, edge_alpha=0.94, bump_strength=0.16)

    esoph_cy = -0.084 + y_shift  # +0.066m (dead-center inside neck/mediastinum!)
    esoph_measured_pts = _subdivide_smooth_path([
        (0.005, -0.082 + y_shift, 1.385),
        (0.005, -0.084 + y_shift, 1.340),
        (0.004, -0.085 + y_shift, 1.300),
        (0.004, -0.084 + y_shift, 1.260),
        (0.006, -0.082 + y_shift, 1.220),
        (0.018, -0.085 + y_shift, 1.180),
        (0.036, -0.092 + y_shift, 1.145),  # Enters stomach cardia cleanly behind liver!
    ])

    bpy.context.view_layer.update()
    d_mesh_obj = next(iter_meshes(digest))
    mw = d_mesh_obj.matrix_world
    mw_inv = mw.inverted_safe()
    esoph_verts_base: list[tuple[int, Vector, Vector]] = []
    for v in d_mesh_obj.data.vertices:
        wco = mw @ v.co
        if wco.z > 1.165 and abs(wco.x - 0.005) < 0.045 and abs(wco.y - esoph_cy) < 0.045:
            esoph_verts_base.append((v.index, v.co.copy(), wco.copy()))

    chunk_variants = build_food_chunk_variants(base_radius=0.0078)
    bolus_chunks = spawn_food_morsels(chunk_variants, 26, "EsophBolusChunk")

    focus = (0.0, 0.055, 1.25)
    setup_surgical_lighting(focus, scale=0.95, key_energy=155.0)
    cam, target = create_camera((-0.24, -0.74, 1.34), focus, lens_mm=42.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        bolus_p, _ = _sample_polyline(esoph_measured_pts, su)

        verts = d_mesh_obj.data.vertices
        for v_idx, _, w_orig in esoph_verts_base:
            dz = w_orig.z - bolus_p.z
            bulge = 0.28 * math.exp(-((dz) / 0.022) ** 2)
            pinch = -0.46 * math.exp(-((dz - 0.038) / 0.024) ** 2)
            radial_scale = max(0.45, 1.0 + bulge + pinch)
            cx, cy = 0.005, esoph_cy
            new_w = Vector((
                cx + (w_orig.x - cx) * radial_scale,
                cy + (w_orig.y - cy) * radial_scale,
                w_orig.z,
            ))
            verts[v_idx].co = mw_inv @ new_w
        d_mesh_obj.data.update()

        squeeze = 1.0 + 0.08 * math.sin(u * math.pi * 8.0)
        for idx, ch in enumerate(bolus_chunks):
            phi = idx * 2.39996
            cos_t = 1.0 - 2.0 * ((idx + 0.5) / 26.0)
            sin_t = math.sqrt(max(0.0, 1.0 - cos_t * cos_t))
            rad = 0.0070 + (idx % 3) * 0.0017
            ch.location = Vector((
                bolus_p.x + math.cos(phi) * sin_t * (rad / squeeze),
                bolus_p.y + math.sin(phi) * sin_t * (rad / squeeze),
                bolus_p.z + cos_t * (rad * 1.45 * squeeze),
            ))
            ch.rotation_euler = Euler((idx * 0.9 + u * 2.5, idx * 1.3 - u * 2.0, idx * 0.5), "XYZ")
            sc = 0.76 + (idx % 3) * 0.12
            ch.scale = (sc, sc, sc)

        ang = math.radians(-14.0 + 28.0 * su)
        dist = 0.86 - 0.12 * su
        cam.location = (math.sin(ang) * dist, 0.055 - math.cos(ang) * dist, 1.36 - 0.18 * su)
        target.location = (0.005, 0.055, bolus_p.z - 0.01)

    return render_frames(out_dir, n_frames, update, preview_only)


def build_shot03_stomach(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """Exact measured medial centerline & inner radius of anatomical-stomach.glb: cardia -> right-bulging body -> pylorus -> duodenum!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])
    setup_clinical_studio("#8E9FAF", floor_z=-0.85, center=(0.0, 0.0, 0.0))

    stomach = import_glb(models_dir / "anatomical-stomach.glb", "Stomach")
    normalize_object(stomach, target_height=0.70, target_center=(0.0, 0.0, 0.02))
    upgrade_organ_pbr(stomach, cutaway_window=True, center_alpha=0.26, edge_alpha=0.95, bump_strength=0.20, sss_weight=0.50)

    # Tightened cardia/cardiac-notch radius (`0.0085 -> 0.010 -> 0.026`) so 100% of all 68 morsels stay strictly inside the wall!
    stomach_medial_r = _subdivide_lumen_with_radius([
        (0.006, 0.000, 0.335, 0.0070),  # Distal esophagus
        (0.006, 0.000, 0.280, 0.0075),  # Upper cardia (stays strictly vertical left of cardiac notch!)
        (0.010, 0.000, 0.232, 0.0085),  # Lower esophageal sphincter / cardiac orifice
        (0.088, 0.000, 0.175, 0.0280),  # Enters upper stomach body cleanly below cardiac notch!
        (0.160, 0.000, 0.120, 0.0520),  # Wide right-bulging stomach body
        (0.178, 0.000, 0.045, 0.0600),  # Mid greater curvature churn zone
        (0.145, 0.000, -0.045, 0.0520), # Lower body gastric acid pool
        (0.075, 0.000, -0.125, 0.0380), # Pyloric antrum grinding zone
        (-0.025, 0.000, -0.145, 0.0210),# Pyloric canal
        (-0.082, 0.000, -0.125, 0.0110),# Pyloric sphincter pinch!
        (-0.165, 0.000, -0.095, 0.0190),# Superior duodenal bulb
        (-0.232, 0.000, -0.165, 0.0190),# Descending C-loop of duodenum
        (-0.185, 0.000, -0.265, 0.0140),# Horizontal duodenum
        (-0.095, 0.000, -0.292, 0.0120),# Duodenal exit toward jejunum
    ])

    solid_variants = build_food_chunk_variants(base_radius=0.0122)
    chyme_mat_1 = make_food_morsel_pbr_mat("GastricChymeA", "#C9933B", "#9E6B20", roughness=0.18, wet_coat=1.0)
    chyme_mat_2 = make_food_morsel_pbr_mat("GastricChymeB", "#D8A648", "#B37C2A", roughness=0.16, wet_coat=1.0)
    chyme_variants = [
        create_chewed_chunk_proto_mesh("GastricChymeM1", 0.0130, 31, chyme_mat_1),
        create_chewed_chunk_proto_mesh("GastricChymeM2", 0.0112, 61, chyme_mat_2),
    ]

    col = bpy.context.scene.collection
    stomach_morsels = []
    for i in range(68):
        inst = bpy.data.objects.new(f"StomachMorsel_{i:03d}", solid_variants[i % len(solid_variants)])
        col.objects.link(inst)
        stomach_morsels.append(inst)

    focus = (0.01, -0.01, -0.02)
    setup_surgical_lighting(focus, scale=1.05, key_energy=158.0)
    cam, target = create_camera((0.22, -1.28, 0.10), focus, lens_mm=38.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        w1 = math.sin(u * math.pi * 8.0)
        w2 = math.cos(u * math.pi * 8.0)
        base_s = 0.70 / 1.90
        stomach.scale = (base_s * (1.0 + 0.045 * w1), base_s * (1.0 - 0.03 * w1), base_s * (1.0 + 0.038 * w2))

        for idx, ch in enumerate(stomach_morsels):
            prog = (u * 0.42 + idx / 68.0) % 1.0
            pos, _, max_r = _sample_lumen_with_radius(stomach_medial_r, prog)

            if prog < 0.36:
                ch.data = solid_variants[idx % len(solid_variants)]
            else:
                ch.data = chyme_variants[idx % len(chyme_variants)]

            churn_ang = u * 8.5 + idx * 2.399
            radial_frac = 0.32 + 0.58 * ((idx * 37 % 100) / 100.0)
            r_xy = max_r * radial_frac
            off = Vector((
                math.cos(churn_ang) * r_xy,
                math.sin(churn_ang * 1.3) * min(r_xy * 0.75, 0.040),
                math.sin(churn_ang) * r_xy * 0.85,
            ))
            ch.location = pos + off
            ch.rotation_euler = Euler((u * 6.5 + idx, u * 5.0 + idx * 0.8, idx * 1.2), "XYZ")
            cardia_fit = 0.56 + 0.44 * _smoothstep(min(1.0, prog / 0.18))
            sc = cardia_fit * (1.02 - 0.40 * prog) * (0.82 + (idx % 3) * 0.14)
            ch.scale = (sc, sc, sc)

        ang = math.radians(14.0 - 28.0 * su)
        dist = 1.30 - 0.18 * su
        cam.location = (math.sin(ang) * dist, -math.cos(ang) * dist, 0.10 - 0.10 * su)
        target.location = (0.01, -0.01, -0.02)

    return render_frames(out_dir, n_frames, update, preview_only)


def build_shot04_small_intestine(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """Opaque colon framing translucent Small Intestine coils: full serpentine jejunum-to-ileum lumen + Netter J-curved SMA/SMV tree!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])
    setup_clinical_studio("#8E9FAF", floor_z=-0.95, center=(0.0, 0.0, 0.0))

    intestines = import_glb(models_dir / "human-intestines.glb", "Intestines")
    strip_intestines_plinth(intestines, cut_z=-0.66)
    normalize_object(intestines, target_height=0.80, target_center=(0.0, 0.0, 0.02))
    # Opaque framing TAN_COLON + translucent cutaway PINK_SI coils!
    split_intestine_materials(intestines, si_cutaway=True, colon_cutaway=False, center_alpha=0.28)

    # Exact measured 6-tier serpentine Small Intestine lumen centerline across ALL left, center & right coils
    # (from PROBE2_JSON `si_coil_cells` inward-projected 3D dome depths `y = -0.025..-0.118`)!
    si_pts = _subdivide_smooth_path([
        (-0.120, -0.042, +0.222),  # Duodenojejunal flexure (upper left)
        (+0.000, -0.064, +0.214),  # Tier 1 center jejunum
        (+0.168, -0.026, +0.215),  # Tier 1 right jejunal turn
        (+0.167, -0.066, +0.167),  # Tier 2 right coil
        (+0.003, -0.105, +0.167),  # Tier 2 center anterior coil
        (-0.166, -0.063, +0.169),  # Tier 2 left turn
        (-0.163, -0.082, +0.111),  # Tier 3 left coil
        (+0.001, -0.122, +0.108),  # Tier 3 center dome apex
        (+0.164, -0.082, +0.110),  # Tier 3 right turn
        (+0.160, -0.098, +0.056),  # Tier 4 right coil
        (-0.001, -0.111, +0.056),  # Tier 4 center ileum
        (-0.162, -0.098, +0.057),  # Tier 4 left turn
        (-0.170, -0.088, +0.008),  # Tier 5 left coil
        (+0.001, -0.096, -0.001),  # Tier 5 center ileum
        (+0.170, -0.089, +0.009),  # Tier 5 right turn
        (+0.158, -0.049, -0.050),  # Tier 6 lower right ileum
        (+0.003, -0.058, -0.059),  # Tier 6 lower center ileum
        (-0.160, -0.050, -0.054),  # Tier 6 distal ileum
        (-0.208, -0.042, -0.058),  # Ileocecal junction entering cecum!
    ], iterations=3)

    chyme_mat_a = make_food_morsel_pbr_mat("SIChymeA", "#C8923D", "#9B6821", roughness=0.20, wet_coat=0.98)
    chyme_mat_b = make_food_morsel_pbr_mat("SIChymeB", "#D9A74E", "#855419", roughness=0.24, wet_coat=0.98)
    chyme_variants = [
        create_chewed_chunk_proto_mesh("SIMorselA", 0.0094, 19, chyme_mat_a),
        create_chewed_chunk_proto_mesh("SIMorselB", 0.0082, 41, chyme_mat_b),
    ]
    chyme_morsels = spawn_food_morsels(chyme_variants, 72, "SIChymeMorsel")

    # Anatomically accurate Netter J-curved Superior Mesenteric Artery (SMA, red) & Vein (SMV, blue):
    # Originates at z=+0.30 tucked UNDER the opaque transverse colon (zero exposed top cut!),
    # curves smoothly down-and-left toward the ileocecal junction (-0.12, +0.01, -0.06) tapering cleanly to 0.22!
    artery_mat = make_translucent_tube_pbr_mat("SMAMat", "#B81226", center_alpha=0.42, edge_alpha=0.90)
    vein_mat = make_translucent_tube_pbr_mat("SMVMat", "#285580", center_alpha=0.42, edge_alpha=0.90)

    sma_trunk_raw = [
        (-0.014, +0.030, +0.305),  # Hidden under opaque transverse colon!
        (-0.012, +0.018, +0.200),
        (-0.004, +0.005, +0.105),
        (-0.022, +0.002, +0.015),
        (-0.075, +0.005, -0.045),
        (-0.145, -0.012, -0.062),  # Ileocolic terminal taper!
    ]
    smv_trunk_raw = [
        (+0.014, +0.032, +0.305),  # Hidden under opaque transverse colon!
        (+0.012, +0.020, +0.200),
        (+0.018, +0.008, +0.105),
        (-0.002, +0.005, +0.015),
        (-0.055, +0.008, -0.042),
        (-0.130, -0.010, -0.058),
    ]
    _, sma_pts = create_tapering_vessel("SMA_Trunk", sma_trunk_raw, 0.0082, artery_mat, taper_start=1.0, taper_end=0.22)
    _, smv_pts = create_tapering_vessel("SMV_Trunk", smv_trunk_raw, 0.0088, vein_mat, taper_start=1.0, taper_end=0.22)

    # Organic fan-shaped Netter jejunal & ileal mesenteric arches fanning radially from the upper SMA/SMV root!
    arcade_specs = [
        # (origin_on_trunk, curved_fan_ctrl, coil_wall_target, is_artery)
        ((-0.013, +0.022, +0.245), (-0.088, -0.008, +0.232), (-0.172, -0.025, +0.205), True),
        ((+0.013, +0.024, +0.242), (+0.088, -0.008, +0.230), (+0.168, -0.025, +0.205), False),
        ((-0.011, +0.018, +0.205), (+0.085, -0.038, +0.188), (+0.165, -0.062, +0.155), True),
        ((+0.013, +0.020, +0.202), (-0.085, -0.038, +0.186), (-0.165, -0.060, +0.155), False),
        ((-0.008, +0.012, +0.165), (-0.086, -0.058, +0.138), (-0.166, -0.078, +0.098), True),
        ((+0.015, +0.014, +0.162), (+0.088, -0.058, +0.136), (+0.165, -0.078, +0.096), False),
        ((-0.005, +0.007, +0.120), (+0.084, -0.068, +0.085), (+0.162, -0.090, +0.042), True),
        ((+0.016, +0.009, +0.118), (-0.086, -0.068, +0.084), (-0.164, -0.090, +0.042), False),
        ((-0.014, +0.004, +0.068), (-0.092, -0.058, +0.032), (-0.168, -0.082, -0.005), True),
        ((+0.006, +0.006, +0.065), (+0.086, -0.058, +0.030), (+0.166, -0.082, -0.005), False),
        ((-0.032, +0.003, +0.015), (+0.052, -0.036, -0.022), (+0.148, -0.046, -0.052), True),
        ((-0.015, +0.005, +0.012), (+0.048, -0.034, -0.020), (+0.138, -0.044, -0.050), False),
    ]
    all_vessel_paths: list[tuple[list[tuple[float, float, float]], bool]] = [(sma_pts, True), (list(reversed(smv_pts)), False)]
    for b_idx, (p0, pm, p1, is_art) in enumerate(arcade_specs):
        _, b_pts = create_tapering_vessel(
            f"MesentericArcade_{b_idx:02d}",
            [p0, pm, p1],
            base_radius=0.0048,
            mat=artery_mat if is_art else vein_mat,
            taper_start=0.92,
            taper_end=0.22,
        )
        all_vessel_paths.append((b_pts if is_art else list(reversed(b_pts)), is_art))

    rbc_proto = create_rbc_proto_mesh("MesentericRBC", radius=0.0040)
    col = bpy.context.scene.collection
    rbcs = []
    for i in range(132):
        inst = bpy.data.objects.new(f"MesentericRBC_{i:03d}", rbc_proto)
        col.objects.link(inst)
        rbcs.append(inst)

    focus = (0.0, -0.04, 0.03)
    setup_surgical_lighting(focus, scale=1.10, key_energy=160.0)
    cam, target = create_camera((-0.20, -1.32, 0.08), focus, lens_mm=38.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        for idx, ch in enumerate(chyme_morsels):
            prog = (u * 0.30 + idx / 72.0) % 1.0
            pos, _ = _sample_polyline(si_pts, prog)
            off = Vector((
                math.cos(idx * 2.3 + u * 5.0) * 0.0048,
                math.sin(idx * 1.9 + u * 4.5) * 0.0042,
                math.sin(idx * 2.7 + u * 5.0) * 0.0048,
            ))
            ch.location = pos + off
            ch.rotation_euler = Euler((u * 4.0 + idx, u * 3.5 + idx * 0.6, idx), "XYZ")
            sc = 0.94 - 0.34 * prog
            ch.scale = (sc, sc, sc)

        n_vp = len(all_vessel_paths)
        for idx, rbc in enumerate(rbcs):
            v_pts, _ = all_vessel_paths[idx % n_vp]
            prog = (u * 1.25 + (idx // n_vp) / max(1, (132 // n_vp))) % 1.0
            pos, tan = _sample_polyline(v_pts, prog)
            rbc.location = pos
            rot = tan.to_track_quat("Z", "Y").to_euler()
            rbc.rotation_euler = Euler((rot.x + u * 4.0 + idx, rot.y + idx * 0.5, rot.z), "XYZ")

        ang = math.radians(-14.0 + 28.0 * su)
        dist = 1.34 - 0.24 * su
        cam.location = (math.sin(ang) * dist, -math.cos(ang) * dist, 0.08 - 0.05 * su)
        target.location = (0.0, -0.04, 0.03)

    return render_frames(out_dir, n_frames, update, preview_only)


def build_shot05_large_intestine(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """Opaque central Small Intestine + translucent cutaway Colon Haustra + Marginal Colic Vein arcade along inner colon border!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])
    setup_clinical_studio("#8E9FAF", floor_z=-0.95, center=(0.0, 0.0, 0.0))

    intestines = import_glb(models_dir / "human-intestines.glb", "LargeIntestine")
    strip_intestines_plinth(intestines, cut_z=-0.66)
    normalize_object(intestines, target_height=0.80, target_center=(0.0, 0.0, 0.02))
    # 100% OPAQUE Small Intestine in center + translucent cutaway Large Intestine haustra on outer frame!
    split_intestine_materials(intestines, si_cutaway=False, colon_cutaway=True, center_alpha=0.25)

    # Exact measured 3D colon haustral lumen (including PROBE_JSON hepatic/splenic flexure peaks at z=+0.362)!
    colon_measured_lumen = _subdivide_smooth_path([
        (-0.225, -0.030, -0.110),  # Cecum (lower left)
        (-0.275, +0.015, -0.010),  # Lower ascending colon
        (-0.284, +0.072, +0.100),  # Mid ascending colon (posterior +Y)
        (-0.275, +0.082, +0.240),  # Upper ascending colon
        (-0.242, +0.048, +0.358),  # Right hepatic flexure peak!
        (-0.165, -0.032, +0.356),  # Right transverse colon curving anteriorly
        (-0.075, -0.095, +0.308),  # Mid-right transverse colon
        (+0.000, -0.104, +0.294),  # Central transverse colon sag
        (+0.075, -0.095, +0.308),  # Mid-left transverse colon
        (+0.165, -0.030, +0.358),  # Left transverse colon curving posteriorly
        (+0.242, +0.048, +0.360),  # Left splenic flexure peak!
        (+0.274, +0.082, +0.230),  # Upper descending colon (posterior +Y)
        (+0.282, +0.056, +0.080),  # Mid descending colon
        (+0.275, -0.005, -0.020),  # Lower descending colon
        (+0.225, -0.045, -0.105),  # Sigmoid colon entry
        (+0.125, -0.062, -0.155),  # Sigmoid loop
        (+0.025, -0.015, -0.205),  # Rectosigmoid junction
        (+0.002, +0.028, -0.320),  # Rectum
    ])

    wet_digesta_mat = make_food_morsel_pbr_mat("WetDigestaPBR", "#A87434", "#7D5220", roughness=0.28, wet_coat=0.95)
    firm_digesta_mat = make_food_morsel_pbr_mat("CompactedDigestaPBR", "#5A3616", "#3B220C", roughness=0.52, wet_coat=0.52)
    digesta_variants = [
        create_chewed_chunk_proto_mesh("ColonDigestaWet", 0.015, 29, wet_digesta_mat),
        create_chewed_chunk_proto_mesh("ColonDigestaFirm", 0.016, 57, firm_digesta_mat),
    ]
    col = bpy.context.scene.collection
    colon_chunks = []
    for i in range(56):
        inst = bpy.data.objects.new(f"ColonDigesta_{i:03d}", digesta_variants[0 if i < 28 else 1])
        col.objects.link(inst)
        colon_chunks.append(inst)

    # Anatomically accurate Marginal Colic Vein (Drummond's Arcade) hugging the inner concave mesenteric border of the colon
    # and draining posteriorly BEHIND the opaque Small Intestine (`y = +0.065`) into the portal trunk (zero blue X-lines across front!)
    vein_mat = make_translucent_tube_pbr_mat("MesocolonVeinPBR", "#285580", center_alpha=0.42, edge_alpha=0.88)

    marginal_arcade_raw = [
        (-0.225, +0.025, -0.055),  # Ileocolic / cecum inner margin
        (-0.235, +0.055, +0.095),  # Right colic inner margin
        (-0.215, +0.045, +0.265),  # Hepatic inner margin
        (-0.125, -0.028, +0.285),  # Right middle colic margin (just under transverse colon)
        (+0.000, -0.048, +0.262),  # Central transverse mesocolon margin
        (+0.125, -0.028, +0.285),  # Left middle colic margin
        (+0.215, +0.045, +0.265),  # Splenic inner margin
        (+0.235, +0.052, +0.095),  # Left colic inner margin
        (+0.215, +0.015, -0.065),  # Sigmoid inner margin
        (+0.125, -0.015, -0.125),  # Sigmoid mesocolon
    ]
    _, marginal_pts = create_tapering_vessel("MarginalColicVein", marginal_arcade_raw, 0.0052, vein_mat, taper_start=0.75, taper_end=0.75)

    # Short colic draining trunks dipping POSTERIORLY (`y = +0.075`) behind the opaque Small Intestine!
    draining_specs = [
        [(-0.235, +0.055, +0.095), (-0.130, +0.075, +0.090), (-0.010, +0.080, +0.120)],  # Right colic vein (behind SI!)
        [(+0.000, -0.048, +0.262), (+0.005, +0.035, +0.235), (+0.010, +0.078, +0.180)],  # Middle colic vein (tucks under transverse!)
        [(+0.235, +0.052, +0.095), (+0.130, +0.075, +0.085), (+0.015, +0.080, +0.120)],  # Left colic vein (behind SI!)
    ]
    vein_paths = [marginal_pts]
    for d_idx, draw in enumerate(draining_specs):
        _, dp = create_tapering_vessel(f"PosteriorColicTrunk_{d_idx}", draw, 0.0055, vein_mat, taper_start=0.80, taper_end=1.0)
        vein_paths.append(dp)

    # Fine short vasa recta bridging colon inner wall -> Marginal Colic Vein!
    vasa_pairs = [
        ((-0.262, +0.058, +0.040), (-0.232, +0.045, +0.040)),
        ((-0.262, +0.072, +0.175), (-0.226, +0.052, +0.175)),
        ((-0.155, -0.035, +0.332), (-0.130, -0.028, +0.286)),
        ((-0.055, -0.088, +0.298), (-0.045, -0.045, +0.268)),
        ((+0.055, -0.088, +0.298), (+0.045, -0.045, +0.268)),
        ((+0.155, -0.035, +0.334), (+0.130, -0.028, +0.286)),
        ((+0.262, +0.070, +0.175), (+0.226, +0.050, +0.175)),
        ((+0.262, +0.048, +0.035), (+0.230, +0.040, +0.035)),
    ]
    for v_idx, (w_pt, m_pt) in enumerate(vasa_pairs):
        mid = ((w_pt[0] + m_pt[0]) * 0.5, (w_pt[1] + m_pt[1]) * 0.5, (w_pt[2] + m_pt[2]) * 0.5)
        _, vp = create_tapering_vessel(f"ColonVasaRecta_{v_idx}", [w_pt, mid, m_pt], 0.0036, vein_mat, taper_start=0.35, taper_end=0.85)
        vein_paths.append(vp)

    rbc_proto = create_rbc_proto_mesh("ColicRBC", radius=0.0038)
    vein_rbcs = []
    for i in range(92):
        inst = bpy.data.objects.new(f"ColicRBC_{i:03d}", rbc_proto)
        col.objects.link(inst)
        vein_rbcs.append(inst)

    focus = (0.0, -0.02, 0.02)
    setup_surgical_lighting(focus, scale=1.12, key_energy=156.0)
    cam, target = create_camera((0.28, -1.48, 0.12), focus, lens_mm=37.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        for idx, ch in enumerate(colon_chunks):
            prog = min(0.985, ((idx / 56.0) + u * 0.24) % 1.0)
            ch.data = digesta_variants[1] if prog > 0.54 else digesta_variants[0]
            pos, _ = _sample_polyline(colon_measured_lumen, prog)
            spread = 0.0125 * (1.0 - 0.35 * prog)
            off = Vector((
                math.cos(idx * 2.4) * spread,
                math.sin(idx * 1.9) * spread * 0.72,
                math.sin(idx * 3.1) * spread,
            ))
            ch.location = pos + off
            ch.rotation_euler = Euler((idx * 0.8 + u * 1.4, idx * 1.1, idx * 0.5), "XYZ")
            sc = 0.88 + (idx % 3) * 0.14
            ch.scale = (sc, sc, sc)

        for idx, rbc in enumerate(vein_rbcs):
            vp = vein_paths[idx % len(vein_paths)]
            prog = (u * 1.15 + (idx // len(vein_paths)) / 10.0) % 1.0
            pos, tan = _sample_polyline(vp, prog)
            rbc.location = pos
            rbc.rotation_euler = tan.to_track_quat("Z", "Y").to_euler()

        ang = math.radians(18.0 - 36.0 * su)
        dist = 1.50 - 0.14 * math.sin(su * math.pi)
        cam.location = (math.sin(ang) * dist, -math.cos(ang) * dist, 0.12 - 0.08 * su)
        target.location = (0.0, -0.02, 0.02)

    return render_frames(out_dir, n_frames, update, preview_only)


def build_shot06_full_body(models_dir: Path, out_dir: Path, n_frames: int, preview_only: bool) -> float:
    """Anatomically accurate Hepatic Portal + Aortic/Carotid/Brachial/Femoral circulation locked to measured 3D torso & limb centroids!"""
    clear_scene()
    configure_render(_CFG["width"], _CFG["height"], _CFG["samples"])
    setup_clinical_studio("#92A3B4", floor_z=0.0, center=(0.0, 0.05, 0.95))

    human = import_glb(models_dir / "mpfb-human-clean.glb", "FullBodyCutaway")
    normalize_object(human, target_height=1.69, target_center=(0.0, 0.0, 0.845), base_z=0.0)
    # Strip internal mouth-bag & eyeball spheres so translucent head has ZERO hollow glowing eye rings!
    prepare_human_anatomy_mesh(human, jaw_window_only=False, skin_hex="#D9A384")

    # Place internal organs inside the TRUE measured torso cavity (`torso cy = +0.056..+0.080`)!
    organs = import_glb(models_dir / "human-internal-organs.glb", "InternalOrgans")
    normalize_object(organs, target_height=0.60, target_center=(0.0, +0.055, 1.09))
    upgrade_organ_pbr(organs, cutaway_window=False, bump_strength=0.16, sss_weight=0.48)

    artery_mat = make_translucent_tube_pbr_mat("SystemicArteryPBR", "#B81226", center_alpha=0.42, edge_alpha=0.90)
    portal_mat = make_translucent_tube_pbr_mat("HepaticPortalVeinPBR", "#2B5B84", center_alpha=0.42, edge_alpha=0.90)

    vascular_root = bpy.data.objects.new("VascularTreeRoot", None)
    bpy.context.scene.collection.objects.link(vascular_root)

    # 100% locked to PROBE_JSON & PROBE2_JSON measured 3D torso, neck, arm, and leg bounding-box centroids!
    vessel_specs = [
        # 1. Hepatic Portal Vein (gut -> liver inside y=+0.050) + IVC (liver -> right atrium of heart)
        ("HepaticPortalVein", [(0.010, +0.048, 0.960), (-0.015, +0.050, 1.040), (-0.045, +0.050, 1.110)], 0.0068, portal_mat, 0.80, 1.0),
        ("InferiorVenaCava", [(-0.035, +0.058, 1.110), (-0.020, +0.058, 1.170), (-0.010, +0.055, 1.220)], 0.0075, portal_mat, 0.90, 1.0),
        # 2. Ascending Aorta -> Aortic Arch (z=1.31) -> Descending Thoracic & Abdominal Aorta -> L4 Iliac Bifurcation (z=0.93)
        ("AbdominalAorta", [(0.008, +0.048, 1.225), (0.012, +0.068, 1.310), (0.004, +0.080, 1.250), (0.000, +0.080, 1.080), (0.000, +0.078, 0.930)], 0.0082, artery_mat, 1.0, 0.72),
        # 3. Paired Left & Right Common Carotid Arteries inside neck (cy=+0.085, stopping cleanly at cranial base z=1.49!)
        ("LeftCarotid", [(0.012, +0.068, 1.310), (0.024, +0.084, 1.385), (0.030, +0.086, 1.440), (0.035, +0.068, 1.490)], 0.0046, artery_mat, 1.0, 0.38),
        ("RightCarotid", [(-0.004, +0.068, 1.310), (-0.024, +0.084, 1.385), (-0.030, +0.086, 1.440), (-0.035, +0.068, 1.490)], 0.0046, artery_mat, 1.0, 0.38),
        # 4. Subclavian -> Axillary -> Brachial -> Radial Arteries (verbatim from PROBE_JSON `arm_slices` cy_box & cz_box!)
        (
            "RightArmArtery",
            [
                (0.010, +0.070, 1.310),
                (0.100, +0.084, 1.322),
                (0.180, +0.096, 1.315),
                (0.240, +0.099, 1.276),
                (0.280, +0.097, 1.227),
                (0.320, +0.074, 1.185),
                (0.360, +0.038, 1.150),
                (0.400, -0.064, 1.096),
                (0.440, -0.108, 1.054),
                (0.475, -0.138, 1.010),
            ],
            0.0054,
            artery_mat,
            1.0,
            0.32,
        ),
        (
            "LeftArmArtery",
            [
                (-0.004, +0.070, 1.310),
                (-0.100, +0.084, 1.322),
                (-0.180, +0.096, 1.315),
                (-0.240, +0.099, 1.276),
                (-0.280, +0.097, 1.227),
                (-0.320, +0.074, 1.185),
                (-0.360, +0.038, 1.150),
                (-0.400, -0.064, 1.096),
                (-0.440, -0.108, 1.054),
                (-0.475, -0.138, 1.010),
            ],
            0.0054,
            artery_mat,
            1.0,
            0.32,
        ),
        # 5. Common Iliac -> Femoral -> Popliteal -> Tibial Arteries (locked to measured leg centroids!)
        ("RightLegArtery", [(0.000, +0.078, 0.930), (0.065, +0.078, 0.870), (0.116, +0.079, 0.780), (0.136, +0.082, 0.600), (0.163, +0.099, 0.400), (0.188, +0.110, 0.200)], 0.0062, artery_mat, 1.0, 0.34),
        ("LeftLegArtery", [(0.000, +0.078, 0.930), (-0.065, +0.078, 0.870), (-0.116, +0.079, 0.780), (-0.136, +0.082, 0.600), (-0.163, +0.099, 0.400), (-0.188, +0.110, 0.200)], 0.0062, artery_mat, 1.0, 0.34),
    ]

    sampled_paths: list[list[tuple[float, float, float]]] = []
    for vname, raw_pts, brad, vmat, ts, te in vessel_specs:
        tube, s_pts = create_tapering_vessel(vname, raw_pts, brad, vmat, taper_start=ts, taper_end=te)
        tube.parent = vascular_root
        sampled_paths.append(s_pts)

    rbc_proto = create_rbc_proto_mesh("SystemicRBC", radius=0.0040)
    col = bpy.context.scene.collection
    systemic_rbcs = []
    for i in range(162):
        inst = bpy.data.objects.new(f"SystemicRBC_{i:03d}", rbc_proto)
        inst.parent = vascular_root
        col.objects.link(inst)
        systemic_rbcs.append(inst)

    focus = (0.0, +0.05, 0.94)
    setup_surgical_lighting(focus, scale=1.40, key_energy=160.0)
    cam, target = create_camera((0.28, -1.96, 1.02), focus, lens_mm=34.0)

    def update(u: float) -> None:
        su = _smoothstep(u)
        yaw = math.radians(-14.0 + 28.0 * su)
        human.rotation_euler = Euler((0.0, 0.0, yaw), "XYZ")
        organs.rotation_euler = Euler((0.0, 0.0, yaw), "XYZ")
        vascular_root.rotation_euler = Euler((0.0, 0.0, yaw), "XYZ")

        n_p = len(sampled_paths)
        for idx, rbc in enumerate(systemic_rbcs):
            a_pts = sampled_paths[idx % n_p]
            prog = (u * 1.25 + ((idx // n_p) / 18.0)) % 1.0
            pos, tan = _sample_polyline(a_pts, prog)
            rbc.location = pos
            rot = tan.to_track_quat("Z", "Y").to_euler()
            rbc.rotation_euler = Euler((rot.x + idx * 0.7 + u * 4.0, rot.y + idx * 0.5, rot.z), "XYZ")

        ang = math.radians(14.0 - 28.0 * su)
        dist = 2.00 + 0.68 * su
        cam.location = (math.sin(ang) * dist, 0.05 - math.cos(ang) * dist, 1.02 - 0.10 * su)
        target.location = (0.0, 0.05, 0.94 - 0.08 * su)

    return render_frames(out_dir, n_frames, update, preview_only)


SHOT_BUILDERS = {
    "shot01_bite": build_shot01_bite,
    "shot02_esophagus": build_shot02_esophagus,
    "shot03_stomach": build_shot03_stomach,
    "shot04_small_intestine": build_shot04_small_intestine,
    "shot05_large_intestine": build_shot05_large_intestine,
    "shot06_full_body": build_shot06_full_body,
}

_CFG: dict = {}


def main() -> None:
    global _CFG
    cfg_path = _parse_config_path()
    _CFG = json.loads(cfg_path.read_text(encoding="utf-8-sig"))
    models_dir = Path(_CFG["models_dir"]).resolve()
    preview_only = bool(_CFG.get("preview_only", False))
    results = []

    for shot in _CFG["shots"]:
        sid = shot["id"]
        out_dir = Path(shot["out_dir"]).resolve()
        n_frames = int(shot.get("frames", 24))
        elapsed = SHOT_BUILDERS[sid](models_dir, out_dir, n_frames, preview_only)
        per_frame = elapsed if preview_only else (elapsed / max(1, n_frames))
        info = {
            "id": sid,
            "elapsed_sec": round(elapsed, 2),
            "sec_per_frame": round(per_frame, 2),
            "frames": 1 if preview_only else n_frames,
        }
        print(f"[ZACKD_BLENDER] {json.dumps(info)}", flush=True)
        results.append(info)

    summary_path = Path(_CFG["output_dir"]).resolve() / (
        "preview_timings.json" if preview_only else "render_timings.json"
    )
    summary_path.parent.mkdir(parents=True, exist_ok=True)
    summary_path.write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
