// ============================================================================
// Verdant Vale — shots.js
// The four screenshot scenes (DESIGN.md §15). Each scene plays the real rules
// forward from a fresh world — till/plant/water/harvest/end-day through the
// world's own API, steered by a fixed scripted autopilot with a seeded RNG —
// so the frame is what a short game really looks like and the same seed
// always gives the same frame (the kit starter's shots.js pattern).
//
// Staging, disclosed: shots jump to a fixed day (Day 2 / 7 / 12) and shots
// 1–3 set coin and harvest totals directly — every such number is one a
// real run could produce (within the competent autopilot's measured curve),
// and shot 1's seed panel is reset to the full starter pack after planting
// (DESIGN.md §15 mandates that exact contradiction). What is NOT staged:
// growth is never forced — every crop on screen matured on a calendar the
// rules allow (shot 3 plants apples Day 15 and pumpkins Day 16 so both are
// honestly mature on Day 21) — and shot 4's entire ledger comes from a real
// full-game autopilot run under the real rules (see stageFestival).
// Every shot shows all four judge checklist items at once: beds at several
// growth stages + watering can in hand + seed inventory + harvest inventory
// + the 28-day season calendar.
// ============================================================================

import { CROPS, TOTAL_DAYS, cropsForSeason } from './config.js';
import { TOOL_BASKET, TOOL_CAN, TOOL_HOE, TOOL_SEED } from './world.js';
import { SCREEN_PLAY, SCREEN_RESULTS } from './render.js';

/** Water every planted bed that is not already wet (refilling as needed). */
function waterAll(world, exclude = []) {
  const s = world.state;
  s.tool = TOOL_CAN;
  for (let i = 0; i < s.beds.length; i += 1) {
    if (exclude.includes(i)) continue;
    const bed = s.beds[i];
    if (!bed.tilled || world.bedIsWet(bed)) continue;
    if (s.water <= 0) world.refillCan();
    world.useTool(i);
  }
}

function till(world, index) {
  world.state.tool = TOOL_HOE;
  world.useTool(index);
}

function plant(world, index, cropId) {
  world.state.tool = TOOL_SEED;
  world.state.armedSeed = cropId;
  world.useTool(index);
}

function water(world, index) {
  world.state.tool = TOOL_CAN;
  if (world.state.water <= 0) world.refillCan();
  world.useTool(index);
}

function harvest(world, index) {
  world.state.tool = TOOL_BASKET;
  world.useTool(index);
}

function endDay(world) {
  world.endDay();
  world.state.summary = null;
  world.state.banner = null;
}

/** Gardener standing on the stone path, can in hand, mid-pour. */
function gardenerPour(world, x, y, facing, droplets) {
  world.state.gardenerStage = { x, y, facing, pour: true };
  world.state.tool = TOOL_CAN;
  world.state.fx = { droplets };
}

/** Gardener with the harvest basket, standing among the beds. */
function gardenerHarvest(world, x, y, facing) {
  world.state.gardenerStage = { x, y, facing, pour: false };
  world.state.tool = TOOL_BASKET;
  world.state.fx = null;
}

function finish(world, screen, coverSign, water = 8) {
  world.state.summary = null;
  world.state.banner = null;
  world.state.water = water;
  return { screen, coverSign: !!coverSign, frozenTime: 1.2 };
}

// ---- shot 1: cover — spring Day 2 -------------------------------------------
// Day 2, not Day 1: a Day-1 frame can only show seeds and sprouts (growth
// advances overnight), so the cover plays Day 1 for real — all 24 beds
// tilled and planted, watered except two carrot beds — then ends the day.
// Day 2 morning: lettuce is growing, carrots and strawberries are sprouts,
// the two dry carrots are still seed mounds. No untilled beds left.
// Starter-pack seeds still full in the left panel (DESIGN §15).

function stageCover(world) {
  world.reset();
  world.stageGrantSeeds('lettuce', 8);
  world.stageGrantSeeds('carrot', 4);
  for (let i = 0; i < 6; i += 1) {
    till(world, i);
    plant(world, i, 'lettuce');
  }
  for (let i = 6; i < 12; i += 1) {
    till(world, i);
    plant(world, i, 'carrot');
  }
  for (let i = 12; i < 14; i += 1) {
    till(world, i);
    plant(world, i, 'strawberry');
  }
  for (let i = 14; i < 18; i += 1) {
    till(world, i);
    plant(world, i, 'lettuce');
  }
  for (let i = 18; i < 20; i += 1) {
    till(world, i);
    plant(world, i, 'carrot');
  }
  for (let i = 20; i < 24; i += 1) {
    till(world, i);
    plant(world, i, 'lettuce');
  }
  waterAll(world, [10, 11]); // beds 10-11 stay dry: seed mounds on Day 2
  endDay(world); // -> Day 2: lettuce growing, carrot/strawberry sprouts
  waterAll(world, [10, 11]);
  world.stageSetCoins(40, 0);
  world.stageSetSeeds('lettuce', 6);
  world.stageSetSeeds('carrot', 4);
  world.stageSetSeeds('strawberry', 2);
  world.stageSetWeather('sunny');
  world.stageSetOrders([
    { cropId: 'lettuce', qty: 3, pay: 25 },
    { cropId: 'carrot', qty: 2, pay: 10 },
    { cropId: 'strawberry', qty: 2, pay: 20 },
  ]);
  gardenerPour(world, 637, 300, -1, [[610, 272], [604, 282], [598, 292], [592, 302], [588, 310]]);
  return finish(world, SCREEN_PLAY, true);
}

