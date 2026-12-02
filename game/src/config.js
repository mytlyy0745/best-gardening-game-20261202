// ============================================================================
// Verdant Vale — config.js
// The only file that holds numbers: canvas size, layout geometry, the crop
// table (DESIGN.md §6), seasons, weather chances, prices and balance numbers.
// Every other module reads its numbers from here — no magic numbers elsewhere.
// ============================================================================

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const GOAL_COINS = 2200;
export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const START_COINS = 40;
export const CAN_CAPACITY = 8;
export const BED_COUNT = 24;
export const BED_COLS = 6;
export const BED_ROWS = 4;
export const WITHER_DRY_DAYS = 3;

// ---- palette (DESIGN.md §9, ART.md §1) --------------------------------------
export const PALETTE = {
  grassLight: '#7CC24A',
  grassDark: '#5FA83A',
  grassHighlight: '#9AD96A',
  soilDry: '#8A5A33',
  soilTilled: '#6B4226',
  soilWet: '#4E2E1A',
  soilFurrow: '#3D2412',
  woodLight: '#B07A45',
  woodDark: '#7A4E28',
  panelCream: '#FFF6E0',
  panelBorder: '#7A4E28',
  ink: '#3A2A18',
  inkSoft: '#7A5C3E',
  gold: '#FFC93C',
  goldDark: '#D9A41A',
  waterBlue: '#5EC8F2',
  waterLight: '#7FD8FF',
  withered: '#B98A4A',
  deepGreen: '#2E5E3A',
  leafGreen: '#4E9A33',
};

// ---- seasons (DESIGN.md §4) -------------------------------------------------
export const SEASONS = [
  {
    id: 'spring', name: 'Spring', accent: '#8ED081', band: '#8ED081',
    skyTop: '#BFE8FF', skyBottom: '#EAF9E2', blossom: '#FFB7D5',
  },
  {
    id: 'summer', name: 'Summer', accent: '#FFC93C', band: '#FFC93C',
    skyTop: '#7ED0FF', skyBottom: '#FFF3C4', blossom: '#FFD23F',
  },
  {
    id: 'autumn', name: 'Autumn', accent: '#E8913A', band: '#E8913A',
    skyTop: '#F2C184', skyBottom: '#FDEBD0', blossom: '#C96A2B',
  },
  {
    id: 'winter', name: 'Winter', accent: '#7FB3E0', band: '#7FB3E0',
    skyTop: '#A9C8E8', skyBottom: '#EEF6FF', blossom: '#FFFFFF',
  },
];

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { index, ...SEASONS[index] };
}

// ---- crops (DESIGN.md §6 — the balance contract) ----------------------------
// waterNeed: 'daily' stalls on any dry night; 'everyOther' tolerates one dry
// night. regrow: strawberry gives a second harvest 3 days after the first.
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', season: 0, seedCost: 2, days: 2, sell: 5, bonus: 2, waterNeed: 'daily', regrow: false },
  { id: 'carrot', name: 'Carrot', season: 0, seedCost: 3, days: 3, sell: 8, bonus: 2, waterNeed: 'everyOther', regrow: false },
  { id: 'strawberry', name: 'Strawberry', season: 0, seedCost: 6, days: 5, sell: 16, bonus: 5, waterNeed: 'daily', regrow: true },
  { id: 'tomato', name: 'Tomato', season: 1, seedCost: 4, days: 3, sell: 10, bonus: 3, waterNeed: 'daily', regrow: false },
  { id: 'corn', name: 'Corn', season: 1, seedCost: 5, days: 4, sell: 14, bonus: 4, waterNeed: 'everyOther', regrow: false },
  { id: 'sunflower', name: 'Sunflower', season: 1, seedCost: 8, days: 6, sell: 24, bonus: 7, waterNeed: 'daily', regrow: false },
  { id: 'pumpkin', name: 'Pumpkin', season: 2, seedCost: 6, days: 5, sell: 20, bonus: 6, waterNeed: 'everyOther', regrow: false },
  { id: 'apple', name: 'Apple', season: 2, seedCost: 10, days: 6, sell: 30, bonus: 9, waterNeed: 'daily', regrow: false },
  { id: 'potato', name: 'Potato', season: 2, seedCost: 3, days: 3, sell: 8, bonus: 2, waterNeed: 'everyOther', regrow: false },
  { id: 'cabbage', name: 'Cabbage', season: 3, seedCost: 4, days: 4, sell: 12, bonus: 4, waterNeed: 'everyOther', regrow: false },
  { id: 'leek', name: 'Leek', season: 3, seedCost: 2, days: 2, sell: 5, bonus: 2, waterNeed: 'daily', regrow: false },
  { id: 'turnip', name: 'Golden Turnip', season: 3, seedCost: 12, days: 7, sell: 40, bonus: 12, waterNeed: 'daily', regrow: false },
];

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) || null;
}

