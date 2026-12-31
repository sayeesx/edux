import {
  type Approved3DSceneId,
  type ApprovedDiagramId,
  type SafeVisualAction,
  SafeVisualActionSchema,
} from "@edux/schemas";

export interface DiagramNodeSpec {
  id: string;
  label: string;
  labelMl: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  description: string;
  shape: "rounded" | "ellipse" | "pill";
}

export interface DiagramEdgeSpec {
  from: string;
  to: string;
  label?: string;
}

export interface ApprovedDiagramDefinition {
  id: ApprovedDiagramId;
  titleEn: string;
  titleMl: string;
  nodes: DiagramNodeSpec[];
  edges: DiagramEdgeSpec[];
  adjustableParameter?: {
    key: string;
    label: string;
    min: number;
    max: number;
    defaultValue: number;
    unit: string;
  };
}

export interface Part3DSpec {
  id: string;
  labelEn: string;
  labelMl: string;
  geometry: "sphere" | "box" | "cylinder" | "torus" | "cone";
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  orbitRadius?: number;
  orbitSpeed?: number;
  detail: string;
}

export interface CameraPreset3D {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  focusPart?: string;
}

export interface SimulationControl3D {
  key: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  unit: string;
}

export interface Approved3DAssetDefinition {
  id: Approved3DSceneId;
  titleEn: string;
  titleMl: string;
  fallbackDiagramId: ApprovedDiagramId;
  glbUrl?: string;
  license: string;
  verifiedFileSizeBytes?: number;
  cameraPresets: CameraPreset3D[];
  simulationControl?: SimulationControl3D;
  parts: Part3DSpec[];
}

