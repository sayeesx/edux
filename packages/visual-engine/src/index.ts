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

export interface Approved3DAssetDefinition {
  id: Approved3DSceneId;
  titleEn: string;
  titleMl: string;
  fallbackDiagramId: ApprovedDiagramId;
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
};

export const SCENE_3D_LIBRARY: Record<Approved3DSceneId, Approved3DAssetDefinition> = {
  "solar-system": {
    id: "solar-system",
    titleEn: "3D Solar System Orbits",
    titleMl: "3D സൗരയൂഥ മാതൃക",
    fallbackDiagramId: "states-of-matter",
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
    fallbackDiagramId: "fraction-bars",
    parts: [
      { id: "cube", labelEn: "Cube (6 Faces, 12 Edges, 8 Vertices)", labelMl: "സമചതുരക്കട്ട", geometry: "box", position: [-2.4, 0, 0], scale: [1.4, 1.4, 1.4], color: "#0F766E", detail: "All 6 faces are congruent squares." },
      { id: "cylinder", labelEn: "Cylinder", labelMl: "വൃത്തസ്തംഭം", geometry: "cylinder", position: [0, 0, 0], scale: [0.9, 1.6, 0.9], color: "#0284C7", detail: "Two flat circular bases joined by one curved surface." },
      { id: "cone", labelEn: "Cone", labelMl: "വൃത്തസ്തൂപിക", geometry: "cone", position: [2.4, 0, 0], scale: [1.1, 1.7, 1.1], color: "#D97706", detail: "One circular base tapering smoothly to an apex." },
    ],
  },
  "simple-lever": {
    id: "simple-lever",
    titleEn: "3D Simple Machine: First-Class Lever",
    titleMl: "3D ഉത്തോലകം (Lever)",
    fallbackDiagramId: "electric-circuit",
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
    parts: [
      { id: "crust", labelEn: "Outer Crust", labelMl: "ഭൂവൽക്കം (Crust)", geometry: "torus", position: [0, 0, 0], scale: [2.2, 2.2, 0.5], color: "#0284C7", detail: "Thin rocky outer shell where continents and oceans rest." },
      { id: "mantle", labelEn: "Hot Silicate Mantle", labelMl: "മാന്റിൽ", geometry: "torus", position: [0, 0, 0], scale: [1.5, 1.5, 0.6], color: "#EA580C", detail: "Thick semi-solid rock layer driving tectonic plates." },
      { id: "core", labelEn: "Iron-Nickel Core", labelMl: "കാമ്പ് (Core)", geometry: "sphere", position: [0, 0, 0], scale: [0.85, 0.85, 0.85], color: "#FACC15", detail: "Dense metallic center generating Earth's magnetic field." },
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
    activeLayer: "diagram",
    activeDiagramId: "water-cycle",
    diagramTitle: "The Water Cycle",
    active3DAssetId: "water-cycle-3d",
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
