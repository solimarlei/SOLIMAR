// ============================================================
// SOLINERGY — núcleo de simulação
// ============================================================

export type Terrain = "grass" | "forest" | "mountain" | "river" | "lake";
export type StructKind =
  | "pole"
  | "solar"
  | "wind"
  | "thermal"
  | "hydro"
  | "geothermal"
  | "nuclear"
  | "battery"
  | "resid"
  | "commer"
  | "indus";
export type WeatherKind = "clear" | "rain" | "storm" | "heat" | "drought" | "windy";

export interface Struct {
  kind: StructKind;
  level: number; // zonas: 1..6 ; outros: 1
  growth: number;
  satisfaction: number; // 0..100
  wasPowered: boolean;
  ratio: number; // último % atendido 0..1
  delivered: number; // MW entregues
  city: boolean; // zona = cidade do mapa (tem nome)
  name: string;
  builtDay: number;
}

export interface Tile {
  terrain: Terrain;
  region: number;
  locked: boolean;
  variant: number;
  struct: Struct | null;
}

export interface Alert {
  id: number;
  sev: "red" | "amber" | "green" | "blue" | "orange";
  text: string;
  day: number;
  born: number; // hora de jogo
}
export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  grav: number;
}

export interface Contract {
  id: number;
  type: "supply" | "industry";
  title: string;
  desc: string;
  daysTotal: number;
  daysDone: number;
  daysFail: number;
  mw: number;
  reward: number;
  dailyPay: number;
  penalty: number;
  repReward: number;
}
export interface Rival {
  id: number;
  name: string;
  cap: number; // MW instalados
  color: string;
  buyCost: number;
  bought: boolean;
}

export interface Derived {
  supply: number;
  demand: number;
  delivered: number;
  capacity: number; // capacidade de transmissão conectada
  installedCap: number; // geração instalada total
  gridPct: number; // capacidade transmissão vs demanda
  stability: number; // entregue vs demanda (0..1)
  renewable: number; // fração renovável da geração
  population: number;
  zonesConnected: number;
  zonesTotal: number;
  zonesDark: number;
  netPerDay: number;
  batPct: number;
  batMW: number;
  compCount: number;
}

export interface GameState {
  cols: number;
  rows: number;
  tiles: Tile[];
  money: number;
  rep: number;
  xp: number;
  level: number;
  hour: number; // horas de jogo (float)
  hourAcc: number;
  speed: number;
  wind: number;
  windTarget: number;
  temp: number;
  weather: { kind: WeatherKind; daysLeft: number };
  batCharge: number; // MWh
  stats: {
    deliveredTotal: number;
    revenueTotal: number;
    blackoutHours: number;
    cleanHours: number; // horas seguidas sem apagão
    built: Record<string, number>;
    hydroBuilt: number;
    windBuilt: number;
    solarBuilt: number;
    polesBuilt: number;
    zonesLit: number;
    contractsDone: number;
    bestStability: number;
  };
  alerts: Alert[];
  popups: Popup[];
  particles: Particle[];
  shake: number;
  contracts: Contract[];
  offers: Contract[];
  nextOfferDay: number;
  indDemand: number; // MW de contratos industriais ativos
  research: { done: string[]; active: string | null; progress: number };
  achievements: string[];
  goalsDone: string[];
  rivals: Rival[];
  regions: { unlocked: boolean; cost: number; repReq: number }[];
  flags: {
    blackout: boolean;
    crisis: boolean;
    overload: boolean;
    gameOver: string | null;
    victory: string | null;
    victoryShown: string[];
  };
  powered: Uint8Array; // 0 nada, 1 condutor energizado, 2 zona plena, 3 zona racionada
  derived: Derived;
  alertSeq: number;
  contractSeq: number;
  crisisSince: number;
}

// ---------------- constantes ----------------
export const COLS = 30;
export const ROWS = 18;
export const TILE = 32;
export const CANVAS_W = COLS * TILE; // 960
export const CANVAS_H = ROWS * TILE; // 576
export const SECONDS_PER_HOUR = 1.1;
export const SAVE_KEY = "solinergy-save-v1";

export const REGION_RECTS = [
  { x: 0, y: 0, w: 9, h: 18 },
  { x: 9, y: 0, w: 7, h: 18 },
  { x: 16, y: 0, w: 7, h: 18 },
  { x: 23, y: 0, w: 7, h: 9 },
  { x: 23, y: 9, w: 7, h: 9 },
];
export const REGION_INFO = [
  { name: "Vale do Sol", desc: "Vilas pequenas e campos abertos. Onde tudo começa.", cost: 0, repReq: 0, windMult: 1.0, solarMult: 1.05 },
  { name: "Planalto Central", desc: "Cidades em crescimento e bom potencial solar.", cost: 120000, repReq: 30, windMult: 1.0, solarMult: 1.0 },
  { name: "Distrito Industrial", desc: "Grandes consumidores pagam bem — se a energia chegar.", cost: 350000, repReq: 45, windMult: 0.95, solarMult: 0.95 },
  { name: "Serra das Águas", desc: "Montanhas e rios caudalosos. Paraíso hidrelétrico e geotérmico.", cost: 900000, repReq: 60, windMult: 1.1, solarMult: 0.9 },
  { name: "Costa dos Ventos", desc: "Litoral com ventos fortíssimos o ano inteiro.", cost: 2000000, repReq: 70, windMult: 1.35, solarMult: 0.98 },
];

export interface BuildingDef {
  kind: StructKind;
  name: string;
  cost: number;
  upkeep: number; // por dia
  gen: number; // MW base (usinas)
  cap: number; // MW de transmissão (postes/usinas)
  batCap: number; // MWh
  unlockLevel: number;
  hotkey: string;
  desc: string;
  zone: boolean;
  color: string;
}
export const BUILDINGS: Record<StructKind, BuildingDef> = {
  pole: { kind: "pole", name: "Poste", cost: 1500, upkeep: 40, gen: 0, cap: 80, batCap: 0, unlockLevel: 1, hotkey: "1", desc: "Conduz 80 MW pela rede. Construa cadeias para levar energia longe.", zone: false, color: "#9fb8c8" },
  solar: { kind: "solar", name: "Fazenda Solar", cost: 28000, upkeep: 150, gen: 45, cap: 150, batCap: 0, unlockLevel: 1, hotkey: "2", desc: "45 MW ao meio-dia. Zero à noite. Precisa de área aberta.", zone: false, color: "#3a7bd5" },
  wind: { kind: "wind", name: "Turbina Eólica", cost: 45000, upkeep: 200, gen: 80, cap: 150, batCap: 0, unlockLevel: 2, hotkey: "3", desc: "80 MW × vento. Melhor na costa e no alto da serra.", zone: false, color: "#cfe8ff" },
  battery: { kind: "battery", name: "Bateria", cost: 70000, upkeep: 100, gen: 0, cap: 60, batCap: 500, unlockLevel: 3, hotkey: "4", desc: "Armazena 500 MWh de excedente. Carrega 150 MW/h.", zone: false, color: "#7dff9b" },
  thermal: { kind: "thermal", name: "Termelétrica", cost: 90000, upkeep: 900, gen: 160, cap: 150, batCap: 0, unlockLevel: 4, hotkey: "5", desc: "160 MW constantes, dia e noite. Custoso operar.", zone: false, color: "#ff8844" },
  hydro: { kind: "hydro", name: "Hidrelétrica", cost: 200000, upkeep: 500, gen: 450, cap: 250, batCap: 0, unlockLevel: 5, hotkey: "6", desc: "450 MW. Exige rio ou lago adjacente. Sofre na seca.", zone: false, color: "#33c8ff" },
  indus: { kind: "indus", name: "Indústria", cost: 40000, upkeep: 250, gen: 0, cap: 0, batCap: 0, unlockLevel: 5, hotkey: "7", desc: "Consome 30 MW fixos, mas paga R$ 750/MWh. Odeia apagões.", zone: true, color: "#c8a24a" },
  geothermal: { kind: "geothermal", name: "Geotérmica", cost: 260000, upkeep: 400, gen: 300, cap: 200, batCap: 0, unlockLevel: 7, hotkey: "8", desc: "300 MW estáveis. Só pode ser erguida sobre montanhas.", zone: false, color: "#ff5a3c" },
  nuclear: { kind: "nuclear", name: "Nuclear", cost: 600000, upkeep: 2500, gen: 1000, cap: 300, batCap: 0, unlockLevel: 9, hotkey: "9", desc: "1000 MW. O coração de um império energético.", zone: false, color: "#8fffdd" },
  resid: { kind: "resid", name: "Zona Residencial", cost: 10000, upkeep: 60, gen: 0, cap: 0, batCap: 0, unlockLevel: 1, hotkey: "Q", desc: "Casas que crescem com energia: 3 → 150 MW de consumo.", zone: true, color: "#ffd166" },
  commer: { kind: "commer", name: "Zona Comercial", cost: 18000, upkeep: 120, gen: 0, cap: 0, batCap: 0, unlockLevel: 3, hotkey: "W", desc: "Comércio paga 50% mais por MWh. Cresce rápido.", zone: true, color: "#66d9ff" },
};
export const TOOL_ORDER: StructKind[] = ["pole", "solar", "wind", "battery", "thermal", "hydro", "indus", "geothermal", "nuclear", "resid", "commer"];

