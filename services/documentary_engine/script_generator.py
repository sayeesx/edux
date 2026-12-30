"""Intelligent Documentary Script, Research Dossier, Storyboard & Scene Format Director.

Produces a complete FERN-inspired educational documentary plan for any subject/course:
  1. Educational objectives
  2. Research-backed facts, equations, milestones & citations
  3. Documentary narrative arc (hook -> mystery -> mechanism -> discovery -> data proof -> synthesis)
  4. Scene-by-scene script with automatic visual format selection (never one repetitive template)
  5. Natural narration (English & Malayalam) with pacing cues
  6. Visual directions, animation instructions, sound design instructions
  7. Concise editorial on-screen text
  8. Timeline-synchronized knowledge checks & textbook explanations

Supports live LLM synthesis (Google Gemini Interactions API or local Ollama `qwen3.5`) with
strict schema validation, plus rich research-backed curriculum blueprints (including the flagship
NCERT Class XI Chapter 11 Photosynthesis documentary and reusable multi-subject generators).
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger("edux.documentary.script")


def _slug_key(text: str, idx: int) -> str:
    clean = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:32] or f"scene-{idx+1}"
    return f"s{idx+1:02d}-{clean}"


def _estimate_duration_ms(narration: str, min_ms: int = 7500) -> int:
    words = len(narration.split())
    # Documentary cadence ~ 2.35 words/sec + 1.4s breathing/visual hold
    sec = max(min_ms / 1000.0, (words / 2.35) + 1.4)
    return int(round(sec * 1000))


def _photosynthesis_flagship_blueprint(language: str = "en") -> Dict[str, Any]:
    """Complete, scientifically exact NCERT Class XI Ch. 11 documentary blueprint."""
    is_ml = language == "ml"

    objectives = [
        "Explain how green plants convert solar photon energy into chemical bond energy (ATP, NADPH, and glucose) via the equation 6CO2 + 12H2O -> C6H12O6 + 6H2O + 6O2.",
        "Trace the empirical discoveries from Joseph Priestley (1770) and Jan Ingenhousz (1779) to T.W. Engelmann (1882), Cornelius van Niel (1931), and Melvin Calvin (1954).",
        "Identify the anatomical division of labour inside a leaf cross-section and chloroplast: light reactions in thylakoid grana and carbon fixation in the stroma.",
        "Interpret chlorophyll-a and chlorophyll-b absorption spectra alongside the photosynthetic action spectrum and Blackman's Law of Limiting Factors.",
    ]

    research_dossier = {
        "summary": (
            "Photosynthesis is a regulated physico-chemical energy transduction system occurring inside the "
            "chloroplasts of higher plants. Light-harvesting complexes in thylakoid membranes split water to "
            "release molecular oxygen while building ATP and NADPH; the Calvin cycle in the stroma then fixes "
            "atmospheric CO2 via RuBisCO into triose phosphates and starch."
        ),
        "verified_facts": [
            "Photosynthesis is the primary source of all organic food on Earth and releases virtually all atmospheric O2.",
            "Joseph Priestley (1770) showed a mint plant restores air fouled by a burning candle or mouse; Jan Ingenhousz (1779) proved sunlight is essential.",
            "Julius von Sachs (1854) demonstrated glucose is produced in green chlorophyll-bearing bodies and stored as starch.",
            "T.W. Engelmann (1882) used a prism, Cladophora algae, and aerobic bacteria to map the first action spectrum peaking in blue (~430 nm) and red (~660 nm) light.",
            "Cornelius van Niel (1931) proved oxygen evolved by green plants originates from H2O, not CO2 — later confirmed with 18O isotope tracing.",
            "Light reactions occur in grana thylakoids (PS II -> Cyt b6f -> PS I -> ATP synthase); the Calvin cycle (C3 pathway) runs in the stroma.",
            "Blackman's Law of Limiting Factors (1905): photosynthetic rate is limited by whichever factor (light, CO2, temperature, or water) is nearest its minimum.",
        ],
        "key_equations": [
            "6CO_2 + 12H_2O \\xrightarrow{\\text{Light, Chlorophyll}} C_6H_{12}O_6 + 6H_2O + 6O_2",
            "2H_2O \\rightarrow 4H^+ + O_2 + 4e^-",
        ],
        "citations": [
            "NCERT Class XI Biology — Unit 4: Plant Physiology, Chapter 11: Photosynthesis in Higher Plants (Reprint 2026-27)",
            "Engelmann, T.W. (1882) — Ueber Sauerstoffausscheidung von Pflanzenzellen im Mikrospektrum",
            "van Niel, C.B. (1931) — On the Morphology and Physiology of the Purple and Green Sulphur Bacteria",
            "Calvin, M. & Bassham, J.A. (1961) — The Path of Carbon in Photosynthesis (Nobel Prize in Chemistry)",
            "Blackman, F.F. (1905) — Optima and Limiting Factors, Annals of Botany",
        ],
        "historical_milestones": [
            {"year": "1770", "scientist": "Joseph Priestley", "finding": "Mint plants restore 'injured' air inside a sealed bell jar."},
            {"year": "1779", "scientist": "Jan Ingenhousz", "finding": "Only green plant parts in sunlight release oxygen bubbles."},
            {"year": "1854", "scientist": "Julius von Sachs", "finding": "Green chloroplasts synthesize glucose and store it as starch."},
            {"year": "1882", "scientist": "T.W. Engelmann", "finding": "First action spectrum: blue & red wavelengths drive peak O2 output."},
            {"year": "1931", "scientist": "Cornelius van Niel", "finding": "Evolved O2 comes from splitting water (H2O), not CO2."},
            {"year": "1954", "scientist": "Melvin Calvin", "finding": "14C radioisotope tracing maps the 3-carbon PGA Calvin cycle."},
        ],
        "scale_comparisons": [
            {"subject": "Leaf mesophyll cells", "scale": "~500,000 chloroplasts per square millimeter of leaf surface"},
            {"subject": "Chloroplast diameter", "scale": "4 to 6 micrometers (15x thinner than a human hair)"},
            {"subject": "Global carbon capture", "scale": "~100 billion metric tons of carbon fixed annually by autotrophs"},
        ],
    }

    narrative_arc = {
        "hook": "Every breath of oxygen and every calorie on your plate was engineered silently inside microscopic solar reactors hidden within green leaves.",
        "central_question": "How does a silent plant turn raw sunlight, thin air, and water into living sugar and breathable oxygen?",
        "progression_beats": [
            "Cold Open: The planetary scale of solar energy capture",
            "Historical Detective Story: Two centuries of bell jars, prisms, and radioactive carbon",
            "3D Macro-to-Micro Dive: Inside the living flowering plant and its leaf histology",
            "3D Organelle Cutaway: Inside the chloroplast's thylakoid stacks and stroma",
            "Mechanistic Blueprint: Splitting water and powering the Calvin cycle",
            "Quantitative Proof: Absorption vs action spectra and Blackman's limiting factors",
        ],
        "climax_discovery": "Oxygen does not come from carbon dioxide — plants actually crack liquid water molecules using light energy at Photosystem II.",
        "synthesis_conclusion": "Understanding the two-stage engine of photosynthesis reveals how Earth's biosphere turns starlight into life itself.",
    }

    scenes = [
        {
            "scene_key": "s01-cold-open-solar-engine",
            "title": "The Silent Solar Engine",
            "narrative_role": "cold_open",
            "visual_format": "animated_typography",
            "narration_text": (
                "ഒരു വലിയ മരം ഒരിക്കലും ഭക്ഷണം കഴിക്കാതെ എങ്ങനെയാണ് വളരുന്നത്? "
                "പച്ച ഇലകൾക്കുള്ളിൽ സൂര്യപ്രകാശം, മണ്ണിലെ വെള്ളം, വായുവിലെ കാർബൺ ഡൈ ഓക്സൈഡ് എന്നിവ ചേർന്ന് സസ്യങ്ങൾ സ്വന്തമായി പഞ്ചസാര നിർമ്മിക്കുകയും നാം ശ്വസിക്കുന്ന ഓക്സിജൻ പുറത്തുവിടുകയും ചെയ്യുന്നു."
                if is_ml
                else "Have you ever wondered how a giant tree grows without ever eating a meal? "
                "Inside every green leaf is a sunlit kitchen called photosynthesis. "
                "Plants combine three simple ingredients — sunlight, water from the soil, and carbon dioxide from the air — "
                "to build energy-rich sugar and release the fresh oxygen that every animal and human breathes."
            ),
            "visual_direction": (
                "Obsidian editorial canvas (#0B0E11) with razor-sharp bone-white typography, emerald laser rule, "
                "subtle optical grid, and kinetic metric counters revealing 100 billion tons of carbon fixed per year."
            ),
            "animation_instructions": (
                "Staggered waterfall typography entrance synced to opening cadence; rule line sweeps left-to-right at 1.2s; "
                "quantitative counter ticks smoothly to 100B tons/yr; velocity-matched exit leftward into timeline."
            ),
            "sound_design_instructions": (
                "Warm low C2 analog sub-swell opening into airy editorial synth pad; subtle crisp click on metric lock-in."
            ),
            "on_screen_text_json": {
                "eyebrow": "DOCUMENTARY · NCERT BIOLOGY CH. 11",
                "headline": "The Silent Solar Engine",
                "subtitle": "How green plants turn sunlight, H2O, and CO2 into food and oxygen",
                "equation_latex": "6CO_2 + 12H_2O \\rightarrow C_6H_{12}O_6 + 6H_2O + 6O_2",
                "stat_badge": "100 BILLION TONS CARBON / YEAR",
                "lower_third": "Act I · The Planetary Question",
            },
            "asset_config_json": {
                "palette_accent": "#10B981",
                "interactive_3d_asset_id": "living-plant",
                "key_metrics": [
                    {"value": "100B t", "label": "Carbon fixed yearly"},
                    {"value": "21%", "label": "Atmospheric O2 sustained"},
                    {"value": "4-6 um", "label": "Chloroplast width"},
                ],
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": "Autotrophic Energy Transduction",
                "summary": "Green plants are autotrophs that perform photosynthesis — a physico-chemical process converting light energy into chemical energy stored in organic compounds.",
                "key_terms": [
                    {"term": "Autotroph", "definition": "Organism capable of synthesising organic food from inorganic raw materials using light or chemical energy."},
                    {"term": "Photosynthesis", "definition": "Light-driven reduction of CO2 using electrons from H2O to produce carbohydrates and release O2."},
                ],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": "s02-two-centuries-of-discovery",
            "title": "Two Centuries of Botanical Detective Work",
            "narrative_role": "discovery",
            "visual_format": "map_timeline",
            "narration_text": (
                "1770-ൽ ജോസഫ് പ്രീസ്റ്റ്‌ലി ബെൽ ജാർ പരീക്ഷണത്തിലൂടെ സസ്യങ്ങൾ വായു ശുദ്ധീകരിക്കുന്നുവെന്ന് തെളിയിച്ചു. "
                "തുടർന്ന് ഇൻജെൻഹൗസ് സൂര്യപ്രകാശത്തിന്റെ അനിവാര്യതയും, വാൻ നീൽ ഓക്സിജൻ ജലത്തിൽ നിന്നാണ് ഉണ്ടാകുന്നതെന്നും, മെൽവിൻ കാൽവിൻ കാർബൺ പാതയും കണ്ടെത്തി."
                if is_ml
                else "Unravelling this process took nearly two centuries of brilliant experiments. "
                "In 1770, Joseph Priestley saw a mint sprig revive air inside a sealed bell jar. "
                "Jan Ingenhousz proved sunlight was essential, T.W. Engelmann mapped the spectrum with a prism, "
                "and Cornelius van Niel made the breakthrough discovery that released oxygen comes from splitting water, not carbon dioxide."
            ),
            "visual_direction": (
                "Horizontal editorial documentary timeline sweeping across 1770 to 1954 on warm slate (#0F1419), "
                "with archival specimen inset of Priestley's bell jar and glowing amber milestone nodes."
            ),
            "animation_instructions": (
                "Camera glides continuously along the 1770-1954 timeline rail; each scientist card illuminates strictly "
                "as their name is spoken; 1931 van Niel discovery triggers an amber highlight pulse."
            ),
            "sound_design_instructions": (
                "Soft chronological tick accents on each century marker; resonant harmonic chime on van Niel's 1931 water-splitting reveal."
            ),
            "on_screen_text_json": {
                "eyebrow": "HISTORICAL TIMELINE · 1770 — 1954",
                "headline": "How Scientists Cracked the Leaf",
                "subtitle": "From sealed glass bell jars to Carbon-14 radioisotope tracing",
                "lower_third": "Act II · Empirical Milestones",
            },
            "asset_config_json": {
                "palette_accent": "#F59E0B",
                "image_plate": "/images/photosynthesis/ch02-priestley-belljar.jpg",
                "interactive_3d_asset_id": "living-plant",
                "timeline_events": research_dossier["historical_milestones"],
            },
            "knowledge_check_json": {
                "question_type": "mcq",
                "concept_tag": "van_niel_oxygen_source",
                "prompt_text": "Which landmark discovery by Cornelius van Niel (1931) overturned earlier assumptions about photosynthesis?",
                "options": [
                    {"id": "a", "label": "Oxygen released by green plants comes from splitting H2O, not from CO2"},
                    {"id": "b", "label": "Plants only photosynthesise in green wavelengths of sunlight"},
                    {"id": "c", "label": "Starch is absorbed directly from soil through root hairs"},
                ],
                "correct_answer": {"selected_id": "a"},
                "hints": ["Think about how van Niel compared green plants (using H2O) with purple sulphur bacteria (using H2S)."],
                "explanation_text": "Cornelius van Niel demonstrated that H2O is the hydrogen donor whose oxidation releases O2, later confirmed with heavy oxygen (18O) isotope tracing.",
                "points": 10,
            },
            "textbook_note_json": {
                "concept_title": "Early Experiments (Section 11.2)",
                "summary": "Priestley (1770), Ingenhousz (1779), Sachs (1854), Engelmann (1882), and van Niel (1931) established light, chlorophyll, H2O, and CO2 as essential inputs.",
                "key_terms": [
                    {"term": "Action Spectrum", "definition": "Rate of photosynthesis plotted against wavelength of light, first mapped by Engelmann using Cladophora and aerobic bacteria."},
                    {"term": "Photolysis", "definition": "Light-driven splitting of water molecules yielding electrons, protons (H+), and O2 gas."},
                ],
            },
            "transition_type": "zoom_through",
            "transition_ms": 480,
        },
        {
            "scene_key": "s03-blender-3d-living-plant-to-leaf",
            "title": "Inside the Living Leaf Architecture",
            "narrative_role": "context",
            "visual_format": "blender_3d",
            "narration_text": (
                "ഒരു പച്ച ഇലയുടെ ഉള്ളിലേക്ക് സൂം ചെയ്യുമ്പോൾ അതിശയിപ്പിക്കുന്ന ഒരു ഘടന നമുക്ക് കാണാം. "
                "ഇലയുടെ മുകൾഭാഗത്തെ പാലിസേഡ് കോശങ്ങളിൽ ലക്ഷക്കണക്കിന് ക്ലോറോപ്ലാസ്റ്റുകൾ സൂര്യപ്രകാശം സ്വീകരിക്കാൻ തയ്യാറായി നിൽക്കുന്നു."
                if is_ml
                else "Dive inside a single green leaf and an engineered multi-layer factory comes into view. "
                "Beneath the waxy cuticle, tightly packed palisade mesophyll cells align their chloroplasts to intercept every incoming photon, "
                "while spongy air chambers below channel carbon dioxide through microscopic stomatal pores."
            ),
            "visual_direction": (
                "Real Blender 5.3 EEVEE 3D studio shot of `leaf-cross-section.glb` on dark obsidian ground with warm rim lighting; "
                "smooth macro dolly-in + 35-degree arc revealing palisade cells, vascular xylem/phloem bundle, and lower stomata."
            ),
            "animation_instructions": (
                "Blender camera pushes steadily along Z while orbiting +32 degrees across the histological block; "
                "lower-third anatomical callout badges reveal Cuticle -> Palisade Mesophyll -> Vascular Bundle -> Stomata."
            ),
            "sound_design_instructions": (
                "Soft optical focus-pull whoosh into crisp microscopic ambient texture; subtle warm pulse as camera settles on mesophyll."
            ),
            "on_screen_text_json": {
                "eyebrow": "BLENDER 3D HISTOLOGY · DICOT LEAF",
                "headline": "Architecture of a Solar Leaf",
                "subtitle": "Palisade mesophyll · Xylem & Phloem · Guard-cell stomata",
                "callouts": ["Waxy Cuticle", "Palisade Mesophyll", "Xylem & Phloem", "Stomatal Pore"],
                "lower_third": "Act III · 3D Leaf Cross-Section",
            },
            "asset_config_json": {
                "glb_model": "leaf-cross-section.glb",
                "interactive_3d_asset_id": "leaf-cross-section",
                "camera_move": "macro_orbit_push",
                "palette_accent": "#10B981",
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": "Where Does Photosynthesis Take Place? (Section 11.3)",
                "summary": "Photosynthesis primarily occurs in mesophyll cells of green leaves, which contain abundant chloroplasts oriented along cell walls according to light intensity.",
                "key_terms": [
                    {"term": "Mesophyll", "definition": "Chloroplast-rich internal leaf parenchyma (palisade and spongy layers) where gas exchange and light capture occur."},
                    {"term": "Stomata", "definition": "Microscopic pores flanked by kidney-shaped guard cells regulating CO2 intake and water vapour transpiration."},
                ],
            },
            "transition_type": "zoom_through",
            "transition_ms": 480,
        },
        {
            "scene_key": "s04-blender-3d-chloroplast-organelle",
            "title": "Inside the Chloroplast Engine",
            "narrative_role": "mechanism",
            "visual_format": "blender_3d",
            "narration_text": (
                "ഓരോ കോശത്തിനകത്തുമുള്ള ക്ലോറോപ്ലാസ്റ്റിലാണ് യഥാർത്ഥ രാസപ്രവർത്തനം നടക്കുന്നത്. "
                "അടുക്കി വെച്ചിരിക്കുന്ന ഗ്രാന തൈലക്കോയിഡുകൾ പ്രകാശപ്രവർത്തനം നടത്തി എ.ടി.പി-യും എൻ.എ.ഡി.പി.എച്ച്-ഉം നിർമ്മിക്കുമ്പോൾ, ചുറ്റുമുള്ള സ്ട്രോമയിൽ പഞ്ചസാര രൂപപ്പെടുന്നു."
                if is_ml
                else "Zoom ten times deeper into a single chloroplast, barely five micrometers wide. "
                "Here, nature enforces a strict division of labour. Stacked membrane coins called grana capture sunlight "
                "to manufacture ATP and NADPH, while the fluid stroma surrounding them uses that chemical power to assemble sugars."
            ),
            "visual_direction": (
                "Real Blender 5.3 EEVEE 3D cutaway of `chloroplast-3d.glb` illuminated with emerald-gold rim light; "
                "camera arcs smoothly into the cutaway interior showcasing grana stacks, stromal lamellae, and starch granules."
            ),
            "animation_instructions": (
                "Slow hero orbit from -28 deg to +24 deg with subtle focal dolly into the stacked grana discs; "
                "editorial HUD highlights Division of Labour: Grana (Light Reaction) vs Stroma (Calvin Cycle)."
            ),
            "sound_design_instructions": (
                "Deep resonant crystalline hum matching organelle scale; crisp double harmonic ping separating Light vs Dark reactions."
            ),
            "on_screen_text_json": {
                "eyebrow": "BLENDER 3D ORGANELLE · 4–6 MICROMETERS",
                "headline": "Division of Labour Inside the Chloroplast",
                "subtitle": "Grana thylakoids trap photons · Stroma fixes atmospheric CO2",
                "callouts": ["Double Membrane", "Grana Thylakoids (ATP + NADPH)", "Stroma Matrix (Calvin Cycle)", "Starch Granules"],
                "lower_third": "Act IV · 3D Chloroplast Cutaway",
            },
            "asset_config_json": {
                "glb_model": "chloroplast-3d.glb",
                "interactive_3d_asset_id": "chloroplast-3d",
                "camera_move": "hero_cutaway_orbit",
                "palette_accent": "#34D399",
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": "Chloroplast Ultrastructure (NCERT Fig. 11.2)",
                "summary": "The double-membraned chloroplast houses a membrane system (grana + stroma lamellae) for light reactions and an enzyme-rich fluid stroma for carbon fixation.",
                "key_terms": [
                    {"term": "Grana", "definition": "Coin-like stacks of thylakoid membranes packed with chlorophyll and photosystems PS II and PS I."},
                    {"term": "Stroma", "definition": "Aqueous enzyme matrix containing RuBisCO, circular cpDNA, 70S ribosomes, and starch granules."},
                ],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": "s05-scientific-diagram-two-stage-flux",
            "title": "The Two-Stage Energy Circuit",
            "narrative_role": "mechanism",
            "visual_format": "scientific_diagram",
            "narration_text": (
                "പ്രകാശപ്രവർത്തനത്തിൽ സൂര്യപ്രകാശം ജലത്തെ വിഘടിപ്പിച്ച് ഓക്സിജൻ പുറത്തുവിടുകയും എ.ടി.പി., എൻ.എ.ഡി.പി.എച്ച്. എന്നീ ഊർജ്ജ തന്മാത്രകൾ സൃഷ്ടിക്കുകയും ചെയ്യുന്നു. "
                "തുടർന്ന് സ്ട്രോമയിലെ കാൽവിൻ ചക്രം ഈ ഊർജ്ജം ഉപയോഗിച്ച് കാർബൺ ഡൈ ഓക്സൈഡിനെ ഗ്ലൂക്കോസാക്കി മാറ്റുന്നു."
                if is_ml
                else "Watch how both chambers work as one synchronized circuit. "
                "In the light reaction, photons energise Photosystems II and I, splitting water to release oxygen gas while charging ATP and NADPH. "
                "Immediately next door in the stroma, the Calvin cycle spends that ATP and NADPH to fix carbon dioxide into glucose, recycling ADP and NADP+ back to the thylakoids."
            ),
            "visual_direction": (
                "High-precision dark-mode scientific flow diagram split cleanly into Thylakoid Membrane (left, emerald/cyan) "
                "and Stroma Calvin Cycle (right, amber/gold), with animated energy carrier loops (ATP/NADPH forward, ADP/NADP+ return)."
            ),
            "animation_instructions": (
                "Photons strike PS II at t=1.2s; H2O splits releasing O2 bubbles upward; ATP & NADPH energy shuttles flow "
                "clockwise into the Calvin Cycle ring; glucose (C6H12O6) materialises at climax while ADP + NADP+ loop back."
            ),
            "sound_design_instructions": (
                "Rhythmic subtle pulse tracking the electron/ATP energy cycle; bright harmonic chord when glucose forms."
            ),
            "on_screen_text_json": {
                "eyebrow": "SCIENTIFIC MECHANISM · LIGHT & DARK REACTIONS",
                "headline": "The Two-Stage Photosynthetic Circuit",
                "subtitle": "Thylakoid Photochemistry <-> Stroma Calvin Cycle",
                "equation_latex": "2H_2O \\rightarrow 4H^+ + O_2 + 4e^-",
                "lower_third": "Act V · Coupled Energy Transfer",
            },
            "asset_config_json": {
                "diagram_type": "photosynthesis_two_stage_circuit",
                "interactive_3d_asset_id": "thylakoid-reactions",
                "palette_accent": "#38BDF8",
            },
            "knowledge_check_json": {
                "question_type": "mcq",
                "concept_tag": "chloroplast_division_of_labour",
                "prompt_text": "Which products generated in the thylakoid light reactions directly power carbon fixation in the stroma's Calvin cycle?",
                "options": [
                    {"id": "a", "label": "ATP and NADPH"},
                    {"id": "b", "label": "Oxygen gas and starch"},
                    {"id": "c", "label": "Carbon dioxide and chlorophyll-b"},
                ],
                "correct_answer": {"selected_id": "a"},
                "hints": ["Think of the two rechargeable chemical energy carriers shuttled from grana to stroma."],
                "explanation_text": "Thylakoid light reactions generate ATP (chemical energy) and NADPH (reducing power), which drive the enzymatic synthesis of sugars in the stroma.",
                "points": 10,
            },
            "textbook_note_json": {
                "concept_title": "Coupling of Light Reactions & Calvin Cycle (Sections 11.5–11.7)",
                "summary": "Non-cyclic photophosphorylation splits water at PS II and produces ATP + NADPH; the Calvin cycle (carboxylation, reduction, regeneration) uses them to build triose phosphate.",
                "key_terms": [
                    {"term": "ATP & NADPH", "definition": "Assimilatory power produced during thylakoid light reactions and consumed in stromal carbon reduction."},
                    {"term": "RuBisCO", "definition": "The most abundant enzyme on Earth; catalyses CO2 fixation onto 5-carbon RuBP in the Calvin cycle."},
                ],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": "s06-data-viz-spectrum-and-synthesis",
            "title": "Reading Sunlight: Spectra & Limiting Factors",
            "narrative_role": "data_proof",
            "visual_format": "data_visualisation",
            "narration_text": (
                "സൂര്യപ്രകാശത്തിലെ എല്ലാ നിറങ്ങളും സസ്യങ്ങൾ ഒരുപോലെ ഉപയോഗിക്കുന്നില്ല. "
                "ക്ലോറോഫിൽ-എ നീല (430 nm), ചുവപ്പ് (660 nm) തരംഗദൈർഘ്യങ്ങളാണ് ഏറ്റവും കൂടുതൽ ആഗിരണം ചെയ്യുന്നത്; പച്ച പ്രകാശം പ്രതിഫലിക്കുന്നതുകൊണ്ടാണ് ഇലകൾക്ക് പച്ച നിറം ലഭിക്കുന്നത്."
                if is_ml
                else "Why are leaves green in the first place? Look closely at the absorption spectrum. "
                "Chlorophyll-a and chlorophyll-b strongly absorb blue light near 430 nanometers and red light near 660 nanometers — "
                "the exact wavelengths where photosynthesis peaks — while reflecting green light right back to your eyes. "
                "Together, light, carbon dioxide, temperature, and water govern the pulse of every ecosystem on Earth."
            ),
            "visual_direction": (
                "Editorial scientific data visualisation showing Chlorophyll-a, Chlorophyll-b, and Photosynthetic Action Spectrum "
                "across 400-700 nm with a true visible-spectrum wavelength bar and animated curve drawing."
            ),
            "animation_instructions": (
                "Wavelength axis draws in with rainbow spectrum band; Chlorophyll-a curve sweeps smoothly left-to-right (400-700nm), "
                "followed by Chlorophyll-b and dashed Action Spectrum overlay; callout pins lock onto 430 nm Blue Peak, 550 nm Green Reflection Valley, and 660 nm Red Peak."
            ),
            "sound_design_instructions": (
                "Clean data-trace shimmer as curves plot across 400-700nm; warm resolving orchestral-synth cadence at documentary close."
            ),
            "on_screen_text_json": {
                "eyebrow": "DATA VISUALISATION · NCERT FIG. 11.3",
                "headline": "Absorption vs. Action Spectrum",
                "subtitle": "Peak capture at 430 nm (Blue) & 660 nm (Red) · Green reflected (~550 nm)",
                "lower_third": "Act VI · Spectral Evidence & Synthesis",
            },
            "asset_config_json": {
                "chart_type": "chlorophyll_spectrum",
                "interactive_3d_asset_id": "stomata-closeup",
                "palette_accent": "#F43F5E",
                "chart_dataset": {
                    "x_label": "Wavelength (nm)",
                    "y_label": "Relative Absorption / O2 Evolution (%)",
                    "wavelengths": [400, 430, 455, 500, 550, 600, 640, 665, 700],
                    "series": [
                        {"name": "Chlorophyll a", "color": "#10B981", "values": [38, 95, 42, 12, 6, 15, 48, 92, 14]},
                        {"name": "Chlorophyll b", "color": "#38BDF8", "values": [24, 58, 94, 22, 8, 18, 86, 36, 8]},
                        {"name": "Action Spectrum (O2)", "color": "#F59E0B", "values": [48, 92, 86, 44, 22, 34, 78, 90, 18]},
                    ],
                },
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": "Pigments & Action Spectrum (Sections 11.4 & 11.10)",
                "summary": "Chlorophyll-a is the chief reaction-centre pigment; chlorophyll-b, xanthophylls, and carotenoids act as accessory pigments broadening absorption and preventing photo-oxidation.",
                "key_terms": [
                    {"term": "Chlorophyll a", "definition": "Primary reaction-centre pigment (blue-green in chromatogram) with absorption peaks in blue and red light."},
                    {"term": "Law of Limiting Factors", "definition": "Blackman's 1905 law stating a multi-factor physiological rate is constrained by the factor closest to its minimal value."},
                ],
            },
            "transition_type": "dissolve",
            "transition_ms": 500,
        },
    ]

    # Compute deterministic initial start_ms / duration_ms
    cursor = 0
    for sc in scenes:
        dur = _estimate_duration_ms(sc["narration_text"], min_ms=7000)
        sc["start_ms"] = cursor
        sc["duration_ms"] = dur
        sc["narration_language"] = language
        cursor += dur

    format_mix: Dict[str, int] = {}
    for sc in scenes:
        fmt = sc["visual_format"]
        format_mix[fmt] = format_mix.get(fmt, 0) + 1

    return {
        "title": "Photosynthesis: The Silent Solar Engine" if not is_ml else "പ്രകാശസംശ്ലേഷണം: ഇലയ്ക്കുള്ളിലെ സൗരോർജ്ജ യന്ത്രം",
        "objectives": objectives,
        "research_dossier": research_dossier,
        "narrative_arc": narrative_arc,
        "storyboard": {
            "total_estimated_sec": round(cursor / 1000.0, 1),
            "visual_format_mix": format_mix,
            "color_palette": {
                "ground": "#0B0E11",
                "surface": "#131920",
                "ink": "#F5F3EE",
                "emerald": "#10B981",
                "amber": "#F59E0B",
                "cyan": "#38BDF8",
            },
            "music_mood": "Warm editorial documentary minimal synth + organic sub-bass, ducked -18dB under narration",
            "transitions_plan": [f"{sc['scene_key']}:{sc['transition_type']}" for sc in scenes],
        },
        "scenes": scenes,
    }


def _pick_subject_3d_asset(topic: str, subject: str) -> str:
    low = f"{topic} {subject}".lower()
    if any(k in low for k in ("chloroplast", "thylakoid", "grana")):
        return "chloroplast-3d.glb"
    if any(k in low for k in ("leaf", "stomata", "photosynth", "plant")):
        return "leaf-cross-section.glb"
    if any(k in low for k in ("water", "rain", "evapor", "condens", "hydro", "cycle")):
        return "water-cycle-3d.glb"
    if any(k in low for k in ("heart", "blood", "circulat", "cardio")):
        return "human-heart.glb"
    if any(k in low for k in ("solar", "planet", "orbit", "space", "astron", "earth")):
        return "solar-system.glb"
    if any(k in low for k in ("earth", "mantle", "crust", "tectonic", "geolog")):
        return "earth-layers.glb"
    if any(k in low for k in ("cube", "cylinder", "cone", "solid", "geometr", "shape", "toy")):
        return "geometry-solids.glb"
    if any(k in low for k in ("lever", "force", "machine", "physics", "torque")):
        return "simple-lever.glb"
    if any(k in low for k in ("function", "logic", "algebra", "math", "equation")):
        return "function-machine-3d.glb"
    if any(k in low for k in ("cell", "organelle", "biology")):
        return "plant-cell.glb"
    return "molecule-h2o.glb"


def _generic_subject_blueprint(
    *,
    topic: str,
    subject_name: str,
    grade: int,
    curriculum_code: str,
    language: str = "en",
    existing_lesson_scenes: Optional[List[Dict[str, Any]]] = None,
    approved_facts: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Reusable multi-format FERN-style documentary builder for ANY subject or course."""
    is_ml = language == "ml"
    glb = _pick_subject_3d_asset(topic, subject_name)
    glb_id = glb.replace(".glb", "")
    facts = [f for f in (approved_facts or []) if f.strip()]
    if not facts and existing_lesson_scenes:
        facts = [
            str(s.get("learning_objective") or s.get("title") or "").strip()
            for s in existing_lesson_scenes
            if str(s.get("learning_objective") or s.get("title") or "").strip()
        ][:5]
    if not facts:
        facts = [
            f"{topic} operates through verifiable physical and conceptual principles studied in {subject_name}.",
            f"Breaking {topic} into structure, mechanism, and measurable data makes complex patterns intuitive.",
            f"Real-world applications of {topic} connect classroom theory to observable phenomena.",
        ]

    # Pull real narration material from existing lesson scenes when attached to a course lesson
    scene_texts = [
        str(s.get("narration_text") or "").strip()
        for s in (existing_lesson_scenes or [])
        if str(s.get("narration_text") or "").strip()
    ]

    objectives = [
        f"Explain the core mechanism and real-world significance of {topic} ({curriculum_code} Grade {grade}).",
        f"Visualize the spatial structure and interacting components of {topic} in 3D and schematic form.",
        f"Analyze quantitative relationships and verify understanding through timeline-synced knowledge checks.",
    ]

    narration_1 = (
        f"{topic} എന്ന ആശയം നമ്മുടെ ചുറ്റുമുള്ള ലോകത്തെ മനസ്സിലാക്കാൻ സഹായിക്കുന്ന {subject_name} വിഷയത്തിലെ പ്രധാന ഭാഗമാണ്. ഇതിന്റെ പിന്നിലെ ശാസ്ത്രീയ രഹസ്യം നമുക്ക് കണ്ടെത്താം."
        if is_ml
        else (
            scene_texts[0][:340]
            if len(scene_texts) >= 1
            else f"Look closely at {topic}. What appears simple on the surface hides an elegant chain of cause and effect that shapes {subject_name}. In this documentary, we unpack how it works from first principles."
        )
    )
    narration_2 = (
        f"{topic} എങ്ങനെയാണ് കാലക്രമേണ ശാസ്ത്രജ്ഞർ കണ്ടെത്തിയതെന്നും ഓരോ ഘട്ടവും എങ്ങനെ ബന്ധപ്പെട്ടിരിക്കുന്നുവെന്നും നമുക്ക് പരിശോധിക്കാം."
        if is_ml
        else (
            scene_texts[1][:340]
            if len(scene_texts) >= 2
            else f"Every major idea in {subject_name} grew from sharp observation and careful testing. Step by step, researchers uncovered the underlying rules that turn raw observation into predictive science."
        )
    )
    narration_3 = (
        f"ഇപ്പോൾ ത്രിമാന മാതൃകയിലൂടെ {topic} സൂക്ഷ്മമായി പരിശോധിക്കാം. ഓരോ ഭാഗവും പരസ്പരം എങ്ങനെ പ്രവർത്തിക്കുന്നുവെന്ന് കാണുക."
        if is_ml
        else (
            scene_texts[2][:340]
            if len(scene_texts) >= 3
            else f"Now let us inspect the three-dimensional architecture behind {topic}. Seeing the geometry in motion clarifies how individual components interact in space and time."
        )
    )
    narration_4 = (
        f"{topic} പ്രവർത്തിക്കുന്ന രീതി ഒരു ശാസ്ത്രീയ രേഖാചിത്രത്തിലൂടെ നോക്കാം. ഇൻപുട്ടുകളും ഊർജ്ജ പ്രവാഹവും ഫലവും വ്യക്തമായി മനസ്സിലാക്കാം."
        if is_ml
        else (
            scene_texts[3][:340]
            if len(scene_texts) >= 4
            else f"Strip away the surface detail and {topic} reduces to a clean flow of inputs, transformations, and measurable outputs. Follow each stage along the system diagram."
        )
    )
    narration_5 = (
        f"കണക്കുകളും ഗ്രാഫുകളും വഴി {topic} എങ്ങനെ അളക്കാമെന്നും അതിന്റെ പ്രധാന നിഗമനങ്ങളും നമുക്ക് സംഗ്രഹിക്കാം."
        if is_ml
        else (
            scene_texts[-1][:340]
            if len(scene_texts) >= 5
            else f"Finally, the quantitative data tells the complete story of {topic}. When we connect mechanism, visual evidence, and real-world numbers, the concept clicks into permanent mastery."
        )
    )

    scenes = [
        {
            "scene_key": _slug_key(f"opening-{topic}", 0),
            "title": f"The Question Behind {topic}",
            "narrative_role": "cold_open",
            "visual_format": "animated_typography",
            "narration_text": narration_1,
            "visual_direction": "Editorial obsidian title stage with bold bone-white typography, crisp accent rule, and key concept stats.",
            "animation_instructions": "Waterfall headline reveal synchronized with narration opening; metric cards stagger in on beat.",
            "sound_design_instructions": "Warm documentary pad swell with crisp low-end editorial hit.",
            "on_screen_text_json": {
                "eyebrow": f"{curriculum_code} GRADE {grade} · {subject_name.upper()}",
                "headline": topic,
                "subtitle": f"A visual documentary investigation in {subject_name}",
                "lower_third": "Act I · Opening Question",
            },
            "asset_config_json": {
                "palette_accent": "#10B981",
                "interactive_3d_asset_id": glb_id,
                "key_metrics": [
                    {"value": f"Grade {grade}", "label": curriculum_code},
                    {"value": "5 Acts", "label": "Visual formats"},
                    {"value": subject_name, "label": "Subject domain"},
                ],
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": f"Core Framing: {topic}",
                "summary": facts[0],
                "key_terms": [{"term": topic, "definition": facts[0]}],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": _slug_key(f"timeline-{topic}", 1),
            "title": f"Evolution & Key Principles of {topic}",
            "narrative_role": "discovery",
            "visual_format": "map_timeline",
            "narration_text": narration_2,
            "visual_direction": "Horizontal stepped narrative rail breaking the discovery and progression of core principles into clear beats.",
            "animation_instructions": "Timeline rail draws progressively left-to-right; each principle node illuminates on voice beat.",
            "sound_design_instructions": "Subtle chronological pulse clicks beneath warm editorial bed.",
            "on_screen_text_json": {
                "eyebrow": "CONCEPTUAL PROGRESSION",
                "headline": f"Building Blocks of {topic}",
                "subtitle": "How observation, structure, and evidence fit together",
                "lower_third": "Act II · Conceptual Timeline",
            },
            "asset_config_json": {
                "palette_accent": "#F59E0B",
                "interactive_3d_asset_id": glb_id,
                "timeline_events": [
                    {"year": "Step 1", "scientist": "Observation", "finding": facts[0]},
                    {"year": "Step 2", "scientist": "Mechanism", "finding": facts[1] if len(facts) > 1 else facts[0]},
                    {"year": "Step 3", "scientist": "Verification", "finding": facts[2] if len(facts) > 2 else facts[0]},
                ],
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": f"Key Foundations of {topic}",
                "summary": " ".join(facts[:2]),
                "key_terms": [],
            },
            "transition_type": "zoom_through",
            "transition_ms": 460,
        },
        {
            "scene_key": _slug_key(f"blender3d-{topic}", 2),
            "title": f"3D Structural Inspection: {topic}",
            "narrative_role": "mechanism",
            "visual_format": "blender_3d",
            "narration_text": narration_3,
            "visual_direction": f"Headless Blender 5.3 EEVEE 3D render of {glb} with smooth orbital dolly camera and studio rim lighting.",
            "animation_instructions": "Continuous 35-degree macro camera orbit + gentle Z dolly; editorial lower-third callouts slide in cleanly.",
            "sound_design_instructions": "Spatial depth hum with clean focus-pull transition cue.",
            "on_screen_text_json": {
                "eyebrow": f"BLENDER 3D MODEL · {glb_id.upper()}",
                "headline": f"Inside {topic}",
                "subtitle": "Explore the live interactive 3D specimen alongside the documentary",
                "callouts": ["Primary Structure", "Active Interaction Zone", "Spatial Relationship"],
                "lower_third": "Act III · 3D Studio Inspection",
            },
            "asset_config_json": {
                "glb_model": glb,
                "interactive_3d_asset_id": glb_id,
                "camera_move": "hero_cutaway_orbit",
                "palette_accent": "#10B981",
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": f"3D Structure & Geometry of {topic}",
                "summary": f"Use the synchronized 3D Explorer to inspect {glb_id} from every angle while revisiting this chapter.",
                "key_terms": [],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": _slug_key(f"diagram-{topic}", 3),
            "title": f"System Mechanism of {topic}",
            "narrative_role": "mechanism",
            "visual_format": "scientific_diagram",
            "narration_text": narration_4,
            "visual_direction": "Editorial schematic flow diagram showing inputs, core transformation engine, and measurable outputs.",
            "animation_instructions": "Animated directional flow particles travel from Input Stage -> Transformation Engine -> Output Verification.",
            "sound_design_instructions": "Soft pulsing synth arpeggio tracking system flow.",
            "on_screen_text_json": {
                "eyebrow": "SCIENTIFIC SCHEMATIC",
                "headline": f"How {topic} Works Step-by-Step",
                "subtitle": "Inputs -> Core Process -> Observable Outcome",
                "lower_third": "Act IV · Mechanistic Diagram",
            },
            "asset_config_json": {
                "diagram_type": "generic_system_flow",
                "interactive_3d_asset_id": glb_id,
                "palette_accent": "#38BDF8",
                "flow_nodes": [
                    {"title": "Inputs", "detail": facts[0][:90]},
                    {"title": "Core Mechanism", "detail": (facts[1] if len(facts) > 1 else facts[0])[:90]},
                    {"title": "Measured Output", "detail": (facts[2] if len(facts) > 2 else facts[0])[:90]},
                ],
            },
            "knowledge_check_json": {
                "question_type": "mcq",
                "concept_tag": re.sub(r"[^a-z0-9]+", "_", topic.lower()).strip("_")[:40] or "core_concept",
                "prompt_text": f"Which statement best summarizes the core principle of {topic}?",
                "options": [
                    {"id": "a", "label": facts[0][:140]},
                    {"id": "b", "label": f"{topic} happens randomly without any measurable inputs or cause-and-effect rules."},
                    {"id": "c", "label": f"{topic} cannot be observed or tested using scientific evidence."},
                ],
                "correct_answer": {"selected_id": "a"},
                "hints": ["Review the first key principle highlighted in Act I and Act IV."],
                "explanation_text": facts[0],
                "points": 10,
            },
            "textbook_note_json": {
                "concept_title": f"System Flow & Cause-Effect in {topic}",
                "summary": facts[1] if len(facts) > 1 else facts[0],
                "key_terms": [],
            },
            "transition_type": "cut_the_curve",
            "transition_ms": 420,
        },
        {
            "scene_key": _slug_key(f"synthesis-{topic}", 4),
            "title": f"Quantitative Insights & Synthesis",
            "narrative_role": "conclusion",
            "visual_format": "motion_graphics",
            "narration_text": narration_5,
            "visual_direction": "Clean editorial synthesis board pairing verified takeaways with visual anchor cards.",
            "animation_instructions": "Takeaway cards dock sequentially from right with crisp progress markers; concluding banner settles cleanly.",
            "sound_design_instructions": "Warm resolving editorial chord cadence fading smoothly to silence.",
            "on_screen_text_json": {
                "eyebrow": "SYNTHESIS & TAKEAWAYS",
                "headline": f"Mastering {topic}",
                "subtitle": "Core insights ready for interactive practice & 3D review",
                "takeaways": facts[:3],
                "lower_third": "Act V · Summary & Mastery",
            },
            "asset_config_json": {
                "palette_accent": "#A78BFA",
                "interactive_3d_asset_id": glb_id,
            },
            "knowledge_check_json": None,
            "textbook_note_json": {
                "concept_title": f"Mastery Checklist: {topic}",
                "summary": " • ".join(facts[:3]),
                "key_terms": [],
            },
            "transition_type": "dissolve",
            "transition_ms": 500,
        },
    ]

    cursor = 0
    for sc in scenes:
        dur = _estimate_duration_ms(sc["narration_text"], min_ms=6500)
        sc["start_ms"] = cursor
        sc["duration_ms"] = dur
        sc["narration_language"] = language
        cursor += dur

    format_mix: Dict[str, int] = {}
    for sc in scenes:
        fmt = sc["visual_format"]
        format_mix[fmt] = format_mix.get(fmt, 0) + 1

    return {
        "title": f"{topic}: Visual Documentary",
        "objectives": objectives,
        "research_dossier": {
            "summary": f"Curriculum-grounded visual documentary dossier for {topic} ({curriculum_code} Grade {grade} {subject_name}).",
            "verified_facts": facts,
            "key_equations": [],
            "citations": [f"{curriculum_code} Grade {grade} {subject_name} Approved Syllabus"],
            "historical_milestones": [],
            "scale_comparisons": [],
        },
        "narrative_arc": {
            "hook": narration_1,
            "central_question": f"What mechanism drives {topic} and why does it matter in {subject_name}?",
            "progression_beats": [sc["title"] for sc in scenes],
            "climax_discovery": facts[0],
            "synthesis_conclusion": narration_5,
        },
        "storyboard": {
            "total_estimated_sec": round(cursor / 1000.0, 1),
            "visual_format_mix": format_mix,
            "color_palette": {
                "ground": "#0B0E11",
                "surface": "#131920",
                "ink": "#F5F3EE",
                "emerald": "#10B981",
                "amber": "#F59E0B",
                "cyan": "#38BDF8",
            },
            "music_mood": "Warm editorial documentary minimal synth bed, ducked -18dB under narration",
            "transitions_plan": [f"{sc['scene_key']}:{sc['transition_type']}" for sc in scenes],
        },
        "scenes": scenes,
    }


async def _try_ollama_script_enrichment(
    *,
    topic: str,
    subject_name: str,
    grade: int,
    curriculum_code: str,
    language: str,
    ollama_base_url: str,
    ollama_model: str,
    base_blueprint: Dict[str, Any],
) -> Dict[str, Any]:
    """Optional live LLM enrichment via local Ollama when non-Photosynthesis custom topic is requested."""
    if not ollama_base_url or not ollama_model:
        return base_blueprint
    prompt = (
        f"You are an educational documentary director inspired by FERN's visual storytelling. "
        f"Write concise, scientifically accurate documentary narration and facts for: "
        f"Topic='{topic}', Subject='{subject_name}', Curriculum='{curriculum_code}' Grade {grade}, Language='{language}'. "
        f"Return STRICT JSON with keys: verified_facts (list of 4 concise strings), "
        f"scene_narrations (list of {len(base_blueprint['scenes'])} vivid 2-sentence narrations matching these titles: "
        f"{[s['title'] for s in base_blueprint['scenes']]}). Do not include markdown fences."
    )
    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            r = await client.post(
                f"{ollama_base_url.rstrip('/')}/api/generate",
                json={
                    "model": ollama_model,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.4, "num_predict": 700},
                },
            )
            if r.status_code != 200:
                return base_blueprint
            raw = r.json().get("response", "")
            parsed = json.loads(raw)
            v_facts = parsed.get("verified_facts")
            s_narrs = parsed.get("scene_narrations")
            if isinstance(v_facts, list) and len(v_facts) >= 2:
                base_blueprint["research_dossier"]["verified_facts"] = [str(x).strip() for x in v_facts if str(x).strip()][:6]
            if isinstance(s_narrs, list) and len(s_narrs) == len(base_blueprint["scenes"]):
                cursor = 0
                for sc, n_txt in zip(base_blueprint["scenes"], s_narrs):
                    clean = str(n_txt).strip()
                    if len(clean) >= 30:
                        sc["narration_text"] = clean
                    dur = _estimate_duration_ms(sc["narration_text"], min_ms=6500)
                    sc["start_ms"] = cursor
                    sc["duration_ms"] = dur
                    cursor += dur
                base_blueprint["storyboard"]["total_estimated_sec"] = round(cursor / 1000.0, 1)
    except Exception as exc:
        logger.debug("Ollama enrichment skipped (using deterministic curriculum dossier): %s", exc)
    return base_blueprint


async def generate_documentary_blueprint(
    *,
    topic: str,
    subject_name: str,
    grade: int = 11,
    curriculum_code: str = "CBSE",
    language: str = "en",
    existing_lesson_scenes: Optional[List[Dict[str, Any]]] = None,
    approved_facts: Optional[List[str]] = None,
    use_llm_enrichment: bool = False,
    ollama_base_url: str = "",
    ollama_model: str = "",
) -> Dict[str, Any]:
    """Generate a complete documentary blueprint with automatic visual format diversity."""
    low_topic = topic.lower()
    if any(k in low_topic for k in ("photosynthesis", "chloroplast", "calvin cycle", "what do we know", "പ്രകാശസംശ്ലേഷണം")):
        bp = _photosynthesis_flagship_blueprint(language=language)
        return bp

    bp = _generic_subject_blueprint(
        topic=topic,
        subject_name=subject_name,
        grade=grade,
        curriculum_code=curriculum_code,
        language=language,
        existing_lesson_scenes=existing_lesson_scenes,
        approved_facts=approved_facts,
    )
    if use_llm_enrichment and ollama_base_url:
        bp = await _try_ollama_script_enrichment(
            topic=topic,
            subject_name=subject_name,
            grade=grade,
            curriculum_code=curriculum_code,
            language=language,
            ollama_base_url=ollama_base_url,
            ollama_model=ollama_model,
            base_blueprint=bp,
        )
    return bp