export const DIAGRAM_LIBRARY: Record<ApprovedDiagramId, ApprovedDiagramDefinition> = {
  "water-cycle": {
    id: "water-cycle",
    titleEn: "The Water Cycle",
    titleMl: "ജലചക്രം",
    adjustableParameter: {
      key: "temperature_c",
      label: "Solar Heating (°C)",
      min: 10,
      max: 45,
      defaultValue: 28,
      unit: "°C",
    },
    nodes: [
      { id: "sun", label: "Sun (Heat Source)", labelMl: "സൂര്യൻ", x: 90, y: 70, width: 150, height: 64, color: "#D97706", description: "Solar radiation provides energy to warm surface water.", shape: "ellipse" },
      { id: "ocean", label: "Ocean & Rivers", labelMl: "സമുദ്രവും നദികളും", x: 140, y: 360, width: 210, height: 70, color: "#0284C7", description: "Liquid surface water stored in oceans, lakes, and rivers.", shape: "rounded" },
      { id: "evaporation", label: "Evaporation ↑", labelMl: "ബാഷ്പീകരണം ↑", x: 200, y: 215, width: 175, height: 60, color: "#0F766E", description: "Liquid water absorbs heat and rises as invisible water vapour.", shape: "pill" },
      { id: "condensation", label: "Condensation (Clouds)", labelMl: "സാന്ദ്രീകരണം (മേഘങ്ങൾ)", x: 470, y: 85, width: 220, height: 68, color: "#475569", description: "Cool air high up turns vapour into tiny cloud droplets.", shape: "ellipse" },
      { id: "precipitation", label: "Precipitation (Rain) ↓", labelMl: "വർഷപാതം (മഴ) ↓", x: 560, y: 225, width: 200, height: 60, color: "#2563EB", description: "Heavy droplets fall back to Earth as rain, hail, or snow.", shape: "pill" },
      { id: "collection", label: "Collection & Runoff", labelMl: "ജലസംഭരണം", x: 510, y: 360, width: 210, height: 70, color: "#0D9488", description: "Streams and groundwater carry rainwater back to seas.", shape: "rounded" },
    ],
    edges: [
      { from: "sun", to: "ocean", label: "Heats" },
      { from: "ocean", to: "evaporation", label: "Vapour rises" },
      { from: "evaporation", to: "condensation", label: "Cools aloft" },
      { from: "condensation", to: "precipitation", label: "Drops grow" },
      { from: "precipitation", to: "collection", label: "Rainfall" },
      { from: "collection", to: "ocean", label: "Flows back" },
    ],
  },
  photosynthesis: {
    id: "photosynthesis",
    titleEn: "Photosynthesis in a Green Leaf",
    titleMl: "പ്രകാശസംശ്ലേഷണം",
    adjustableParameter: {
      key: "sunlight_pct",
      label: "Sunlight Intensity",
      min: 0,
      max: 100,
      defaultValue: 75,
      unit: "%",
    },
    nodes: [
      { id: "sunlight", label: "Sunlight Energy", labelMl: "സൂര്യപ്രകാശം", x: 80, y: 80, width: 170, height: 62, color: "#D97706", description: "Light energy captured by green chlorophyll.", shape: "ellipse" },
      { id: "co2", label: "Carbon Dioxide (CO₂)", labelMl: "കാർബൺ ഡൈ ഓക്സൈഡ്", x: 80, y: 230, width: 195, height: 60, color: "#64748B", description: "Enters through tiny stomata pores under the leaf.", shape: "pill" },
      { id: "water", label: "Water from Roots (H₂O)", labelMl: "വേരുകളിൽ നിന്നുള്ള ജലം", x: 80, y: 370, width: 205, height: 62, color: "#0284C7", description: "Absorbed from soil by roots and carried up xylem.", shape: "rounded" },
      { id: "leaf", label: "Chloroplast in Green Leaf", labelMl: "ഇലയിലെ ഹരിതകണം", x: 365, y: 220, width: 225, height: 86, color: "#15803D", description: "Chlorophyll converts CO₂ + H₂O + light into food.", shape: "rounded" },
      { id: "glucose", label: "Glucose (Plant Food)", labelMl: "ഗ്ലൂക്കോസ് (ആഹാരം)", x: 650, y: 150, width: 195, height: 64, color: "#B45309", description: "Stored as starch to nourish plant growth.", shape: "rounded" },
      { id: "oxygen", label: "Oxygen Released (O₂)", labelMl: "ഓക്സിജൻ പുറത്തുവിടുന്നു", x: 650, y: 300, width: 195, height: 64, color: "#0F766E", description: "Life-giving oxygen released into the air.", shape: "ellipse" },
    ],
    edges: [
      { from: "sunlight", to: "leaf" },
      { from: "co2", to: "leaf" },
      { from: "water", to: "leaf" },
      { from: "leaf", to: "glucose", label: "Produces" },
      { from: "leaf", to: "oxygen", label: "Releases" },
    ],
  },
  "fraction-bars": {
    id: "fraction-bars",
    titleEn: "Equivalent Fraction Bars",
    titleMl: "തുല്യ ഭിന്നസംഖ്യാ ബാർ",
    adjustableParameter: {
      key: "slices_multiplier",
      label: "Subdivision Factor",
      min: 1,
      max: 4,
      defaultValue: 2,
      unit: "x",
    },
    nodes: [
      { id: "whole", label: "1 Whole (1/1)", labelMl: "1 പൂർണ്ണം", x: 120, y: 70, width: 600, height: 58, color: "#334155", description: "One complete undivided unit.", shape: "rounded" },
      { id: "half", label: "1/2 (One Half)", labelMl: "1/2 (പകുതി)", x: 120, y: 165, width: 300, height: 58, color: "#0F766E", description: "1 out of 2 equal halves.", shape: "rounded" },
      { id: "quarters", label: "2/4 (Two Quarters)", labelMl: "2/4", x: 120, y: 260, width: 300, height: 58, color: "#0284C7", description: "2 out of 4 equal quarters — exact same width as 1/2!", shape: "rounded" },
      { id: "eighths", label: "4/8 (Four Eighths)", labelMl: "4/8", x: 120, y: 355, width: 300, height: 58, color: "#D97706", description: "4 out of 8 equal eighths — also equivalent to 1/2!", shape: "rounded" },
    ],
    edges: [],
  },
  "human-digestive-system": {
    id: "human-digestive-system",
    titleEn: "Human Digestive Pathway",
    titleMl: "മനുഷ്യ ദഹനവ്യവസ്ഥ",
    nodes: [
      { id: "mouth", label: "1. Mouth & Saliva", labelMl: "വായും ഉമിനീരും", x: 330, y: 50, width: 200, height: 56, color: "#0F766E", description: "Teeth chew food; saliva begins starch digestion.", shape: "pill" },
      { id: "esophagus", label: "2. Food Pipe", labelMl: "അന്നനാളം", x: 330, y: 135, width: 200, height: 56, color: "#0284C7", description: "Muscular wave pushes food gently to stomach.", shape: "rounded" },
      { id: "stomach", label: "3. Stomach", labelMl: "ആമാശയം", x: 330, y: 225, width: 200, height: 62, color: "#D97706", description: "Churns food with digestive juices and acid.", shape: "ellipse" },
      { id: "small_intestine", label: "4. Small Intestine", labelMl: "ചെറുകുടൽ", x: 315, y: 320, width: 230, height: 64, color: "#15803D", description: "Nutrients absorb into the bloodstream here.", shape: "rounded" },
    ],
    edges: [
      { from: "mouth", to: "esophagus" },
      { from: "esophagus", to: "stomach" },
      { from: "stomach", to: "small_intestine" },
    ],
  },
  "number-line": {
    id: "number-line",
    titleEn: "Interactive Number Line",
    titleMl: "സംഖ്യാരേഖ",
    nodes: [
      { id: "zero", label: "0", labelMl: "0", x: 100, y: 220, width: 90, height: 56, color: "#475569", description: "Origin point zero.", shape: "ellipse" },
      { id: "half_pt", label: "0.5 (1/2)", labelMl: "1/2", x: 380, y: 220, width: 120, height: 56, color: "#0F766E", description: "Midpoint between 0 and 1.", shape: "pill" },
      { id: "one", label: "1", labelMl: "1", x: 680, y: 220, width: 90, height: 56, color: "#0284C7", description: "One whole unit.", shape: "ellipse" },
    ],
    edges: [
      { from: "zero", to: "half_pt" },
      { from: "half_pt", to: "one" },
    ],
  },
  "kerala-rivers-map": {
    id: "kerala-rivers-map",
    titleEn: "Watersheds: Western Ghats to Arabian Sea",
    titleMl: "പശ്ചിമഘട്ടം മുതൽ അറബിക്കടൽ വരെ",
    nodes: [
      { id: "ghats", label: "Western Ghats (Highlands)", labelMl: "പശ്ചിമഘട്ടം", x: 600, y: 120, width: 220, height: 70, color: "#15803D", description: "Monsoon clouds condense over high mountain forests.", shape: "rounded" },
      { id: "midland", label: "Rivers (Periyar, Bharathapuzha)", labelMl: "നദികൾ (പെരിയാർ, ഭാരതപ്പുഴ)", x: 340, y: 230, width: 230, height: 70, color: "#0F766E", description: "41 west-flowing rivers nourish farms and towns.", shape: "pill" },
      { id: "sea", label: "Backwaters & Arabian Sea", labelMl: "കായലുകളും അറബിക്കടലും", x: 80, y: 340, width: 220, height: 70, color: "#0284C7", description: "Rivers meet coastal backwaters and the Arabian Sea.", shape: "rounded" },
    ],
    edges: [
      { from: "ghats", to: "midland", label: "Flows West" },
      { from: "midland", to: "sea", label: "Drains" },
    ],
  },
  "electric-circuit": {
    id: "electric-circuit",
    titleEn: "Simple Closed Electric Circuit",
    titleMl: "വൈദ്യുത സർക്യൂട്ട്",
    nodes: [
      { id: "cell", label: "Battery Cell (+ / -)", labelMl: "ബാറ്ററി സെൽ", x: 120, y: 220, width: 185, height: 68, color: "#0F766E", description: "Supplies electrical potential energy.", shape: "rounded" },
      { id: "switch", label: "Closed Switch", labelMl: "സ്വിച്ച്", x: 370, y: 90, width: 175, height: 60, color: "#475569", description: "Completes or breaks the conducting path.", shape: "pill" },
      { id: "bulb", label: "Glowing LED / Bulb", labelMl: "ബൾബ്", x: 610, y: 220, width: 185, height: 68, color: "#D97706", description: "Converts electrical energy into light.", shape: "ellipse" },
    ],
    edges: [
      { from: "cell", to: "switch", label: "Wire" },
      { from: "switch", to: "bulb", label: "Current" },
      { from: "bulb", to: "cell", label: "Return path" },
    ],
  },
  "plant-parts": {
    id: "plant-parts",
    titleEn: "Parts of a Flowering Plant",
    titleMl: "സസ്യഭാഗങ്ങൾ",
    nodes: [
      { id: "flower", label: "Flower & Seeds", labelMl: "പൂവും വിത്തും", x: 340, y: 65, width: 190, height: 58, color: "#D97706", description: "Helps reproduction and seed formation.", shape: "ellipse" },
      { id: "leaf_node", label: "Leaves", labelMl: "ഇലകൾ", x: 560, y: 180, width: 170, height: 58, color: "#15803D", description: "Prepare food through photosynthesis.", shape: "pill" },
      { id: "stem", label: "Stem", labelMl: "തണ്ട്", x: 340, y: 210, width: 180, height: 58, color: "#0F766E", description: "Transports water and food across the plant.", shape: "rounded" },
      { id: "roots", label: "Root System", labelMl: "വേരുകൾ", x: 340, y: 360, width: 190, height: 62, color: "#78350F", description: "Anchors plant and absorbs water & minerals.", shape: "rounded" },
    ],
    edges: [
      { from: "roots", to: "stem" },
      { from: "stem", to: "leaf_node" },
      { from: "stem", to: "flower" },
    ],
  },
  "food-chain": {
    id: "food-chain",
    titleEn: "Ecosystem Food Chain",
    titleMl: "ആഹാരശൃംഖല",
    nodes: [
      { id: "producer", label: "Green Grass (Producer)", labelMl: "സസ്യങ്ങൾ (ഉൽപ്പാദകർ)", x: 80, y: 220, width: 195, height: 66, color: "#15803D", description: "Makes food from sunlight.", shape: "rounded" },
      { id: "herbivore", label: "Grasshopper (Herbivore)", labelMl: "സസ്യഭുക്ക്", x: 350, y: 220, width: 205, height: 66, color: "#0F766E", description: "Primary consumer eating plants.", shape: "rounded" },
      { id: "carnivore", label: "Frog / Bird (Consumer)", labelMl: "മാംസഭുക്ക്", x: 630, y: 220, width: 195, height: 66, color: "#D97706", description: "Secondary consumer in the ecosystem.", shape: "rounded" },
    ],
    edges: [
      { from: "producer", to: "herbivore", label: "Energy →" },
      { from: "herbivore", to: "carnivore", label: "Energy →" },
    ],
  },
  "states-of-matter": {
    id: "states-of-matter",
    titleEn: "Solid, Liquid, and Gas Particle Arrangement",
    titleMl: "ദ്രവ്യത്തിന്റെ അവസ്ഥകൾ",
    nodes: [
      { id: "solid", label: "Solid (Fixed Lattice)", labelMl: "ഖരം", x: 90, y: 220, width: 190, height: 70, color: "#334155", description: "Particles packed tightly in fixed positions.", shape: "rounded" },
      { id: "liquid", label: "Liquid (Flows Freely)", labelMl: "ദ്രാവകം", x: 350, y: 220, width: 195, height: 70, color: "#0284C7", description: "Particles close together but slide past each other.", shape: "rounded" },
      { id: "gas", label: "Gas (Spreads Everywhere)", labelMl: "വാതകം", x: 620, y: 220, width: 205, height: 70, color: "#D97706", description: "Fast-moving particles far apart.", shape: "ellipse" },
    ],
    edges: [
      { from: "solid", to: "liquid", label: "+ Heat" },
      { from: "liquid", to: "gas", label: "+ Heat" },
    ],
  },
  "function-machine": {
    id: "function-machine",
    titleEn: "Function Machine: Input → Rule f(x) → Output",
    titleMl: "ഫംഗ്ഷൻ മെഷീൻ: ഇൻപുട്ട് → നിയമം f(x) → ഔട്ട്പുട്ട്",
    adjustableParameter: {
      key: "input_x",
      label: "Input Value (x)",
      min: 0,
      max: 12,
      defaultValue: 4,
      unit: "",
    },
    nodes: [
      { id: "input_x", label: "Input (Domain x)", labelMl: "ഇൻപുട്ട് (x)", x: 80, y: 215, width: 185, height: 68, color: "#0284C7", description: "Every valid input value x enters the function machine.", shape: "pill" },
      { id: "rule_fx", label: "Rule f(x) = 2x + 3", labelMl: "നിയമം f(x) = 2x + 3", x: 340, y: 205, width: 220, height: 86, color: "#0F766E", description: "A deterministic rule maps each input x to exactly ONE output.", shape: "rounded" },
      { id: "output_y", label: "Unique Output f(x)", labelMl: "ഔട്ട്പുട്ട് f(x)", x: 635, y: 215, width: 195, height: 68, color: "#D97706", description: "The output value produced in the range.", shape: "ellipse" },
    ],
    edges: [
      { from: "input_x", to: "rule_fx", label: "Feed x" },
      { from: "rule_fx", to: "output_y", label: "Produces 1 value" },
    ],
  },
  "logic-gates": {
    id: "logic-gates",
    titleEn: "Boolean Logic Gates (AND, OR, NOT)",
    titleMl: "ബൂളിയൻ ലോജിക് ഗേറ്റുകൾ (AND, OR, NOT)",
    nodes: [
      { id: "input_a", label: "Switch A (True / False)", labelMl: "സ്വിച്ച് A", x: 75, y: 120, width: 200, height: 62, color: "#0284C7", description: "First binary truth input (1 = True, 0 = False).", shape: "pill" },
      { id: "input_b", label: "Switch B (True / False)", labelMl: "സ്വിച്ച് B", x: 75, y: 295, width: 200, height: 62, color: "#0284C7", description: "Second binary truth input (1 = True, 0 = False).", shape: "pill" },
      { id: "logic_gate", label: "Logic Gate (AND / OR)", labelMl: "ലോജിക് ഗേറ്റ്", x: 355, y: 205, width: 210, height: 78, color: "#0F766E", description: "AND requires both inputs True; OR needs at least one True.", shape: "rounded" },
      { id: "lamp_out", label: "Truth Output (1 / 0)", labelMl: "ഔട്ട്പുട്ട് (ശരി / തെറ്റ്)", x: 640, y: 212, width: 195, height: 66, color: "#D97706", description: "Lights up when the Boolean condition evaluates to True.", shape: "ellipse" },
    ],
    edges: [
      { from: "input_a", to: "logic_gate", label: "Bit A" },
      { from: "input_b", to: "logic_gate", label: "Bit B" },
      { from: "logic_gate", to: "lamp_out", label: "Evaluates" },
    ],
  },
  "leaf-cross-section-lab": {
    id: "leaf-cross-section-lab",
    titleEn: "Histological Cross-Section of a Dicot Leaf",
    titleMl: "ഇലയുടെ ആന്തരിക ഘടന",
    nodes: [
      { id: "cuticle", label: "Waxy Cuticle", labelMl: "മെഴുകുപടലം", x: 90, y: 40, width: 170, height: 48, color: "#65A30D", description: "Waterproof lipid layer that minimizes uncontrolled evaporation from the leaf surface.", shape: "rounded" },
      { id: "upper_epidermis", label: "Upper Epidermis", labelMl: "മേൽപ്പുറ പാളി", x: 300, y: 40, width: 180, height: 48, color: "#16A34A", description: "Transparent protective cell layer that transmits sunlight directly into mesophyll tissues.", shape: "rounded" },
      { id: "palisade_mesophyll", label: "Palisade Mesophyll", labelMl: "പാലിസേഡ് മീസോഫിൽ", x: 90, y: 130, width: 210, height: 64, color: "#15803D", description: "Tightly packed columnar cells densely loaded with chloroplasts—primary site of light absorption.", shape: "rounded" },
      { id: "spongy_mesophyll", label: "Spongy Mesophyll", labelMl: "സ്പോഞ്ചി മീസോഫിൽ", x: 90, y: 245, width: 205, height: 60, color: "#22C55E", description: "Loosely arranged photosynthetic cells separated by interconnecting air spaces for CO₂ diffusion.", shape: "ellipse" },
      { id: "air_spaces", label: "Intercellular Air Spaces", labelMl: "വായു അറകൾ", x: 340, y: 250, width: 195, height: 56, color: "#0284C7", description: "Internal gas-diffusion channels allowing CO₂ to reach mesophyll cell surfaces rapidly.", shape: "pill" },
      { id: "vein", label: "Vascular Bundle (Vein)", labelMl: "സിരകൾ", x: 580, y: 120, width: 210, height: 56, color: "#0F766E", description: "Protective bundle sheath housing both water-carrying xylem and sugar-carrying phloem.", shape: "rounded" },
      { id: "xylem", label: "Xylem Vessels", labelMl: "സൈലം", x: 580, y: 205, width: 170, height: 52, color: "#0369A1", description: "Lignified dead hollow tubes delivering water and dissolved minerals upward from roots.", shape: "pill" },
      { id: "phloem", label: "Phloem Sieve Tubes", labelMl: "ഫ്ലോയം", x: 580, y: 280, width: 185, height: 52, color: "#D97706", description: "Living vascular conduits exporting sucrose synthesized from photosynthesis to growing tissues.", shape: "pill" },
      { id: "lower_epidermis", label: "Lower Epidermis", labelMl: "കീഴ്പ്പുറ പാളി", x: 90, y: 360, width: 185, height: 50, color: "#16A34A", description: "Protective underside skin studded with microscopic stomatal pores.", shape: "rounded" },
      { id: "guard_cells", label: "Guard Cells", labelMl: "കാവൽ കോശങ്ങൾ", x: 325, y: 360, width: 175, height: 50, color: "#059669", description: "Paired bean-shaped cells that swell or relax with water turgor to open and close stomata.", shape: "ellipse" },
      { id: "stomata", label: "Stomata (Pore)", labelMl: "ആസ്യരന്ധ്രം", x: 550, y: 360, width: 185, height: 50, color: "#0284C7", description: "Regulated microscopic pores admitting CO₂ while releasing O₂ and water vapour.", shape: "pill" },
    ],
    edges: [
      { from: "stomata", to: "air_spaces", label: "CO₂ enters" },
      { from: "air_spaces", to: "palisade_mesophyll", label: "Diffuses" },
      { from: "xylem", to: "palisade_mesophyll", label: "H₂O" },
      { from: "palisade_mesophyll", to: "phloem", label: "Sucrose" },
    ],
  },
  "water-transport-pathway": {
    id: "water-transport-pathway",
    titleEn: "Water Ascent: Soil to Leaf Transpiration",
    titleMl: "സസ്യങ്ങളിലെ ജലസഞ്ചാരം",
    adjustableParameter: {
      key: "water_stage",
      label: "Follow H₂O Molecule Stage",
      min: 1,
      max: 8,
      defaultValue: 1,
      unit: "/ 8",
    },
    nodes: [
      { id: "soil_water", label: "1. Soil Water Film", labelMl: "മണ്ണിലെ ജലം", x: 70, y: 370, width: 175, height: 54, color: "#0369A1", description: "Water coats soil particles with higher water potential than root cytoplasm.", shape: "rounded" },
      { id: "root_hairs", label: "2. Root Hairs (Osmosis)", labelMl: "വേരുരോമങ്ങൾ", x: 270, y: 370, width: 195, height: 54, color: "#0284C7", description: "Microscopic single-cell extensions maximize surface area for osmotic water absorption.", shape: "pill" },
      { id: "root_cortex", label: "3. Root Tissues", labelMl: "വേര് കലകൾ", x: 495, y: 370, width: 175, height: 54, color: "#0F766E", description: "Water moves across root cortex cells and endodermis into the central vascular stele.", shape: "rounded" },
      { id: "xylem", label: "4. Xylem Vessels", labelMl: "സൈലം കുഴലുകൾ", x: 495, y: 245, width: 180, height: 56, color: "#0EA5E9", description: "Continuous lignified hollow vessels pull water upward via cohesion-tension.", shape: "rounded" },
      { id: "leaf_veins", label: "5. Leaf Veins & Mesophyll", labelMl: "ഇല ഞരമ്പുകൾ", x: 260, y: 155, width: 205, height: 56, color: "#15803D", description: "Xylem branches through midrib and fine veins, bathing photosynthetic mesophyll cells.", shape: "rounded" },
      { id: "transpiration", label: "6. Transpiration Pull", labelMl: "സസ്യസ്വേദനം", x: 260, y: 50, width: 205, height: 54, color: "#38BDF8", description: "Evaporation of water vapour through stomata generates negative tension pulling the water column upward.", shape: "ellipse" },
    ],
    edges: [
      { from: "soil_water", to: "root_hairs", label: "Osmosis" },
      { from: "root_hairs", to: "root_cortex" },
      { from: "root_cortex", to: "xylem" },
      { from: "xylem", to: "leaf_veins", label: "Cohesion-Tension" },
      { from: "leaf_veins", to: "transpiration", label: "Evaporates" },
    ],
  },
  "sunlight-absorption-spectrum": {
    id: "sunlight-absorption-spectrum",
    titleEn: "Photosynthetic Pigment Absorption Spectrum (400–700 nm)",
    titleMl: "സൂര്യപ്രകാശ ആഗിരണ സ്പെക്ട്രം",
    adjustableParameter: {
      key: "wavelength_nm",
      label: "Light Wavelength",
      min: 400,
      max: 700,
      defaultValue: 450,
      unit: "nm",
    },
    nodes: [
      { id: "blue_absorbed", label: "Blue Light (430–450 nm) Absorbed", labelMl: "നീല പ്രകാശം ആഗിരണം", x: 80, y: 90, width: 230, height: 60, color: "#2563EB", description: "Chlorophyll a, chlorophyll b, and carotenoids strongly absorb high-energy blue-violet wavelengths.", shape: "rounded" },
      { id: "green_reflected", label: "Green Light (500–570 nm) Reflected", labelMl: "പച്ച പ്രകാശം പ്രതിഫലനം", x: 335, y: 90, width: 235, height: 60, color: "#16A34A", description: "Chlorophyll absorbs green light poorly—so green wavelengths reflect and transmit, making leaves look green.", shape: "ellipse" },
      { id: "red_absorbed", label: "Red Light (640–680 nm) Absorbed", labelMl: "ചുവപ്പ് പ്രകാശം ആഗിരണം", x: 595, y: 90, width: 225, height: 60, color: "#DC2626", description: "Chlorophyll a and b peak strongly in red wavelengths, driving electron excitation in PSII and PSI.", shape: "rounded" },
    ],
    edges: [],
  },
  "stomata-gas-exchange": {
    id: "stomata-gas-exchange",
    titleEn: "Stomatal Aperture, Gas Exchange & Transpiration Trade-Off",
    titleMl: "ആസ്യരന്ധ്രവും വാതക വിനിമയവും",
    adjustableParameter: {
      key: "turgor_pct",
      label: "Guard Cell Water Turgor",
      min: 0,
      max: 100,
      defaultValue: 82,
      unit: "%",
    },
    nodes: [
      { id: "guard_cells", label: "Guard Cells (Turgor)", labelMl: "കാവൽ കോശങ്ങൾ", x: 330, y: 205, width: 210, height: 66, color: "#15803D", description: "Potassium ion uptake draws water in by osmosis, making guard cells bow outward to open the pore.", shape: "ellipse" },
      { id: "co2_in", label: "CO₂ Diffuses In", labelMl: "CO₂ അകത്തേക്ക്", x: 90, y: 120, width: 185, height: 56, color: "#475569", description: "Enters down its concentration gradient as mesophyll cells fix carbon in the Calvin cycle.", shape: "pill" },
      { id: "o2_out", label: "O₂ Diffuses Out", labelMl: "O₂ പുറത്തേക്ക്", x: 600, y: 120, width: 185, height: 56, color: "#059669", description: "Byproduct of water-splitting in Photosystem II exits into the atmosphere.", shape: "pill" },
      { id: "water_vapour", label: "H₂O Vapour Escapes Faster", labelMl: "ജലബാഷ്പം പുറത്തേക്ക്", x: 600, y: 295, width: 215, height: 58, color: "#0284C7", description: "Because inside leaf air spaces are ~100% humid, hundreds of water molecules escape per CO₂ gained.", shape: "rounded" },
    ],
    edges: [
      { from: "co2_in", to: "guard_cells", label: "Inward" },
      { from: "guard_cells", to: "o2_out", label: "Outward" },
      { from: "guard_cells", to: "water_vapour", label: "Transpiration" },
    ],
  },
  "light-dependent-reactions": {
    id: "light-dependent-reactions",
    titleEn: "Stage 1: Light-Dependent Reactions in the Thylakoid Membrane",
    titleMl: "പ്രകാശ പ്രതിപ്രവർത്തനങ്ങൾ (തൈലക്കോയിഡ്)",
    nodes: [
      { id: "psii", label: "Photosystem II (P680)", labelMl: "ഫോട്ടോസിസ്റ്റം II", x: 75, y: 180, width: 180, height: 64, color: "#15803D", description: "Absorbs photons to energize electrons and splits 2 H₂O into 4 H⁺ + 4 e⁻ + O₂.", shape: "rounded" },
      { id: "etc", label: "Electron Transport & Cyt b₆f", labelMl: "ഇലക്ട്രോൺ ശൃംഖല", x: 280, y: 180, width: 195, height: 64, color: "#7C3AED", description: "Transfers high-energy electrons while pumping H⁺ protons from stroma into the thylakoid lumen.", shape: "rounded" },
      { id: "psi", label: "Photosystem I (P700) → NADPH", labelMl: "ഫോട്ടോസിസ്റ്റം I → NADPH", x: 500, y: 180, width: 195, height: 64, color: "#0D9488", description: "Re-energizes electrons with a second photon to reduce NADP⁺ + H⁺ into NADPH.", shape: "rounded" },
      { id: "atp_synthase", label: "ATP Synthase (H⁺ Gradient → ATP)", labelMl: "ATP സിന്തേസ്", x: 715, y: 180, width: 150, height: 64, color: "#EA580C", description: "Protons flow down their electrochemical gradient through ATP synthase, phosphorylating ADP into ATP.", shape: "ellipse" },
    ],
    edges: [
      { from: "psii", to: "etc", label: "e⁻" },
      { from: "etc", to: "psi", label: "e⁻" },
      { from: "etc", to: "atp_synthase", label: "H⁺ gradient" },
    ],
  },
  "calvin-cycle-stroma": {
    id: "calvin-cycle-stroma",
    titleEn: "Stage 2: The Calvin Cycle in the Chloroplast Stroma",
    titleMl: "കാൽവിൻ ചക്രം (സ്ട്രോമ)",
    nodes: [
      { id: "fixation", label: "1. Carbon Fixation (RuBisCO)", labelMl: "കാർബൺ സ്ഥിരീകരണം", x: 325, y: 55, width: 230, height: 64, color: "#0F766E", description: "RuBisCO attaches 3 CO₂ to 3 five-carbon RuBP molecules, yielding 6 three-carbon 3-PGA molecules.", shape: "rounded" },
      { id: "reduction", label: "2. Reduction (ATP + NADPH → G3P)", labelMl: "റിഡക്ഷൻ (G3P)", x: 560, y: 240, width: 245, height: 68, color: "#2563EB", description: "6 ATP and 6 NADPH reduce 6 3-PGA into 6 G3P; 1 net G3P exits to synthesize carbohydrates.", shape: "rounded" },
      { id: "regeneration", label: "3. Regeneration of RuBP (3 ATP)", labelMl: "RuBP പുനരുജ്ജീവനം", x: 80, y: 240, width: 240, height: 68, color: "#D97706", description: "5 G3P molecules are rearranged using 3 ATP to regenerate 3 RuBP so the cycle can continue.", shape: "rounded" },
    ],
    edges: [
      { from: "fixation", to: "reduction", label: "6 × 3-PGA" },
      { from: "reduction", to: "regeneration", label: "5 × G3P remain" },
      { from: "regeneration", to: "fixation", label: "3 × RuBP" },
    ],
  },
  "glucose-metabolic-fate": {
    id: "glucose-metabolic-fate",
    titleEn: "How Plants Use Carbohydrates Built from G3P & Glucose",
    titleMl: "ഗ്ലൂക്കോസിന്റെ ഉപയോഗങ്ങൾ",
    nodes: [
      { id: "respiration", label: "Cellular Respiration (ATP)", labelMl: "കോശശ്വസനം", x: 80, y: 80, width: 205, height: 58, color: "#EA580C", description: "Mitochondria oxidize glucose day and night to produce ATP for active transport and living processes.", shape: "rounded" },
      { id: "starch", label: "Storage as Starch", labelMl: "അന്നജമായി സംഭരണം", x: 340, y: 80, width: 195, height: 58, color: "#CA8A04", description: "Excess glucose polymerizes into insoluble starch grains in chloroplasts, roots, tubers, and seeds.", shape: "ellipse" },
      { id: "cellulose", label: "Cellulose Cell Walls", labelMl: "സെല്ലുലോസ്", x: 590, y: 80, width: 205, height: 58, color: "#15803D", description: "β-glucose chains form rigid cellulose microfibrils giving plant stems and leaves structural strength.", shape: "rounded" },
      { id: "growth", label: "Growth & New Tissues", labelMl: "വളർച്ച", x: 190, y: 270, width: 200, height: 58, color: "#0F766E", description: "Phloem exports sucrose to meristems to construct new roots, stems, leaves, and flowers.", shape: "pill" },
      { id: "organic_compounds", label: "Amino Acids & Lipids", labelMl: "പ്രോട്ടീനുകളും കൊഴുപ്പും", x: 470, y: 270, width: 225, height: 58, color: "#7C3AED", description: "Carbon skeletons combine with soil nitrates and minerals to make proteins, oils, chlorophyll, and DNA.", shape: "rounded" },
    ],
    edges: [],
  },
  "limiting-factors-sim": {
    id: "limiting-factors-sim",
    titleEn: "Environmental Limiting Factors Interactive Simulation",
    titleMl: "പ്രകാശസംശ്ലേഷണത്തെ സ്വാധീനിക്കുന്ന ഘടകങ്ങൾ",
    adjustableParameter: {
      key: "light_intensity",
      label: "Light Intensity",
      min: 0,
      max: 100,
      defaultValue: 70,
      unit: "%",
    },
    nodes: [
      { id: "light", label: "Light Intensity", labelMl: "പ്രകാശതീവ്രത", x: 80, y: 120, width: 170, height: 58, color: "#D97706", description: "Drives light-dependent ATP & NADPH supply until another factor becomes limiting.", shape: "ellipse" },
      { id: "co2", label: "CO₂ Concentration", labelMl: "CO₂ അളവ്", x: 280, y: 120, width: 180, height: 58, color: "#475569", description: "Substrate for RuBisCO in the Calvin cycle; low CO₂ caps carbon fixation rate.", shape: "pill" },
      { id: "water", label: "Water Availability", labelMl: "ജലലഭ്യത", x: 490, y: 120, width: 175, height: 58, color: "#0284C7", description: "Water deficit triggers stomatal closure, restricting CO₂ entry even in bright sun.", shape: "rounded" },
      { id: "temperature", label: "Temperature (°C)", labelMl: "താപനില", x: 690, y: 120, width: 165, height: 58, color: "#DC2626", description: "Governs Calvin cycle enzyme speed; excessive heat denatures enzymes and increases photorespiration.", shape: "rounded" },
    ],
    edges: [],
  },
  "complete-photosynthesis-journey": {
    id: "complete-photosynthesis-journey",
    titleEn: "Complete Photosynthesis System: Whole Plant to Molecule",
    titleMl: "പ്രകാശസംശ്ലേഷണത്തിന്റെ സമ്പൂർണ്ണ യാത്ര",
    nodes: [
      { id: "sunlight", label: "1. Sunlight Reaches Leaf", labelMl: "സൂര്യപ്രകാശം", x: 70, y: 70, width: 195, height: 54, color: "#D97706", description: "Photons enter transparent upper epidermis and excite chlorophyll pigments in palisade chloroplasts.", shape: "ellipse" },
      { id: "water_xylem", label: "2. Roots & Xylem Water", labelMl: "വേരുകളും സൈലവും", x: 70, y: 200, width: 195, height: 54, color: "#0284C7", description: "Root hairs absorb soil water by osmosis; cohesion-tension pulls it up xylem vessels into leaf veins.", shape: "rounded" },
      { id: "stomata_co2", label: "3. Stomata Admit CO₂", labelMl: "ആസ്യരന്ധ്രം CO₂", x: 70, y: 330, width: 195, height: 54, color: "#475569", description: "Open guard cells let atmospheric CO₂ diffuse through air spaces into mesophyll stroma.", shape: "pill" },
      { id: "light_rxn", label: "4. Light Reactions (Thylakoid)", labelMl: "പ്രകാശ ഘട്ടം", x: 345, y: 120, width: 225, height: 64, color: "#15803D", description: "Splits H₂O, releases O₂, and generates ATP & NADPH.", shape: "rounded" },
      { id: "calvin", label: "5. Calvin Cycle (Stroma)", labelMl: "കാൽവിൻ ചക്രം", x: 345, y: 270, width: 225, height: 64, color: "#0F766E", description: "Uses ATP & NADPH to fix CO₂ into G3P, which builds glucose and plant biomass.", shape: "rounded" },
      { id: "outputs", label: "6. Carbohydrates & O₂", labelMl: "ഗ്ലൂക്കോസും ഓക്സിജനും", x: 645, y: 195, width: 200, height: 68, color: "#059669", description: "Fuels plant growth, starch storage, cellulose walls, and replenishes atmospheric oxygen.", shape: "ellipse" },
    ],
    edges: [
      { from: "sunlight", to: "light_rxn" },
      { from: "water_xylem", to: "light_rxn" },
      { from: "light_rxn", to: "calvin", label: "ATP + NADPH" },
      { from: "stomata_co2", to: "calvin" },
      { from: "calvin", to: "outputs", label: "G3P → Sugars" },
      { from: "light_rxn", to: "outputs", label: "O₂" },
    ],
  },
  "ncert-starch-koh-lab": {
    id: "ncert-starch-koh-lab",
    titleEn: "Section 11.1 — Variegated Leaf & Half-Leaf KOH Starch Tests",
    titleMl: "Section 11.1 — Starch & KOH Experiments",
    nodes: [
      { id: "variegated_leaf", label: "Variegated Leaf", labelMl: "Variegated Leaf", x: 110, y: 180, width: 195, height: 60, color: "#15803D", description: "Only green chlorophyll-bearing patches test blue-black for starch after sunlight exposure.", shape: "rounded" },
      { id: "black_paper", label: "Black Paper Strip", labelMl: "Black Paper Strip", x: 365, y: 180, width: 195, height: 60, color: "#44403C", description: "Covered region receives no light and tests negative for starch.", shape: "rounded" },
      { id: "koh_tube", label: "Half-Leaf KOH Tube", labelMl: "Half-Leaf KOH Tube", x: 620, y: 180, width: 205, height: 60, color: "#0369A1", description: "KOH-soaked cotton absorbs CO₂ inside the bottle, proving CO₂ is required for starch synthesis.", shape: "rounded" },
    ],
    edges: [
      { from: "variegated_leaf", to: "black_paper" },
      { from: "black_paper", to: "koh_tube" },
    ],
  },
  "ncert-early-experiments-lab": {
    id: "ncert-early-experiments-lab",
    titleEn: "Section 11.2 — Early Experiments (Priestley, Ingenhousz, Engelmann, van Niel)",
    titleMl: "Section 11.2 — Early Experiments",
    nodes: [
      { id: "priestley", label: "Priestley (1770) Bell Jar", labelMl: "Priestley Bell Jar", x: 90, y: 140, width: 210, height: 60, color: "#B45309", description: "Mint plant restores air fouled by a burning candle or breathing mouse.", shape: "rounded" },
      { id: "ingenhousz", label: "Ingenhousz (1779) Bubbles", labelMl: "Ingenhousz", x: 360, y: 140, width: 210, height: 60, color: "#15803D", description: "Only green parts of aquatic plants release O₂ bubbles in bright sunlight.", shape: "rounded" },
      { id: "engelmann", label: "Engelmann Prism & Cladophora", labelMl: "Engelmann", x: 630, y: 140, width: 215, height: 60, color: "#0369A1", description: "Aerobic bacteria cluster in blue and red bands — the first action spectrum.", shape: "rounded" },
      { id: "vanniel", label: "van Niel (H₂O → O₂)", labelMl: "van Niel", x: 360, y: 280, width: 230, height: 60, color: "#035D44", description: "Proved O₂ released by green plants comes from water (H₂O), not CO₂.", shape: "pill" },
    ],
    edges: [
      { from: "priestley", to: "ingenhousz" },
      { from: "ingenhousz", to: "engelmann" },
      { from: "engelmann", to: "vanniel" },
    ],
  },
  "ncert-chloroplast-alignment-lab": {
    id: "ncert-chloroplast-alignment-lab",
    titleEn: "Section 11.3 — Chloroplast Ultrastructure (Fig. 11.2) & Light Alignment",
    titleMl: "Section 11.3 — Chloroplast Structure & Alignment",
    nodes: [
      { id: "grana", label: "Grana & Stromal Lamellae", labelMl: "Grana", x: 120, y: 160, width: 220, height: 62, color: "#15803D", description: "Membrane system trapping light energy and synthesising ATP and NADPH (Light reactions).", shape: "rounded" },
      { id: "stroma", label: "Stroma Matrix", labelMl: "Stroma", x: 430, y: 160, width: 210, height: 62, color: "#B45309", description: "Site of enzymatic carbon reactions synthesising sugar and starch.", shape: "rounded" },
      { id: "alignment", label: "Mesophyll Wall Alignment", labelMl: "Alignment", x: 685, y: 160, width: 205, height: 62, color: "#0369A1", description: "Parallel to cell walls in dim light; perpendicular in intense light to prevent photodamage.", shape: "pill" },
    ],
    edges: [
      { from: "grana", to: "stroma", label: "ATP + NADPH" },
      { from: "stroma", to: "alignment" },
    ],
  },
  "ncert-lhc-photosystems-lab": {
    id: "ncert-lhc-photosystems-lab",
    titleEn: "Section 11.5 — Light Harvesting Complex (Fig. 11.4) & PS II / PS I",
    titleMl: "Section 11.5 — Light Harvesting Complex",
    nodes: [
      { id: "antenna", label: "LHC Antenna Pigments", labelMl: "LHC Antenna", x: 100, y: 200, width: 210, height: 62, color: "#4D7C0F", description: "Hundreds of protein-bound chlorophyll b, xanthophylls, and carotenoids funnel energy inward.", shape: "rounded" },
      { id: "reaction_centre", label: "Reaction Centre (P680 / P700)", labelMl: "Reaction Centre", x: 380, y: 200, width: 230, height: 62, color: "#035D44", description: "Single chlorophyll a molecule: P680 in PS II, P700 in PS I.", shape: "ellipse" },
      { id: "primary_acceptor", label: "Primary Electron Acceptor", labelMl: "Primary Acceptor", x: 675, y: 200, width: 210, height: 62, color: "#B45309", description: "Captures the light-excited high-energy electron.", shape: "pill" },
    ],
    edges: [
      { from: "antenna", to: "reaction_centre", label: "Resonance" },
      { from: "reaction_centre", to: "primary_acceptor", label: "e⁻" },
    ],
  },
  "ncert-c4-kranz-lab": {
    id: "ncert-c4-kranz-lab",
    titleEn: "Section 11.8 — The C₄ Pathway (Hatch & Slack, Fig. 11.9) & Kranz Anatomy",
    titleMl: "Section 11.8 — C4 Hatch and Slack Pathway",
    nodes: [
      { id: "mesophyll", label: "Mesophyll Cell (PEPcase)", labelMl: "Mesophyll Cell", x: 110, y: 190, width: 220, height: 66, color: "#15803D", description: "PEP (3C) fixes HCO₃⁻ via PEPcase into OAA (4C); lacks RuBisCO.", shape: "rounded" },
      { id: "plasmodesmata", label: "Plasmodesmata Shuttle", labelMl: "Plasmodesmata", x: 390, y: 190, width: 200, height: 58, color: "#0369A1", description: "Transports C₄ malic/aspartic acid inward and C₃ pyruvate back outward.", shape: "pill" },
      { id: "bundle_sheath", label: "Bundle Sheath (RuBisCO)", labelMl: "Bundle Sheath", x: 645, y: 190, width: 225, height: 66, color: "#035D44", description: "Thick gas-tight Kranz cells decarboxylate C₄ acid to feed high CO₂ into the Calvin cycle.", shape: "rounded" },
    ],
    edges: [
      { from: "mesophyll", to: "plasmodesmata", label: "C₄ acid" },
      { from: "plasmodesmata", to: "bundle_sheath", label: "CO₂ → Calvin" },
    ],
  },
  "ncert-photorespiration-lab": {
    id: "ncert-photorespiration-lab",
    titleEn: "Section 11.9 — Photorespiration & C₃ vs C₄ Comparison (Table 11.1)",
    titleMl: "Section 11.9 — Photorespiration",
    nodes: [
      { id: "rubisco", label: "RuBisCO Active Site", labelMl: "RuBisCO", x: 100, y: 195, width: 205, height: 64, color: "#035D44", description: "Most abundant enzyme on Earth; binds competitively to both CO₂ and O₂.", shape: "ellipse" },
      { id: "carboxylation", label: "Carboxylation (CO₂)", labelMl: "Carboxylation", x: 385, y: 120, width: 230, height: 60, color: "#15803D", description: "RuBP + CO₂ → 2 × 3-PGA (Productive Calvin cycle).", shape: "rounded" },
      { id: "oxygenation", label: "Photorespiration (O₂)", labelMl: "Photorespiration", x: 385, y: 270, width: 230, height: 60, color: "#B45309", description: "RuBP + O₂ → 1 PGA + 1 Phosphoglycolate (2C); loses CO₂, consumes ATP, makes no sugar.", shape: "rounded" },
    ],
    edges: [
      { from: "rubisco", to: "carboxylation", label: "High CO₂" },
      { from: "rubisco", to: "oxygenation", label: "High O₂ (C₃)" },
    ],
  },
  "toy-joy-shapes-craft": {
    id: "toy-joy-shapes-craft",
    titleEn: "Toy Joy — Meet the 5 Solid Shapes & Craft Faces",
    titleMl: "ടോയ് ജോയ് — 3D രൂപങ്ങളും മുഖങ്ങളും",
    nodes: [
      { id: "cube", label: "Cube (Pig Box)", labelMl: "സമചതുരക്കട്ട", x: 70, y: 120, width: 160, height: 64, color: "#2563EB", description: "6 flat square faces, 12 straight edges, 8 corners. A cube is a special cuboid!", shape: "rounded" },
      { id: "cuboid", label: "Cuboid (Cat Box)", labelMl: "ചതുരക്കട്ട", x: 260, y: 120, width: 170, height: 64, color: "#F97316", description: "6 flat rectangular faces, 12 straight edges, 8 corners.", shape: "rounded" },
      { id: "cylinder", label: "Cylinder (Puppy Bottle)", labelMl: "വൃത്തസ്തംഭം", x: 460, y: 120, width: 185, height: 64, color: "#6D28D9", description: "2 flat circular faces + 1 curved face, 2 curved edges, 0 corners.", shape: "pill" },
      { id: "cone", label: "Cone (Bird Beak)", labelMl: "വൃത്തസ്തൂപിക", x: 160, y: 270, width: 175, height: 64, color: "#10B981", description: "1 flat circular face + 1 curved face, 1 curved edge, 1 pointed corner.", shape: "rounded" },
      { id: "sphere", label: "Sphere (Glossy Ball)", labelMl: "ഗോളം", x: 380, y: 270, width: 175, height: 64, color: "#EAB308", description: "1 curved face, 0 flat faces, 0 edges, 0 corners — rolls in every direction!", shape: "ellipse" },
    ],
    edges: [
      { from: "cube", to: "cuboid", label: "Special Cuboid" },
      { from: "cylinder", to: "cone", label: "Flat + Curved" },
      { from: "cone", to: "sphere", label: "Curved Faces" },
    ],
  },
  "toy-joy-rocket-engine": {
    id: "toy-joy-rocket-engine",
    titleEn: "Toy Joy — Jaya's Rocket & Devika's Toy Engine",
    titleMl: "ജയയുടെ റോക്കറ്റും ദേവികയുടെ കളിപ്പാട്ട എഞ്ചിനും",
    nodes: [
      { id: "rocket-cone", label: "Top Cone (Nose)", labelMl: "മുകളിലെ കോൺ", x: 260, y: 60, width: 180, height: 56, color: "#10B981", description: "Pointed cone sits on top of the blue cubes.", shape: "rounded" },
      { id: "rocket-cubes", label: "Blue Cubes (Middle)", labelMl: "നീല സമചതുരക്കട്ടകൾ", x: 260, y: 150, width: 180, height: 56, color: "#2563EB", description: "Two cubes stacked right under the cone and on top of the orange cylinder.", shape: "rounded" },
      { id: "rocket-cyl", label: "Orange Cylinder", labelMl: "ഓറഞ്ച് സിലിണ്ടർ", x: 260, y: 240, width: 180, height: 56, color: "#F97316", description: "Tall cylinder in the middle between the side cuboids.", shape: "pill" },
      { id: "engine-parts", label: "Devika's Toy Engine", labelMl: "കളിപ്പാട്ട എഞ്ചിൻ", x: 500, y: 150, width: 190, height: 64, color: "#6D28D9", description: "1 red cylinder, 2 yellow cones, 1 grey cuboid base, and 1 blue cube cabin.", shape: "rounded" },
    ],
    edges: [
      { from: "rocket-cone", to: "rocket-cubes", label: "On top of" },
      { from: "rocket-cubes", to: "rocket-cyl", label: "On top of" },
    ],
  },
  "toy-joy-sort-properties": {
    id: "toy-joy-sort-properties",
    titleEn: "Toy Joy — Sort Shapes by Faces & Edges",
    titleMl: "മുഖങ്ങളും അരികുകളും അനുസരിച്ച് തരംതിരിക്കുക",
    nodes: [
      { id: "only-flat", label: "Only Flat Faces", labelMl: "പരന്ന മുഖങ്ങൾ മാത്രം", x: 80, y: 120, width: 190, height: 64, color: "#2563EB", description: "Cube and Cuboid have only flat faces and straight edges.", shape: "rounded" },
      { id: "flat-and-curved", label: "Flat + Curved Faces", labelMl: "പരന്നതും വളഞ്ഞതും", x: 310, y: 120, width: 200, height: 64, color: "#6D28D9", description: "Cylinder and Cone have both flat circular faces and a curved surface.", shape: "pill" },
      { id: "only-curved", label: "Only Curved Face", labelMl: "വളഞ്ഞ മുഖം മാത്രം", x: 540, y: 120, width: 185, height: 64, color: "#EAB308", description: "Sphere has only one curved face and no edges or corners.", shape: "ellipse" },
    ],
    edges: [
      { from: "only-flat", to: "flat-and-curved", label: "Compare" },
      { from: "flat-and-curved", to: "only-curved", label: "Compare" },
    ],
  },
  "toy-joy-dice-builder": {
    id: "toy-joy-dice-builder",
    titleEn: "Toy Joy — Dice Opposite Faces & Cube Builder",
    titleMl: "ഡൈസ് പാറ്റേണും ക്യൂബ് നിർമ്മാണവും",
    nodes: [
      { id: "die-opposite", label: "Opposite Faces = 7", labelMl: "എതിർമുഖങ്ങളുടെ തുക 7", x: 90, y: 120, width: 200, height: 64, color: "#DC2626", description: "On a standard die: 1 is opposite 6, 2 is opposite 5, and 3 is opposite 4.", shape: "rounded" },
      { id: "clay-sticks", label: "Clay & Sticks Frame", labelMl: "കളിമണ്ണും കമ്പുകളും", x: 330, y: 120, width: 200, height: 64, color: "#10B981", description: "8 clay balls (corners) + 12 sticks (edges) build a cube skeleton.", shape: "rounded" },
      { id: "join-cubes", label: "Joining 3 & 6 Cubes", labelMl: "ക്യൂബുകൾ യോജിപ്പിക്കൽ", x: 560, y: 120, width: 195, height: 64, color: "#2563EB", description: "Join 3 cubes into a cuboid or L-shape; join 6 dice into a 2×3 cuboid or tall tower.", shape: "rounded" },
    ],
    edges: [
      { from: "die-opposite", to: "clay-sticks", label: "Cube Structure" },
      { from: "clay-sticks", to: "join-cubes", label: "Build Models" },
    ],
  },
  "toy-joy-board-game": {
    id: "toy-joy-board-game",
    titleEn: "Toy Joy — Shape Board Game & Model Order",
    titleMl: "ടോയ് ജോയ് ബോർഡ് ഗെയിം",
    nodes: [
      { id: "roll-die", label: "Roll the Shape Die", labelMl: "ഡൈസ് ഉരുട്ടുക", x: 90, y: 140, width: 190, height: 64, color: "#2563EB", description: "1=Cylinder, 2=Sphere, 3=Cone, 4=Cube, 5=Cuboid, 6=Move 2 steps.", shape: "rounded" },
      { id: "match-real", label: "Match Real Objects", labelMl: "യഥാർത്ഥ വസ്തുക്കൾ", x: 330, y: 140, width: 195, height: 64, color: "#F97316", description: "Globe (Sphere), Drum (Cylinder), Dice (Cube), Book (Cuboid), Party Hat (Cone).", shape: "rounded" },
      { id: "model-order", label: "Build Bottom to Top", labelMl: "താഴെ നിന്ന് മുകളിലേക്ക്", x: 565, y: 140, width: 190, height: 64, color: "#10B981", description: "Place base cuboids first, then cylinders, top plank, and 4 cones on top.", shape: "pill" },
    ],
    edges: [
      { from: "roll-die", to: "match-real", label: "Land on Shape" },
      { from: "match-real", to: "model-order", label: "Build Model" },
    ],
  },
  "motion-time-speed-lab": {
    id: "motion-time-speed-lab",
    titleEn: "Blueprint Speed Track — Fast, Slow & v = d ÷ t",
    titleMl: "വേഗത — ദൂരം ÷ സമയം (ബ്ലൂപ്രിന്റ് ലാബ്)",
    nodes: [
      { id: "distance", label: "Distance (d)", labelMl: "ദൂരം (d)", x: 100, y: 130, width: 170, height: 60, color: "#18336B", description: "How far an object travels, measured in metres (m) or kilometres (km).", shape: "rounded" },
      { id: "time", label: "Time (t)", labelMl: "സമയം (t)", x: 310, y: 130, width: 170, height: 60, color: "#2A58A6", description: "How long the journey takes, measured in seconds (s) or hours (h).", shape: "rounded" },
      { id: "speed", label: "Speed (v = d ÷ t)", labelMl: "വേഗത (v = d ÷ t)", x: 520, y: 130, width: 190, height: 60, color: "#FF4D1A", description: "Distance covered in unit time. SI unit is m/s; everyday vehicle unit is km/h.", shape: "pill" },
    ],
    edges: [
      { from: "distance", to: "speed", label: "Divide by time" },
      { from: "time", to: "speed", label: "Per second" },
    ],
  },
  "motion-time-history-lab": {
    id: "motion-time-history-lab",
    titleEn: "Blueprint Revision Sheet — Ancient Clocks to Pendulums",
    titleMl: "സമയത്തിന്റെ ചരിത്രം — ബ്ലൂപ്രിന്റ് റിവിഷൻ",
    nodes: [
      { id: "sundial", label: "REV 1: Sundial", labelMl: "സൂര്യഘടികാരം", x: 90, y: 130, width: 175, height: 60, color: "#18336B", description: "Reads the sun's moving shadow during the day (like Jantar Mantar in Jaipur!).", shape: "rounded" },
      { id: "sandglass", label: "REV 2: Sandglass", labelMl: "മണൽഘടികാരം", x: 300, y: 130, width: 180, height: 60, color: "#2A58A6", description: "Measures a fixed interval using steady sand falling through a narrow neck.", shape: "rounded" },
      { id: "waterclock", label: "REV 3: Water Clock", labelMl: "ജലഘടികാരം", x: 515, y: 130, width: 185, height: 60, color: "#2A58A6", description: "Uses dripping water to track time even at night without sunlight.", shape: "rounded" },
      { id: "pendulum", label: "REV 4: Pendulum", labelMl: "ലഘു പെൻഡുലം", x: 305, y: 255, width: 185, height: 60, color: "#FF4D1A", description: "Repeating periodic swings gave humanity its first accurate mechanical clocks.", shape: "pill" },
    ],
    edges: [
      { from: "sundial", to: "sandglass", label: "Needs no sun" },
      { from: "sandglass", to: "waterclock", label: "Continuous" },
      { from: "waterclock", to: "pendulum", label: "Periodic!" },
    ],
  },
  "motion-time-pendulum-lab": {
    id: "motion-time-pendulum-lab",
    titleEn: "Blueprint Simple Pendulum — Oscillations & Time Period",
    titleMl: "ലഘു പെൻഡുലവും ആവർത്തനകാലവും",
    nodes: [
      { id: "mean-o", label: "Mean Position O", labelMl: "മധ്യസ്ഥാനം O", x: 120, y: 130, width: 180, height: 60, color: "#18336B", description: "The resting center point straight below the rigid support.", shape: "rounded" },
      { id: "extremes-ab", label: "Extremes A & B", labelMl: "അറ്റങ്ങൾ A, B", x: 350, y: 130, width: 180, height: 60, color: "#2A58A6", description: "One full oscillation swings O → A → O → B → O.", shape: "rounded" },
      { id: "time-period", label: "Time Period (T = t ÷ n)", labelMl: "ആവർത്തനകാലം T", x: 575, y: 130, width: 200, height: 60, color: "#FF4D1A", description: "Time for 1 full swing. Depends on string length, not bob weight!", shape: "pill" },
    ],
    edges: [
      { from: "mean-o", to: "extremes-ab", label: "1 Oscillation" },
      { from: "extremes-ab", to: "time-period", label: "Constant T" },
    ],
  },
  "motion-time-cutaway-lab": {
    id: "motion-time-cutaway-lab",
    titleEn: "Line-Art Cutaway — Inside a Clock & Speedometer",
    titleMl: "ക്ലോക്കും സ്പീഡോമീറ്ററും — കട്ട്‌വേ ലാബ്",
    nodes: [
      { id: "escapement", label: "12-Tooth Escapement", labelMl: "എസ്കേപ്പ്മെന്റ് ഗിയർ", x: 90, y: 130, width: 195, height: 60, color: "#141414", description: "Every pendulum swing advances one tooth on the beat — turning swings into ticking seconds.", shape: "rounded" },
      { id: "speedometer", label: "Speedometer (km/h)", labelMl: "സ്പീഡോമീറ്റർ", x: 325, y: 130, width: 195, height: 60, color: "#FF4D1A", description: "Shows how fast a vehicle is moving right at this instant.", shape: "pill" },
      { id: "odometer", label: "Odometer (km)", labelMl: "ഓഡോമീറ്റർ", x: 560, y: 130, width: 180, height: 60, color: "#4A4A49", description: "Rolling numbered drums that count the total distance travelled in kilometres.", shape: "rounded" },
    ],
    edges: [
      { from: "escapement", to: "speedometer", label: "Periodic Beat" },
      { from: "speedometer", to: "odometer", label: "Worm Gear" },
    ],
  },
  "motion-time-graph-lab": {
    id: "motion-time-graph-lab",
    titleEn: "Blueprint Distance–Time Graph Explorer",
    titleMl: "ദൂര-സമയ ഗ്രാഫ് (ബ്ലൂപ്രിന്റ് ലാബ്)",
    nodes: [
      { id: "uniform", label: "Straight Line = Uniform", labelMl: "നേർരേഖ = സമചലനം", x: 90, y: 130, width: 200, height: 60, color: "#18336B", description: "Constant speed draws a clean straight line; steeper means faster!", shape: "rounded" },
      { id: "rest", label: "Flat Line = At Rest", labelMl: "തിരശ്ചീന രേഖ = നിശ്ചലം", x: 330, y: 130, width: 185, height: 60, color: "#2A58A6", description: "Distance stays the same as time ticks on — speed is 0 m/s.", shape: "rounded" },
      { id: "non-uniform", label: "Curve = Non-Uniform", labelMl: "വക്രരേഖ = അസമചലനം", x: 555, y: 130, width: 195, height: 60, color: "#FF4D1A", description: "A curved line means the object is speeding up or slowing down.", shape: "pill" },
    ],
    edges: [
      { from: "uniform", to: "rest", label: "Compare Slope" },
      { from: "rest", to: "non-uniform", label: "Changing Speed" },
    ],
  },
  "mech-kbd-switch-lab": {
    id: "mech-kbd-switch-lab",
    titleEn: "Glass Switch Studio — Inside 4 mm Travel",
    titleMl: "മെക്കാനിക്കൽ സ്വിച്ച് — 3D ഗ്ലാസ് കട്ട്‌വേ",
    nodes: [
      { id: "stem", label: "Cross-Stem Slider", labelMl: "ക്രോസ് സ്റ്റെം", x: 90, y: 130, width: 175, height: 60, color: "#FF4D1A", description: "Guides the keycap smoothly straight down and pushes aside the metal contact leaf.", shape: "rounded" },
      { id: "spring", label: "Helical Coil Spring", labelMl: "കോയിൽ സ്പ്രിംഗ്", x: 300, y: 130, width: 185, height: 60, color: "#D97706", description: "Sets the actuation force in grams-force (gf) and returns the stem after release.", shape: "rounded" },
      { id: "leaf", label: "Gold Contact Leaf", labelMl: "കോണ്ടാക്റ്റ് ലീഫ്", x: 520, y: 130, width: 195, height: 60, color: "#0284C7", description: "Two springy copper-gold blades close the electrical circuit at 2.0 mm pre-travel.", shape: "pill" },
    ],
    edges: [
      { from: "stem", to: "leaf", label: "Pushes open/shut" },
      { from: "spring", to: "stem", label: "Resets key" },
    ],
  },
  "mech-kbd-stems-lab": {
    id: "mech-kbd-stems-lab",
    titleEn: "Brick Toy Bench — Linear vs Tactile vs Clicky",
    titleMl: "ലിനിയർ, ടാക്റ്റൈൽ, ക്ലിക്കി സ്റ്റെമ്മുകൾ",
    nodes: [
      { id: "linear", label: "Coral Linear (45 gf)", labelMl: "ലിനിയർ സ്വിച്ച്", x: 90, y: 130, width: 185, height: 60, color: "#C91A09", description: "Straight stem legs glide smoothly top-to-bottom with zero bump or click.", shape: "rounded" },
      { id: "tactile", label: "Amber Tactile (55 gf)", labelMl: "ടാക്റ്റൈൽ സ്വിച്ച്", x: 315, y: 130, width: 190, height: 60, color: "#D97706", description: "A contoured bump leg signals actuation mid-stroke without a loud snap.", shape: "pill" },
      { id: "clicky", label: "Cobalt Clicky (60 gf)", labelMl: "ക്ലിക്കി സ്വിച്ച്", x: 540, y: 130, width: 190, height: 60, color: "#0055BF", description: "A split click-jacket snaps sharply against the floor at the actuation point.", shape: "rounded" },
    ],
    edges: [
      { from: "linear", to: "tactile", label: "Add Bump Cam" },
      { from: "tactile", to: "clicky", label: "Add Click Jacket" },
    ],
  },
  "mech-kbd-matrix-lab": {
    id: "mech-kbd-matrix-lab",
    titleEn: "Tilt-Shift City Grid — Matrix Scan & Diodes",
    titleMl: "കീബോർഡ് മാട്രിക്സും ഡയോഡുകളും",
    nodes: [
      { id: "rows-cols", label: "Row × Column Grid", labelMl: "വരി × നിര ഗ്രിഡ്", x: 90, y: 130, width: 185, height: 60, color: "#0284C7", description: "108 keys wire into 6 rows + 18 columns (only 24 MCU pins!).", shape: "rounded" },
      { id: "diode", label: "One-Way Diode", labelMl: "ഡയോഡ് വാൽവ്", x: 315, y: 130, width: 175, height: 60, color: "#0D9488", description: "Blocks reverse current paths so pressing 3+ keys never triggers false ghosts.", shape: "pill" },
      { id: "nkro", label: "N-Key Rollover", labelMl: "NKRO സ്കാൻ", x: 530, y: 130, width: 180, height: 60, color: "#D97706", description: "Every key registers accurately even when ten keys are held together.", shape: "rounded" },
    ],
    edges: [
      { from: "rows-cols", to: "diode", label: "Stops backflow" },
      { from: "diode", to: "nkro", label: "Zero Ghosting" },
    ],
  },
  "mech-kbd-cutaway-lab": {
    id: "mech-kbd-cutaway-lab",
    titleEn: "Memphis Diorama — Acoustic Stack & Stabilizers",
    titleMl: "അക്കോസ്റ്റിക് ലെയറുകളും സ്റ്റെബിലൈസറും",
    nodes: [
      { id: "gasket", label: "Gasket & Poron Foam", labelMl: "ഫോം ലെയറുകൾ", x: 90, y: 130, width: 195, height: 60, color: "#2F5BFF", description: "Soft foam and gasket mounts cushion impacts and absorb hollow ringing.", shape: "rounded" },
      { id: "pcb", label: "Hot-Swap PCB", labelMl: "ഹോട്ട്-സ്വാപ്പ് PCB", x: 325, y: 130, width: 175, height: 60, color: "#2FCB7A", description: "Metal socket clips hold switches solder-free and connect every copper trace.", shape: "rounded" },
      { id: "stabilizer", label: "Spacebar Wire Stabs", labelMl: "സ്റ്റെബിലൈസർ കമ്പി", x: 540, y: 130, width: 200, height: 60, color: "#FF5A5F", description: "A bent steel torsion bar links left and right stems so long keys drop level.", shape: "pill" },
    ],
    edges: [
      { from: "gasket", to: "pcb", label: "Tuned Acoustic" },
      { from: "pcb", to: "stabilizer", label: "Level Spacebar" },
    ],
  },
  "mech-kbd-debounce-lab": {
    id: "mech-kbd-debounce-lab",
    titleEn: "Contact Chatter, Debounce & USB HID",
    titleMl: "ഡീബൗൺസ് ഫിൽട്ടറും USB HID പാക്കറ്റും",
    nodes: [
      { id: "chatter", label: "Metal Chatter (2–5 ms)", labelMl: "കോണ്ടാക്റ്റ് ബൗൺസ്", x: 90, y: 130, width: 195, height: 60, color: "#FF4D1A", description: "Microscopic spring bounce makes raw electrical voltage flicker on contact.", shape: "rounded" },
      { id: "debounce", label: "Debounce Filter (5 ms)", labelMl: "ഡീബൗൺസ് ടൈമർ", x: 325, y: 130, width: 190, height: 60, color: "#0284C7", description: "MCU firmware ignores noisy flicker and waits until the signal holds steady.", shape: "pill" },
      { id: "hid", label: "USB HID Packet (1000 Hz)", labelMl: "USB HID പാക്കറ്റ്", x: 550, y: 130, width: 205, height: 60, color: "#0F766E", description: "Sends a clean 8-byte key report like 0x04 ('A') every 1 millisecond.", shape: "rounded" },
    ],
    edges: [
      { from: "chatter", to: "debounce", label: "Clean edge" },
      { from: "debounce", to: "hid", label: "1 ms Report" },
    ],
  },
};