export const ZONE_LEVELS: Record<"resid" | "commer" | "indus", { demand: number[]; price: number; pop: number[]; names: string[] }> = {
  resid: { demand: [3, 8, 18, 40, 80, 150], price: 320, pop: [400, 1500, 5000, 15000, 40000, 90000], names: ["Casa Pequena", "Casa Média", "Casa Grande", "Condomínio", "Prédio", "Complexo Urbano"] },
  commer: { demand: [8, 20, 45, 90, 160, 280], price: 480, pop: [200, 800, 3000, 9000, 20000, 45000], names: ["Loja", "Mercado", "Galeria", "Shopping", "Centro Comercial", "Mega Shopping"] },
  indus: { demand: [30, 30, 30, 30, 30, 30], price: 750, pop: [800, 800, 800, 800, 800, 800], names: ["Indústria", "Indústria", "Indústria", "Indústria", "Indústria", "Indústria"] },
};
export const GROWTH_NEED = [0, 80, 200, 400, 750, 1300]; // horas abastecida p/ subir do nível L→L+1

export const LEVEL_TITLES = ["", "Pequeno Operador", "Eletricista", "Empreiteiro", "Empresa Local", "Empresa Regional", "Distribuidora", "Companhia Energética", "Magnata da Energia", "Gigante Nacional", "Império Energético"];
export const xpForLevel = (n: number) => 400 * n * n;

export const WEATHER_INFO: Record<WeatherKind, { name: string; icon: "sun" | "rain" | "storm" | "heat" | "drought" | "wind"; solar: number; windT: [number, number]; temp: number; color: string }> = {
  clear: { name: "Ensolarado", icon: "sun", solar: 1, windT: [55, 85], temp: 24, color: "#ffd166" },
  rain: { name: "Chuva", icon: "rain", solar: 0.5, windT: [45, 65], temp: 18, color: "#66a3ff" },
  storm: { name: "Temporal", icon: "storm", solar: 0.25, windT: [85, 105], temp: 17, color: "#b18cff" },
  heat: { name: "Onda de Calor", icon: "heat", solar: 1.05, windT: [20, 35], temp: 38, color: "#ff6a3c" },
  drought: { name: "Seca", icon: "drought", solar: 1.1, windT: [30, 45], temp: 32, color: "#e0a23c" },
  windy: { name: "Ventania", icon: "wind", solar: 0.9, windT: [110, 140], temp: 20, color: "#7dffd0" },
};

// ---------------- pesquisa ----------------
export interface TechDef {
  id: string;
  name: string;
  cost: number;
  hours: number;
  group: "GERAÇÃO" | "REDE" | "ARMAZENAMENTO" | "MERCADO";
  desc: string;
  req: string | null;
}
export const TECHS: TechDef[] = [
  { id: "solar1", name: "Painel Eficiente", cost: 60000, hours: 36, group: "GERAÇÃO", desc: "+30% produção solar", req: null },
  { id: "solar2", name: "Painel Avançado", cost: 180000, hours: 72, group: "GERAÇÃO", desc: "+30% produção solar", req: "solar1" },
  { id: "wind1", name: "Pás Aerodinâmicas", cost: 80000, hours: 40, group: "GERAÇÃO", desc: "+30% produção eólica", req: null },
  { id: "hydro1", name: "Turbinas Kaplan", cost: 150000, hours: 60, group: "GERAÇÃO", desc: "+25% produção hidrelétrica", req: null },
  { id: "grid1", name: "Linhas Reforçadas", cost: 70000, hours: 36, group: "REDE", desc: "+50% capacidade dos postes", req: null },
  { id: "grid2", name: "Superlinhas", cost: 220000, hours: 80, group: "REDE", desc: "+50% capacidade dos postes", req: "grid1" },
  { id: "grid3", name: "Smart Grid", cost: 500000, hours: 120, group: "REDE", desc: "+15% receita de energia", req: "grid2" },
  { id: "bat1", name: "Bateria Avançada", cost: 120000, hours: 48, group: "ARMAZENAMENTO", desc: "+60% capacidade de baterias", req: null },
  { id: "bat2", name: "Mega Bateria", cost: 300000, hours: 96, group: "ARMAZENAMENTO", desc: "+60% capacidade de baterias", req: "bat1" },
  { id: "price1", name: "Tarifa Premium", cost: 100000, hours: 40, group: "MERCADO", desc: "+15% preço de venda", req: null },
  { id: "price2", name: "Mercado Livre", cost: 250000, hours: 80, group: "MERCADO", desc: "+15% preço de venda", req: "price1" },
  { id: "growth1", name: "Urbanismo", cost: 90000, hours: 48, group: "MERCADO", desc: "+40% crescimento das zonas", req: null },
];