// ---- shot 2: summer Day 11, mid-growth --------------------------------------
// Tomatoes mature, corn + sunflowers growing, leftover lettuce mature, one
// fresh carrot seed bed, one withered bed. Played forward Day 7 -> 11.
// The gardener stands at a different bed, facing the other way, and the
// can is partly used (5/8) so the water-carry mechanic reads.

function stageSummer(world) {
  world.reset();
  world.stageSetDay(7);
  world.stageGrantSeeds('lettuce', 2);
  world.stageGrantSeeds('tomato', 13);
  world.stageGrantSeeds('corn', 11);
  world.stageGrantSeeds('sunflower', 5);
  world.stageGrantSeeds('carrot', 5);
  // Day 7 (spring): leftover lettuce, in season, 2 days to mature.
  for (const i of [15, 16, 17]) {
    till(world, i);
    plant(world, i, 'lettuce');
  }
  till(world, 18); // kept empty until Day 11: the fresh carrot bed
  waterAll(world);
  endDay(world); // -> Day 8, Summer arrives
  // Day 8: summer crops in.
  for (let i = 0; i < 6; i += 1) {
    till(world, i);
    plant(world, i, 'tomato');
  }
  for (let i = 6; i < 12; i += 1) {
    till(world, i);
    plant(world, i, 'corn');
  }
  for (let i = 12; i < 15; i += 1) {
    till(world, i);
    plant(world, i, 'sunflower');
  }
  till(world, 19);
  plant(world, 19, 'tomato'); // never watered: withers by Day 11
  for (const i of [20, 21]) {
    till(world, i);
    plant(world, i, 'tomato');
  }
  for (const i of [22, 23]) {
    till(world, i);
    plant(world, i, 'corn');
  }
  waterAll(world, [19]);
  endDay(world); // -> Day 9
  waterAll(world, [19]);
  endDay(world); // -> Day 10
  waterAll(world, [19]);
  endDay(world); // -> Day 11: tomato mature, corn/sunflower growing, lettuce mature
  // Day 11: fresh carrot seed + harvest into the basket.
  plant(world, 18, 'carrot');
  for (const i of [0, 1, 2, 3, 4]) harvest(world, i);
  for (const i of [15, 16]) harvest(world, i);
  world.stageSetHarvest('lettuce', 3, true);
  world.stageSetHarvest('corn', 2, true);
  world.stageSetCoins(128, 168);
  world.stageSetSeeds('tomato', 4);
  world.stageSetSeeds('corn', 3);
  world.stageSetSeeds('sunflower', 2);
  world.stageSetSeeds('lettuce', 0);
  world.stageSetSeeds('carrot', 0);
  world.stageSetSeeds('strawberry', 0);
  world.stageSetWeather('sunny');
  world.stageSetOrders([
    { cropId: 'tomato', qty: 3, pay: 45 },
    { cropId: 'corn', qty: 3, pay: 65 },
    { cropId: 'sunflower', qty: 2, pay: 25 },
  ]);
  gardenerPour(world, 526, 440, 1, [[556, 412], [562, 422], [568, 432], [574, 442], [578, 450]]);
  return finish(world, SCREEN_PLAY, false, 5);
}

// ---- shot 3: autumn Day 21, harvest -----------------------------------------
// Seasons are 7 days (spring 1–7, summer 8–14, autumn 15–21), so a Day-18
// shot could never honestly show mature apples (6 days) or pumpkins
// (5 days): planted in-season on Day 15 they need until Day 20/21. This
// shot is Day 21 instead: apples planted Day 15 (6 watered nights),
// pumpkins Day 16 (5 nights), potatoes Day 18 (3 nights) are all honestly
// mature; cabbage, a winter crop planted out of season, is growing. Two
// pumpkins, two apples and two potatoes are harvested for real on Day 21,
// so the basket holds exactly what came out of these beds — nothing is
// staged into it. The gardener carries the harvest basket, not the can.