export function cropsForSeason(seasonIndex) {
  return CROPS.filter((crop) => crop.season === seasonIndex);
}

// Out-of-season seeds cost +50% (rounded up) in the shop (DESIGN.md §8).
export function shopPrice(crop, seasonIndex) {
  if (crop.season === seasonIndex) return crop.seedCost;
  return Math.ceil(crop.seedCost * 1.5);
}

// Sell value of one harvested crop; the season bonus applies only when the
// crop is harvested in its own season (DESIGN.md §6).
export function sellPrice(crop, harvestedInSeason) {
  return crop.sell + (harvestedInSeason ? crop.bonus : 0);
}

// Daily orders pay ~1.5x the base sell value, rounded to the nearest 5.
export function orderPay(crop, qty) {
  return Math.max(5, Math.round((qty * crop.sell * 1.5) / 5) * 5);
}

// ---- weather (DESIGN.md §10) ------------------------------------------------
export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', chance: 0.5 },
  cloudy: { id: 'cloudy', name: 'Cloudy', chance: 0.25 },
  rainy: { id: 'rainy', name: 'Rainy', chance: 0.25 },
};

// ---- layout geometry (DESIGN.md §9, 1280x720) -------------------------------
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  leftPanel: { x: 8, y: 72, w: 280, h: 496 },
  rightPanel: { x: 992, y: 72, w: 280, h: 496 },
  garden: { x: 292, y: 118, w: 696, h: 438 },
  // 24 beds, 4 rows x 6 cols, with a 23px stone path between columns 3 and 4.
  bed: { w: 105, h: 100, gapX: 8, gapY: 8, pathGap: 23, x0: 296, y0: 130 },
  bottomBar: { x: 0, y: 576, w: 1280, h: 144 },
  toolBelt: { x: 330, y: 596, slotW: 84, slotH: 84, gap: 10 },
  endDayButton: { x: 1060, y: 600, w: 180, h: 64 },
  pond: { x: 950, y: 562, rx: 52, ry: 13 },
  stall: { x: 868, y: 76, w: 112, h: 46 },
  calendar: { x: 386, y: 26, cellW: 18, cellH: 22, gap: 2 },
};

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  const b = LAYOUT.bed;
  const pathExtra = col >= 3 ? b.pathGap : 0;
  return {
    x: b.x0 + col * (b.w + b.gapX) + pathExtra,
    y: b.y0 + row * (b.h + b.gapY),
    w: b.w,
    h: b.h,
  };
}

export function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// ---- starter pack (DESIGN.md §8) --------------------------------------------
export const STARTER_SEEDS = { lettuce: 6, carrot: 4, strawberry: 2 };

// ---- tools (DESIGN.md §7) ----------------------------------------------------
export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', hint: 'Till / clear' },
  { id: 'can', key: '2', name: 'Water', hint: 'Water a bed' },
  { id: 'seed', key: '3', name: 'Seeds', hint: 'Plant a seed' },
  { id: 'basket', key: '4', name: 'Harvest', hint: 'Pick ripe crops' },
];

// ---- tips shown on the bottom tip line ---------------------------------------
export const TIPS = {
  start: 'Till a bed with the hoe (1), plant a seed (3), water it (2). Press Space to end the day.',
  rainTomorrow: 'Rain tomorrow — free watering! Save your can.',
  ready: 'Something is ripe! Press 4 and click the glowing beds.',
  emptyCan: 'The can is empty — click the pond or press R to refill.',
  withered: 'A crop withered. Hoe the bed (1) to clear it.',
  festivalSoon: 'The Harvest Festival is close — sell everything you can!',
  default: 'Watered soil stays wet into tomorrow. Rain waters everything for free.',
};