// ---------------- conquistas / objetivos ----------------
export interface AchievementDef { id: string; name: string; desc: string; check: (s: GameState) => boolean }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "mw1", name: "Primeiro Megawatt", desc: "Entregue energia pela primeira vez.", check: (s) => s.stats.deliveredTotal > 0 },
  { id: "mil1", name: "Primeiro Milhão", desc: "Acumule R$ 1.000.000.", check: (s) => s.money >= 1e6 },
  { id: "mil10", name: "Dez Milhões", desc: "Acumule R$ 10.000.000.", check: (s) => s.money >= 1e7 },
  { id: "city", name: "Cidade Iluminada", desc: "Leve uma zona ao nível Prédio (5).", check: (s) => s.tiles.some((t) => t.struct && BUILDINGS[t.struct.kind].zone && t.struct.level >= 5) },
  { id: "hydroM", name: "Mestre da Hidrelétrica", desc: "Construa uma hidrelétrica.", check: (s) => s.stats.hydroBuilt > 0 },
  { id: "windK", name: "Rei dos Ventos", desc: "Construa 8 turbinas eólicas.", check: (s) => s.stats.windBuilt >= 8 },
  { id: "sunL", name: "Senhor do Sol", desc: "Construa 10 fazendas solares.", check: (s) => s.stats.solarBuilt >= 10 },
  { id: "zero", name: "Zero Apagões", desc: "Passe 30 dias sem apagão.", check: (s) => s.stats.cleanHours >= 30 * 24 },
  { id: "grid5", name: "Rede Nacional", desc: "Desbloqueie as 5 regiões.", check: (s) => s.regions.every((r) => r.unlocked) },
  { id: "nuclear", name: "Energia Infinita", desc: "Construa uma usina nuclear.", check: (s) => (s.stats.built["nuclear"] || 0) > 0 },
  { id: "rep90", name: "Confiança Total", desc: "Alcance 90 de reputação.", check: (s) => s.rep >= 90 },
  { id: "empire", name: "Império Energético", desc: "Alcance o nível 10.", check: (s) => s.level >= 10 },
];
export interface GoalDef { id: string; name: string; desc: string; reward: number; check: (s: GameState, d: Derived) => boolean }
export const GOALS: GoalDef[] = [
  { id: "g1", name: "Primeira Conexão", desc: "Entregue energia a qualquer zona.", reward: 15000, check: (_s, d) => d.delivered > 0.5 },
  { id: "g2", name: "Rede Crescente", desc: "Alcance 150 MW de geração instalada.", reward: 40000, check: (_s, d) => d.installedCap >= 150 },
  { id: "g3", name: "Cem Mil Habitantes", desc: "Atenda 100.000 de população.", reward: 120000, check: (_s, d) => d.population >= 100000 },
  { id: "g4", name: "Força das Águas", desc: "Construa sua primeira hidrelétrica.", reward: 150000, check: (s) => s.stats.hydroBuilt > 0 },
  { id: "g5", name: "Estabilidade", desc: "Passe 30 dias sem apagão.", reward: 250000, check: (s) => s.stats.cleanHours >= 30 * 24 },
  { id: "g6", name: "Milionário", desc: "Alcance R$ 1.000.000 em caixa.", reward: 200000, check: (s) => s.money >= 1e6 },
  { id: "g7", name: "Expansão Total", desc: "Desbloqueie as 5 regiões do mapa.", reward: 1000000, check: (s) => s.regions.every((r) => r.unlocked) },
  { id: "g8", name: "Domínio Nacional", desc: "Alcance 5.000 MW instalados.", reward: 2000000, check: (_s, d) => d.installedCap >= 5000 },
];

export const VICTORIES: { id: string; name: string; desc: string }[] = [
  { id: "economic", name: "Domínio Econômico", desc: "Acumule R$ 10.000.000 em caixa." },
  { id: "energy", name: "Domínio Energético", desc: "Produza 5.000 MW de geração instalada." },
  { id: "territory", name: "Domínio Territorial", desc: "Controle todas as 5 regiões." },
  { id: "renewable", name: "Domínio Renovável", desc: "≥ 80% da geração renovável com 1.500 MW+." },
  { id: "tech", name: "Domínio Tecnológico", desc: "Desbloqueie toda a árvore tecnológica." },
];

// ---------------- RNG ----------------
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const idx = (s: GameState, x: number, y: number) => y * s.cols + x;
const inBounds = (s: GameState, x: number, y: number) => x >= 0 && y >= 0 && x < s.cols && y < s.rows;
export const tileAt = (s: GameState, x: number, y: number): Tile | null => (inBounds(s, x, y) ? s.tiles[y * s.cols + x] : null);
export const neighbors4 = (s: GameState, i: number): number[] => {
  const x = i % s.cols;
  const y = Math.floor(i / s.cols);
  const out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < s.cols - 1) out.push(i + 1);
  if (y > 0) out.push(i - s.cols);
  if (y < s.rows - 1) out.push(i + s.cols);
  return out;
};

const CITY_NAMES = ["Vila Aurora", "Vila Sol", "Recanto Verde", "Campos Dourados", "Vila Esperança", "Boa Vista", "Vale do Aço", "Porto Franco", "Nova Prata", "São Cristóvão", "Serra Alta", "Águas Claras", "Beira-Mar", "Porto Azul", "Costa Dourada"];

function regionOf(x: number, y: number): number {
  for (let r = 0; r < REGION_RECTS.length; r++) {
    const rc = REGION_RECTS[r];
    if (x >= rc.x && x < rc.x + rc.w && y >= rc.y && y < rc.y + rc.h) return r;
  }
  return 0;
}

export function newGame(): GameState {
  const rng = mulberry32(1337);
  const s: GameState = {
    cols: COLS,
    rows: ROWS,
    tiles: [],
    money: 60000,
    rep: 50,
    xp: 0,
    level: 1,
    hour: 8,
    hourAcc: 0,
    speed: 1,
    wind: 70,
    windTarget: 70,
    temp: 24,
    weather: { kind: "clear", daysLeft: 3 },
    batCharge: 0,
    stats: { deliveredTotal: 0, revenueTotal: 0, blackoutHours: 0, cleanHours: 0, built: {}, hydroBuilt: 0, windBuilt: 0, solarBuilt: 0, polesBuilt: 0, zonesLit: 0, contractsDone: 0, bestStability: 0 },
    alerts: [],
    popups: [],
    particles: [],
    shake: 0,
    contracts: [],
    offers: [],
    nextOfferDay: 3,
    indDemand: 0,
    research: { done: [], active: null, progress: 0 },
    achievements: [],
    goalsDone: [],
    rivals: [
      { id: 0, name: "ELECTRA", cap: 400, color: "#ff5a8a", buyCost: 1500000, bought: false },
      { id: 1, name: "VOLTEX", cap: 900, color: "#b18cff", buyCost: 3500000, bought: false },
      { id: 2, name: "NOVA POWER", cap: 1600, color: "#66d9ff", buyCost: 6500000, bought: false },
    ],
    regions: REGION_INFO.map((r, i) => ({ unlocked: i === 0, cost: r.cost, repReq: r.repReq })),
    flags: { blackout: false, crisis: false, overload: false, gameOver: null, victory: null, victoryShown: [] },
    powered: new Uint8Array(COLS * ROWS),
    derived: emptyDerived(),
    alertSeq: 1,
    contractSeq: 1,
    crisisSince: -1,
  };

  // terreno base
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const r = regionOf(x, y);
      s.tiles.push({ terrain: "grass", region: r, locked: r > 0, variant: Math.floor(rng() * 4), struct: null });
    }
  }
  // rio principal (serpenteia entre R0/R1/R2)
  for (let y = 0; y < ROWS; y++) {
    const x = 13 + Math.round(Math.sin(y * 0.55) * 2);
    const t = s.tiles[idx(s, x, y)];
    t.terrain = "river";
    t.variant = Math.floor(rng() * 4);
  }
  // afluente da serra (R3)
  for (let x = 26; x >= 15; x--) {
    const y = 5 + Math.round(Math.sin(x * 0.8) * 1);
    const t = s.tiles[idx(s, x, y)];
    t.terrain = "river";
  }
  // lago na costa (R4)
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const t = s.tiles[idx(s, 25 + dx, 12 + dy)];
      t.terrain = "lake";
    }
  // montanhas na serra (R3)
  for (let y = 0; y < 9; y++)
    for (let x = 23; x < COLS; x++) {
      const n = rng();
      if (n > 0.68 || y === 0) s.tiles[idx(s, x, y)].terrain = "mountain";
    }
  // florestas esparsas
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(rng() * COLS);
    const y = Math.floor(rng() * ROWS);
    const t = s.tiles[idx(s, x, y)];
    if (t.terrain === "grass") t.terrain = "forest";
  }

  // cidades iniciais
  const cities: [number, number, number, number][] = [
    [0, 2, 5, 1], [0, 5, 12, 1], [0, 3, 16, 1],
    [1, 11, 4, 2], [1, 10, 14, 1],
    [2, 18, 3, 2], [2, 21, 6, 3], [2, 17, 12, 2], [2, 20, 15, 2],
    [3, 24, 3, 2], [3, 27, 7, 2],
    [4, 24, 11, 2], [4, 28, 13, 2], [4, 25, 16, 3],
  ];
  cities.forEach(([r, x, y, lv], ci) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const t = tileAt(s, x + dx, y + dy);
        if (t && t.terrain !== "river" && t.terrain !== "lake") t.terrain = "grass";
      }
    const t = s.tiles[idx(s, x, y)];
    t.terrain = "grass";
    t.struct = { kind: "resid", level: lv, growth: 0, satisfaction: 60, wasPowered: false, ratio: 0, delivered: 0, city: true, name: CITY_NAMES[ci % CITY_NAMES.length], builtDay: 1 };
    void r;
  });

  addAlert(s, "green", "Bem-vindo à SOLINERGY. Construa uma Fazenda Solar.");
  addAlert(s, "blue", "Dica: ligue a usina às vilas com Postes (adjacência).");
  addAlert(s, "amber", "Zonas sem conexão não pagam. Expanda a rede!");
  computeTick(s);
  return s;
}