export const SCENE_3D_LIBRARY: Record<Approved3DSceneId, Approved3DAssetDefinition> = {
  "solar-system": {
    id: "solar-system",
    titleEn: "3D Solar System Orbits",
    titleMl: "3D സൗരയൂഥ മാതൃക",
    fallbackDiagramId: "states-of-matter",
    glbUrl: "/models/solar-system.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 662312,
    cameraPresets: [
      { id: "wide", label: "Overview", position: [0, 6.2, 11.5], target: [0, 0, 0] },
      { id: "top_down", label: "Top Orbits", position: [0, 13.5, 0.5], target: [0, 0, 0] },
      { id: "closeup", label: "Inner Planets", position: [3.4, 2.1, 4.8], target: [1.5, 0, 0], focusPart: "earth" },
    ],
    simulationControl: {
      key: "orbital_speed",
      label: "Orbital Time Speed",
      min: 0.2,
      max: 3.0,
      defaultValue: 1.0,
      unit: "x",
    },
    parts: [
      { id: "sun", labelEn: "Sun", labelMl: "സൂര്യൻ", geometry: "sphere", position: [0, 0, 0], scale: [1.35, 1.35, 1.35], color: "#F59E0B", detail: "Star at the center holding 99.8% of Solar System mass." },
      { id: "mercury", labelEn: "Mercury", labelMl: "ബുധൻ", geometry: "sphere", position: [2.1, 0, 0], scale: [0.24, 0.24, 0.24], color: "#94A3B8", orbitRadius: 2.1, orbitSpeed: 1.6, detail: "Closest rocky planet to the Sun." },
      { id: "venus", labelEn: "Venus", labelMl: "ശുക്രൻ", geometry: "sphere", position: [3.0, 0, 0], scale: [0.38, 0.38, 0.38], color: "#FBBF24", orbitRadius: 3.0, orbitSpeed: 1.15, detail: "Hottest planet due to thick carbon dioxide atmosphere." },
      { id: "earth", labelEn: "Earth", labelMl: "ഭൂമി", geometry: "sphere", position: [4.1, 0, 0], scale: [0.42, 0.42, 0.42], color: "#0284C7", orbitRadius: 4.1, orbitSpeed: 0.9, detail: "Third planet from the Sun; supports liquid water and life." },
      { id: "mars", labelEn: "Mars", labelMl: "ചൊവ്വ", geometry: "sphere", position: [5.2, 0, 0], scale: [0.32, 0.32, 0.32], color: "#DC2626", orbitRadius: 5.2, orbitSpeed: 0.7, detail: "The Red Planet with iron-oxide soil." },
      { id: "jupiter", labelEn: "Jupiter", labelMl: "വ്യാഴം", geometry: "sphere", position: [6.8, 0, 0], scale: [0.85, 0.85, 0.85], color: "#D97706", orbitRadius: 6.8, orbitSpeed: 0.42, detail: "Largest gas giant planet in our Solar System." },
    ],
  },
  "water-cycle-3d": {
    id: "water-cycle-3d",
    titleEn: "3D Watershed & Cloud Cycle",
    titleMl: "3D ജലചക്ര ഭൂപ്രകൃതി",
    fallbackDiagramId: "water-cycle",
    glbUrl: "/models/water-cycle-3d.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 438188,
    cameraPresets: [
      { id: "wide", label: "Overview", position: [0.4, 2.8, 6.8], target: [0, 0, 0] },
      { id: "closeup", label: "Cloud Ridge", position: [2.8, 2.9, 3.6], target: [0.8, 1.1, 0], focusPart: "cloud" },
      { id: "top_down", label: "Watershed Map", position: [0, 7.6, 2.2], target: [0, 0, 0] },
    ],
    simulationControl: {
      key: "temperature_c",
      label: "Solar Heat",
      min: 10,
      max: 45,
      defaultValue: 28,
      unit: "°C",
    },
    parts: [
      { id: "sun_3d", labelEn: "Solar Heat", labelMl: "സൂര്യൻ", geometry: "sphere", position: [-3.2, 2.8, -1.5], scale: [0.8, 0.8, 0.8], color: "#F59E0B", detail: "Warms ocean water to drive evaporation." },
      { id: "sea_basin", labelEn: "Sea Basin", labelMl: "സമുദ്രം", geometry: "box", position: [-1.8, -1.1, 0], scale: [3.2, 0.5, 3.2], color: "#0284C7", detail: "Surface water reservoir." },
      { id: "mountain", labelEn: "Western Ghats Ridge", labelMl: "പർവ്വതനിര", geometry: "cone", position: [2.0, 0.2, 0], scale: [2.2, 2.6, 2.2], color: "#15803D", detail: "Forces moist air upward to cool and condense." },
      { id: "cloud", labelEn: "Condensing Cloud", labelMl: "മേഘം", geometry: "sphere", position: [1.2, 2.4, 0], scale: [1.3, 0.65, 0.95], color: "#E2E8F0", detail: "Tiny condensed water droplets aloft." },
    ],
  },
  "molecule-h2o": {
    id: "molecule-h2o",
    titleEn: "3D Water Molecule (H₂O)",
    titleMl: "3D ജല തന്മാത്ര (H₂O)",
    fallbackDiagramId: "water-cycle",
    glbUrl: "/models/molecule-h2o.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 299052,
    cameraPresets: [
      { id: "wide", label: "Bond Angle", position: [0, 1.4, 5.8], target: [0, 0, 0] },
      { id: "closeup", label: "Oxygen Core", position: [1.2, 0.9, 3.2], target: [0, 0.1, 0], focusPart: "oxygen_atom" },
      { id: "top_down", label: "Top View", position: [0, 5.6, 0.8], target: [0, 0, 0] },
    ],
    parts: [
      { id: "oxygen_atom", labelEn: "Oxygen Atom (O)", labelMl: "ഓക്സിജൻ ആറ്റം", geometry: "sphere", position: [0, 0.3, 0], scale: [1.1, 1.1, 1.1], color: "#DC2626", detail: "Central oxygen atom sharing electrons." },
      { id: "hydrogen_1", labelEn: "Hydrogen Atom 1 (H)", labelMl: "ഹൈഡ്രജൻ 1", geometry: "sphere", position: [-1.35, -0.75, 0], scale: [0.68, 0.68, 0.68], color: "#0284C7", detail: "Bonded at ~104.5° angle." },
      { id: "hydrogen_2", labelEn: "Hydrogen Atom 2 (H)", labelMl: "ഹൈഡ്രജൻ 2", geometry: "sphere", position: [1.35, -0.75, 0], scale: [0.68, 0.68, 0.68], color: "#0284C7", detail: "Second hydrogen atom completing H₂O." },
    ],
  },
  "plant-cell": {
    id: "plant-cell",
    titleEn: "3D Plant Cell & Chloroplasts",
    titleMl: "3D സസ്യകോശം",
    fallbackDiagramId: "photosynthesis",
    glbUrl: "/models/plant-cell.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 267772,
    cameraPresets: [
      { id: "wide", label: "Overview", position: [0, 3.2, 6.4], target: [0, 0, 0] },
      { id: "closeup", label: "Chloroplasts", position: [2.5, 2.0, 2.8], target: [0.6, 0.2, -0.3], focusPart: "chloroplast" },
      { id: "top_down", label: "Cross-Section", position: [0, 7.2, 0.6], target: [0, 0, 0] },
    ],
    parts: [
      { id: "cell_wall", labelEn: "Rigid Cell Wall", labelMl: "കോശഭിത്തി", geometry: "box", position: [0, 0, 0], scale: [4.2, 0.7, 3.0], color: "#166534", detail: "Gives plant cells strength and box-like shape." },
      { id: "vacuole", labelEn: "Central Vacuole", labelMl: "ഫേനം (Vacuole)", geometry: "box", position: [-0.6, 0.45, 0], scale: [1.8, 0.55, 1.5], color: "#38BDF8", detail: "Stores water and maintains turgor pressure." },
      { id: "nucleus", labelEn: "Nucleus", labelMl: "മർമ്മം", geometry: "sphere", position: [1.2, 0.55, 0.4], scale: [0.65, 0.65, 0.65], color: "#7C3AED", detail: "Control center storing genetic instructions." },
      { id: "chloroplast", labelEn: "Chloroplast", labelMl: "ഹരിതകണം", geometry: "sphere", position: [1.1, 0.5, -0.8], scale: [0.6, 0.35, 0.4], color: "#22C55E", detail: "Site of photosynthesis containing green chlorophyll." },
    ],
  },
  "human-heart": {
    id: "human-heart",
    titleEn: "3D Four-Chamber Heart Model",
    titleMl: "3D ഹൃദയ മാതൃക",
    fallbackDiagramId: "human-digestive-system",
    glbUrl: "/models/human-heart.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 225040,
    cameraPresets: [
      { id: "wide", label: "Anterior View", position: [0, 1.8, 6.2], target: [0, 0, 0] },
      { id: "closeup", label: "Aorta Arch", position: [1.8, 2.2, 3.2], target: [0.1, 0.8, 0], focusPart: "aorta" },
      { id: "top_down", label: "Valves Top", position: [0, 6.0, 1.2], target: [0, 0, 0] },
    ],
    parts: [
      { id: "left_ventricle", labelEn: "Left Ventricle (Oxygenated)", labelMl: "ഇടത് വെൻട്രിക്കിൾ", geometry: "cone", position: [0.7, -0.6, 0], scale: [1.1, 1.8, 1.1], color: "#DC2626", detail: "Pumps oxygen-rich blood to the entire body." },
      { id: "right_ventricle", labelEn: "Right Ventricle", labelMl: "വലത് വെൻട്രിക്കിൾ", geometry: "cone", position: [-0.7, -0.6, 0], scale: [1.0, 1.7, 1.0], color: "#0284C7", detail: "Pumps blood to the lungs to pick up oxygen." },
      { id: "aorta", labelEn: "Aorta Arch", labelMl: "മഹാധമനി", geometry: "torus", position: [0.2, 1.0, 0], scale: [0.75, 0.75, 0.75], color: "#B91C1C", detail: "Main artery carrying oxygenated blood upward and out." },
    ],
  },
  "geometry-solids": {
    id: "geometry-solids",
    titleEn: "3D Geometric Solids (Faces, Edges, Vertices)",
    titleMl: "3D ജ്യാമിതീയ രൂപങ്ങൾ",
    fallbackDiagramId: "toy-joy-shapes-craft",
    glbUrl: "/models/geometry-solids.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 230468,
    cameraPresets: [
      { id: "wide", label: "All Solids", position: [0, 2.2, 6.8], target: [0, 0, 0] },
      { id: "closeup", label: "Cube Faces", position: [-2.4, 1.8, 3.6], target: [-1.4, 0, 0], focusPart: "cube" },
      { id: "top_down", label: "Plan View", position: [0, 7.2, 0.8], target: [0, 0, 0] },
    ],
    parts: [
      { id: "cube", labelEn: "Cube (6 Faces, 12 Edges, 8 Corners)", labelMl: "സമചതുരക്കട്ട", geometry: "box", position: [-2.4, 0, 0], scale: [1.4, 1.4, 1.4], color: "#2563EB", detail: "All 6 faces are flat squares. A cube is a special type of cuboid!" },
      { id: "cylinder", labelEn: "Cylinder (2 Flat + 1 Curved Face)", labelMl: "വൃത്തസ്തംഭം", geometry: "cylinder", position: [0, 0, 0], scale: [0.9, 1.6, 0.9], color: "#6D28D9", detail: "Two flat circular faces joined by one smooth curved surface." },
      { id: "cone", labelEn: "Cone (1 Flat + 1 Curved Face)", labelMl: "വൃത്തസ്തൂപിക", geometry: "cone", position: [2.4, 0, 0], scale: [1.1, 1.7, 1.1], color: "#10B981", detail: "One flat circular base tapering smoothly to a single pointed corner." },
    ],
  },
  "simple-lever": {
    id: "simple-lever",
    titleEn: "3D Simple Machine: First-Class Lever",
    titleMl: "3D ഉത്തോലകം (Lever)",
    fallbackDiagramId: "electric-circuit",
    glbUrl: "/models/simple-lever.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 116756,
    cameraPresets: [
      { id: "wide", label: "Side Elevation", position: [0, 2.0, 6.8], target: [0, 0, 0] },
      { id: "closeup", label: "Fulcrum Pivot", position: [0.8, 0.9, 3.4], target: [0, -0.4, 0], focusPart: "fulcrum" },
      { id: "top_down", label: "Beam Balance", position: [0, 6.8, 1.2], target: [0, 0, 0] },
    ],
    parts: [
      { id: "fulcrum", labelEn: "Fulcrum (Pivot)", labelMl: "ആധാരം (Fulcrum)", geometry: "cone", position: [0, -0.8, 0], scale: [0.9, 1.1, 0.9], color: "#475569", detail: "Fixed pivot point supporting the beam." },
      { id: "beam", labelEn: "Rigid Lever Arm", labelMl: "ഉത്തോലക ദണ്ഡ്", geometry: "box", position: [0, -0.15, 0], scale: [5.0, 0.22, 0.7], color: "#0F766E", detail: "Transfers effort force to lift heavy load." },
      { id: "load", labelEn: "Heavy Load", labelMl: "രോധം (Load)", geometry: "box", position: [-1.9, 0.45, 0], scale: [0.9, 0.9, 0.9], color: "#DC2626", detail: "Weight being lifted." },
      { id: "effort", labelEn: "Effort Force", labelMl: "യത്നം (Effort)", geometry: "cylinder", position: [2.0, 0.4, 0], scale: [0.5, 0.8, 0.5], color: "#D97706", detail: "Longer effort arm multiplies lifting force!" },
    ],
  },
  "earth-layers": {
    id: "earth-layers",
    titleEn: "3D Interior Layers of Earth",
    titleMl: "ഭൂമിയുടെ ആന്തരിക പാളികൾ",
    fallbackDiagramId: "kerala-rivers-map",
    glbUrl: "/models/earth-layers.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 200452,
    cameraPresets: [
      { id: "wide", label: "Cutaway", position: [2.8, 2.2, 5.8], target: [0, 0, 0] },
      { id: "closeup", label: "Inner Core", position: [1.4, 1.0, 3.2], target: [0, 0, 0], focusPart: "core" },
      { id: "top_down", label: "Concentric Rings", position: [0, 6.8, 0.6], target: [0, 0, 0] },
    ],
    parts: [
      { id: "crust", labelEn: "Outer Crust", labelMl: "ഭൂവൽക്കം (Crust)", geometry: "torus", position: [0, 0, 0], scale: [2.2, 2.2, 0.5], color: "#0284C7", detail: "Thin rocky outer shell where continents and oceans rest." },
      { id: "mantle", labelEn: "Hot Silicate Mantle", labelMl: "മാന്റിൽ", geometry: "torus", position: [0, 0, 0], scale: [1.5, 1.5, 0.6], color: "#EA580C", detail: "Thick semi-solid rock layer driving tectonic plates." },
      { id: "core", labelEn: "Iron-Nickel Core", labelMl: "കാമ്പ് (Core)", geometry: "sphere", position: [0, 0, 0], scale: [0.85, 0.85, 0.85], color: "#FACC15", detail: "Dense metallic center generating Earth's magnetic field." },
    ],
  },
  "function-machine-3d": {
    id: "function-machine-3d",
    titleEn: "3D Interactive Function Machine f(x)",
    titleMl: "3D ഫംഗ്ഷൻ മെഷീൻ f(x)",
    fallbackDiagramId: "function-machine",
    glbUrl: "/models/function-machine-3d.glb",
    license: "CC0-1.0 / EduX Original Procedural Blender Asset",
    verifiedFileSizeBytes: 478792,
    cameraPresets: [
      { id: "wide", label: "Full Machine", position: [0.5, 2.4, 6.8], target: [0, 0, 0] },
      { id: "closeup", label: "Logic Gears", position: [0.8, 1.3, 3.4], target: [0, 0, 0], focusPart: "gear_cluster" },
      { id: "top_down", label: "Input→Output", position: [0, 7.2, 1.2], target: [0, 0, 0] },
    ],
    simulationControl: {
      key: "input_x",
      label: "Input x",
      min: 0,
      max: 10,
      defaultValue: 4,
      unit: "",
    },
    parts: [
      { id: "input_hopper", labelEn: "Input Hopper (Domain x)", labelMl: "ഇൻപുട്ട് ഹോപ്പർ (x)", geometry: "cone", position: [-2.35, 0.95, 0], scale: [0.8, 0.95, 0.8], color: "#38BDF8", detail: "Accepts each input value x from the domain." },
      { id: "transform_core", labelEn: "Rule Core f(x) = 2x + 3", labelMl: "നിയമ കേന്ദ്രം f(x)", geometry: "box", position: [0, 0, 0], scale: [2.2, 1.9, 1.5], color: "#0F766E", detail: "Applies the exact deterministic mathematical rule to every input." },
      { id: "gear_cluster", labelEn: "Interlocking Logic Gears", labelMl: "ലോജിക് ഗിയറുകൾ", geometry: "cylinder", position: [0, 0.1, 0], scale: [0.6, 0.4, 0.6], color: "#F59E0B", detail: "Multiplies and shifts x consistently with zero ambiguity." },
      { id: "output_chute", labelEn: "Output Chute (Range f(x))", labelMl: "ഔട്ട്പുട്ട് ചൂട്ട് f(x)", geometry: "cylinder", position: [2.2, -0.5, 0], scale: [0.6, 1.1, 0.6], color: "#FACC15", detail: "Delivers exactly one unique output value f(x) for each input." },
    ],
  },
  "living-plant": {
    id: "living-plant",
    titleEn: "Living Dicot Plant Anatomy (3D)",
    titleMl: "ജീവനുള്ള സസ്യത്തിന്റെ 3D ഘടന",
    fallbackDiagramId: "plant-parts",
    glbUrl: "/models/living-plant.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 980000,
    cameraPresets: [
      { id: "wide", label: "Full Plant & Sun", position: [0.35, 2.05, 7.2], target: [-0.05, 0.45, 0] },
      { id: "sun", label: "Solar Photons", position: [-1.2, 2.4, 4.4], target: [-1.35, 1.9, 0.1], focusPart: "sun" },
      { id: "closeup", label: "Zoom into Leaf", position: [2.2, 1.8, 3.2], target: [0.6, 0.95, 0.15], focusPart: "leaves" },
      { id: "roots", label: "Root System", position: [0.0, -0.5, 4.3], target: [0, -1.05, 0], focusPart: "roots" },
      { id: "cells", label: "Cells & Chlorophyll", position: [2.7, 1.45, 2.9], target: [1.55, 1.08, -0.25], focusPart: "chlorophyll" },
    ],
    parts: [
      { id: "sun", labelEn: "Sun (Solar Energy)", labelMl: "സൂര്യൻ", geometry: "sphere", position: [-1.45, 2.0, 0.1], scale: [0.7, 0.7, 0.7], color: "#F59E0B", detail: "Granulated solar photosphere radiating 400–700 nm photons that drive water splitting and chlorophyll excitation." },
      { id: "roots", labelEn: "Roots & Root Hairs", labelMl: "വേരുകൾ", geometry: "cylinder", position: [0, -1.0, 0], scale: [1.4, 1.2, 1.0], color: "#D6B78C", detail: "Anchor the plant in soil and absorb water plus dissolved mineral ions via microscopic root hairs." },
      { id: "stem", labelEn: "Stem (Vascular Axis)", labelMl: "തണ്ട്", geometry: "cylinder", position: [0, 0.7, 0], scale: [0.25, 2.1, 0.25], color: "#2F6D34", detail: "Supports leaves toward sunlight and houses xylem (upward water transport) and phloem (sugar transport)." },
      { id: "leaves", labelEn: "Leaves (Solar Collectors)", labelMl: "ഇലകൾ", geometry: "box", position: [0.6, 1.0, 0.2], scale: [1.5, 0.15, 0.8], color: "#216E39", detail: "Broad, thin solar organs maximized for light capture, gas diffusion, and photosynthesis." },
      { id: "leaf_veins", labelEn: "Leaf Veins (Xylem & Phloem)", labelMl: "ഇല ഞരമ്പുകൾ", geometry: "cylinder", position: [0.6, 1.05, 0.2], scale: [1.2, 0.08, 0.08], color: "#68B04D", detail: "Branching vascular network supplying water to every leaf cell and exporting newly made sugars." },
      { id: "flower", labelEn: "Flower (Reproduction)", labelMl: "പൂവ്", geometry: "sphere", position: [0, 2.15, 0], scale: [0.85, 0.4, 0.85], color: "#F59E0B", detail: "Reproductive structure fueled by carbohydrates produced in the leaves to form seeds and fruit." },
      { id: "plant_cells", labelEn: "Plant Cells (Cell Wall & Vacuole)", labelMl: "സസ്യകോശങ്ങൾ", geometry: "box", position: [1.55, 1.18, -0.45], scale: [0.56, 0.68, 0.42], color: "#15803D", detail: "Rigid cellulose walls and water-filled central vacuoles maintain turgor and hold chloroplasts in optimal light." },
      { id: "chlorophyll", labelEn: "Chlorophyll Pigments", labelMl: "ഹരിതകം", geometry: "sphere", position: [1.55, 1.25, -0.45], scale: [0.3, 0.2, 0.3], color: "#10B981", detail: "Light-harvesting green pigment molecules inside chloroplasts that absorb blue and red photons." },
    ],
  },
  "plant-water-transport": {
    id: "plant-water-transport",
    titleEn: "3D Plant Cutaway: Water Transport & Transpiration",
    titleMl: "സസ്യത്തിലെ ജലസഞ്ചാരം (3D കട്ട്‌എവേ)",
    fallbackDiagramId: "water-transport-pathway",
    glbUrl: "/models/plant-water-transport.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 699348,
    cameraPresets: [
      { id: "wide", label: "Full Cutaway", position: [0.35, 1.55, 7.9], target: [0.1, 0.55, 0] },
      { id: "roots", label: "Root Hairs & Osmosis", position: [0.0, -1.1, 3.6], target: [0, -1.15, 0], focusPart: "root_hairs" },
      { id: "xylem", label: "Stem Xylem Vessels", position: [0.3, 0.4, 3.3], target: [0, 0.4, 0], focusPart: "xylem" },
      { id: "leaf", label: "Leaf Veins & Transpiration", position: [0.4, 2.2, 3.8], target: [0.2, 1.65, 0], focusPart: "transpiration" },
    ],
    simulationControl: {
      key: "flow_speed",
      label: "Transpiration Pull Rate",
      min: 0.2,
      max: 2.5,
      defaultValue: 1.0,
      unit: "x",
    },
    parts: [
      { id: "sun", labelEn: "Sun (Solar Heat)", labelMl: "സൂര്യൻ", geometry: "sphere", position: [-1.45, 2.35, 0.15], scale: [0.65, 0.65, 0.65], color: "#F59E0B", detail: "Radiates solar photons that warm leaves, open stomata, and power transpiration pull upward from soil." },
      { id: "soil_water", labelEn: "1. Water in Soil", labelMl: "മണ്ണിലെ ജലം", geometry: "box", position: [0, -1.25, 0], scale: [3.1, 1.35, 1.35], color: "#0284C7", detail: "Thin films of water surrounding soil grains hold higher water potential than inside root cells." },
      { id: "root_hairs", labelEn: "2. Root Hairs (Osmosis)", labelMl: "വേരുരോമങ്ങൾ", geometry: "cylinder", position: [-0.6, -1.1, -0.25], scale: [0.7, 0.12, 0.12], color: "#F5E6CA", detail: "Single-cell tubular outgrowths dramatically expand absorbing surface area so water enters by osmosis." },
      { id: "root_cortex", labelEn: "3. Root Cortex Tissues", labelMl: "വേര് കലകൾ", geometry: "cylinder", position: [0, -1.18, 0], scale: [0.55, 1.3, 0.55], color: "#D7B98E", detail: "Water travels cell-to-cell across the root cortex and regulated endodermis toward the central xylem." },
      { id: "xylem", labelEn: "4. Xylem Vessels", labelMl: "സൈലം കുഴലുകൾ", geometry: "cylinder", position: [0, 0.4, -0.08], scale: [0.22, 3.4, 0.22], color: "#0EA5E9", detail: "Hollow lignified conduits carrying a continuous upward column of water via cohesion and adhesion." },
      { id: "stem_cutaway", labelEn: "5. Stem Vascular Axis", labelMl: "തണ്ട്", geometry: "cylinder", position: [0, 0.72, 0.14], scale: [0.52, 2.55, 0.3], color: "#2E6F3A", detail: "Cutaway stem exposing the internal vascular cylinder conducting water upward against gravity." },
      { id: "leaf_veins", labelEn: "6. Leaf Veins", labelMl: "ഇല ഞരമ്പുകൾ", geometry: "cylinder", position: [0.7, 1.65, 0], scale: [1.3, 0.1, 0.1], color: "#38BDF8", detail: "Xylem branches into midrib and fine leaf veins, distributing water directly to photosynthetic cells." },
      { id: "leaf_mesophyll", labelEn: "7. Leaf Mesophyll Tissues", labelMl: "ഇലയിലെ കോശങ്ങൾ", geometry: "box", position: [-0.7, 1.35, 0], scale: [1.5, 0.15, 0.8], color: "#1F7A3F", detail: "Water enters mesophyll chloroplasts to donate electrons during light-dependent reactions and moisten cell walls." },
      { id: "transpiration", labelEn: "8. Transpiration Vapour", labelMl: "സസ്യസ്വേദനം", geometry: "sphere", position: [1.1, 2.1, -0.15], scale: [0.4, 0.4, 0.4], color: "#7DD3FC", detail: "Evaporation of water vapour through leaf stomata creates negative pressure (transpiration pull) that lifts water from the soil." },
      { id: "water_flow", labelEn: "Ascending H₂O Molecules", labelMl: "ജല തന്മാത്രകളുടെ പ്രവാഹം", geometry: "sphere", position: [0, 0.8, -0.12], scale: [0.16, 0.16, 0.16], color: "#38BDF8", detail: "Cohesive hydrogen bonds link ascending water molecules into an unbroken tensioned chain from root to leaf." },
    ],
  },
  "leaf-cross-section": {
    id: "leaf-cross-section",
    titleEn: "3D Anatomical Cross-Section of a Leaf",
    titleMl: "ഇലയുടെ 3D ആന്തരിക ഛേദം",
    fallbackDiagramId: "leaf-cross-section-lab",
    glbUrl: "/models/leaf-cross-section.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 1684880,
    cameraPresets: [
      { id: "wide", label: "Full Cross-Section", position: [0.2, 0.6, 6.2], target: [0, 0, 0] },
      { id: "palisade", label: "Palisade Mesophyll", position: [-0.8, 1.1, 3.6], target: [-0.5, 0.5, 0], focusPart: "palisade_mesophyll" },
      { id: "vein", label: "Vein (Xylem & Phloem)", position: [2.2, 0.1, 3.5], target: [0.92, -0.28, 0], focusPart: "vein" },
      { id: "stomata", label: "Lower Stomata & Guard Cells", position: [0.0, -1.6, 3.4], target: [0.0, -1.15, 0], focusPart: "stomata" },
    ],
    parts: [
      { id: "cuticle", labelEn: "Waxy Cuticle", labelMl: "മെഴുകുപടലം", geometry: "box", position: [0, 1.32, 0], scale: [4.4, 0.12, 1.8], color: "#D9F99D", detail: "Acellular hydrophobic waxy layer protecting the leaf surface and preventing uncontrolled water loss." },
      { id: "upper_epidermis", labelEn: "Upper Epidermis", labelMl: "മേൽപ്പുറ പാളി", geometry: "box", position: [0, 1.09, 0], scale: [4.4, 0.28, 1.8], color: "#BBF7D0", detail: "Transparent single-cell skin lacking chloroplasts so sunlight passes cleanly into the palisade cells below." },
      { id: "palisade_mesophyll", labelEn: "Palisade Mesophyll", labelMl: "പാലിസേഡ് മീസോഫിൽ", geometry: "cylinder", position: [-0.5, 0.44, 0], scale: [3.8, 0.96, 1.6], color: "#15803D", detail: "Elongated vertical cells tightly packed beneath the upper surface; packed with chloroplasts for maximal light absorption." },
      { id: "spongy_mesophyll", labelEn: "Spongy Mesophyll", labelMl: "സ്പോഞ്ചി മീസോഫിൽ", geometry: "sphere", position: [-1.0, -0.45, 0], scale: [1.8, 0.7, 1.4], color: "#4ADE80", detail: "Irregularly rounded photosynthetic cells forming a loose mesh around gas diffusion chambers." },
      { id: "air_spaces", labelEn: "Intercellular Air Spaces", labelMl: "വായു അറകൾ", geometry: "sphere", position: [-0.4, -0.58, -0.2], scale: [1.0, 0.5, 0.8], color: "#7DD3FC", detail: "Open air channels connecting lower stomata directly to moist mesophyll cell walls for rapid CO₂ diffusion." },
      { id: "vein", labelEn: "Vein (Bundle Sheath)", labelMl: "ഇല ഞരമ്പ്", geometry: "cylinder", position: [0.92, -0.28, 0], scale: [1.2, 1.2, 1.8], color: "#86EFAC", detail: "Protective ring of bundle sheath cells enclosing the leaf's vascular transport pipes." },
      { id: "xylem", labelEn: "Xylem (Upper Vein)", labelMl: "സൈലം", geometry: "cylinder", position: [0.92, -0.12, 0], scale: [0.55, 0.4, 1.9], color: "#0284C7", detail: "Adaxial (upper-side) thick-walled water vessels delivering H₂O and minerals from the roots." },
      { id: "phloem", labelEn: "Phloem (Lower Vein)", labelMl: "ഫ്ലോയം", geometry: "cylinder", position: [0.92, -0.46, 0], scale: [0.55, 0.35, 1.9], color: "#D97706", detail: "Abaxial (lower-side) living sieve tubes loading and exporting newly synthesized sugars to the rest of the plant." },
      { id: "lower_epidermis", labelEn: "Lower Epidermis", labelMl: "കീഴ്പ്പുറ പാളി", geometry: "box", position: [-1.2, -1.16, 0], scale: [4.2, 0.26, 1.8], color: "#BBF7D0", detail: "Underside protective layer containing most of the leaf's gas-exchange stomata." },
      { id: "guard_cells", labelEn: "Guard Cells", labelMl: "കാവൽ കോശങ്ങൾ", geometry: "sphere", position: [0.25, -1.17, -0.15], scale: [0.55, 0.25, 0.65], color: "#16A34A", detail: "Paired chloroplast-containing epidermal cells that change turgor pressure to open or close the stoma." },
      { id: "stomata", labelEn: "Stomata (Stomatal Pore)", labelMl: "ആസ്യരന്ധ്രം", geometry: "torus", position: [0, -1.20, -0.15], scale: [0.3, 0.3, 0.3], color: "#38BDF8", detail: "Microscopic adjustable aperture admitting CO₂ while allowing O₂ and transpirational water vapour to exit." },
    ],
  },
  "chloroplast-3d": {
    id: "chloroplast-3d",
    titleEn: "3D Chloroplast Cutaway Organelle",
    titleMl: "3D ഹരിതകണ ഘടന",
    fallbackDiagramId: "light-dependent-reactions",
    glbUrl: "/models/chloroplast-3d.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 1437660,
    cameraPresets: [
      { id: "wide", label: "Organelle Cutaway", position: [0.2, 1.4, 5.8], target: [0, 0, 0] },
      { id: "inside", label: "Zoom Inside Stroma", position: [0.1, 0.35, 3.1], target: [0.0, 0.0, 0.0], focusPart: "grana" },
      { id: "pigments", label: "Pigment Complexes", position: [-0.8, 0.6, 2.5], target: [-0.35, 0.25, -0.25], focusPart: "photosynthetic_pigments" },
    ],
    parts: [
      { id: "outer_membrane", labelEn: "Outer Membrane", labelMl: "ബാഹ്യ സ്തരം", geometry: "sphere", position: [0, 0, 0.6], scale: [2.4, 1.25, 1.5], color: "#166534", detail: "Smooth, porous outer envelope lipid bilayer permeable to small molecules and ions." },
      { id: "inner_membrane", labelEn: "Inner Membrane", labelMl: "ആന്തരിക സ്തരം", geometry: "sphere", position: [0, 0, 0.45], scale: [2.2, 1.1, 1.35], color: "#22C55E", detail: "Selectively permeable inner envelope controlling transport of triose phosphates, CO₂, and metabolites." },
      { id: "stroma", labelEn: "Stroma (Calvin Cycle Fluid)", labelMl: "സ്ട്രോമ", geometry: "sphere", position: [0.9, -0.4, 0], scale: [2.0, 0.38, 1.1], color: "#FEF08A", detail: "Enzyme-rich aqueous matrix containing RuBisCO, chloroplast DNA, ribosomes, and starch granules—site of the Calvin cycle." },
      { id: "thylakoids", labelEn: "Thylakoid Discs", labelMl: "തൈലക്കോയിഡുകൾ", geometry: "cylinder", position: [-0.35, 0.45, -0.08], scale: [0.68, 0.35, 0.68], color: "#15803D", detail: "Flattened internal membrane sacs enclosing the acidic thylakoid lumen where protons accumulate." },
      { id: "grana", labelEn: "Grana (Thylakoid Stacks)", labelMl: "ഗ്രാന", geometry: "cylinder", position: [0.55, 0.15, 0.08], scale: [0.7, 0.9, 0.7], color: "#10B981", detail: "Coin-like stacks of thylakoids packing immense light-harvesting membrane surface area inside a tiny volume." },
      { id: "thylakoid_membrane", labelEn: "Thylakoid Membrane & Lamellae", labelMl: "തൈലക്കോയിഡ് സ്തരം", geometry: "cylinder", position: [0.1, 0.2, 0.0], scale: [1.1, 0.12, 0.12], color: "#4ADE80", detail: "Interconnecting stromal lamellae and thylakoid membranes hosting Photosystems II & I, ETC, and ATP synthase." },
      { id: "photosynthetic_pigments", labelEn: "Photosynthetic Pigments (Chlorophyll)", labelMl: "പ്രകാശസംശ്ലേഷണ വർണ്ണകങ്ങൾ", geometry: "sphere", position: [-0.35, 0.3, -0.42], scale: [0.22, 0.22, 0.22], color: "#FACC15", detail: "Antenna arrays of chlorophyll a, chlorophyll b, and carotenoids funneling captured photon energy to reaction centers." },
    ],
  },
  "stomata-closeup": {
    id: "stomata-closeup",
    titleEn: "3D Stomata & Guard Cell Gas Exchange",
    titleMl: "3D ആസ്യരന്ധ്രവും വാതക വിനിമയവും",
    fallbackDiagramId: "stomata-gas-exchange",
    glbUrl: "/models/stomata-closeup.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 540888,
    cameraPresets: [
      { id: "wide", label: "Surface Perspective", position: [0.2, 3.6, 4.4], target: [0, 0, 0] },
      { id: "top_down", label: "Pore Top View", position: [0.0, 5.2, 0.4], target: [0, 0, 0], focusPart: "stomatal_pore" },
      { id: "guard", label: "Guard Cell Closeup", position: [1.8, 1.8, 2.8], target: [0.6, 0.1, 0], focusPart: "guard_cells" },
    ],
    simulationControl: {
      key: "aperture_speed",
      label: "Stomatal Cycle Speed",
      min: 0.0,
      max: 2.5,
      defaultValue: 1.0,
      unit: "x",
    },
    parts: [
      { id: "epidermis", labelEn: "Lower Epidermal Cells", labelMl: "എപ്പിഡെർമിസ് കോശങ്ങൾ", geometry: "sphere", position: [-1.8, -0.15, 0], scale: [1.2, 0.35, 1.0], color: "#86EFAC", detail: "Interlocking pavement cells forming the protective waterproof skin around each stoma." },
      { id: "guard_cells", labelEn: "Guard Cells (Open / Close)", labelMl: "കാവൽ കോശങ്ങൾ", geometry: "cylinder", position: [0.7, 0.1, 0], scale: [0.55, 0.4, 1.8], color: "#15803D", detail: "Bean-shaped cells with thicker inner walls; water turgor bends them apart to open the pore and loss of turgor closes it." },
      { id: "stomatal_pore", labelEn: "Stomatal Pore", labelMl: "ആസ്യരന്ധ്രം", geometry: "cylinder", position: [0, -0.3, 0], scale: [0.9, 0.4, 0.9], color: "#334155", detail: "Adjustable microscopic gateway leading directly into the leaf's humid sub-stomatal air cavity." },
      { id: "co2_in", labelEn: "CO₂ Entering Leaf", labelMl: "CO₂ അകത്തേക്ക്", geometry: "sphere", position: [-0.2, 0.9, 0], scale: [0.18, 0.18, 0.18], color: "#CBD5E1", detail: "Atmospheric carbon dioxide diffuses inward along its concentration gradient to feed the Calvin cycle." },
      { id: "o2_out", labelEn: "O₂ Leaving Leaf", labelMl: "O₂ പുറത്തേക്ക്", geometry: "sphere", position: [0.3, 0.95, 0.3], scale: [0.18, 0.18, 0.18], color: "#10B981", detail: "Oxygen produced from water splitting diffuses out of the air spaces into the atmosphere." },
      { id: "water_vapour", labelEn: "H₂O Vapour (Transpiration)", labelMl: "ജലബാഷ്പം", geometry: "sphere", position: [0.1, 1.15, -0.35], scale: [0.15, 0.15, 0.15], color: "#38BDF8", detail: "Water vapour escapes rapidly from saturated internal leaf air—forcing plants to balance CO₂ intake against water loss." },
    ],
  },
  "thylakoid-reactions": {
    id: "thylakoid-reactions",
    titleEn: "3D Thylakoid Membrane: Light-Dependent Reactions",
    titleMl: "3D തൈലക്കോയിഡ് സ്തരം: പ്രകാശ ഘട്ടം",
    fallbackDiagramId: "light-dependent-reactions",
    glbUrl: "/models/thylakoid-reactions.glb",
    license: "CC0-1.0 / EduX Original Botanical Blender Asset",
    verifiedFileSizeBytes: 1273996,
    cameraPresets: [
      { id: "wide", label: "Full Membrane View", position: [0.0, 1.4, 6.2], target: [0, 0.1, 0] },
      { id: "psii", label: "PSII & Water Splitting", position: [-1.95, 0.2, 3.2], target: [-1.95, -0.1, 0], focusPart: "psii" },
      { id: "psi", label: "PSI & NADPH", position: [0.9, 0.8, 3.1], target: [0.9, 0.35, 0], focusPart: "psi" },
      { id: "atp", label: "ATP Synthase Turbine", position: [2.3, 0.9, 3.0], target: [2.15, 0.35, 0], focusPart: "atp_synthase" },
    ],
    simulationControl: {
      key: "light_flux",
      label: "Electron & Proton Flow Speed",
      min: 0.2,
      max: 2.5,
      defaultValue: 1.0,
      unit: "x",
    },
    parts: [
      { id: "thylakoid_bilayer", labelEn: "Thylakoid Membrane Bilayer", labelMl: "തൈലക്കോയിഡ് സ്തരം", geometry: "box", position: [0, 0, 0], scale: [5.5, 0.65, 1.0], color: "#F59E0B", detail: "Impermeable lipid bilayer separating the outer stroma (top) from the acidic thylakoid lumen (bottom), preserving the H⁺ gradient." },
      { id: "psii", labelEn: "Photosystem II (P680)", labelMl: "ഫോട്ടോസിസ്റ്റം II", geometry: "cylinder", position: [-1.95, 0.04, 0], scale: [0.88, 1.2, 0.88], color: "#15803D", detail: "Captures photons to excite chlorophyll electrons to a high-energy state, initiating photosynthetic electron flow." },
      { id: "water_splitting", labelEn: "Water-Splitting Complex", labelMl: "ജലവിഘടന കേന്ദ്രം", geometry: "sphere", position: [-1.95, -0.72, -0.12], scale: [0.5, 0.4, 0.4], color: "#0284C7", detail: "Splits 2 H₂O into 4 electrons (replacing those lost by P680), 4 H⁺ protons (acidifying the lumen), and O₂ gas." },
      { id: "etc", labelEn: "Electron Transport Chain (Cyt b₆f)", labelMl: "ഇലക്ട്രോൺ ശൃംഖല", geometry: "cylinder", position: [-0.62, 0.0, 0], scale: [0.72, 1.24, 0.72], color: "#7C3AED", detail: "Shuttles electrons from PSII to PSI via plastoquinone, cytochrome b₆f, and plastocyanin—pumping H⁺ into the lumen." },
      { id: "psi", labelEn: "Photosystem I (P700)", labelMl: "ഫോട്ടോസിസ്റ്റം I", geometry: "cylinder", position: [0.68, 0.06, 0], scale: [0.84, 1.18, 0.84], color: "#0D9488", detail: "Absorbs a second photon to boost electrons from plastocyanin to high energy for NADP⁺ reduction." },
      { id: "nadph_production", labelEn: "NADP⁺ Reductase → NADPH", labelMl: "NADPH നിർമ്മാണം", geometry: "cylinder", position: [1.34, 0.68, 0], scale: [0.48, 0.48, 0.48], color: "#2563EB", detail: "Transfers energized electrons and a stromal H⁺ to NADP⁺, producing NADPH—the reducing power for the Calvin cycle." },
      { id: "proton_gradient", labelEn: "Proton (H⁺) Gradient", labelMl: "പ്രോട്ടോൺ ഗ്രേഡിയന്റ്", geometry: "sphere", position: [0.6, -1.0, -0.3], scale: [0.2, 0.2, 0.2], color: "#F43F5E", detail: "High H⁺ concentration in the lumen (from water splitting + Cyt b₆f pumping) stores electrochemical potential energy." },
      { id: "atp_synthase", labelEn: "ATP Synthase (Chemiosmosis)", labelMl: "ATP സിന്തേസ്", geometry: "cylinder", position: [2.15, 0.4, 0], scale: [0.7, 1.4, 0.7], color: "#EA580C", detail: "Molecular rotor turned by H⁺ flowing back to the stroma, driving synthesis of ATP from ADP + inorganic phosphate." },
      { id: "oxygen_release", labelEn: "Oxygen (O₂) Release", labelMl: "ഓക്സിജൻ പുറത്തുവിടൽ", geometry: "sphere", position: [-2.35, -1.05, -0.38], scale: [0.22, 0.22, 0.22], color: "#34D399", detail: "Molecular oxygen formed from split water molecules diffuses out of the chloroplast and leaves through stomata." },
    ],
  },
};