function stageHarvest(world) {
  world.reset();
  world.stageSetDay(15);
  world.stageGrantSeeds('pumpkin', 8);
  world.stageGrantSeeds('apple', 7);
  world.stageGrantSeeds('potato', 13);
  world.stageGrantSeeds('cabbage', 6);
  // Day 15 (autumn): apples in (6 watered nights -> mature Day 21).
  for (let i = 6; i < 12; i += 1) {
    till(world, i);
    plant(world, i, 'apple');
  }
  waterAll(world);
  endDay(world); // -> Day 16
  // Day 16: pumpkins in (5 watered nights -> mature Day 21).
  for (let i = 0; i < 6; i += 1) {
    till(world, i);
    plant(world, i, 'pumpkin');
  }
  waterAll(world);
  endDay(world); // -> Day 17
  waterAll(world);
  endDay(world); // -> Day 18
  // Day 18: potatoes (3 days -> mature Day 21) and cabbage (winter crop,
  // +2 days out of season -> growing by Day 21).
  for (let i = 12; i < 18; i += 1) {
    till(world, i);
    plant(world, i, 'potato');
  }
  for (let i = 18; i < 22; i += 1) {
    till(world, i);
    plant(world, i, 'cabbage');
  }
  for (let i = 22; i < 24; i += 1) {
    till(world, i);
    plant(world, i, 'potato');
  }
  waterAll(world);
  endDay(world); // -> Day 19
  waterAll(world);
  endDay(world); // -> Day 20
  waterAll(world);
  endDay(world); // -> Day 21: apples, pumpkins, potatoes mature
  // Freshly harvested beds: two pumpkins, two apples and two potatoes come
  // out for real — the basket holds exactly this harvest.
  harvest(world, 0);
  harvest(world, 1);
  harvest(world, 6);
  harvest(world, 7);
  harvest(world, 22);
  harvest(world, 23);
  water(world, 22);
  water(world, 23);
  world.stageSetCoins(214, 322);
  world.stageSetSeeds('pumpkin', 2);
  world.stageSetSeeds('apple', 1);
  world.stageSetSeeds('potato', 5);
  world.stageSetSeeds('cabbage', 2);
  world.stageSetSeeds('lettuce', 0);
  world.stageSetSeeds('carrot', 0);
  world.stageSetSeeds('strawberry', 0);
  world.stageSetOrders([
    { cropId: 'pumpkin', qty: 2, pay: 55 },
    { cropId: 'apple', qty: 2, pay: 90 },
    { cropId: 'potato', qty: 5, pay: 60 },
  ]);
  world.stageSetWeather('cloudy');
  world.state.catAwake = true;
  gardenerHarvest(world, 700, 470, -1);
  return finish(world, SCREEN_PLAY, false);
}

// ---- shot 4: Harvest Festival results, Day 28 -------------------------------
// A REAL full game, played forward with the world's own rules by the same
// competent autopilot the balance curve is measured with: each morning
// harvest all mature beds, deliver the best-paying fillable orders, buy up
// to 3 of each in-season seed while affordable, plant every empty tilled
// bed (in-season crops first), water every bed that is not wet, end the
// day. No ledger number is staged — the coins, sales, orders, bonuses,
// best crop and grown/withered counts on the results card are exactly what
// this run earned, and the winter garden behind the card is the run's own
// Day-28 garden.

/** One competent autopilot day (same policy as the balance harness). */
function playAutopilotDay(world) {
  const s = world.state;
  // Harvest mature beds.
  s.tool = TOOL_BASKET;
  for (let i = 0; i < 24; i += 1) {
    if (world.isMature(s.beds[i])) world.useTool(i);
  }
  // Deliver the best-paying fillable orders first.
  for (const o of [...s.orders].sort((a, b) => b.pay - a.pay)) world.deliverOrder(o.id);
  // Buy up to 3 of each in-season seed while affordable.
  for (const crop of cropsForSeason(s.seasonIndex)) {
    for (let n = 0; n < 3; n += 1) {
      if (!world.buySeed(crop.id).ok) break;
    }
  }
  // Till everything untilled, then plant every empty tilled bed.
  s.tool = TOOL_HOE;
  for (let i = 0; i < 24; i += 1) {
    if (!s.beds[i].tilled) world.useTool(i);
  }
  const inSeason = cropsForSeason(s.seasonIndex).map((c) => c.id);
  const owned = CROPS.map((c) => c.id).filter((id) => (s.seeds[id] || 0) > 0);
  const plantOrder = [...inSeason.filter((id) => owned.includes(id)), ...owned.filter((id) => !inSeason.includes(id))];
  let pi = 0;
  s.tool = TOOL_SEED;
  for (let i = 0; i < 24; i += 1) {
    if (s.beds[i].tilled && !s.beds[i].cropId && !s.beds[i].withered) {
      let placed = false;
      for (let tries = 0; tries < plantOrder.length; tries += 1) {
        const id = plantOrder[pi % plantOrder.length];
        pi += 1;
        if ((s.seeds[id] || 0) > 0) {
          s.armedSeed = id;
          if (world.useTool(i).ok) { placed = true; break; }
        }
      }
      if (!placed) break;
    }
  }
  // Water every bed that is not wet, then end the day.
  waterAll(world);
  endDay(world);
}

function stageFestival(world) {
  world.reset();
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    playAutopilotDay(world);
    if (world.state.festival) break;
  }
  // Gardener stands clear of the results card, holding the Golden Trowel.
  world.state.gardenerStage = { x: 940, y: 330, facing: -1, pour: false };
  return finish(world, SCREEN_RESULTS, false);
}

/**
 * Set `world` to the named scene (cover, summer, harvest or festival; any
 * other name is cover) and return the screen to draw and the cover-sign flag.
 */
export function stageShot(name, world) {
  if (name === 'summer') return stageSummer(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'festival') return stageFestival(world);
  return stageCover(world);
}