function emptyDerived(): Derived {
  return { supply: 0, demand: 0, delivered: 0, capacity: 0, installedCap: 0, gridPct: 1, stability: 1, renewable: 0, population: 0, zonesConnected: 0, zonesTotal: 0, zonesDark: 0, netPerDay: 0, batPct: 0, batMW: 0, compCount: 0 };
}

export function addAlert(s: GameState, sev: Alert["sev"], text: string) {
  s.alerts.unshift({ id: s.alertSeq++, sev, text, day: dayOf(s), born: s.hour });
  if (s.alerts.length > 9) s.alerts.pop();
}
export const dayOf = (s: GameState) => Math.floor(s.hour / 24) + 1;
export const hourOfDay = (s: GameState) => Math.floor(s.hour % 24);

export function popup(s: GameState, i: number, text: string, color: string) {
  const x = (i % s.cols) * TILE + TILE / 2;
  const y = Math.floor(i / s.cols) * TILE;
  s.popups.push({ x, y, text, color, life: 1.6 });
  if (s.popups.length > 40) s.popups.shift();
}
export function sparks(s: GameState, i: number, color: string, n = 10) {
  const x = (i % s.cols) * TILE + TILE / 2;
  const y = Math.floor(i / s.cols) * TILE + TILE / 2;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2;
    const v = 20 + Math.random() * 60;
    s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.7, maxLife: 0.7, color, size: 2 + Math.random() * 2, grav: 160 });
  }
  if (s.particles.length > 350) s.particles.splice(0, s.particles.length - 350);
}

// ---------------- multiplicadores de pesquisa ----------------
export function techMults(s: GameState) {
  const d = s.research.done;
  const has = (id: string) => d.includes(id);
  return {
    solar: (has("solar1") ? 1.3 : 1) * (has("solar2") ? 1.3 : 1),
    wind: has("wind1") ? 1.3 : 1,
    hydro: has("hydro1") ? 1.25 : 1,
    cap: (has("grid1") ? 1.5 : 1) * (has("grid2") ? 1.5 : 1),
    price: (has("price1") ? 1.15 : 1) * (has("price2") ? 1.15 : 1) * (has("grid3") ? 1.15 : 1),
    bat: (has("bat1") ? 1.6 : 1) * (has("bat2") ? 1.6 : 1),
    growth: has("growth1") ? 1.4 : 1,
  };
}

export const daylightFactor = (h: number) => {
  const x = (h - 6) / 12;
  if (x <= 0 || x >= 1) return 0;
  return Math.pow(Math.sin(x * Math.PI), 1.15);
};

function plantOutput(s: GameState, t: Tile, m: ReturnType<typeof techMults>): number {
  const st = t.struct;
  if (!st) return 0;
  const def = BUILDINGS[st.kind];
  const reg = REGION_INFO[t.region];
  const w = s.weather.kind;
  switch (st.kind) {
    case "solar":
      return def.gen * daylightFactor(s.hour % 24) * WEATHER_INFO[w].solar * m.solar * reg.solarMult;
    case "wind":
      return Math.min(def.gen * 1.3, def.gen * (s.wind / 100) * m.wind * reg.windMult);
    case "hydro":
      return def.gen * (w === "drought" ? 0.35 : 1) * m.hydro;
    case "thermal":
      return def.gen;
    case "geothermal":
      return def.gen;
    case "nuclear":
      return def.gen;
    default:
      return 0;
  }
}

function zoneDemand(s: GameState, st: Struct): number {
  const kind = st.kind as "resid" | "commer" | "indus";
  const base = ZONE_LEVELS[kind].demand[Math.min(st.level, 6) - 1];
  const heat = s.weather.kind === "heat" ? 1.45 : 1;
  return base * heat;
}