export interface DrawnShapeItem {
  shape_id: string;
  shape_kind: "circle" | "rectangle" | "arrow" | "line" | "triangle";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  label: string;
}

export interface CanvasAnnotationItem {
  annotation_id: string;
  text: string;
  x: number;
  y: number;
}

export interface CanvasVisualState {
  activeLayer: "diagram" | "2d" | "3d";
  activeDiagramId: ApprovedDiagramId;
  diagramTitle: string;
  active3DAssetId: Approved3DSceneId;
  focusPartId: string | null;
  hiddenParts: string[];
  show3DLabels: boolean;
  highlightedTargetId: string | null;
  highlightColor: string;
  formula: { latex: string; label: string; steps: string[] } | null;
  drawnShapes: DrawnShapeItem[];
  annotations: CanvasAnnotationItem[];
  objectOffsets: Record<string, { x: number; y: number; z: number }>;
  objectRotations: Record<string, { rx: number; ry: number; rz: number }>;
  parameters: Record<string, number | string | boolean>;
  activePrompt: { prompt: string; options: string[] } | null;
  activeHint: { text: string; level: number } | null;
  lastAnswerCheck: { isCorrect: boolean; feedback: string } | null;
  actionLog: SafeVisualAction[];
}

export function createInitialCanvasState(): CanvasVisualState {
  return {
    activeLayer: "3d",
    activeDiagramId: "photosynthesis",
    diagramTitle: "Photosynthesis in a Green Leaf",
    active3DAssetId: "living-plant",
    focusPartId: null,
    hiddenParts: [],
    show3DLabels: true,
    highlightedTargetId: null,
    highlightColor: "amber",
    formula: null,
    drawnShapes: [],
    annotations: [],
    objectOffsets: {},
    objectRotations: {},
    parameters: { temperature_c: 28, sunlight_pct: 75, slices_multiplier: 2 },
    activePrompt: null,
    activeHint: null,
    lastAnswerCheck: null,
    actionLog: [],
  };
}

