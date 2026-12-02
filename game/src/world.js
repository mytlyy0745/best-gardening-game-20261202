// ============================================================================
// Verdant Vale — world.js
// Game state + rules only: beds, soil, planting/watering/harvest, overnight
// growth, withering, coins, shop, orders, weather, day/season advance, win and
// lose. No drawing code lives here. Every public action returns an event
// object { ok, message, sfx } so main.js can play the matching sound and
// floating text without knowing the rules.
//
// Growth model (DESIGN.md §5-§6): a bed watered today stays wet into the next
// morning (wetSetDay + 1), so watering every other day is enough in sun.
// Each night a wet bed's crop gains +1 progress and its dry-day counter
// resets; a dry bed stalls — 'daily' crops gain a dry day at once,
// 'everyOther' crops tolerate one dry night before stalling. Three dry
// nights in a row withers any crop. Rain at dawn waters every bed for free.
// A crop is mature when progress reaches its days-to-mature (+2 when planted
// out of season). Stage shown: 0 seed (planted, never watered), 1 sprout
// (watered, under half grown), 2 growing (half grown or more), 3 mature.
// ============================================================================

import {
  BED_COUNT, CAN_CAPACITY, GOAL_COINS, STARTER_SEEDS, TOTAL_DAYS,
  WEATHER, WITHER_DRY_DAYS, cropById, cropsForSeason, orderPay,
  seasonForDay, sellPrice, shopPrice,
} from './config.js';

export const TOOL_HOE = 0;
export const TOOL_CAN = 1;
export const TOOL_SEED = 2;
export const TOOL_BASKET = 3;

export const SFX_NONE = 'none';
export const SFX_PLANT = 'plant';
export const SFX_WATER = 'water';
export const SFX_HARVEST = 'harvest';
export const SFX_COIN = 'coin';
export const SFX_ERROR = 'error';
export const SFX_DAY = 'day';
export const SFX_SEASON = 'season';

function emptyBed() {
  return {
    tilled: false, wet: false, wetSetDay: -10,
    cropId: null, progress: 0, daysNeeded: 0, wateredEver: false,
    dryDays: 0, withered: false, regrown: false, inSeason: true,
  };
}