// ---------------- cálculo principal ----------------
export function computeTick(s: GameState) {
  const m = techMults(s);
  s.powered.fill(0);
  let totalSupply = 0;
  let renewSupply = 0;
  let installedCap = 0;
  let batCount = 0;

  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    if (!t.struct || t.locked) continue;
    const out = plantOutput(s, t, m);
    if (out > 0 || BUILDINGS[t.struct.kind].gen > 0) {
      totalSupply += out;
      installedCap += BUILDINGS[t.struct.kind].gen;
      if (["solar", "wind", "hydro", "geothermal"].includes(t.struct.kind)) renewSupply += out;
    }
    if (t.struct.kind === "battery") batCount++;
  }

  // componentes de rede (postes + usinas conduzem; baterias tb)
  const comp = new Int32Array(s.tiles.length).fill(-1);
  const comps: { supply: number; cap: number; demand: number; bat: number }[] = [];
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    if (comp[i] !== -1 || !t.struct || t.locked) continue;
    const k = t.struct.kind;
    const conducts = k === "pole" || k === "battery" || BUILDINGS[k].gen > 0;
    if (!conducts) continue;
    const cid = comps.length;
    comps.push({ supply: 0, cap: 0, demand: 0, bat: 0 });
    const stack = [i];
    comp[i] = cid;
    while (stack.length) {
      const cur = stack.pop()!;
      const ct = s.tiles[cur];
      const ck = ct.struct!.kind;
      const capMult = m.cap;
      if (ck === "pole") {
        comps[cid].cap += BUILDINGS.pole.cap * capMult;
        s.powered[cur] = 1;
      } else if (ck === "battery") {
        comps[cid].cap += BUILDINGS.battery.cap * capMult;
        comps[cid].bat++;
        s.powered[cur] = 1;
      } else {
        comps[cid].cap += BUILDINGS[ck].cap * capMult;
        comps[cid].supply += plantOutput(s, ct, m);
        s.powered[cur] = 1;
      }
      for (const n of neighbors4(s, cur)) {
        if (comp[n] !== -1) continue;
        const nt = s.tiles[n];
        if (!nt.struct || nt.locked) continue;
        const nk = nt.struct.kind;
        if (nk === "pole" || nk === "battery" || BUILDINGS[nk].gen > 0) {
          comp[n] = cid;
          stack.push(n);
        }
      }
    }
  }

  // zonas conectam-se ao melhor componente adjacente
  let totalDemand = s.indDemand;
  const zoneTiles: { i: number; cid: number; demand: number }[] = [];
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    if (!t.struct || t.locked || !BUILDINGS[t.struct.kind].zone) continue;
    const dem = zoneDemand(s, t.struct);
    totalDemand += dem;
    let best = -1;
    let bestScore = -1;
    for (const n of neighbors4(s, i)) {
      const nt = s.tiles[n];
      if (!nt.struct || nt.locked) continue;
      const nk = nt.struct.kind;
      const conducts = nk === "pole" || nk === "battery" || BUILDINGS[nk].gen > 0;
      if (!conducts) continue;
      const cid = comp[n];
      if (cid === -1) continue;
      const c = comps[cid];
      const score = Math.min(c.supply, c.cap) - c.demand;
      if (score > bestScore) {
        bestScore = score;
        best = cid;
      }
    }
    if (best !== -1) comps[best].demand += dem;
    zoneTiles.push({ i, cid: best, demand: dem });
  }

  // baterias (pool global)
  const batCapTotal = batCount * BUILDINGS.battery.batCap * m.bat;
  const batRate = batCount * 150;
  let batFlow = 0; // + carrega, - descarrega (MW)
  if (totalSupply > totalDemand && batCount > 0) {
    const charge = Math.min(totalSupply - totalDemand, batRate, Math.max(0, batCapTotal - s.batCharge));
    s.batCharge += charge;
    batFlow = charge;
  } else if (totalSupply < totalDemand && s.batCharge > 0 && batCount > 0) {
    const discharge = Math.min(totalDemand - totalSupply, batRate, s.batCharge);
    s.batCharge -= discharge;
    batFlow = -discharge;
  }
  s.batCharge = Math.max(0, Math.min(s.batCharge, Math.max(batCapTotal, 0.001)));
  const effSupply = totalSupply - Math.max(0, batFlow) + Math.max(0, -batFlow);
  const globalScale = totalSupply > 0 ? Math.max(0, Math.min(1.0001, effSupply / totalSupply)) : 0;
  const discharge = Math.max(0, -batFlow); // MW saindo das baterias
  const batDemandSum = comps.reduce((a, c) => a + (c.bat > 0 ? c.demand : 0), 0);

  // entrega por zona
  let delivered = 0;
  let zonesConnected = 0;
  let zonesDark = 0;
  let zonesTotal = 0;
  let revenue = 0;
  let population = 0;
  let capConnected = 0;
  let demandConnected = 0;
  const priceMult = m.price * (0.85 + s.rep / 250);

  for (const z of zoneTiles) {
    const st = s.tiles[z.i].struct!;
    zonesTotal++;
    let ratio = 0;
    if (z.cid !== -1) {
      const c = comps[z.cid];
      const batShare = c.bat > 0 && batDemandSum > 0 ? discharge * (c.demand / batDemandSum) : 0;
      const avail = Math.min(c.supply * globalScale + batShare, c.cap);
      // racionamento justo: cada zona do componente recebe a mesma fração
      ratio = avail <= 0 ? 0 : c.demand > 0 ? Math.min(1, avail / c.demand) : 1;
      zonesConnected++;
      if (c.demand > 0) {
        capConnected += c.cap;
        demandConnected += c.demand;
      }
    }
    const dlv = z.demand * ratio;
    delivered += dlv;
    st.delivered = dlv;
    st.ratio = ratio;
    if (ratio <= 0.02) {
      zonesDark++;
      s.powered[z.i] = z.cid === -1 ? 0 : 3;
    } else if (ratio < 0.995) s.powered[z.i] = 3;
    else s.powered[z.i] = 2;
    const kind = st.kind as "resid" | "commer" | "indus";
    const price = ZONE_LEVELS[kind].price * (st.city ? 1.1 : 1);
    revenue += (dlv * price * priceMult) / 24; // R$/MWh → receita horária
    population += ZONE_LEVELS[kind].pop[Math.min(st.level, 6) - 1];
  }

  // contratos industriais: paga se a rede atende demanda total
  const servedFrac = totalDemand > 0 ? Math.min(1, delivered / totalDemand) : 1;
  let indPay = 0;
  for (const c of s.contracts) if (c.type === "industry") indPay += (c.dailyPay / 24) * (servedFrac > 0.9 ? 1 : servedFrac);
  revenue += indPay;

  // manutenção
  let upkeep = 0;
  for (const t of s.tiles) if (t.struct && !t.locked) upkeep += BUILDINGS[t.struct.kind].upkeep;
  upkeep /= 24;

  const stability = totalDemand > 0 ? delivered / totalDemand : 1;
  const gridPct = demandConnected > 0 ? Math.min(1.5, capConnected / demandConnected) : 1;

  s.derived = {
    supply: totalSupply,
    demand: totalDemand,
    delivered,
    capacity: capConnected,
    installedCap,
    gridPct,
    stability,
    renewable: totalSupply > 0 ? renewSupply / totalSupply : 0,
    population,
    zonesConnected,
    zonesTotal,
    zonesDark,
    netPerDay: (revenue - upkeep) * 24,
    batPct: batCapTotal > 0 ? s.batCharge / batCapTotal : 0,
    batMW: -batFlow,
    compCount: comps.filter((c) => c.demand > 0 || c.supply > 0).length,
  };
}

// ---------------- tick por hora ----------------
export function advance(s: GameState, dtReal: number) {
  if (s.speed <= 0 || s.flags.gameOver) return;
  s.hourAcc += (dtReal / SECONDS_PER_HOUR) * s.speed;
  let guard = 0;
  while (s.hourAcc >= 1 && guard < 60) {
    s.hourAcc -= 1;
    s.hour += 1;
    tickHour(s);
    guard++;
  }
}