export function applyValidatedVisualAction(
  state: CanvasVisualState,
  rawAction: unknown
): { nextState: CanvasVisualState; accepted: boolean; error?: string } {
  const parsed = SafeVisualActionSchema.safeParse(rawAction);
  if (!parsed.success) {
    return {
      nextState: state,
      accepted: false,
      error: parsed.error.issues[0]?.message ?? "Disallowed visual action rejected",
    };
  }

  const act = parsed.data;
  const nextLog = [...state.actionLog.slice(-29), act];

  switch (act.action) {
    case "show_diagram":
      return {
        accepted: true,
        nextState: {
          ...state,
          activeLayer: "diagram",
          activeDiagramId: act.diagram_id,
          diagramTitle: act.title,
          actionLog: nextLog,
        },
      };
    case "show_3d_scene":
      return {
        accepted: true,
        nextState: {
          ...state,
          activeLayer: "3d",
          active3DAssetId: act.asset_id,
          focusPartId: act.focus_part ?? null,
          hiddenParts: act.hidden_parts,
          show3DLabels: act.show_labels,
          actionLog: nextLog,
        },
      };
    case "show_formula":
      return {
        accepted: true,
        nextState: {
          ...state,
          formula: { latex: act.latex, label: act.label, steps: act.steps },
          actionLog: nextLog,
        },
      };
    case "draw_shape": {
      const filtered = state.drawnShapes.filter((s) => s.shape_id !== act.shape_id);
      return {
        accepted: true,
        nextState: {
          ...state,
          activeLayer: "2d",
          drawnShapes: [
            ...filtered,
            {
              shape_id: act.shape_id,
              shape_kind: act.shape_kind,
              x: act.x,
              y: act.y,
              width: act.width,
              height: act.height,
              color: act.color,
              label: act.label,
            },
          ],
          actionLog: nextLog,
        },
      };
    }
    case "highlight_object":
      return {
        accepted: true,
        nextState: {
          ...state,
          highlightedTargetId: act.target_id,
          highlightColor: act.color,
          focusPartId: act.target_id,
          actionLog: nextLog,
        },
      };
    case "move_object":
      return {
        accepted: true,
        nextState: {
          ...state,
          objectOffsets: {
            ...state.objectOffsets,
            [act.target_id]: { x: act.x, y: act.y, z: act.z },
          },
          actionLog: nextLog,
        },
      };
    case "rotate_object":
      return {
        accepted: true,
        nextState: {
          ...state,
          objectRotations: {
            ...state.objectRotations,
            [act.target_id]: { rx: act.rx_deg, ry: act.ry_deg, rz: act.rz_deg },
          },
          actionLog: nextLog,
        },
      };
    case "change_parameter":
      return {
        accepted: true,
        nextState: {
          ...state,
          parameters: {
            ...state.parameters,
            [act.parameter_key]: act.value,
          },
          actionLog: nextLog,
        },
      };
    case "add_annotation": {
      const rest = state.annotations.filter((a) => a.annotation_id !== act.annotation_id);
      return {
        accepted: true,
        nextState: {
          ...state,
          annotations: [...rest, { annotation_id: act.annotation_id, text: act.text, x: act.x, y: act.y }],
          actionLog: nextLog,
        },
      };
    }
    case "animate_process":
      return {
        accepted: true,
        nextState: {
          ...state,
          parameters: {
            ...state.parameters,
            [`anim_${act.process_id}_playing`]: act.playing,
            [`anim_${act.process_id}_speed`]: act.speed,
          },
          actionLog: nextLog,
        },
      };
    case "ask_question":
      return {
        accepted: true,
        nextState: {
          ...state,
          activePrompt: { prompt: act.prompt, options: act.options },
          actionLog: nextLog,
        },
      };
    case "show_hint":
      return {
        accepted: true,
        nextState: {
          ...state,
          activeHint: { text: act.hint_text, level: act.level },
          actionLog: nextLog,
        },
      };
    case "check_answer":
      return {
        accepted: true,
        nextState: {
          ...state,
          lastAnswerCheck: { isCorrect: act.is_correct, feedback: act.feedback },
          actionLog: nextLog,
        },
      };
    case "next_scene":
      return {
        accepted: true,
        nextState: { ...state, actionLog: nextLog },
      };
  }
}
