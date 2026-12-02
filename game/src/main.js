// ============================================================================
// Verdant Vale — main.js
// Boot and the one loop: input is read through callbacks, the world advances
// its ambient clock every frame, and the renderer paints what is there. The
// game moves between three screens: title, play and results (plus pause and
// help overlays). Audio is initialised on the first user gesture.
//
// ?seed=N fixes the weather/order rolls. ?shot=cover|summer|harvest|festival
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
// ============================================================================

import { GOAL_COINS, TIPS, bedCenter } from './config.js';
import { createRandom } from './random.js';
import {
  SFX_COIN, SFX_DAY, SFX_ERROR, SFX_HARVEST, SFX_PLANT,
  SFX_SEASON, SFX_WATER, TOOL_BASKET, TOOL_CAN, TOOL_SEED,
  createWorld,
} from './world.js';
import { createInput } from './input.js';
import { SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';
import {
  initAudio, playCoin, playDayEnd, playError, playHarvest,
  playPlant, playSeasonChange, playWater, setSeason, startMusic, toggleMute,
} from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function playSfx(sfx) {
  if (sfx === SFX_PLANT) playPlant();
  else if (sfx === SFX_WATER) playWater();
  else if (sfx === SFX_HARVEST) playHarvest();
  else if (sfx === SFX_COIN) playCoin();
  else if (sfx === SFX_ERROR) playError();
  else if (sfx === SFX_DAY) playDayEnd();
  else if (sfx === SFX_SEASON) playSeasonChange();
}

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = {
    dt: 0, frozenTime: scene.frozenTime, coverSign: scene.coverSign,
    pickerOpen: false, shopOpen: false, helpOpen: false, paused: false, tip: '',
  };
  // Debug hook for headless inspection (harmless in the shipped game).
  window.__game = { world, ui, screen: () => scene.screen };
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const ui = {
    dt: 0, pickerOpen: false, shopOpen: false, helpOpen: false,
    paused: false, tip: TIPS.start, pouring: false,
    toastText: '', toastUntil: 0,
  };
  let screen = SCREEN_TITLE;
  let pourUntil = 0;
  let lastSeason = 0;

  function toast(text) {
    ui.toastText = text;
    ui.toastUntil = world.state.time + 2.5;
  }

  function tip() {
    const s = world.state;
    if (world.state.time < ui.toastUntil) return ui.toastText;
    if (s.day === 1 && s.cropsGrown === 0) return TIPS.start;
    if (s.water === 0) return TIPS.emptyCan;
    if (s.tomorrowWeather === 'rainy') return TIPS.rainTomorrow;
    if (world.readyCount() > 0) return TIPS.ready;
    if (s.beds.some((b) => b.withered)) return TIPS.withered;
    if (s.day >= 26) return TIPS.festivalSoon;
    return TIPS.default;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    ui.shopOpen = false;
    ui.helpOpen = false;
    ui.pickerOpen = false;
    announce(`Playing. Earn ${GOAL_COINS} coins by Day 28.`);
  }

  function doEndDay() {
    if (world.state.festival) return;
    const result = world.endDay();
    playSfx(result.sfx);
    if (result.message === 'festival') {
      screen = SCREEN_RESULTS;
      announce(`Harvest Festival! You earned ${world.state.earned} coins.`);
    } else if (result.message === 'season') {
      setSeason(world.state.seasonIndex);
      announce(`${world.state.day}: new season.`);
    } else {
      announce(`Day ${world.state.day}.`);
    }
  }

  const input = createInput(canvas, {
    onHover(bed, x, y) {
      renderer.setHover(bed, x, y);
    },
    onPointerDown() {
      initAudio();
      startMusic();
    },
    isTitle: () => screen === SCREEN_TITLE,
    isResults: () => screen === SCREEN_RESULTS,
    hasSummary: () => !!world.state.summary,
    isShopOpen: () => ui.shopOpen,
    isPickerOpen: () => ui.pickerOpen,
    onTitleStart() {
      if (screen === SCREEN_TITLE) startGame();
    },
    onPlayAgain() {
      if (screen === SCREEN_RESULTS) {
        world.reset();
        screen = SCREEN_TITLE;
      }
    },
    onKeepGardening() {
      if (screen === SCREEN_RESULTS) {
        world.state.festival = false;
        world.state.freePlay = true;
        screen = SCREEN_PLAY;
        announce('Keep gardening — free play on Day 28.');
      }
    },
    onSummaryDismiss() {
      world.state.summary = null;
    },
    onShopBuy(cropId) {
      const result = world.buySeed(cropId);
      playSfx(result.sfx);
      if (result.ok) toast(result.message);
      else toast(result.message);
    },
    onPickerSelect(cropId) {
      world.state.armedSeed = cropId;
      toast(`${cropId} armed — click a tilled bed to plant.`);
    },
    onOrderDeliver(orderId) {
      const result = world.deliverOrder(orderId);
      playSfx(result.sfx);
      if (result.ok) {
        toast(result.message);
        renderer.addFloat(`+${result.value}`, 1130, 300);
      } else if (result.message) toast(result.message);
    },
    onToolSelect(i) {
      world.state.tool = i;
      ui.pickerOpen = i === TOOL_SEED;
      if (i === TOOL_SEED) ui.helpOpen = false;
    },
    onCycleTool(dir) {
      const next = (world.state.tool + dir + 4) % 4;
      world.state.tool = next;
      ui.pickerOpen = next === TOOL_SEED;
    },
    onEndDay() {
      if (screen !== SCREEN_PLAY || ui.paused) return;
      if (world.state.summary) {
        world.state.summary = null;
        return;
      }
      if (ui.shopOpen || ui.helpOpen) return;
      doEndDay();
    },
    onShopToggle() {
      if (screen !== SCREEN_PLAY) return;
      ui.shopOpen = !ui.shopOpen;
      if (ui.shopOpen) ui.helpOpen = false;
    },
    onRefill() {
      if (screen !== SCREEN_PLAY) return;
      const result = world.refillCan();
      playSfx(result.sfx);
      if (result.ok) {
        toast(result.message);
        renderer.droplets(950, 562);
      } else if (result.message) toast(result.message);
    },
    onCatClick() {
      world.state.catAwake = !world.state.catAwake;
      renderer.addFloat('mrrp!', 962, 96, '#FFF6E0');
    },
    onBedAction(index) {
      if (screen !== SCREEN_PLAY || ui.paused) return;
      if (world.state.summary || ui.shopOpen || ui.helpOpen) return;
      const before = world.state.tool;
      const result = world.useTool(index);
      playSfx(result.sfx);
      if (!result.ok) {
        if (result.message) toast(result.message);
        return;
      }
      const { x, y } = bedCenter(index);
      if (before === TOOL_CAN) {
        renderer.droplets(x, y - 10);
        pourUntil = world.state.time + 0.6;
      } else if (before === TOOL_SEED) {
        renderer.poof(x, y);
      } else if (before === TOOL_BASKET && result.value) {
        renderer.burst(x, y - 20, '#FFC93C');
        renderer.addFloat(`+${result.value}`, x, y - 30);
      }
      if (result.message) toast(result.message);
    },
    onCursorBed(bed) {
      renderer.setCursorBed(bed);
    },
    onMute() {
      initAudio();
      world.state.muted = toggleMute();
      toast(world.state.muted ? 'Sound muted.' : 'Sound on.');
    },
    onPause() {
      if (screen !== SCREEN_PLAY) return;
      ui.paused = !ui.paused;
      announce(ui.paused ? 'Paused.' : 'Playing.');
    },
    onHelp() {
      ui.helpOpen = !ui.helpOpen;
      if (ui.helpOpen) ui.shopOpen = false;
    },
    onEscape() {
      if (ui.helpOpen) ui.helpOpen = false;
      else if (ui.shopOpen) ui.shopOpen = false;
      else if (ui.pickerOpen) {
        ui.pickerOpen = false;
        world.state.tool = TOOL_CAN;
      } else if (world.state.summary) world.state.summary = null;
    },
  }, () => renderer.regions(world, ui));

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    ui.dt = dt;
    if (!ui.paused) world.step(dt);
    if (world.state.seasonIndex !== lastSeason) {
      lastSeason = world.state.seasonIndex;
      setSeason(world.state.seasonIndex);
    }
    ui.pouring = world.state.time < pourUntil;
    ui.tip = tip();
    renderer.draw(world, screen, ui);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      ui.paused = true;
      announce('Paused.');
    }
  });
  window.addEventListener('pointerdown', () => {
    initAudio();
    startMusic();
  }, { once: true });
  window.addEventListener('keydown', () => {
    initAudio();
    startMusic();
  }, { once: true });

  // Debug hook for headless playtests (harmless in the shipped game).
  window.__game = { world, ui, screen: () => screen };

  announce('Verdant Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