function tickHour(s: GameState) {
  const prevDay = dayOf(s);
  const m = techMults(s);
  computeTick(s);
  const d = s.derived;

  // vento suavizado
  const wInfo = WEATHER_INFO[s.weather.kind];
  s.windTarget = wInfo.windT[0] + ((Math.sin(s.hour * 0.37) + 1) / 2) * (wInfo.windT[1] - wInfo.windT[0]);
  s.wind = Math.max(15, Math.min(140, s.wind + (s.windTarget - s.wind) * 0.12 + (Math.random() - 0.5) * 6));
  const dayCurve = Math.sin(((s.hour % 24) - 6) / 24 * Math.PI * 2);
  s.temp = wInfo.temp + dayCurve * 4;

  // dinheiro
  const upkeepH = s.tiles.reduce((a, t) => a + (t.struct && !t.locked ? BUILDINGS[t.struct.kind].upkeep : 0), 0) / 24;
  const revH = d.delivered * 0 + d.netPerDay / 24 + 0; // netPerDay já inclui contratos e manutenção
  s.money += revH;
  if (d.delivered > 0) s.stats.revenueTotal += Math.max(0, revH);
  void upkeepH;

  // xp
  gainXp(s, d.delivered * 0.4);

  // crescimento / satisfação das zonas
  for (const t of s.tiles) {
    const st = t.struct;
    if (!st || !BUILDINGS[st.kind].zone || t.locked) continue;
    const dem = zoneDemand(s, st);
    const ratio = dem > 0 ? st.delivered / dem : 1;
    const growthMult = m.growth * (s.rep > 70 ? 1.25 : 1);
    if (ratio >= 0.95) {
      st.growth += 1 * growthMult;
      st.satisfaction = Math.min(100, st.satisfaction + 0.6);
    } else if (ratio >= 0.5) {
      st.growth += 0.25 * growthMult;
      st.satisfaction = Math.min(100, st.satisfaction + 0.1);
    } else if (ratio > 0.02) {
      st.growth = Math.max(0, st.growth - 0.4);
      st.satisfaction = Math.max(0, st.satisfaction - 0.5);
    } else {
      if (st.wasPowered) {
        st.growth = Math.max(0, st.growth - 1);
        st.satisfaction = Math.max(0, st.satisfaction - 1.2);
      }
    }
    st.wasPowered = ratio > 0.5;
    // subida de nível
    if (st.kind !== "indus" && st.level < 6 && st.growth >= GROWTH_NEED[st.level]) {
      st.growth = 0;
      st.level++;
      const zn = ZONE_LEVELS[st.kind as "resid" | "commer" | "indus"].names[st.level - 1];
      const label = st.city ? st.name : zn;
      addAlert(s, "orange", `${label} evoluiu: ${zn} (consumo ↑)`);
      popup(s, s.tiles.indexOf(t), "EVOLUIU!", "#ffb000");
      sparks(s, s.tiles.indexOf(t), "#ffd166", 14);
      gainXp(s, 60);
    }
    if (st.kind === "indus" && ratio < 0.5 && st.wasPowered) st.satisfaction = Math.max(0, st.satisfaction - 2);
  }

  // reputação
  if (d.zonesConnected > 0 || d.demand > 0) {
    if (d.stability >= 0.995) s.rep = Math.min(100, s.rep + 0.05);
    else if (d.stability >= 0.9) s.rep = Math.min(100, s.rep + 0.012);
    else if (d.stability >= 0.6) s.rep = Math.max(0, s.rep - 0.12);
    else s.rep = Math.max(0, s.rep - 0.4);
  }
  // zonas que perderam energia pesam mais
  for (const t of s.tiles) {
    const st = t.struct;
    if (st && BUILDINGS[st.kind].zone && !t.locked && st.wasPowered === false && st.ratio <= 0.02 && st.satisfaction < 30) s.rep = Math.max(0, s.rep - 0.01);
  }

  // estatísticas de apagão
  const isBlack = d.stability < 0.95 && d.demand > 1;
  if (isBlack) {
    s.stats.blackoutHours++;
    s.stats.cleanHours = 0;
  } else s.stats.cleanHours++;
  if (isBlack && !s.flags.blackout) {
    addAlert(s, "red", "APAGÕES NA REDE! Demanda acima da geração.");
    s.shake = Math.max(s.shake, 5);
  }
  if (!isBlack && s.flags.blackout) addAlert(s, "green", "Rede estabilizada. Fornecimento normalizado.");
  if (d.stability < 0.7 && !s.flags.crisis && d.demand > 1) {
    addAlert(s, "red", "CRISE ENERGÉTICA! Construa usinas AGORA.");
    s.shake = Math.max(s.shake, 8);
    s.crisisSince = s.hour;
  }
  if (d.stability >= 0.9 && s.flags.crisis) {
    addAlert(s, "green", "Crise superada. A rede respira de novo.");
    s.crisisSince = -1;
  }
  if (d.gridPct < 1 && d.demand > 1 && !s.flags.overload) addAlert(s, "amber", "RISCO DE SOBRECARGA: capacidade de transmissão insuficiente.");
  if (d.gridPct >= 1.05 && s.flags.overload) addAlert(s, "green", "Transmissão ampliada: sobrecarga afastada.");
  s.flags.blackout = isBlack;
  s.flags.crisis = d.stability < 0.7 && d.demand > 1;
  s.flags.overload = d.gridPct < 1 && d.demand > 1;
  if (d.stability > s.stats.bestStability && d.demand > 10) s.stats.bestStability = d.stability;

  // pesquisa
  if (s.research.active) {
    const tech = TECHS.find((t) => t.id === s.research.active)!;
    s.research.progress += 1;
    if (s.research.progress >= tech.hours) {
      s.research.done.push(tech.id);
      s.research.active = null;
      s.research.progress = 0;
      addAlert(s, "blue", `Pesquisa concluída: ${tech.name}`);
      gainXp(s, 600);
    }
  }

  // contratos ativos
  for (const c of [...s.contracts]) {
    if (c.type === "industry" && d.stability > 0.9) c.daysDone += 1 / 24;
  }

  s.stats.deliveredTotal += d.delivered;

  // virada de dia
  if (dayOf(s) !== prevDay) onNewDay(s);

  // limpeza de alertas antigos
  s.alerts = s.alerts.filter((a) => s.hour - a.born < 26);

  // conquistas e objetivos (a cada hora é barato o suficiente)
  checkAchievements(s);
  checkGoals(s);
  checkEndConditions(s);
}

function onNewDay(s: GameState) {
  const day = dayOf(s);

  // clima
  s.weather.daysLeft--;
  if (s.weather.daysLeft <= 0) {
    rollWeather(s);
  }
  // danos de tempestade/ventania no início do dia
  if (s.weather.kind === "storm" && Math.random() < 0.35) damagePoles(s, 1 + Math.floor(Math.random() * 3), "O temporal derrubou postes!");
  if (s.weather.kind === "windy" && Math.random() < 0.2) damagePoles(s, 1, "A ventania rompeu uma linha!");

  // contratos
  const d = s.derived;
  for (const c of [...s.contracts]) {
    if (c.type === "supply") {
      if (d.stability >= 0.95) {
        c.daysDone++;
        if (c.daysDone >= c.daysTotal) {
          s.contracts = s.contracts.filter((x) => x !== c);
          s.money += c.reward;
          s.rep = Math.min(100, s.rep + c.repReward);
          s.stats.contractsDone++;
          addAlert(s, "green", `Contrato cumprido: ${c.title} (+${fmtMoney(c.reward)})`);
          gainXp(s, 400);
        }
      } else {
        c.daysFail++;
        if (c.daysFail >= 3) {
          s.contracts = s.contracts.filter((x) => x !== c);
          s.rep = Math.max(0, s.rep - 6);
          addAlert(s, "red", `Contrato perdido: ${c.title} (−6 reputação)`);
        }
      }
    } else {
      if (d.stability <= 0.9) {
        c.daysFail++;
        if (c.daysFail >= 2) {
          s.contracts = s.contracts.filter((x) => x !== c);
          s.indDemand = Math.max(0, s.indDemand - c.mw);
          s.money -= c.penalty;
          s.rep = Math.max(0, s.rep - 6);
          addAlert(s, "red", `Indústria rompeu contrato! Multa de ${fmtMoney(c.penalty)}.`);
          s.shake = Math.max(s.shake, 6);
        }
      } else c.daysFail = 0;
      if (c.daysDone >= c.daysTotal) {
        s.contracts = s.contracts.filter((x) => x !== c);
        s.indDemand = Math.max(0, s.indDemand - c.mw);
        s.stats.contractsDone++;
        s.rep = Math.min(100, s.rep + c.repReward);
        addAlert(s, "green", `Contrato industrial concluído: ${c.title}`);
        gainXp(s, 400);
      }
    }
  }
  // novas ofertas
  if (day >= s.nextOfferDay && s.offers.length < 2) {
    s.offers.push(makeOffer(s));
    s.nextOfferDay = day + 3 + Math.floor(Math.random() * 3);
    addAlert(s, "green", "NOVO CONTRATO DISPONÍVEL — painel de contratos.");
  }
  // rivais crescem
  for (const r of s.rivals) if (!r.bought) r.cap *= 1.012 + Math.random() * 0.006;

  // autosave
  try {
    localStorage.setItem(SAVE_KEY, serialize(s));
  } catch {
    /* ignore */
  }
}

