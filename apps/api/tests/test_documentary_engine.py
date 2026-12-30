"""Automated tests for the FERN-Inspired Educational Documentary Production Engine."""
from __future__ import annotations

import asyncio
from pathlib import Path

import numpy as np
import soundfile as sf

from services.documentary_engine.audio_pipeline import build_webvtt_subtitles
from services.documentary_engine.models import PIPELINE_STAGES, detect_production_capabilities
from services.documentary_engine.script_generator import generate_documentary_blueprint
from services.documentary_engine.sound_design import build_master_documentary_audio


def test_capabilities_report_honest_tools_and_stages():
    caps = detect_production_capabilities()
    assert caps["pipeline_stages"] == PIPELINE_STAGES
    assert len(caps["pipeline_stages"]) == 10
    assert "blender" in caps["tools"]
    assert "pyav_ffmpeg" in caps["tools"]
    assert caps["tools"]["pyav_ffmpeg"]["available"] is True
    assert caps["tools"]["pyav_ffmpeg"]["codecs"]["libx264"] is True
    assert caps["tools"]["pyav_ffmpeg"]["codecs"]["aac"] is True
    assert len(caps["available_glb_models"]) >= 6


def test_photosynthesis_blueprint_has_diverse_formats_and_scientific_rigor():
    bp_en = asyncio.run(
        generate_documentary_blueprint(
            topic="Photosynthesis in Higher Plants",
            subject_name="Biology",
            grade=11,
            curriculum_code="CBSE",
            language="en",
        )
    )
    assert len(bp_en["objectives"]) >= 4
    assert len(bp_en["research_dossier"]["verified_facts"]) >= 6
    assert len(bp_en["research_dossier"]["citations"]) >= 4
    assert len(bp_en["scenes"]) == 6

    formats = {sc["visual_format"] for sc in bp_en["scenes"]}
    assert "animated_typography" in formats
    assert "map_timeline" in formats
    assert "blender_3d" in formats
    assert "scientific_diagram" in formats
    assert "data_visualisation" in formats
    assert len(formats) >= 5

    # Verify Malayalam generation works cleanly too
    bp_ml = asyncio.run(
        generate_documentary_blueprint(
            topic="Photosynthesis in Higher Plants",
            subject_name="Biology",
            grade=11,
            curriculum_code="KERALA_STATE",
            language="ml",
        )
    )
    assert len(bp_ml["scenes"]) == 6
    assert any("പ്രകാശസംശ്ലേഷണം" in sc["narration_text"] or "ക്ലോറോപ്ലാസ്റ്റ്" in sc["narration_text"] for sc in bp_ml["scenes"])


def test_reusable_subject_blueprint_adapts_to_other_courses():
    bp = asyncio.run(
        generate_documentary_blueprint(
            topic="The Water Cycle and Monsoon Dynamics",
            subject_name="Earth Science",
            grade=7,
            curriculum_code="CBSE",
            language="en",
        )
    )
    assert len(bp["scenes"]) == 5
    formats = {sc["visual_format"] for sc in bp["scenes"]}
    assert len(formats) >= 4
    blender_scenes = [sc for sc in bp["scenes"] if sc["visual_format"] == "blender_3d"]
    assert len(blender_scenes) == 1
    assert blender_scenes[0]["asset_config_json"]["glb_model"] == "water-cycle-3d.glb"


def test_sound_design_ducking_and_webvtt(tmp_path: Path):
    sr = 48000
    t = np.linspace(0, 2.0, sr * 2, dtype=np.float32)
    voice = 0.25 * np.sin(2.0 * np.pi * 220.0 * t)
    voice_wav = tmp_path / "scene1.wav"
    sf.write(str(voice_wav), voice, sr, subtype="PCM_16")

    master_wav = tmp_path / "master.wav"
    mix = build_master_documentary_audio(
        scenes_audio_plan=[
            {
                "scene_key": "s01",
                "narrative_role": "discovery",
                "start_ms": 0,
                "duration_ms": 3000,
                "wav_path": str(voice_wav),
            }
        ],
        total_duration_ms=3000,
        output_wav_path=master_wav,
    )
    assert master_wav.exists()
    assert mix["channels"] == 2
    assert mix["placed_narration_scenes"] == 1
    assert -35.0 < mix["rms_db"] < -5.0

    vtt_path = tmp_path / "subtitles.vtt"
    vtt = build_webvtt_subtitles(
        [
            {
                "start_ms": 0,
                "duration_ms": 3000,
                "narration_text": "Green plants capture sunlight to make food.",
                "word_timings": [
                    {"word": "Green", "start": 0.2, "end": 0.5},
                    {"word": "plants", "start": 0.5, "end": 0.9},
                    {"word": "capture", "start": 0.9, "end": 1.4},
                    {"word": "sunlight.", "start": 1.4, "end": 2.0},
                ],
            }
        ],
        vtt_path,
    )
    assert vtt.startswith("WEBVTT")
    assert "Green plants capture sunlight." in vtt