export function createWorld(rng) {
  const state = {
    day: 1,
    seasonIndex: 0,
    weather: 'sunny',
    tomorrowWeather: 'sunny',
    coins: 40,
    earned: 0,
    salesTotal: 0,
    ordersTotal: 0,
    bonusTotal: 0,
    cropsGrown: 0,
    witheredCount: 0,
    harvestedCount: 0,
    harvestedToday: 0,
    bestCropId: null,
    bestCropCoins: 0,
    cropEarnings: {},
    water: CAN_CAPACITY,
    tool: TOOL_CAN,
    armedSeed: 'lettuce',
    beds: [],
    seeds: {},
    harvest: {},
    harvestInSeason: {},
    orders: [],
    summary: null,
    banner: null,
    festival: false,
    freePlay: false,
    won: false,
    trowel: null,
    time: 0,
    // Staged-scene dressing (shots.js only): frozen droplet arc + sparkles.
    fx: null,
    // Gardener staging for screenshots: { x, y, facing, pour }.
    gardenerStage: null,
    catAwake: false,
    muted: false,
    lastBed: -1,
  };

  function season() {
    return seasonForDay(state.day);
  }

  function reset() {
    state.day = 1;
    state.seasonIndex = 0;
    state.weather = 'sunny';
    state.tomorrowWeather = 'sunny';
    state.coins = 40;
    state.earned = 0;
    state.salesTotal = 0;
    state.ordersTotal = 0;
    state.bonusTotal = 0;
    state.cropsGrown = 0;
    state.witheredCount = 0;
    state.harvestedCount = 0;
    state.harvestedToday = 0;
    state.bestCropId = null;
    state.bestCropCoins = 0;
    state.cropEarnings = {};
    state.water = CAN_CAPACITY;
    state.tool = TOOL_CAN;
    state.armedSeed = 'lettuce';
    state.beds = Array.from({ length: BED_COUNT }, emptyBed);
    state.seeds = {};
    for (const [id, n] of Object.entries(STARTER_SEEDS)) state.seeds[id] = n;
    state.harvest = {};
    state.harvestInSeason = {};
    state.orders = [];
    state.summary = null;
    state.banner = null;
    state.festival = false;
    state.freePlay = false;
    state.won = false;
    state.trowel = null;
    state.time = 0;
    state.fx = null;
    state.gardenerStage = null;
    state.catAwake = false;
    state.muted = false;
    state.lastBed = -1;
    rollTomorrowWeather();
    generateOrders();
  }

  function rollTomorrowWeather() {
    const r = rng.next();
    state.tomorrowWeather = r < WEATHER.sunny.chance ? 'sunny'
      : r < WEATHER.sunny.chance + WEATHER.cloudy.chance ? 'cloudy' : 'rainy';
  }

  function generateOrders() {
    // Orders only ever ask for crops of the current or previous season —
    // and never wrap around: in spring there is no previous season, so a
    // Day-1 order can never demand a winter crop (a Golden Turnip on Day 1
    // would need a 9-day out-of-season grow for a same-day order).
    const pool = [];
    for (let s = state.seasonIndex; s >= Math.max(0, state.seasonIndex - 1); s -= 1) {
      for (const crop of cropsForSeason(s)) pool.push(crop);
    }
    const picked = [];
    const bag = [...pool];
    while (picked.length < 3 && bag.length > 0) {
      const i = Math.floor(rng.next() * bag.length);
      picked.push(bag.splice(i, 1)[0]);
    }
    state.orders = picked.map((crop, i) => {
      const qty = 2 + Math.floor(rng.next() * 2);
      return { id: i, cropId: crop.id, qty, pay: orderPay(crop, qty), filled: false };
    });
  }

  // ---- growth ---------------------------------------------------------------

  /** Visible stage of a bed's crop: 0 seed, 1 sprout, 2 growing, 3 mature. */
  function bedStage(bed) {
    if (!bed.cropId) return -1;
    if (bed.withered) return 4;
    if (bed.progress >= bed.daysNeeded) return 3;
    if (bed.progress >= Math.ceil(bed.daysNeeded / 2)) return 2;
    if (bed.wateredEver) return 1;
    return 0;
  }

  function isMature(bed) {
    return bed.cropId !== null && !bed.withered && bed.progress >= bed.daysNeeded;
  }

  /** Is this bed's soil wet right now (watered today or yesterday)? */
  function bedIsWet(bed) {
    return bed.tilled && state.day - bed.wetSetDay <= 1;
  }

  function bedDaysLeft(bed) {
    if (!bed.cropId) return 0;
    return Math.max(0, bed.daysNeeded - bed.progress);
  }

  // ---- tools ----------------------------------------------------------------

  function useTool(index) {
    const bed = state.beds[index];
    if (!bed) return { ok: false, message: '', sfx: SFX_NONE };
    let result;
    if (state.tool === TOOL_HOE) result = useHoe(index, bed);
    else if (state.tool === TOOL_CAN) result = useCan(index, bed);
    else if (state.tool === TOOL_SEED) result = useSeed(index, bed);
    else result = useBasket(index, bed);
    if (result.ok) state.lastBed = index;
    return result;
  }

  function useHoe(index, bed) {
    if (bed.withered) {
      state.beds[index] = emptyBed();
      state.beds[index].tilled = true;
      return { ok: true, message: 'Cleared the withered crop.', sfx: SFX_PLANT };
    }
    if (!bed.tilled) {
      bed.tilled = true;
      return { ok: true, message: 'Tilled!', sfx: SFX_PLANT };
    }
    if (bed.cropId) return { ok: false, message: 'Something is growing here.', sfx: SFX_ERROR };
    return { ok: false, message: 'Already tilled.', sfx: SFX_ERROR };
  }

  function useCan(index, bed) {
    if (!bed.tilled) return { ok: false, message: 'Till the bed first!', sfx: SFX_ERROR };
    if (state.water <= 0) return { ok: false, message: 'The can is empty — refill at the pond!', sfx: SFX_ERROR };
    if (bedIsWet(bed)) return { ok: false, message: 'Already wet.', sfx: SFX_ERROR };
    state.water -= 1;
    bed.wet = true;
    bed.wetSetDay = state.day;
    if (bed.cropId) bed.wateredEver = true;
    return { ok: true, message: 'Splish!', sfx: SFX_WATER, bed: index };
  }

  function useSeed(index, bed) {
    const crop = cropById(state.armedSeed);
    if (!crop) return { ok: false, message: 'No seed selected.', sfx: SFX_ERROR };
    if (!bed.tilled) return { ok: false, message: 'Till the bed first!', sfx: SFX_ERROR };
    if (bed.cropId) return { ok: false, message: 'Already planted.', sfx: SFX_ERROR };
    if ((state.seeds[crop.id] || 0) <= 0) return { ok: false, message: `No ${crop.name} seeds — buy some in the shop [B].`, sfx: SFX_ERROR };
    state.seeds[crop.id] -= 1;
    bed.cropId = crop.id;
    bed.progress = 0;
    bed.inSeason = crop.season === state.seasonIndex;
    bed.daysNeeded = crop.days + (bed.inSeason ? 0 : 2);
    bed.wateredEver = false;
    bed.dryDays = 0;
    bed.withered = false;
    bed.regrown = false;
    state.cropsGrown += 1;
    return { ok: true, message: `${crop.name} planted!`, sfx: SFX_PLANT, bed: index };
  }

  function useBasket(index, bed) {
    if (!bed.cropId) return { ok: false, message: 'Nothing to harvest here.', sfx: SFX_ERROR };
    if (bed.withered) return { ok: false, message: 'Withered — hoe it clear.', sfx: SFX_ERROR };
    if (!isMature(bed)) return { ok: false, message: `Not ripe yet — ${bedDaysLeft(bed)} day(s) to go.`, sfx: SFX_ERROR };
    const crop = cropById(bed.cropId);
    state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
    state.harvestInSeason[crop.id] = bed.inSeason;
    state.harvestedCount += 1;
    state.harvestedToday += 1;
    const value = sellPrice(crop, bed.inSeason);
    if (crop.regrow && !bed.regrown) {
      // Strawberry regrows once: a second harvest 3 days later, no new seed.
      bed.regrown = true;
      bed.progress = Math.max(0, bed.daysNeeded - 3);
    } else {
      bed.cropId = null;
      bed.progress = 0;
      bed.daysNeeded = 0;
      bed.wateredEver = false;
      bed.dryDays = 0;
    }
    return { ok: true, message: `+${value} ${crop.name} (sells tonight)`, sfx: SFX_HARVEST, bed: index, value, cropId: crop.id };
  }

  function refillCan() {
    if (state.water >= CAN_CAPACITY) return { ok: false, message: 'The can is already full.', sfx: SFX_NONE };
    state.water = CAN_CAPACITY;
    return { ok: true, message: 'Can refilled!', sfx: SFX_WATER };
  }

  // ---- economy --------------------------------------------------------------

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return { ok: false, message: '', sfx: SFX_NONE };
    const price = shopPrice(crop, state.seasonIndex);
    if (state.coins < price) return { ok: false, message: `Need ${price} coins for ${crop.name} seeds.`, sfx: SFX_ERROR };
    state.coins -= price;
    state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
    return { ok: true, message: `Bought 1× ${crop.name} seed.`, sfx: SFX_COIN };
  }

  function deliverOrder(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.filled) return { ok: false, message: '', sfx: SFX_NONE };
    const have = state.harvest[order.cropId] || 0;
    if (have < order.qty) return { ok: false, message: `Need ${order.qty}× ${cropById(order.cropId).name}.`, sfx: SFX_ERROR };
    state.harvest[order.cropId] -= order.qty;
    if (state.harvest[order.cropId] <= 0) delete state.harvest[order.cropId];
    order.filled = true;
    state.coins += order.pay;
    state.earned += order.pay;
    state.ordersTotal += order.pay;
    return { ok: true, message: `Order delivered! +${order.pay} coins.`, sfx: SFX_COIN, value: order.pay };
  }

  /** Overnight market sale of everything in the harvest inventory. */
  function sellHarvestOvernight() {
    let total = 0;
    let bonus = 0;
    for (const [id, count] of Object.entries(state.harvest)) {
      const crop = cropById(id);
      const inSeason = !!state.harvestInSeason[id];
      const value = count * sellPrice(crop, inSeason);
      total += value;
      bonus += count * (inSeason ? crop.bonus : 0);
      state.cropEarnings[id] = (state.cropEarnings[id] || 0) + value;
      if ((state.cropEarnings[id] || 0) > state.bestCropCoins) {
        state.bestCropCoins = state.cropEarnings[id];
        state.bestCropId = id;
      }
    }
    state.harvest = {};
    state.harvestInSeason = {};
    state.coins += total;
    state.earned += total;
    state.salesTotal += total;
    state.bonusTotal += bonus;
    return { total, bonus };
  }

  // ---- day advance ----------------------------------------------------------

  function endDay() {
    if (state.festival) return { ok: false, message: '', sfx: SFX_NONE };
    const harvestedToday = state.harvestedToday;
    state.harvestedToday = 0;
    // Overnight growth tick. Cloudy days are gentle (DESIGN §10): crops
    // need water half as often, so on a cloudy night a dry bed's dry-day
    // counter does not advance — the plant waits, it neither grows nor
    // stalls nor moves closer to withering.
    const cloudy = state.weather === 'cloudy';
    let witheredToday = 0;
    for (const bed of state.beds) {
      if (!bed.cropId || bed.withered) continue;
      const wet = bedIsWet(bed);
      if (wet) {
        bed.progress += 1;
        bed.dryDays = 0;
      } else if (cloudy) {
        // Cloudy night, dry soil: nothing advances, nothing stalls.
      } else {
        const crop = cropById(bed.cropId);
        if (crop.waterNeed === 'everyOther' && bed.dryDays === 0) {
          bed.dryDays = 1;
          bed.progress += 1; // tolerates one dry night
        } else {
          bed.dryDays += 1;
          if (bed.dryDays >= WITHER_DRY_DAYS) {
            bed.withered = true;
            state.witheredCount += 1;
            witheredToday += 1;
          }
        }
      }
    }
    const sale = sellHarvestOvernight();
    const ordersDone = state.orders.filter((o) => o.filled).length;

    if (state.day >= TOTAL_DAYS && !state.freePlay) {
      finishFestival();
      return { ok: true, message: 'festival', sfx: SFX_DAY };
    }

    // Next morning (or, in free play after the festival, the same Day 28).
    let seasonChanged = false;
    if (!state.freePlay) {
      state.day += 1;
      const prevSeason = state.seasonIndex;
      state.seasonIndex = season().index;
      state.weather = state.tomorrowWeather;
      rollTomorrowWeather();
      seasonChanged = state.seasonIndex !== prevSeason;
    } else {
      state.weather = state.tomorrowWeather;
      rollTomorrowWeather();
    }
    if (state.weather === 'rainy') {
      for (const bed of state.beds) {
        if (bed.tilled) {
          bed.wet = true;
          bed.wetSetDay = state.day;
          bed.dryDays = 0;
          if (bed.cropId) bed.wateredEver = true;
        }
      }
    }
    generateOrders();
    state.water = CAN_CAPACITY;
    state.summary = {
      harvested: harvestedToday,
      coinsEarned: sale.total,
      ordersDone,
      withered: witheredToday,
      weather: state.weather,
    };
    if (seasonChanged) {
      const s = season();
      state.banner = { text: `${s.name} has arrived!`, sub: 'New seeds in the shop!', until: state.time + 3 };
      return { ok: true, message: 'season', sfx: SFX_SEASON };
    }
    return { ok: true, message: 'day', sfx: SFX_DAY };
  }

  function finishFestival() {
    state.festival = true;
    state.won = state.earned >= GOAL_COINS;
    // Trowel tiers scale with the goal: gold for meeting it, silver for
    // 70% of it, bronze for 40%.
    state.trowel = state.earned >= GOAL_COINS ? 'gold'
      : state.earned >= Math.round(GOAL_COINS * 0.7) ? 'silver'
      : state.earned >= Math.round(GOAL_COINS * 0.4) ? 'bronze' : null;
    state.summary = null;
  }

  // ---- staging helpers (shots.js only) -------------------------------------
  // These set state directly so the four screenshots can match the DESIGN.md
  // §15 staging plan exactly (a fixed day, fixed coin totals, a crop at a
  // stage the calendar cannot reach by then). Bed contents themselves are
  // still built with the real till/plant/water/harvest calls above; only the
  // day jump, the ledger totals and a forced growth step are staged.

  function stageSetDay(day) {
    state.day = day;
    state.seasonIndex = season().index;
    state.weather = 'sunny';
    state.tomorrowWeather = 'sunny';
    state.summary = null;
    state.banner = null;
    generateOrders();
  }

  function stageGrantSeeds(id, n) {
    state.seeds[id] = (state.seeds[id] || 0) + n;
  }

  function stageSetCoins(coins, earned) {
    state.coins = coins;
    state.earned = earned;
  }

  function stageSetProgress(index, progress) {
    const bed = state.beds[index];
    if (bed && bed.cropId) bed.progress = progress;
  }

  function stageSetLedger({ sales, orders, bonuses, bestCropId, bestCropCoins, grown, withered }) {
    if (sales !== undefined) state.salesTotal = sales;
    if (orders !== undefined) state.ordersTotal = orders;
    if (bonuses !== undefined) state.bonusTotal = bonuses;
    if (bestCropId !== undefined) state.bestCropId = bestCropId;
    if (bestCropCoins !== undefined) state.bestCropCoins = bestCropCoins;
    if (grown !== undefined) state.cropsGrown = grown;
    if (withered !== undefined) state.witheredCount = withered;
  }

  function stageSetHarvest(id, count, inSeason) {
    state.harvest[id] = count;
    state.harvestInSeason[id] = inSeason;
  }

  function stageSetSeeds(id, n) {
    state.seeds[id] = n;
  }

  function stageSetOrders(list) {
    state.orders = list.map((o, i) => ({ id: i, cropId: o.cropId, qty: o.qty, pay: o.pay, filled: !!o.filled }));
  }

  function stageSetWeather(id) {
    state.weather = id;
  }

  function stageSetFestival() {
    state.day = TOTAL_DAYS;
    state.seasonIndex = 3;
    finishFestival();
  }

  // ---- misc -------------------------------------------------------------------

  function step(dt) {
    state.time += dt;
    if (state.banner && state.time > state.banner.until) state.banner = null;
  }

  function readyCount() {
    return state.beds.filter(isMature).length;
  }

  function seedCount() {
    return Object.values(state.seeds).reduce((a, b) => a + b, 0);
  }

  reset();

  return {
    state,
    reset,
    season,
    bedStage,
    isMature,
    bedIsWet,
    bedDaysLeft,
    useTool,
    refillCan,
    buySeed,
    deliverOrder,
    endDay,
    step,
    readyCount,
    seedCount,
    stageSetDay,
    stageGrantSeeds,
    stageSetSeeds,
    stageSetCoins,
    stageSetProgress,
    stageSetLedger,
    stageSetHarvest,
    stageSetOrders,
    stageSetWeather,
    stageSetFestival,
  };
}
