"""Headless Blender 5.3 EEVEE Documentary 3D Scene Worker.

Executed inside Blender 5.3 via:
  blender --background --python blender_scene_worker.py -- <job_config.json>

Loads a real glTF 2.0 (`.glb`) asset (or builds a clean scientific 3D hero geometry if none),
stages FERN-inspired obsidian studio 3-point lighting, animates a cinematic macro camera
orbit/dolly path, and renders real EEVEE PNG frames.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def parse_args() -> dict:
    argv = sys.argv
    if "--" not in argv:
        raise RuntimeError("Missing '-- <config.json>' argument for Blender worker.")
    cfg_path = Path(argv[argv.index("--") + 1])
    return json.loads(cfg_path.read_text(encoding="utf-8"))


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hex_to_linear_rgb(h: str):
    h = h.lstrip("#")
    if len(h) != 6:
        return (0.06, 0.72, 0.50)
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)


def build_fallback_scientific_sculpture(accent_hex: str) -> None:
    """Create a sleek PBR scientific polyhedron/orbital rig when no GLB path is supplied."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0, location=(0, 0, 1.2))
    core = bpy.context.active_object
    core.name = "HeroCore"
    mat_core = bpy.data.materials.new("CoreMat")
    mat_core.use_nodes = True
    bsdf = next(n for n in mat_core.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    r, g, b = hex_to_linear_rgb(accent_hex)
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.28
    bsdf.inputs["Metallic"].default_value = 0.15
    core.data.materials.append(mat_core)

    for idx, tilt in enumerate((0.45, -0.55)):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=1.7 + idx * 0.28,
            minor_radius=0.045,
            location=(0, 0, 1.2),
            rotation=(tilt, 0.35 * (idx + 1), 0.0),
        )
        ring = bpy.context.active_object
        ring.name = f"OrbitRing_{idx}"
        mat_r = bpy.data.materials.new(f"RingMat_{idx}")
        mat_r.use_nodes = True
        bsdf_r = next(n for n in mat_r.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf_r.inputs["Base Color"].default_value = (0.85, 0.88, 0.92, 1.0)
        bsdf_r.inputs["Metallic"].default_value = 0.85
        bsdf_r.inputs["Roughness"].default_value = 0.22
        ring.data.materials.append(mat_r)


def compute_mesh_bounds():
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    found = False
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        found = True
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)
    if not found:
        return Vector((0, 0, 0)), 1.5, 0.0
    center = (min_v + max_v) * 0.5
    size = max_v - min_v
    radius = max(0.5, size.length * 0.5)
    return center, radius, min_v.z


