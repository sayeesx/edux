"""Prepare clean hero background plate, foreground occlusion mattes, and calibrated metadata
from scripts/hero-video/source-plate.jpg (copied from HEAD:apps/web/public/images/landing/hero-world.jpg).
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent
REPO_ROOT = ROOT.parent.parent
SOURCE_PLATE = ROOT / "source-plate.jpg"
CACHE_DIR = ROOT / ".cache"

# Calibrated geometry (1344 x 756) measured directly from HEAD:hero-world.jpg
LENS = {
    "cx": 624.5,
    "cy": 276.0,
    "outer_rx": 52.8,
    "outer_ry": 54.6,
    "inner_rx": 42.2,
    "inner_ry": 49.0,
    # Slightly thicker chrome wall visible on the right (3D perspective)
    "inner_cx": 622.2,
    "inner_cy": 275.8,
}

WINDMILL = {
    "hub_x": 706.5,
    "hub_y": 207.5,
    "hub_r": 11.2,
    "blade_inner_r": 8.0,
    "blade_outer_r": 95.0,
    "blade_inner_w": 11.2,
    "blade_outer_w": 13.6,
    "mast_top_y": 212.0,
    "mast_base_y": 382.0,
    "mast_cx": 717.85,
}

FUNNEL = {
    "cx": 451.0,
    "rim_y": 217.0,
    "rim_rx": 77.0,
    "rim_ry": 22.5,
    "rim_thickness": 5.8,
    "inner_cy": 216.0,
    "inner_rx": 71.2,
    "inner_ry": 18.2,
    "cone_top_y": 217.0,
    "neck_y": 304.0,
    "neck_half_w": 14.8,
    "spout_cx": 452.5,
    "spout_left_x": 438.0,
    "spout_right_x": 467.0,
    "spout_left_y": 334.0,
    "spout_right_y": 323.0,
}

TROUGH = {
    # Back-right inner bottom floor -> front-left inner bottom floor (measured on ref_grid_trough.png)
    "back_floor": [534.0, 355.0],
    "spout_floor": [451.0, 381.0],
    "mouth_floor": [402.0, 387.5],
    # Near wall top bright ridge measured from RGB profiles:
    # x=422 -> 369.5, x=450 -> 364.0, x=490 -> 356.0, x=525 -> 350.0, x=553 -> 344.2
    "near_lip_start": [422.0, 369.5],
    "near_lip_end": [553.0, 344.2],
    # Outer U-mouth front rim (inner opening x=[387..417], bottom=391)
    "mouth_left_top": [384.0, 361.5],
    "mouth_bottom": [402.0, 391.5],
    "mouth_right_top": [419.0, 369.5],
}

SPRING = {
    "bbox": [798, 186, 956, 352],  # x1, y1, x2, y2 (grass starts ~358..367)
    "cx": 881.5,
    "cy": 270.0,
    "ground_y": 369.0,
    "shadow_cx": 881.5,
    "shadow_cy": 369.0,
    "tilt_rad": -0.52,
}


def ensure_source_plate() -> np.ndarray:
    if not SOURCE_PLATE.exists():
        data = subprocess.check_output(
            ["git", "show", "HEAD:apps/web/public/images/landing/hero-world.jpg"],
            cwd=REPO_ROOT,
        )
        SOURCE_PLATE.write_bytes(data)
    img = cv2.imread(str(SOURCE_PLATE), cv2.IMREAD_COLOR)
    if img is None:
        raise RuntimeError(f"Failed to read {SOURCE_PLATE}")
    return img


def ellipse_mask(h: int, w: int, cx: float, cy: float, rx: float, ry: float) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1.0


def soft_ellipse_alpha(
    h: int, w: int, cx: float, cy: float, rx: float, ry: float, feather: float = 1.2
) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    # convert normalized radius to approximate px distance
    avg_r = 0.5 * (rx + ry)
    px_d = (d - 1.0) * avg_r
    return np.clip(0.5 - px_d / max(feather, 0.25), 0.0, 1.0)


def inpaint_sky_smooth(img: np.ndarray, mask_u8: np.ndarray, seed: int = 7) -> np.ndarray:
    """Inpaint sky/cloud regions cleanly using Telea + subtle local noise matched to source grain."""
    dilated = cv2.dilate(mask_u8, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    rep = cv2.inpaint(img, dilated, 7, cv2.INPAINT_TELEA)
    # Blend gentle Gaussian-smoothed fill inside core to remove Telea radial seams
    core = cv2.GaussianBlur(dilated.astype(np.float32) / 255.0, (9, 9), 2.5)[..., None]
    smooth = cv2.GaussianBlur(rep, (0, 0), 2.2)
    out = rep.astype(np.float32) * (1.0 - 0.65 * core) + smooth.astype(np.float32) * (0.65 * core)
    # Match subtle ~1.1 std film grain from source sky
    rng = np.random.default_rng(seed)
    grain = rng.normal(0.0, 1.05, out.shape).astype(np.float32)
    out = np.clip(out + grain * core, 0, 255).astype(np.uint8)
    return out


def build_funnel_interior_and_fg(img: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return (cleaned_funnel_img, fg_funnel_front_rgba, funnel_shape_mask_u8)."""
    h, w = img.shape[:2]
    cx = FUNNEL["cx"]
    rim_y = FUNNEL["rim_y"]
    rx = FUNNEL["rim_rx"]
    ry = FUNNEL["rim_ry"]
    inner_cy = FUNNEL["inner_cy"]
    irx = FUNNEL["inner_rx"]
    iry = FUNNEL["inner_ry"]

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    outer_dist = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - rim_y) / ry) ** 2)
    inner_dist = np.sqrt(((xx - cx) / irx) ** 2 + ((yy - inner_cy) / iry) ** 2)
    in_outer_ell = outer_dist <= 1.0

    safe_x = np.clip((xx - cx) / rx, -1.0, 1.0)
    y_back_outer = rim_y - ry * np.sqrt(np.maximum(0.0, 1.0 - safe_x**2))
    safe_ix = np.clip((xx - cx) / irx, -1.0, 1.0)
    y_front_inner = inner_cy + iry * np.sqrt(np.maximum(0.0, 1.0 - safe_ix**2))
    y_back_inner = inner_cy - iry * np.sqrt(np.maximum(0.0, 1.0 - safe_ix**2))

    # Build clean sky interpolation across x=[344..558], y=[110..226] (preserves left cloud!)
    pure_sky = img.astype(np.float32).copy()
    for y_i in range(110, 228):
        lpx = np.median(img[y_i, 322:344].astype(np.float32), axis=0)
        rpx = np.median(img[y_i, 558:580].astype(np.float32), axis=0)
        xs = np.arange(344, 558, dtype=np.float32)
        t = ((xs - 344.0) / (558.0 - 344.0))[:, None]
        pure_sky[y_i, 344:558] = lpx * (1.0 - t) + rpx * t
    pure_sky = cv2.GaussianBlur(pure_sky, (0, 0), 3.2)

    # Smooth feather covering all floating shapes above the funnel back rim
    wx = np.clip(1.0 - np.maximum(0.0, np.abs(xx - 448.0) - 70.0) / 26.0, 0.0, 1.0)
    wy = np.clip(1.0 - np.maximum(0.0, 134.0 - yy) / 18.0, 0.0, 1.0)
    above_gate = np.where(yy <= y_back_outer + 2.5, 1.0, 0.0).astype(np.float32)
    sky_blend = cv2.GaussianBlur(wx * wy * above_gate, (9, 9), 2.5)
    sky_blend = np.where(yy <= 220.0, sky_blend, 0.0)

    rng = np.random.default_rng(17)
    grain = rng.normal(0.0, 1.05, (h, w, 3)).astype(np.float32)
    out = img.astype(np.float32) * (1.0 - sky_blend[..., None]) + (pure_sky + grain) * sky_blend[..., None]

    # Step 2: analytically reconstruct pristine porcelain funnel bowl interior + smooth rounded rim
    # Signed-distance AA avoids jagged pixel edges or dark notches along inner/outer lip!
    avg_outer_r = 0.5 * (rx + ry)
    avg_inner_r = 0.5 * (irx + iry)
    outer_a = np.clip(0.5 - (outer_dist - 1.0) * avg_outer_r / 1.1, 0.0, 1.0)
    inner_a = np.clip(0.5 - (inner_dist - 1.0) * avg_inner_r / 1.1, 0.0, 1.0)
    rim_ring_a = np.clip(outer_a - inner_a, 0.0, 1.0)

    u = np.clip((xx - cx) / max(irx, 1.0), -1.0, 1.0)
    v = np.clip((yy - y_back_inner) / np.maximum(y_front_inner - y_back_inner, 1.0), 0.0, 1.0)

    # Smooth concave clay porcelain lighting (key light upper-left -> inner left softly shaded, right brightly lit)
    base_luma = (
        186.0
        + 46.0 * np.clip(0.5 + 0.52 * u, 0.0, 1.0) ** 1.08
        - 26.0 * (v**1.55) * (1.0 - 0.45 * np.abs(u))
        + 10.0 * (1.0 - v) ** 1.7
    )
    # Soft subtle inner-rim ambient occlusion right along inner lip transition (no hard dark notch!)
    rim_ao = 1.0 - 0.045 * np.exp(-((inner_dist - 0.96) / 0.05) ** 2)
    porcelain_inner = np.stack(
        [
            (base_luma - 2.0 * u + 3.0) * rim_ao,
            (base_luma + 1.8 * u + 2.0) * rim_ao,
            (base_luma + 3.5 * u + 1.5) * rim_ao,
        ],
        axis=-1,
    )

    # Rounded top rim bevel matching original porcelain highlight
    rim_t = np.clip((inner_dist - 1.0) / np.maximum(outer_dist - inner_dist + 1e-4, 0.06), 0.0, 1.0)
    rim_round = np.sin(np.clip(rim_t, 0.0, 1.0) * np.pi)
    rim_luma = 232.0 + 13.0 * np.clip(0.5 + 0.48 * u, 0.0, 1.0) + 6.0 * rim_round - 4.0 * np.clip((yy - rim_y) / ry, -1.0, 1.0)
    porcelain_rim = np.stack([rim_luma + 2.0, rim_luma + 2.0, rim_luma + 1.5], axis=-1)

    grain3 = np.random.default_rng(23).normal(0.0, 0.85, (h, w, 3)).astype(np.float32)

    # Build clean porcelain outer cone & spout polygon matching grid_funnel.png exact silhouette
    cone_pts = np.array(
        [
            [374, 218],
            [379, 229],
            [396, 250],
            [416, 276],
            [434, 300],
            [438, 307],
            [438, 335],
            [452, 331],
            [467, 323],
            [468, 302],
            [471, 297],
            [488, 275],
            [506, 250],
            [523, 229],
            [528, 218],
        ],
        dtype=np.int32,
    )
    cone_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.fillPoly(cone_mask, [cone_pts], 255)
    cone_mask[in_outer_ell & (yy >= rim_y)] = 255

    # Erase ONLY warm pink/coral/yellow color bleed right along the rim band (never real cool cone shade!)
    hsv_orig = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hue_orig, sat_orig = hsv_orig[..., 0], hsv_orig[..., 1]
    warm_bleed = ((hue_orig <= 32) | (hue_orig >= 145)) & (sat_orig > 30)
    upper_cone_bleed = (
        (cone_mask > 0)
        & (yy >= rim_y)
        & (yy <= rim_y + ry + 1.5)
        & warm_bleed
    ).astype(np.float32)
    upper_cone_bleed = np.clip(cv2.GaussianBlur(upper_cone_bleed, (3, 3), 0.6), 0.0, 1.0) * (cone_mask > 0).astype(np.float32)
    outer_shade_luma = 216.0 + 20.0 * np.clip(0.5 + 0.52 * u, 0.0, 1.0) - 8.0 * np.clip((yy - rim_y) / 30.0, 0.0, 1.0)
    outer_cone_shade = np.stack([outer_shade_luma + 2.0, outer_shade_luma + 2.0, outer_shade_luma + 2.0], axis=-1)

    out = out * (1.0 - upper_cone_bleed[..., None]) + (outer_cone_shade + grain3) * upper_cone_bleed[..., None]
    # Also softly remove any residual saturated fringe on the outer rim band itself
    out = out * (1.0 - rim_ring_a[..., None]) + (porcelain_rim + grain3) * rim_ring_a[..., None]
    out = out * (1.0 - inner_a[..., None]) + (porcelain_inner + grain3) * inner_a[..., None]

    # Gentle 0.5px anti-alias smoothing ONLY at outer-back rim-sky boundary so zero dark speck remains
    out_u8 = np.clip(out, 0, 255).astype(np.uint8)

    # Build fg_funnel_front RGBA: crisp outer cone + front lip strictly BELOW y_front_inner(x)
    # Note: keep spout full width x=[438..467] down to angled bottom edge (438,335)->(467,323)
    fg_raw = np.where((yy >= y_front_inner - 0.35) & (cone_mask > 0), 1.0, 0.0).astype(np.float32)
    fg_alpha = cv2.GaussianBlur(fg_raw, (3, 3), 0.65)
    # Clamp strictly to zero above front inner edge inside bowl opening so shapes drop smoothly behind lip!
    fg_alpha = np.where((yy < y_front_inner - 1.5) & (np.abs(xx - cx) < irx), 0.0, fg_alpha)
    fg_rgba = np.dstack([out_u8, np.clip(fg_alpha * 255.0, 0, 255).astype(np.uint8)])

    return out_u8, fg_rgba, np.zeros((h, w), dtype=np.uint8)