function rollWeather(s: GameState) {
  const day = dayOf(s);
  const roll = Math.random() * 100;
  let kind: WeatherKind = "clear";
  const heatW = Math.min(18, 6 + day * 0.15);
  const stormW = day > 8 ? 9 : 0;
  const droughtW = day > 12 ? 9 : 0;
  if (roll < 38) kind = "clear";
  else if (roll < 38 + 14) kind = "rain";
  else if (roll < 38 + 14 + stormW) kind = "storm";
  else if (roll < 38 + 14 + stormW + heatW) kind = "heat";
  else if (roll < 38 + 14 + stormW + heatW + droughtW) kind = "drought";
  else kind = "windy";
  const dur = kind === "drought" ? 4 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
  const prev = s.weather.kind;
  s.weather = { kind, daysLeft: dur };
  if (kind !== prev) {
    const info = WEATHER_INFO[kind];
    const sev = kind === "storm" || kind === "heat" || kind === "drought" ? "red" : kind === "windy" ? "blue" : "green";
    addAlert(s, sev, `Clima: ${info.name} (${dur} dias)`);
    if (kind === "storm") {
      damagePoles(s, 2 + Math.floor(Math.random() * 2), "TEMPORAL! Postes destruídos.");
      s.shake = Math.max(s.shake, 9);
    }
    if (kind === "heat") addAlert(s, "amber", "Calor extremo: consumo de energia +45%.");
    if (kind === "drought") addAlert(s, "amber", "Seca: hidrelétricas a 35% da capacidade.");
  }
}

function damagePoles(s: GameState, n: number, msg: string) {
  const poles: number[] = [];
  s.tiles.forEach((t, i) => {
    if (t.struct && t.struct.kind === "pole") poles.push(i);
  });
  let destroyed = 0;
  while (n > 0 && poles.length > 0) {
    const pi = Math.floor(Math.random() * poles.length);
    const i = poles.splice(pi, 1)[0];
    s.tiles[i].struct = null;
    sparks(s, i, "#ffdd66", 16);
    destroyed++;
    n--;
  }
  if (destroyed > 0) {
    addAlert(s, "red", `${msg} (${destroyed} destruído${destroyed > 1 ? "s" : ""})`);
    s.shake = Math.max(s.shake, 7);
  }
}

function makeOffer(s: GameState): Contract {
  const id = s.contractSeq++;
  const repBonus = 1 + s.rep / 100;
  if (Math.random() < 0.5) {
    const days = 4 + Math.floor(Math.random() * 4);
    const reward = Math.round((40000 + days * 18000) * repBonus);
    return { id, type: "supply", title: "Prefeitura — estabilidade", desc: `Mantenha a rede ≥ 95% por ${days} dias seguidos.`, daysTotal: days, daysDone: 0, daysFail: 0, mw: 0, reward, dailyPay: 0, penalty: 0, repReward: 5 };
  }
  const mw = 30 + Math.floor(Math.random() * 6) * 15;
  const days = 8 + Math.floor(Math.random() * 5);
  return { id, type: "industry", title: "Parque industrial", desc: `Forneça ${mw} MW constantes por ${days} dias.`, daysTotal: days, daysDone: 0, daysFail: 0, mw, reward: 0, dailyPay: Math.round(mw * 190 * repBonus), penalty: Math.round(mw * 320), repReward: 6 };
}

function gainXp(s: GameState, amount: number) {
  s.xp += amount;
  let leveled = false;
  while (s.xp >= xpForLevel(s.level + 1) && s.level < 30) {
    s.level++;
    leveled = true;
  }
  if (leveled) {
    const title = LEVEL_TITLES[Math.min(s.level, LEVEL_TITLES.length - 1)];
    addAlert(s, "blue", `NÍVEL ${s.level} — ${title}! Novas construções liberadas.`);
    s.rep = Math.min(100, s.rep + 2);
  }
}

function checkAchievements(s: GameState) {
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.check(s)) {
      s.achievements.push(a.id);
      addAlert(s, "amber", `CONQUISTA: ${a.name}`);
      s.money += 25000;
    }
  }
}
function checkGoals(s: GameState) {
  for (const g of GOALS) {
    if (!s.goalsDone.includes(g.id) && g.check(s, s.derived)) {
      s.goalsDone.push(g.id);
      s.money += g.reward;
      gainXp(s, 300);
      addAlert(s, "amber", `OBJETIVO CUMPRIDO: ${g.name} (+${fmtMoney(g.reward)})`);
    }
  }
}

function checkEndConditions(s: GameState) {
  if (s.rep <= 0 && !s.flags.gameOver) {
    s.flags.gameOver = "rep";
    return;
  }
  if (s.money < -100000 && !s.flags.gameOver) {
    s.flags.gameOver = "bankrupt";
    return;
  }
  const d = s.derived;
  const wins: [string, boolean][] = [
    ["economic", s.money >= 1e7],
    ["energy", d.installedCap >= 5000],
    ["territory", s.regions.every((r) => r.unlocked)],
    ["renewable", d.installedCap >= 1500 && d.renewable >= 0.8],
    ["tech", s.research.done.length >= TECHS.length],
  ];
  for (const [id, ok] of wins) {
    if (ok && !s.flags.victoryShown.includes(id)) {
      s.flags.victoryShown.push(id);
      s.flags.victory = id;
      addAlert(s, "amber", `VITÓRIA: ${VICTORIES.find((v) => v.id === id)?.name}`);
    }
  }
}

// ---------------- ações do jogador ----------------
export function canPlace(s: GameState, i: number, kind: StructKind): { ok: boolean; cost: number; reason: string } {
  const t = s.tiles[i];
  if (t.locked) return { ok: false, cost: 0, reason: "Região bloqueada — expanda primeiro" };
  if (t.struct) return { ok: false, cost: 0, reason: "Tile ocupado" };
  const def = BUILDINGS[kind];
  let cost = def.cost;
  if (def.unlockLevel > s.level) return { ok: false, cost, reason: `Requer nível ${def.unlockLevel}` };
  if (t.terrain === "mountain" && kind !== "geothermal") return { ok: false, cost, reason: "Montanha: só geotérmica" };
  if (kind === "geothermal" && t.terrain !== "mountain") return { ok: false, cost, reason: "Exige montanha" };
  if ((t.terrain === "river" || t.terrain === "lake") && kind !== "pole") return { ok: false, cost, reason: "Água: apenas postes (ponte)" };
  if (kind === "hydro") {
    const near = neighbors4(s, i).some((n) => {
      const tt = s.tiles[n];
      return tt.terrain === "river" || tt.terrain === "lake";
    });
    if (!near) return { ok: false, cost, reason: "Hidrelétrica exige rio/lago adjacente" };
    cost += 20000;
  }
  if (t.terrain === "forest") cost += kind === "pole" ? 500 : 2000;
  if (t.terrain === "river" || t.terrain === "lake") cost += 1000;
  if (s.money < cost) return { ok: false, cost, reason: "Dinheiro insuficiente" };
  return { ok: true, cost, reason: "" };
}