def setup_editorial_studio(center: Vector, radius: float, min_z: float, accent_hex: str):
    scene = bpy.context.scene

    # World obsidian gradient lighting
    world = bpy.data.worlds.new("DocumentaryWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.011, 0.016, 0.022, 1.0)
        bg.inputs[1].default_value = 0.85

    # Matte obsidian studio pedestal/floor just beneath specimen
    bpy.ops.mesh.primitive_plane_add(size=radius * 22.0, location=(center.x, center.y, min_z - radius * 0.06))
    floor = bpy.context.active_object
    floor.name = "EditorialStudioFloor"
    mat_f = bpy.data.materials.new("StudioFloorMat")
    mat_f.use_nodes = True
    bsdf = next(n for n in mat_f.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.016, 0.022, 0.029, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.42
    bsdf.inputs["Metallic"].default_value = 0.08
    floor.data.materials.append(mat_f)

    # 3-point FERN-inspired cinematic studio lighting
    def add_area_light(name, loc, energy, size, color):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = loc
        direction = center - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lobj

    scale_e = max(1.0, radius * radius)
    ar, ag, ab = hex_to_linear_rgb(accent_hex)
    # Warm Key Light
    add_area_light(
        "KeyLight",
        center + Vector((radius * 2.4, -radius * 2.6, radius * 2.4)),
        energy=180.0 * scale_e,
        size=radius * 2.5,
        color=(1.0, 0.96, 0.90),
    )
    # Cool Fill Light
    add_area_light(
        "FillLight",
        center + Vector((-radius * 2.8, -radius * 1.4, radius * 1.2)),
        energy=68.0 * scale_e,
        size=radius * 3.0,
        color=(0.76, 0.88, 1.0),
    )
    # Crisp Accent Rim Backlight
    add_area_light(
        "RimLight",
        center + Vector((-radius * 1.2, radius * 2.8, radius * 1.9)),
        energy=145.0 * scale_e,
        size=radius * 2.0,
        color=(0.35 + ar * 0.65, 0.45 + ag * 0.55, 0.45 + ab * 0.55),
    )

    # Camera + Track-To Empty rig
    target = bpy.data.objects.new("CameraTarget", None)
    bpy.context.collection.objects.link(target)
    target.location = center + Vector((0.0, 0.0, radius * 0.05))

    cam_data = bpy.data.cameras.new("DocCamera")
    cam_data.lens = 52.0
    cam_data.clip_start = max(0.01, radius * 0.02)
    cam_data.clip_end = radius * 100.0
    cam_obj = bpy.data.objects.new("DocCamera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    track = cam_obj.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    return cam_obj, target


def main() -> None:
    cfg = parse_args()
    clear_scene()

    glb_path = str(cfg.get("glb_path") or "").strip()
    accent_hex = str(cfg.get("palette_accent") or "#10B981")
    camera_move = str(cfg.get("camera_move") or "hero_cutaway_orbit")
    width = int(cfg.get("width", 1280))
    height = int(cfg.get("height", 720))
    num_frames = max(4, int(cfg.get("num_frames", 60)))
    out_dir = Path(cfg["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)

    if glb_path and Path(glb_path).exists():
        bpy.ops.import_scene.gltf(filepath=glb_path)
    else:
        build_fallback_scientific_sculpture(accent_hex)

    # Force dependency update so world matrices are accurate
    bpy.context.view_layer.update()
    center, radius, min_z = compute_mesh_bounds()
    cam_obj, target = setup_editorial_studio(center, radius, min_z, accent_hex)

    scene = bpy.context.scene
    # Blender 5.x uses BLENDER_EEVEE; check dynamically for safety
    engines = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    if "BLENDER_EEVEE" in engines:
        scene.render.engine = "BLENDER_EEVEE"
    elif "BLENDER_EEVEE_NEXT" in engines:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    else:
        scene.render.engine = engines[0]

    # Fast crisp EEVEE settings
    if hasattr(scene, "eevee"):
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = int(cfg.get("samples", 16))
        if hasattr(scene.eevee, "use_shadows"):
            scene.eevee.use_shadows = True

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "AgX" if "AgX" in [
        i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items
    ] else "Filmic"
    scene.view_settings.exposure = 0.15

    # Render smooth deterministic camera frames
    for idx in range(num_frames):
        p = idx / float(max(1, num_frames - 1))
        # Smooth cubic ease-in-out on camera travel (no idle wobble!)
        eased = p * p * (3.0 - 2.0 * p)

        if camera_move == "macro_orbit_push":
            az = math.radians(-38.0 + 68.0 * eased)
            elev = math.radians(22.0 - 5.0 * eased)
            dist = radius * (3.65 - 0.52 * eased)
        else:  # hero_cutaway_orbit
            az = math.radians(-30.0 + 62.0 * eased)
            elev = math.radians(18.0 + 6.0 * math.sin(eased * math.pi))
            dist = radius * (3.45 - 0.38 * eased)

        cx = center.x + dist * math.cos(elev) * math.sin(az)
        cy = center.y - dist * math.cos(elev) * math.cos(az)
        cz = center.z + dist * math.sin(elev)
        cam_obj.location = (cx, cy, cz)
        # Slight upward framing offset so lower-third caption rail never covers the hero specimen
        target.location = center + Vector((0.0, 0.0, -radius * 0.08))

        # Step embedded GLB animation cleanly across the clip
        scene.frame_set(1 + int(p * 118))
        scene.render.filepath = str(out_dir / f"blender_{idx:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"BLENDER_RENDER_COMPLETE:{num_frames}")


if __name__ == "__main__":
    main()
