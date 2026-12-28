"""Validate every EduX Blender GLB educational asset against disk presence, glTF 2.0 binary magic, and size budget."""
from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST_PATH = Path(__file__).resolve().parent / "asset_manifest.json"
GLTF_MAGIC = b"glTF"


def main() -> int:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    models_dir = ROOT / manifest["models_dir"]
    budget = int(manifest.get("budget_bytes_per_model", 2 * 1024 * 1024))
    assets = manifest.get("assets", [])

    if not assets:
        print("FAIL: Manifest contains zero assets.")
        return 1

    errors: list[str] = []
    total_bytes = 0

    for item in assets:
        asset_id = item["id"]
        filename = item["file"]
        filepath = models_dir / filename
        if not filepath.is_file():
            errors.append(f"MISSING: {asset_id} -> {filepath}")
            continue

        raw = filepath.read_bytes()
        size = len(raw)
        total_bytes += size

        if size < 12:
            errors.append(f"CORRUPT: {asset_id} is smaller than 12-byte GLB header ({size} bytes)")
            continue

        magic, version, declared_len = struct.unpack("<4sII", raw[:12])
        if magic != GLTF_MAGIC:
            errors.append(f"INVALID_MAGIC: {asset_id} starts with {magic!r}, expected {GLTF_MAGIC!r}")
        if version != 2:
            errors.append(f"INVALID_VERSION: {asset_id} is glTF version {version}, expected 2")
        if declared_len != size:
            errors.append(f"LENGTH_MISMATCH: {asset_id} header={declared_len} actual={size}")
        if size > budget:
            errors.append(f"OVER_BUDGET: {asset_id} is {size} bytes (> {budget})")

        expected_size = item.get("size_bytes")
        status = "OK" if not any(asset_id in e for e in errors) else "ERR"
        drift = "" if expected_size == size else f" (manifest={expected_size})"
        print(f"[{status}] {asset_id:<22} {size:>8,} bytes  glTF v{version}{drift}  license={item.get('license')}")

    print(f"\nTotal models verified: {len(assets)}  Total size: {total_bytes / (1024 * 1024):.2f} MB")

    if errors:
        print("\nValidation errors:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print("PASS: All Blender GLB educational assets verified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