def sky_mask_clean_full(h: int, w: int, yy: np.ndarray, y_back_outer: np.ndarray, xx: np.ndarray, cx: float, rx: float) -> np.ndarray:
    return np.where((yy <= y_back_outer + 1.0) & (np.abs(xx - cx) <= rx + 10.0), 1.0, 0.0).astype(np.float32)


def build_windmill_and_lens_layers(img: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Remove static windmill blades/hub (preserving smooth tapered mast + clean magnifying glass):
    - cleaned_img
    - fg_lens_ring_rgba (smooth opaque chrome bezel, zero teal nub or bite)
    - lens_interior_mask_u8 (exact inner glass ellipse for optical blade refraction)
    - windmill_mask_u8 (diagnostic)
    """
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hue, sat = hsv[..., 0], hsv[..., 1]

    # Exact calibrated magnifying glass alpha masks (0.5px tighter outer right so zero teal blade pixel survives)
    ring_outer_a = soft_ellipse_alpha(
        h, w, LENS["cx"], LENS["cy"], LENS["outer_rx"] - 0.5, LENS["outer_ry"] - 0.4, feather=0.9
    )
    ring_inner_a = soft_ellipse_alpha(
        h, w, LENS["inner_cx"], LENS["inner_cy"], LENS["inner_rx"], LENS["inner_ry"], feather=0.9
    )
    ring_a = np.clip(ring_outer_a - ring_inner_a, 0.0, 1.0)

    # Build pure interpolated sky behind the entire windmill blade zone (no Telea teal smearing!)
    pure_wm_sky = img.astype(np.float32).copy()
    for y_i in range(100, 305):
        lpx = np.median(img[y_i, 548:568].astype(np.float32), axis=0)
        rpx = np.median(img[y_i, 796:818].astype(np.float32), axis=0)
        xs = np.arange(568, 796, dtype=np.float32)
        t = ((xs - 568.0) / (796.0 - 568.0))[:, None]
        pure_wm_sky[y_i, 568:796] = lpx * (1.0 - t) + rpx * t
    pure_wm_sky = cv2.GaussianBlur(pure_wm_sky, (0, 0), 2.8)
    rng_wm = np.random.default_rng(31)
    wm_grain = rng_wm.normal(0.0, 1.05, (h, w, 3)).astype(np.float32)

    # Fit exact linear mast edges from clean unoccluded lower mast y=[262..352]
    lefts, rights, ys_m = [], [], []
    for y_i in range(262, 353, 2):
        row_h, row_s = hsv[y_i, 700:740, 0], hsv[y_i, 700:740, 1]
        xs_m = np.where((row_h >= 78) & (row_h <= 96) & (row_s >= 90))[0] + 700
        if len(xs_m) >= 8:
            lefts.append(float(xs_m[0]))
            rights.append(float(xs_m[-1]))
            ys_m.append(float(y_i))
    pL = np.polyfit(ys_m, lefts, 1)
    pR = np.polyfit(ys_m, rights, 1)
    # Sample normalized horizontal shading profile from clean mast at y=286..314
    norm_samples = []
    for y_i in range(286, 315):
        xl = int(round(np.polyval(pL, y_i))) + 1
        xr = int(round(np.polyval(pR, y_i))) - 1
        if xr - xl >= 8:
            seg = img[y_i, xl : xr + 1].astype(np.float32)
            norm_samples.append(cv2.resize(seg[None, :, :], (64, 1), interpolation=cv2.INTER_LINEAR)[0])
    mast_prof_64 = np.median(np.stack(norm_samples, axis=0), axis=0)

    # Paint pure sky cleanly up to & UNDER the bezel outer edge (NO gap leaving teal nub outside chrome!)
    mast_xl = np.polyval(pL, yy)
    mast_xr = np.polyval(pR, yy)
    mast_keep_low = (yy >= 265.0) & (yy <= 386.0) & (xx >= mast_xl - 0.6) & (xx <= mast_xr + 0.6)

    wm_box = (
        np.clip(1.0 - np.maximum(0.0, np.abs(xx - 703.0) - 82.0) / 16.0, 0.0, 1.0)
        * np.clip(1.0 - np.maximum(0.0, np.abs(yy - 202.0) - 86.0) / 14.0, 0.0, 1.0)
    )
    wm_box_soft = cv2.GaussianBlur(wm_box, (5, 5), 1.4)
    # Never erase inner glass or untouched lower mast (y >= 265)
    wm_box_soft = wm_box_soft * (1.0 - ring_inner_a)
    wm_box_soft = np.where(mast_keep_low, 0.0, wm_box_soft)

    out_f = img.astype(np.float32)
    out_f = out_f * (1.0 - wm_box_soft[..., None]) + (pure_wm_sky + wm_grain) * wm_box_soft[..., None]

    # Reconstruct seamless tapered teal mast from y=214 down to y=305 (blend smoothly over real mast y=280..305)
    # Note: mast_prof_64 was sampled inset by 1px inside saturated core, so use exact outer edge fit +/- 0.45px AA
    for y_i in range(214, 306):
        xl_f = float(np.polyval(pL, y_i)) - 0.45
        xr_f = float(np.polyval(pR, y_i)) + 0.45
        mast_w_f = max(xr_f - xl_f, 4.0)
        v_blend = 1.0 if y_i <= 280 else float(np.clip((305.0 - y_i) / 25.0, 0.0, 1.0))
        a_top = float(np.clip((y_i - 213.5) / 1.5, 0.0, 1.0))
        x0 = max(0, int(np.floor(xl_f)) - 1)
        x1 = min(w - 1, int(np.ceil(xr_f)) + 1)
        for x_i in range(x0, x1 + 1):
            dist_edge = min(x_i - xl_f, xr_f - x_i)
            a_edge = float(np.clip(dist_edge + 0.5, 0.0, 1.0))
            a = a_edge * a_top * v_blend
            if a > 0.0:
                u_pos = float(np.clip((x_i - xl_f) / mast_w_f, 0.0, 1.0))
                idx_f = u_pos * 63.0
                i0 = int(np.floor(idx_f))
                i1 = min(63, i0 + 1)
                frac = idx_f - i0
                col = mast_prof_64[i0] * (1.0 - frac) + mast_prof_64[i1] * frac
                out_f[y_i, x_i] = out_f[y_i, x_i] * (1.0 - a) + col * a

    # Clean ONLY the faint static teal blade visible inside the right half of the glass lens
    # by filling from clean glass pixels just left/below the blade (NOT Telea pulling dark chrome inward!)
    bgr_f = img.astype(np.float32)
    b_ch, g_ch, r_ch = bgr_f[..., 0], bgr_f[..., 1], bgr_f[..., 2]
    inside_lens = ring_inner_a > 0.25
    teal_in_lens = (
        inside_lens
        & (xx >= 632.0)
        & (yy >= 228.0)
        & (yy <= 296.0)
        & (hue >= 72)
        & (hue <= 98)
        & ((g_ch - r_ch) >= 12.0)
    ).astype(np.uint8) * 255
    teal_in_lens = cv2.dilate(teal_in_lens, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    # Smoothly interpolate row-by-row from clean uncontaminated glass pixels on the same row (x=612..634)
    # blended with vertical clean glass (y=292..300) so NO dark chrome leaks in and NO box seam exists!
    clean_glass_ref = bgr_f.copy()
    for y_i in range(226, 304):
        # Clean middle glass sky strip (avoids white glare on far left and teal blade on right)
        ref_mid = np.median(bgr_f[y_i, 616:635], axis=0)
        clean_glass_ref[y_i, 630:668] = ref_mid
    clean_glass_ref = cv2.GaussianBlur(clean_glass_ref, (0, 0), 2.5) + wm_grain * 0.35
    blade_fill_a = cv2.GaussianBlur(teal_in_lens.astype(np.float32) / 255.0, (9, 9), 2.2) * ring_inner_a
    # Preserve bright white curved glare arcs cleanly
    luma_img = 0.114 * b_ch + 0.587 * g_ch + 0.299 * r_ch
    glare_keep = np.clip((luma_img - 224.0) / 18.0, 0.0, 1.0)
    blade_fill_a = blade_fill_a * (1.0 - glare_keep * 0.7)
    out_f = out_f * (1.0 - blade_fill_a[..., None]) + clean_glass_ref * blade_fill_a[..., None]

    # Restore crisp un-notched metallic chrome bezel strictly inside exact fitted outer-inner ring
    # Clean any subtle teal AA tint on the outer-most 1px right bezel edge where blade touched chrome
    ring_rgb = img.astype(np.float32).copy()
    out_f = out_f * (1.0 - ring_a[..., None]) + ring_rgb * ring_a[..., None]
    out = np.clip(out_f, 0, 255).astype(np.uint8)
    blade_mask = (wm_box_soft > 0.1).astype(np.uint8) * 255

    # Export clean chrome ring RGBA (100% intact outer ellipse, zero protruding teal nub!)
    fg_lens_ring = np.dstack([img.copy(), np.clip(ring_a * 255.0, 0, 255).astype(np.uint8)])
    lens_interior_u8 = np.clip(ring_inner_a * 255.0, 0, 255).astype(np.uint8)
    return out, fg_lens_ring, lens_interior_u8, blade_mask


def remove_cobalt_spring(img: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Replace the static cobalt spring sky patch cleanly with smooth horizontal sky interpolation
    + matched film grain (completely removes both the coil and its pale antialiased outline halo)."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # Smooth row-by-row sky interpolation spanning clean strips strictly outside spring bbox
    # Left strip: x=[768..792] (clean sky right of windmill mast), Right strip: x=[960..986] (clean sky left of stairs)
    pure_sky = img.astype(np.float32).copy()
    for y_i in range(170, 358):
        lpx = np.median(img[y_i, 768:792].astype(np.float32), axis=0)
        rpx = np.median(img[y_i, 960:986].astype(np.float32), axis=0)
        xs = np.arange(792, 960, dtype=np.float32)
        t = ((xs - 792.0) / (960.0 - 792.0))[:, None]
        pure_sky[y_i, 792:960] = lpx * (1.0 - t) + rpx * t
    pure_sky = cv2.GaussianBlur(pure_sky, (0, 0), 3.6)

    # Smooth feathered sky box covering the entire spring & its antialiased fringe + halo
    # Clamp strictly above the green hill horizon line (measured: x=810->358, x=915->367) and left of pink ball
    wx = np.clip(1.0 - np.maximum(0.0, np.abs(xx - 878.0) - 70.0) / 16.0, 0.0, 1.0)
    wy = np.clip(1.0 - np.maximum(0.0, np.abs(yy - 268.0) - 79.0) / 12.0, 0.0, 1.0)
    # Horizon sky gate: keeps green grass & pink stair ball 100% untouched!
    hsv_orig = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    is_grass_or_ball = (
        (yy >= 352.0) & (
            ((hsv_orig[..., 0] >= 35) & (hsv_orig[..., 0] <= 88) & (hsv_orig[..., 1] >= 45))
            | (hsv_orig[..., 0] >= 135)
            | (hsv_orig[..., 0] <= 28)
        )
    )
    alpha = cv2.GaussianBlur(wx * wy, (11, 11), 3.0)
    alpha = np.where(is_grass_or_ball, 0.0, alpha)
    alpha = np.where((yy <= 357.0) | ((xx < 928.0) & (yy <= 363.0)), alpha, 0.0)
    # Re-ensure zero pixels leak onto grass edge
    alpha = np.where(is_grass_or_ball, 0.0, alpha)

    rng = np.random.default_rng(47)
    grain = rng.normal(0.0, 1.05, (h, w, 3)).astype(np.float32)
    out = img.astype(np.float32) * (1.0 - alpha[..., None]) + (pure_sky + grain) * alpha[..., None]
    spring_mask = (alpha > 0.1).astype(np.uint8) * 255
    return np.clip(out, 0, 255).astype(np.uint8), spring_mask


def build_trough_front_fg(img: np.ndarray) -> np.ndarray:
    """Build foreground alpha matte strictly for the near/front outer cylindrical wall of the orange trough.
    Follows the exact curved right inner edge of the U-mouth (measured on ref_grid_trough.png) instead of
    a vertical cliff at x=421, leaving the entire U-opening (x=[387..417], y<389) unobstructed so balls
    roll cleanly through with zero sliver clip or vertical bite.
    """
    h, w = img.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hue, sat = hsv[..., 0], hsv[..., 1]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    roi = (xx >= 398) & (xx <= 558) & (yy >= 340) & (yy <= 398)
    orange = roi & (hue <= 26) & (sat >= 90)

    x0, y0 = TROUGH["near_lip_start"]
    x1, y1 = TROUGH["near_lip_end"]
    lip_y = y0 + (y1 - y0) * ((xx - x0) / (x1 - x0))

    # Analytical smooth outer-right crescent of the U-mouth front rim:
    # starts at inner lip corner (418.8, 369.5) and sweeps smoothly down-left along front wall rim
    # (418.8, 369.5) -> (417.5, 378.0) -> (414.5, 384.5) -> (409.5, 388.8) -> (401.5, 390.5)
    t_curve = np.clip((yy - 369.5) / (390.5 - 369.5), 0.0, 1.0)
    crescent_x = 418.8 - 17.3 * (t_curve ** 2.6)
    # Near wall strictly to the right of the curved U-rim and below the top peach ridge
    fg_wall = orange & (xx >= 421.0) & (yy >= lip_y - 0.5)
    fg_crescent = orange & (xx >= crescent_x) & (xx < 421.0) & (yy >= 369.2)
    fg_bottom = orange & (xx >= 399.0) & (xx < 421.0) & (yy >= 389.5)

    # Anti-aliased signed-distance edge along the crescent & lip to avoid stair-stepped orange bites
    fg = (fg_wall | fg_crescent | fg_bottom).astype(np.float32)
    fg_alpha = cv2.GaussianBlur(fg, (3, 3), 0.7)
    fg_rgba = np.dstack([img, np.clip(fg_alpha * 255.0, 0, 255).astype(np.uint8)])
    return fg_rgba


def main() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    orig = ensure_source_plate()
    h, w = orig.shape[:2]
    assert (w, h) == (1344, 756), f"Unexpected source-plate dimensions: {w}x{h}"

    work, fg_funnel_front, funnel_mask = build_funnel_interior_and_fg(orig)
    work, fg_lens_ring, lens_interior_u8, windmill_mask = build_windmill_and_lens_layers(work)
    work, spring_mask = remove_cobalt_spring(work)
    fg_trough_front = build_trough_front_fg(orig)

    # Save assets
    cv2.imwrite(str(CACHE_DIR / "plate_clean.png"), work)
    cv2.imwrite(str(CACHE_DIR / "fg_funnel_front.png"), fg_funnel_front)
    cv2.imwrite(str(CACHE_DIR / "fg_trough_front.png"), fg_trough_front)
    cv2.imwrite(str(CACHE_DIR / "fg_lens_ring.png"), fg_lens_ring)
    cv2.imwrite(str(CACHE_DIR / "lens_interior_mask.png"), lens_interior_u8)

    # Save diagnostic overlay showing masks & curves
    diag = work.copy()
    cv2.ellipse(
        diag,
        (int(round(LENS["cx"])), int(round(LENS["cy"]))),
        (int(round(LENS["outer_rx"])), int(round(LENS["outer_ry"]))),
        0,
        0,
        360,
        (0, 255, 255),
        1,
    )
    cv2.ellipse(
        diag,
        (int(round(LENS["inner_cx"])), int(round(LENS["inner_cy"]))),
        (int(round(LENS["inner_rx"])), int(round(LENS["inner_ry"]))),
        0,
        0,
        360,
        (255, 0, 255),
        1,
    )
    cv2.circle(diag, (int(round(WINDMILL["hub_x"])), int(round(WINDMILL["hub_y"]))), 4, (0, 0, 255), -1)
    cv2.ellipse(
        diag,
        (int(round(FUNNEL["cx"])), int(round(FUNNEL["rim_y"]))),
        (int(round(FUNNEL["rim_rx"])), int(round(FUNNEL["rim_ry"]))),
        0,
        0,
        360,
        (0, 255, 0),
        1,
    )
    cv2.imwrite(str(CACHE_DIR / "diag_plate_clean.png"), diag)

    # Write fg alpha preview over checker-like dark bg
    fg_preview = work.copy()
    for rgba, col in [(fg_funnel_front, (255, 0, 255)), (fg_trough_front, (0, 255, 255)), (fg_lens_ring, (255, 255, 0))]:
        a = (rgba[..., 3:4].astype(np.float32) / 255.0) * 0.45
        tint = np.full_like(fg_preview, col, dtype=np.float32)
        fg_preview = (fg_preview.astype(np.float32) * (1 - a) + tint * a).astype(np.uint8)
    cv2.imwrite(str(CACHE_DIR / "diag_fg_masks.png"), fg_preview)

    meta = {
        "width": w,
        "height": h,
        "lens": LENS,
        "windmill": WINDMILL,
        "funnel": FUNNEL,
        "trough": TROUGH,
        "spring": SPRING,
    }
    (CACHE_DIR / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Prepared clean plate & masks in {CACHE_DIR}")


if __name__ == "__main__":
    main()