export function place(s: GameState, i: number, kind: StructKind): boolean {
  const chk = canPlace(s, i, kind);
  if (!chk.ok) return false;
  s.money -= chk.cost;
  const isZone = BUILDINGS[kind].zone;
  s.tiles[i].struct = { kind, level: 1, growth: 0, satisfaction: 50, wasPowered: false, ratio: 0, delivered: 0, city: false, name: "", builtDay: dayOf(s) };
  s.stats.built[kind] = (s.stats.built[kind] || 0) + 1;
  if (kind === "pole") s.stats.polesBuilt++;
  if (kind === "hydro") s.stats.hydroBuilt++;
  if (kind === "wind") s.stats.windBuilt++;
  if (kind === "solar") s.stats.solarBuilt++;
  gainXp(s, chk.cost / 50);
  sparks(s, i, isZone ? "#ffd166" : "#7dffb5", 10);
  popup(s, i, `-${fmtMoney(chk.cost)}`, "#ff8ba0");
  computeTick(s);
  return true;
}

export function demolish(s: GameState, i: number): boolean {
  const t = s.tiles[i];
  if (!t.struct || t.locked) return false;
  if (t.struct.city) return false;
  const refund = Math.floor(BUILDINGS[t.struct.kind].cost * 0.5);
  s.money += refund;
  s.tiles[i].struct = null;
  sparks(s, i, "#ff6a3c", 14);
  popup(s, i, `+${fmtMoney(refund)}`, "#7dffb5");
  computeTick(s);
  return true;
}

export function invest(s: GameState, i: number): boolean {
  const t = s.tiles[i];
  if (!t.struct || !BUILDINGS[t.struct.kind].zone || t.struct.kind === "indus" || t.struct.level >= 6) return false;
  const cost = 8000 * t.struct.level;
  if (s.money < cost) return false;
  s.money -= cost;
  t.struct.growth += 60;
  popup(s, i, "INVESTIMENTO", "#66d9ff");
  sparks(s, i, "#66d9ff", 8);
  return true;
}

export function unlockRegion(s: GameState, r: number): boolean {
  const reg = s.regions[r];
  if (!reg || reg.unlocked) return false;
  if (s.money < reg.cost || s.rep < reg.repReq) return false;
  s.money -= reg.cost;
  reg.unlocked = true;
  for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].region === r) s.tiles[i].locked = false;
  addAlert(s, "orange", `REGIÃO DESBLOQUEADA: ${REGION_INFO[r].name}!`);
  gainXp(s, 500);
  s.shake = Math.max(s.shake, 4);
  computeTick(s);
  return true;
}

export function acceptOffer(s: GameState, id: number) {
  const o = s.offers.find((x) => x.id === id);
  if (!o) return;
  s.offers = s.offers.filter((x) => x !== o);
  s.contracts.push(o);
  if (o.type === "industry") s.indDemand += o.mw;
  addAlert(s, "green", `Contrato aceito: ${o.title}`);
}
export function declineOffer(s: GameState, id: number) {
  s.offers = s.offers.filter((x) => x.id !== id);
}

export function startResearch(s: GameState, id: string): boolean {
  const tech = TECHS.find((t) => t.id === id);
  if (!tech || s.research.active) return false;
  if (s.research.done.includes(id)) return false;
  if (tech.req && !s.research.done.includes(tech.req)) return false;
  if (s.money < tech.cost) return false;
  s.money -= tech.cost;
  s.research.active = id;
  s.research.progress = 0;
  addAlert(s, "blue", `Pesquisa iniciada: ${tech.name}`);
  return true;
}

export function buyRival(s: GameState, id: number): boolean {
  const r = s.rivals.find((x) => x.id === id);
  if (!r || r.bought || s.money < r.buyCost) return false;
  s.money -= r.buyCost;
  r.bought = true;
  s.rep = Math.min(100, s.rep + 8);
  gainXp(s, 1200);
  addAlert(s, "amber", `AQUISIÇÃO: ${r.name} agora é da SOLINERGY! (+8 reputação)`);
  s.shake = Math.max(s.shake, 4);
  return true;
}

export function marketShare(s: GameState): number {
  const rivalsCap = s.rivals.filter((r) => !r.bought).reduce((a, r) => a + r.cap, 0);
  const total = s.derived.installedCap + rivalsCap;
  return total > 0 ? s.derived.installedCap / total : 1;
}

// ---------------- salvar / carregar ----------------
export function serialize(s: GameState): string {
  const { particles, popups, ...rest } = s;
  void particles;
  void popups;
  return JSON.stringify({ v: 1, s: { ...rest, particles: [], popups: [], powered: Array.from(s.powered), shake: 0 } });
}
export function deserialize(raw: string): GameState | null {
  try {
    const data = JSON.parse(raw);
    if (data.v !== 1) return null;
    const s = data.s as GameState;
    s.powered = new Uint8Array(s.powered as unknown as number[]);
    s.particles = [];
    s.popups = [];
    computeTick(s);
    return s;
  } catch {
    return null;
  }
}
export function hasSave(): boolean {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}
export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

// ---------------- formatação ----------------
export function fmtMoney(n: number): string {
  const neg = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1e9) return `${neg}R$ ${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${neg}R$ ${(a / 1e6).toFixed(2)}M`;
  if (a >= 10000) return `${neg}R$ ${(a / 1e3).toFixed(1)}k`;
  return `${neg}R$ ${Math.round(a)}`;
}
export const fmtMW = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(2)} GW` : `${Math.round(n)} MW`);
export const fmtInt = (n: number) => Math.round(n).toLocaleString("pt-BR");
export const fmtPct = (n: number) => `${Math.round(n * 100)}%`;

// ---------------- info de tile p/ UI ----------------
export function tileInfo(s: GameState, i: number) {
  const t = s.tiles[i];
  const terrNames: Record<Terrain, string> = { grass: "Campo", forest: "Floresta", mountain: "Montanha", river: "Rio", lake: "Lago" };
  const lines: string[] = [terrNames[t.terrain], REGION_INFO[t.region].name];
  if (t.locked) lines.push("BLOQUEADA");
  const st = t.struct;
  if (st) {
    const def = BUILDINGS[st.kind];
    if (def.zone) {
      const kind = st.kind as "resid" | "commer" | "indus";
      const zn = ZONE_LEVELS[kind].names[st.level - 1];
      lines.push(st.city ? `${st.name} · ${zn}` : zn);
      lines.push(`Demanda: ${fmtMW(zoneDemand(s, st))}`);
      lines.push(`Recebendo: ${fmtMW(st.delivered)}`);
      if (st.ratio <= 0.02 && st.wasPowered) lines.push("SEM ENERGIA!");
    } else {
      lines.push(def.name);
      const m = techMults(s);
      if (def.gen > 0) lines.push(`Gerando: ${fmtMW(plantOutput(s, t, m))} / ${def.gen} MW`);
      if (st.kind === "pole") lines.push(`Capacidade: ${Math.round(BUILDINGS.pole.cap * m.cap)} MW`);
      if (st.kind === "battery") lines.push(`Armazenado: ${Math.round(s.batCharge)} MWh`);
    }
  }
  return lines;
}
