// ============================================================================
// Verdant Vale — render.js
// All canvas drawing of a frame: season sky, grass, fence, pond, market
// stall, the 24 beds with soil states, crops, gardener, critters, the full
// HUD (top bar + 28-day calendar, seed inventory, harvest inventory + orders,
// tool belt + water gauge + End Day button), banners, title and results
// screens. No game rules live here — it only paints the state it is given.
//
// Screen constants: SCREEN_TITLE, SCREEN_PLAY, SCREEN_RESULTS.
// The renderer owns only ephemeral visuals: particles, floating texts, hover
// and cursor-bed highlights, and the ambient clock.
// ============================================================================

import {
  BED_COLS, BED_COUNT, CANVAS_HEIGHT, CANVAS_WIDTH, CAN_CAPACITY, CROPS,
  GOAL_COINS, LAYOUT, PALETTE, SEASONS, TOOLS, TOTAL_DAYS, bedCenter, bedRect,
  cropById, cropsForSeason, seasonForDay, sellPrice, shopPrice,
} from './config.js';
import {
  CROP_COLORS, circle, drawBee, drawButterfly, drawCat, drawCoinIcon, drawCrop,
  drawGardener, drawGrandma, drawSeedPacket, drawSparkle, drawToolIcon,
  drawTrowelIcon,
} from './sprites.js';
import { TOOL_BASKET, TOOL_CAN, TOOL_HOE, TOOL_SEED } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RESULTS = 'results';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.panelCream;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, bold = false, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const floats = [];
  let hoverBed = -1;
  let cursorBed = -1;
  let mouseX = 0;
  let mouseY = 0;

  function addFloat(str, x, y, color = PALETTE.gold) {
    floats.push({ str, x, y, color, age: 0 });
  }

  function burst(x, y, color, n = 8) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      particles.push({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 20, age: 0, life: 0.6, color, size: 4 });
    }
  }

  function poof(x, y) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      particles.push({ x, y, vx: Math.cos(a) * 22, vy: Math.sin(a) * 14 - 8, age: 0, life: 0.4, color: '#D8C8A8', size: 6 });
    }
  }

  function droplets(x, y) {
    for (let i = 0; i < 5; i += 1) {
      particles.push({ x: x + i * 3 - 6, y, vx: 8 + i * 4, vy: 30 + i * 8, age: 0, life: 0.4, color: '#7FD8FF', size: 3 });
    }
  }

  function updateFx(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.age += dt;
      f.y -= 44 * dt;
      if (f.age >= 0.9) floats.splice(i, 1);
    }
  }

  // ---- background -------------------------------------------------------------

  function drawSky(state, t) {
    const s = seasonForDay(state.day);
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    g.addColorStop(0, s.skyTop);
    g.addColorStop(1, s.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // Grass field below the top bar.
    ctx.fillStyle = PALETTE.grassLight;
    ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
    // Checker patches + tufts.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 14; i += 1) {
      const px = 40 + ((i * 173) % 1200);
      const py = 90 + ((i * 97) % 460);
      ctx.beginPath();
      ctx.ellipse(px, py, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.grassHighlight;
    for (let i = 0; i < 10; i += 1) {
      const px = 90 + ((i * 211) % 1100);
      const py = 110 + ((i * 131) % 420);
      ctx.beginPath();
      ctx.ellipse(px, py, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sun, top-centre-right of the garden strip — sunny days only. On
    // cloudy or rainy days the sky stays sunless (the top bar still names
    // the weather).
    if (state.weather === 'sunny') {
      const sunX = 700;
      const sunY = 92;
      ctx.fillStyle = '#FFD23F';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,63,0.9)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + t * 0.05;
        ctx.beginPath();
        ctx.moveTo(sunX + Math.cos(a) * 25, sunY + Math.sin(a) * 25);
        ctx.lineTo(sunX + Math.cos(a) * 32, sunY + Math.sin(a) * 32);
        ctx.stroke();
      }
    }
    // Drifting clouds — clamped to the open sky strip above the garden
    // (x 320–950, y ~78–92), so they never drift over the inventory panels.
    drawCloud(320 + ((t * 8) % 580), 92);
    drawCloud(930 - ((t * 6) % 480), 78);
    if (state.weather === 'rainy') drawRain(t);
    if (state.day >= 22) drawSnow(t);
    drawPetals(state, t);
  }

  function drawCloud(x, y) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.arc(x + 16, y - 5, 16, 0, Math.PI * 2);
    ctx.arc(x + 34, y, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRain(t) {
    ctx.strokeStyle = 'rgba(127,179,224,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 53 + t * 40) % 1280;
      const y = (i * 37 + t * 300) % 720;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  }

  function drawSnow(t) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 20; i += 1) {
      const x = (i * 67 + t * 12) % 1280;
      const y = (i * 41 + t * 26) % 720;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPetals(state, t) {
    const s = seasonForDay(state.day);
    const count = state.day >= 22 ? 0 : 6;
    for (let i = 0; i < count; i += 1) {
      const x = (i * 197 + 300 + t * 14) % 1280;
      const y = 80 + ((i * 89 + t * 30) % 480);
      ctx.fillStyle = s.id === 'autumn' ? (i % 2 === 0 ? '#E8913A' : '#C96A2B') : s.blossom;
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, Math.sin(t + i) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFence(state) {
    const g = LAYOUT.garden;
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 5;
    ctx.strokeRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = PALETTE.woodLight;
    for (const px of [g.x, g.x + g.w / 2, g.x + g.w]) {
      ctx.fillRect(px - 4, g.y - 8, 8, 16);
    }
    // Winter festival lights along the top fence.
    if (state.day >= 22) {
      for (let i = 0; i < 12; i += 1) {
        const lx = g.x + 30 + i * 56;
        ctx.fillStyle = i % 2 === 0 ? '#FFD98A' : '#FFB7D5';
        ctx.beginPath();
        ctx.arc(lx, g.y + 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Stone path down the middle, between columns 3 and 4.
    ctx.fillStyle = '#C8A878';
    ctx.fillRect(626, 122, 22, 424);
    ctx.fillStyle = '#A8885A';
    for (let i = 0; i < 10; i += 1) {
      ctx.beginPath();
      ctx.ellipse(637, 140 + i * 42, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPond(state, t) {
    const p = LAYOUT.pond;
    ctx.fillStyle = '#5EC8F2';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2E7FA8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(p.x - 10 + Math.sin(t) * 3, p.y - 3, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'Pond [R]', p.x - p.rx - 6, p.y + 4, 11, PALETTE.ink, false, 'right');
  }

  function drawStall(state) {
    const s = LAYOUT.stall;
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(s.x, s.y + 18, s.w, s.h - 18);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x, s.y + 18, s.w, s.h - 18);
    // Striped awning.
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#E8384F' : '#FFF6E0';
      ctx.fillRect(s.x + i * (s.w / 6), s.y, s.w / 6, 18);
    }
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.strokeRect(s.x, s.y, s.w, 18);
    text(ctx, 'MARKET', s.x + s.w / 2, s.y + 36, 12, PALETTE.ink, true, 'center');
  }

  // ---- beds -------------------------------------------------------------------

  function drawBed(world, index, t) {
    const bed = world.state.beds[index];
    const r = bedRect(index);
    const stage = world.bedStage(bed);
    // Wood frame.
    ctx.fillStyle = PALETTE.woodDark;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    // Soil by state.
    let soil = PALETTE.soilDry;
    if (!bed.tilled) soil = '#6FA843'; // untilled: grass green with weeds
    else if (world.bedIsWet(bed)) soil = PALETTE.soilWet;
    else if (bed.tilled) soil = PALETTE.soilTilled;
    ctx.fillStyle = soil;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (!bed.tilled) {
      // Weeds + daisies on untilled beds.
      ctx.strokeStyle = '#4E9A33';
      ctx.lineWidth = 2;
      for (const [wx, wy] of [[-28, -18], [18, 14], [30, -22], [-12, 22]]) {
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2 + wx, r.y + r.h / 2 + wy);
        ctx.lineTo(r.x + r.w / 2 + wx, r.y + r.h / 2 + wy - 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      for (const [dx, dy] of [[-20, 8], [24, -6]]) {
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD23F';
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 - 20, r.y + r.h / 2 + 8, 1.8, 0, Math.PI * 2);
      ctx.arc(r.x + r.w / 2 + 24, r.y + r.h / 2 - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Furrow lines.
      ctx.strokeStyle = PALETTE.soilFurrow;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const fy = r.y + 26 + i * 24;
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.quadraticCurveTo(r.x + r.w / 2, fy + 3, r.x + r.w - 10, fy);
        ctx.stroke();
      }
      if (world.bedIsWet(bed)) {
        // Wet sheen sparkles.
        drawSparkle(ctx, r.x + 20, r.y + 18, 4, 0.8);
        drawSparkle(ctx, r.x + r.w - 22, r.y + r.h - 20, 4, 0.8);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(r.x + r.w / 2, r.y + r.h - 16, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Crop on top.
    if (bed.cropId) {
      const c = bedCenter(index);
      const soilY = r.y + r.h * 0.62;
      drawCrop(ctx, bed.cropId, stage, c.x, soilY, t);
      if (stage === 3) {
        // Pulsing gold ring: ready to harvest.
        const pulse = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(t * 5));
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
        ctx.stroke();
        ctx.restore();
      }
      if (world.state.day >= 22) {
        // Snow dusting on winter beds.
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(r.x + 14, r.y + 10, 3, 0, Math.PI * 2);
        ctx.arc(r.x + r.w - 16, r.y + 14, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Hover / keyboard-cursor highlight.
    if (index === hoverBed || index === cursorBed) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
      ctx.stroke();
    }
  }

  function drawTooltip(world) {
    if (hoverBed < 0) return;
    const bed = world.state.beds[hoverBed];
    const r = bedRect(hoverBed);
    let lines;
    if (!bed.tilled) lines = ['Untilled grass', 'Hoe (1) to till'];
    else if (!bed.cropId) lines = [world.bedIsWet(bed) ? 'Tilled — wet' : 'Tilled — dry', 'Plant a seed (3)'];
    else {
      const crop = cropById(bed.cropId);
      if (bed.withered) lines = [`${crop.name} — withered`, 'Hoe (1) to clear'];
      else if (world.isMature(bed)) lines = [`${crop.name} — ripe!`, 'Harvest (4)'];
      else lines = [`${crop.name} — ${['seed', 'sprout', 'growing', 'mature'][world.bedStage(bed)]}`, `${world.bedDaysLeft(bed)} day(s) left · ${world.bedIsWet(bed) ? 'wet' : 'dry'}`];
    }
    const w = 190;
    const h = 44;
    let x = Math.min(Math.max(mouseX + 14, 8), CANVAS_WIDTH - w - 8);
    let y = Math.min(Math.max(mouseY - h - 8, 70), CANVAS_HEIGHT - h - 8);
    panel(ctx, x, y, w, h, 0.95);
    text(ctx, lines[0], x + 10, y + 19, 14, PALETTE.ink, true);
    text(ctx, lines[1], x + 10, y + 36, 12, PALETTE.inkSoft);
  }

  // ---- HUD --------------------------------------------------------------------

  function drawTopBar(world) {
    const s = world.state;
    const season = seasonForDay(s.day);
    ctx.fillStyle = 'rgba(46,94,58,0.96)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
    // Title + leaf.
    ctx.fillStyle = '#8ED081';
    ctx.beginPath();
    ctx.ellipse(24, 32, 10, 6, -0.6, 0, Math.PI * 2);
    ctx.ellipse(30, 28, 8, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'Verdant Vale', 44, 40, 22, '#FFF6E0', true);
    // Coins + goal progress.
    drawCoinIcon(ctx, 218, 26, 11);
    text(ctx, `${s.coins}`, 234, 32, 22, '#FFC93C', true);
    text(ctx, `earned ${s.earned} / ${GOAL_COINS}`, 234, 52, 12, '#FFF6E0');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(330, 44, 48, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(330, 44, 48 * Math.min(1, s.earned / GOAL_COINS), 6);
    // Day + season + calendar strip.
    text(ctx, `Day ${s.day} / ${TOTAL_DAYS} · ${season.name}`, 640, 20, 17, '#FFF6E0', true, 'center');
    drawCalendar(s);
    // Weather.
    drawWeatherIcon(s.weather, 1080, 30);
    text(ctx, s.weather === 'rainy' ? 'Rain' : s.weather === 'cloudy' ? 'Cloudy' : 'Sunny', 1100, 26, 12, '#FFF6E0');
    text(ctx, `Tomorrow: ${s.tomorrowWeather}`, 1100, 44, 11, 'rgba(255,246,224,0.8)');
    // Buttons: shop / mute / pause.
    drawTopButton(1210, 14, 62, 36, 'Shop [B]', 'shop');
    text(ctx, s.muted ? 'Muted [M]' : 'Sound [M]', 1210, 56, 10, 'rgba(255,246,224,0.8)', false, 'center');
  }

  function drawTopButton(x, y, w, h, label, id) {
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 5, 13, PALETTE.ink, true, 'center');
    return { id, x, y, w, h };
  }

  function drawCalendar(s) {
    const cal = LAYOUT.calendar;
    for (let d = 1; d <= TOTAL_DAYS; d += 1) {
      const season = seasonForDay(d);
      const x = cal.x + (d - 1) * (cal.cellW + cal.gap);
      const y = cal.y;
      ctx.fillStyle = d < s.day ? '#8A8A7A' : season.band;
      if (d === s.day) ctx.fillStyle = PALETTE.gold;
      rr(ctx, x, y, cal.cellW, cal.cellH, 3);
      ctx.fill();
      ctx.strokeStyle = d === s.day ? '#FFF6E0' : 'rgba(0,0,0,0.25)';
      ctx.lineWidth = d === s.day ? 2.5 : 1;
      ctx.stroke();
      text(ctx, `${d}`, x + cal.cellW / 2, y + 15, 10, d === s.day ? '#3A2A18' : '#FFF6E0', d === s.day, 'center');
      if (d === TOTAL_DAYS) {
        text(ctx, '★', x + cal.cellW / 2, y - 2, 11, PALETTE.gold, true, 'center');
      }
    }
  }

  function drawWeatherIcon(weather, x, y) {
    if (weather === 'sunny') {
      ctx.fillStyle = '#FFD23F';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather === 'cloudy') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x - 4, y, 6, 0, Math.PI * 2);
      ctx.arc(x + 3, y - 2, 7, 0, Math.PI * 2);
      ctx.arc(x + 8, y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#BFE8FF';
      ctx.beginPath();
      ctx.arc(x - 4, y - 3, 6, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7FB3E0';
      ctx.lineWidth = 2;
      for (const dx of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + 4);
        ctx.lineTo(x + dx - 2, y + 10);
        ctx.stroke();
      }
    }
  }

  function drawSeedPanel(world) {
    const s = world.state;
    const p = LAYOUT.leftPanel;
    panel(ctx, p.x, p.y, p.w, p.h);
    text(ctx, 'Seed Inventory', p.x + 14, p.y + 26, 18, PALETTE.ink, true);
    const seasonCrops = cropsForSeason(s.seasonIndex);
    let y = p.y + 48;
    for (const crop of seasonCrops) {
      drawSeedRow(crop, s.seeds[crop.id] || 0, y, true);
      y += 36;
    }
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x + 14, y + 2);
    ctx.lineTo(p.x + p.w - 14, y + 2);
    ctx.stroke();
    text(ctx, 'Other seasons', p.x + 14, y + 20, 12, PALETTE.inkSoft, true);
    y += 30;
    for (const crop of CROPS.filter((c) => c.season !== s.seasonIndex)) {
      const n = s.seeds[crop.id] || 0;
      drawSeedRow(crop, n, y, n > 0);
      y += 32;
    }
    text(ctx, 'Seeds are bought in the shop [B].', p.x + 14, p.y + p.h - 14, 12, PALETTE.inkSoft);
    function drawSeedRow(crop, n, rowY, active) {
      drawSeedPacket(ctx, crop.id, p.x + 14, rowY, 20, 26);
      ctx.save();
      if (!active) ctx.globalAlpha = 0.45;
      text(ctx, crop.name, p.x + 44, rowY + 18, 15, PALETTE.ink, true);
      ctx.restore();
      text(ctx, `${crop.seedCost}c`, p.x + p.w - 74, rowY + 18, 13, PALETTE.inkSoft);
      text(ctx, `×${n}`, p.x + p.w - 36, rowY + 19, 16, n > 0 ? PALETTE.ink : PALETTE.inkSoft, true);
    }
  }

  function drawHarvestPanel(world) {
    const s = world.state;
    const p = LAYOUT.rightPanel;
    panel(ctx, p.x, p.y, p.w, p.h);
    text(ctx, 'Harvest Inventory', p.x + 14, p.y + 26, 18, PALETTE.ink, true);
    const entries = Object.entries(s.harvest);
    let y = p.y + 48;
    if (entries.length === 0) {
      // An empty basket means one of three things, and the panel must say
      // which: nothing has ever been harvested yet (early days), or the
      // overnight market sold everything ("Sold out"). Never "No harvest
      // yet" beside a festival triumph, and never "Sold out" when nothing
      // was ever picked.
      if (s.harvestedCount > 0 || s.salesTotal > 0 || s.ordersTotal > 0) {
        text(ctx, 'Sold out —', p.x + 14, y + 8, 13, PALETTE.inkSoft);
        text(ctx, 'everything went to market!', p.x + 14, y + 26, 13, PALETTE.inkSoft);
      } else if (s.day === 1) {
        text(ctx, 'No harvest yet —', p.x + 14, y + 8, 13, PALETTE.inkSoft);
        text(ctx, 'your first lettuce is 2 days away!', p.x + 14, y + 26, 13, PALETTE.inkSoft);
      } else {
        text(ctx, 'No harvest yet —', p.x + 14, y + 8, 13, PALETTE.inkSoft);
        text(ctx, 'nothing is ripe yet — keep watering!', p.x + 14, y + 26, 13, PALETTE.inkSoft);
      }
      y += 48;
    } else {
      for (const [id, n] of entries) {
        const crop = cropById(id);
        drawToolIcon(ctx, 'basket', p.x + 24, y + 10, 0.9);
        circle(ctx, p.x + 24, y + 2, 5, CROP_COLORS[id]);
        text(ctx, crop.name, p.x + 44, y + 18, 15, PALETTE.ink, true);
        text(ctx, `×${n} · ${sellPrice(crop, !!s.harvestInSeason[id])}c each`, p.x + p.w - 14, y + 18, 13, PALETTE.inkSoft, false, 'right');
        y += 34;
      }
    }
    // Orders board. On festival day the market is closed: no Deliver
    // buttons beside the results (the day's orders are done, and the
    // input layer also refuses clicks on this screen).
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x + 14, y + 4);
    ctx.lineTo(p.x + p.w - 14, y + 4);
    ctx.stroke();
    text(ctx, "Today's Orders", p.x + 14, y + 26, 15, PALETTE.ink, true);
    y += 38;
    if (s.festival) {
      text(ctx, 'Festival day — orders are closed.', p.x + 14, y + 13, 13, PALETTE.inkSoft);
      y += 34;
    } else {
    for (const order of s.orders) {
      const crop = cropById(order.cropId);
      const have = s.harvest[order.cropId] || 0;
      const fillable = have >= order.qty && !order.filled;
      circle(ctx, p.x + 24, y + 8, 7, CROP_COLORS[order.cropId]);
      text(ctx, `${order.qty}× ${crop.name}`, p.x + 38, y + 13, 13, PALETTE.ink, true);
      if (order.filled) {
        text(ctx, 'Done ✓', p.x + p.w - 14, y + 13, 13, PALETTE.leafGreen, true, 'right');
      } else {
        text(ctx, `pay ${order.pay}c`, p.x + p.w - 76, y + 13, 12, PALETTE.inkSoft, false, 'right');
        ctx.fillStyle = fillable ? PALETTE.gold : '#D8C8A8';
        rr(ctx, p.x + p.w - 70, y - 4, 58, 24, 6);
        ctx.fill();
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        text(ctx, 'Deliver', p.x + p.w - 41, y + 13, 12, PALETTE.ink, true, 'center');
      }
      y += 34;
    }
    }
    // Festival countdown.
    const left = TOTAL_DAYS - s.day;
    text(ctx, left > 0 ? `Harvest Festival in ${left} day${left === 1 ? '' : 's'}!` : 'Harvest Festival today!', p.x + 14, p.y + p.h - 14, 14, PALETTE.ink, true);
  }

  function drawBottomBar(world, ui) {
    const s = world.state;
    ctx.fillStyle = 'rgba(46,94,58,0.96)';
    ctx.fillRect(0, 576, CANVAS_WIDTH, 144);
    // Tool belt.
    const belt = LAYOUT.toolBelt;
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const x = belt.x + i * (belt.slotW + belt.gap);
      const y = belt.y - (s.tool === i ? 6 : 0);
      ctx.fillStyle = s.tool === i ? PALETTE.gold : PALETTE.panelCream;
      rr(ctx, x, y, belt.slotW, belt.slotH, 10);
      ctx.fill();
      ctx.strokeStyle = s.tool === i ? PALETTE.ink : PALETTE.inkSoft;
      ctx.lineWidth = s.tool === i ? 3 : 2;
      ctx.stroke();
      drawToolIcon(ctx, tool.id, x + belt.slotW / 2, y + 34, s.tool === i ? 1.25 : 1);
      text(ctx, tool.name, x + belt.slotW / 2, y + 66, 13, PALETTE.ink, true, 'center');
      text(ctx, tool.key, x + 10, y + 16, 11, PALETTE.inkSoft, true);
    }
    // Water gauge: 8 droplet pips to the right of the whole belt.
    const gx = belt.x + TOOLS.length * (belt.slotW + belt.gap) + 12;
    text(ctx, 'Water', gx + 46, belt.y + 14, 12, '#FFF6E0', true, 'center');
    for (let i = 0; i < CAN_CAPACITY; i += 1) {
      const px = gx + i * 12;
      const py = belt.y + 34;
      ctx.fillStyle = i < s.water ? '#7FD8FF' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, `${s.water} / ${CAN_CAPACITY}`, gx + 46, belt.y + 56, 12, '#FFF6E0', false, 'center');
    text(ctx, 'Pond [R] to refill', gx + 46, belt.y + 74, 11, 'rgba(255,246,224,0.7)', false, 'center');
    // Seed picker row (only when the seed tool is armed).
    if (s.tool === TOOL_SEED && ui.pickerOpen) drawSeedPicker(world);
    // End Day button.
    const b = LAYOUT.endDayButton;
    ctx.fillStyle = '#4E9A33';
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#FFF6E0';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '☾  End Day', b.x + b.w / 2, b.y + 28, 18, '#FFF6E0', true, 'center');
    text(ctx, '[Space]', b.x + b.w / 2, b.y + 50, 12, '#FFF6E0', false, 'center');
    // Tip line.
    text(ctx, ui.tip, 330, 712, 13, 'rgba(255,246,224,0.85)');
    text(ctx, '1-4 tools · R refill · B shop · H help · M mute · P pause', 1060, 712, 11, 'rgba(255,246,224,0.6)', false, 'center');
  }

  function drawSeedPicker(world) {
    const s = world.state;
    const seasonCrops = cropsForSeason(s.seasonIndex);
    const owned = Object.keys(s.seeds).filter((id) => (s.seeds[id] || 0) > 0 && !seasonCrops.some((c) => c.id === id));
    const list = [...seasonCrops, ...owned.map((id) => cropById(id))];
    const w = list.length * 108 + 16;
    const x0 = 640 - w / 2;
    const y0 = 516;
    panel(ctx, x0, y0, w, 52, 0.95);
    list.forEach((crop, i) => {
      const x = x0 + 12 + i * 108;
      const armed = s.armedSeed === crop.id;
      if (armed) {
        ctx.fillStyle = PALETTE.gold;
        rr(ctx, x - 4, y0 + 6, 100, 40, 8);
        ctx.fill();
      }
      drawSeedPacket(ctx, crop.id, x, y0 + 12, 18, 24);
      text(ctx, crop.name, x + 24, y0 + 22, 13, PALETTE.ink, true);
      text(ctx, `×${s.seeds[crop.id] || 0} · ${crop.seedCost}c`, x + 24, y0 + 38, 11, PALETTE.inkSoft);
    });
  }

  // ---- gardener placement -----------------------------------------------------

  function gardenerPos(world) {
    if (world.state.gardenerStage) return world.state.gardenerStage;
    // Idle: at the garden's edge on the stone path; after an action, beside
    // the last bed acted on.
    const last = world.state.lastBed ?? -1;
    if (last >= 0) {
      const r = bedRect(last);
      const onPath = r.x + r.w < 626;
      return { x: onPath ? r.x + r.w + 12 : r.x - 12, y: r.y + r.h - 6, facing: onPath ? 1 : -1, pour: false };
    }
    return { x: 637, y: 300, facing: -1, pour: false };
  }

  // ---- overlays ---------------------------------------------------------------

  function drawBanner(world) {
    const b = world.state.banner;
    if (!b) return;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = PALETTE.deepGreen;
    rr(ctx, 390, 240, 500, 110, 14);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, 390, 240, 500, 110, 14);
    ctx.stroke();
    text(ctx, b.text, 640, 288, 28, '#FFF6E0', true, 'center');
    text(ctx, b.sub, 640, 318, 16, '#FFC93C', false, 'center');
  }

  function drawSummary(world) {
    const s = world.state.summary;
    if (!s) return;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    panel(ctx, 390, 170, 500, 330, 1);
    text(ctx, `Day ${world.state.day - 1} — Nightfall`, 640, 210, 24, PALETTE.ink, true, 'center');
    text(ctx, `Crops harvested today: ${s.harvested}`, 640, 256, 16, PALETTE.ink, false, 'center');
    text(ctx, `Coins earned overnight: ${s.coinsEarned}`, 640, 286, 16, PALETTE.ink, false, 'center');
    text(ctx, `Orders completed: ${s.ordersDone}`, 640, 316, 16, PALETTE.ink, false, 'center');
    text(ctx, s.withered > 0 ? `Crops withered: ${s.withered}` : 'No crops withered.', 640, 346, 16, s.withered > 0 ? '#B98A4A' : PALETTE.ink, false, 'center');
    text(ctx, `Tomorrow: ${s.weather === 'rainy' ? 'Rain — free watering!' : s.weather === 'cloudy' ? 'Cloudy' : 'Sunny'}`, 640, 386, 16, PALETTE.leafGreen, true, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 540, 420, 200, 48, 10);
    ctx.fill();
    text(ctx, 'Start Day ' + world.state.day, 640, 451, 17, PALETTE.ink, true, 'center');
    text(ctx, 'Click or press Space to continue', 640, 490, 12, PALETTE.inkSoft, false, 'center');
  }

  function drawShop(world) {
    const s = world.state;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    panel(ctx, 330, 100, 620, 520, 1);
    text(ctx, 'Seed Shop', 640, 140, 26, PALETTE.ink, true, 'center');
    text(ctx, `You have ${s.coins} coins · ${seasonForDay(s.day).name} seeds at full price, others +50%`, 640, 166, 14, PALETTE.inkSoft, false, 'center');
    let y = 190;
    for (const crop of CROPS) {
      const price = shopPrice(crop, s.seasonIndex);
      const inSeason = crop.season === s.seasonIndex;
      drawSeedPacket(ctx, crop.id, 360, y, 22, 28);
      text(ctx, crop.name, 396, y + 14, 16, PALETTE.ink, true);
      text(ctx, `${crop.days} days · sells ${crop.sell}${inSeason ? ` (+${crop.bonus} in ${SEASONS[crop.season].name})` : ''} · ${crop.waterNeed === 'daily' ? 'water daily' : 'water every other day'}`, 396, y + 30, 12, PALETTE.inkSoft);
      const afford = s.coins >= price;
      ctx.fillStyle = afford ? PALETTE.gold : '#D8C8A8';
      rr(ctx, 830, y - 2, 90, 32, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, `Buy ${price}c`, 875, y + 19, 14, PALETTE.ink, true, 'center');
      y += 40;
    }
    text(ctx, 'Click a Buy button, or press B / Esc to close.', 640, 600, 13, PALETTE.inkSoft, false, 'center');
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    panel(ctx, 390, 130, 500, 440, 1);
    text(ctx, 'How to play', 640, 170, 26, PALETTE.ink, true, 'center');
    const lines = [
      `Goal: earn ${GOAL_COINS} coins by the Harvest Festival, Day 28.`,
      '',
      '1 Hoe — till grass, clear withered crops',
      '2 Watering can — water a bed (8 beds per fill)',
      '3 Seeds — pick a seed, then click a tilled bed',
      '4 Basket — harvest ripe (gold-ringed) crops',
      '',
      'R — refill the can at the pond (free)',
      'Space — end the day (crops grow overnight)',
      'B — seed shop · H — this help · M — mute · P — pause',
      '',
      'Watered soil stays wet into tomorrow.',
      'Rain waters everything for free. Cloudy days are gentle.',
      'Sell at the market overnight; orders pay ~1.5×.',
      'Plant in-season crops for the season bonus!',
    ];
    lines.forEach((line, i) => text(ctx, line, 640, 205 + i * 24, line.startsWith('Goal') ? 15 : 14, line.startsWith('Goal') ? PALETTE.leafGreen : PALETTE.ink, line.startsWith('Goal'), 'center'));
    text(ctx, 'Press H or Esc to close.', 640, 545, 13, PALETTE.inkSoft, false, 'center');
  }

  function drawTitle(world) {
    const s = world.state;
    ctx.fillStyle = 'rgba(20,40,24,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    panel(ctx, 290, 120, 700, 470, 1);
    drawGrandma(ctx, 640, 190, 30);
    text(ctx, 'Verdant Vale', 640, 268, 46, PALETTE.ink, true, 'center');
    text(ctx, "Grandma Rose left you her garden — and one last challenge.", 640, 308, 17, PALETTE.ink, false, 'center');
    text(ctx, 'Grow it back to life before the Harvest Festival,', 640, 334, 17, PALETTE.ink, false, 'center');
    text(ctx, 'and the Golden Trowel is yours.', 640, 360, 17, PALETTE.ink, false, 'center');
    text(ctx, `Earn ${GOAL_COINS} coins in 28 days · 4 seasons · 12 crops`, 640, 398, 15, PALETTE.leafGreen, true, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 490, 420, 300, 54, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Start Gardening', 640, 455, 20, PALETTE.ink, true, 'center');
    text(ctx, 'Click or press Space · H for help', 640, 500, 13, PALETTE.inkSoft, false, 'center');
    text(ctx, '1 Hoe · 2 Water · 3 Seeds · 4 Harvest · Space End Day', 640, 528, 13, PALETTE.inkSoft, false, 'center');
    text(ctx, 'A tiny garden game by @mytlyy0745 for make.fun', 640, 566, 12, PALETTE.inkSoft, false, 'center');
  }

  function drawResults(world) {
    const s = world.state;
    const CX = 600;
    // The winter garden stays visible: a light veil (not a blackout) over
    // the whole frame, and a narrow card (480 wide, centred) that leaves
    // the beds, the gardener with the Golden Trowel (right of the card)
    // and both inventory panels in view. The shot must still read as a
    // results screen AND show gameplay.
    ctx.fillStyle = 'rgba(20,40,24,0.35)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    panel(ctx, 360, 100, 480, 520, 1);
    text(ctx, 'Harvest Festival — Day 28', CX, 128, 28, PALETTE.ink, true, 'center');
    if (s.won) {
      drawTrowelIcon(ctx, CX, 168, 2.2);
      text(ctx, 'Golden Trowel Awarded!', CX, 208, 26, '#D9A41A', true, 'center');
    } else {
      drawTrowelIcon(ctx, CX, 168, 2.2);
      text(ctx, s.trowel === 'silver' ? 'Silver Trowel' : s.trowel === 'bronze' ? 'Bronze Trowel' : 'The soil will wait for you.', CX, 208, 24, PALETTE.ink, true, 'center');
    }
    text(ctx, `You earned ${s.earned} coins`, CX, 252, 30, PALETTE.ink, true, 'center');
    text(ctx, s.won ? `Goal: ${GOAL_COINS} — met!` : `Goal: ${GOAL_COINS} — ${GOAL_COINS - s.earned} short`, CX, 284, 16, s.won ? PALETTE.leafGreen : '#B98A4A', true, 'center');
    // Ledger rows add up to the earned total: market sales are shown
    // without the season bonuses (which have their own row), because the
    // bonus is part of the sale price, not extra money on top of it.
    const rows = [
      ['Market sales', s.salesTotal - s.bonusTotal],
      ['Orders', s.ordersTotal],
      ['Season bonuses', s.bonusTotal],
    ];
    let y = 318;
    for (const [label, value] of rows) {
      text(ctx, label, 400, y, 16, PALETTE.ink);
      text(ctx, `${value} coins`, 800, y, 16, PALETTE.ink, true, 'right');
      y += 28;
    }
    const best = s.bestCropId ? cropById(s.bestCropId) : null;
    text(ctx, best ? `Best crop: ${best.name} (${s.bestCropCoins} coins)` : 'Best crop: —', CX, y + 8, 16, PALETTE.ink, false, 'center');
    text(ctx, `Crops grown: ${s.cropsGrown} · Withered: ${s.witheredCount}`, CX, y + 36, 16, PALETTE.ink, false, 'center');
    drawGrandma(ctx, 520, y + 84, 24);
    text(ctx, s.won ? '“You did it, sprout.”' : '“The soil will wait for you.”', 560, y + 92, 16, PALETTE.inkSoft, false, 'left');
    text(ctx, '— Grandma Rose', 560, y + 116, 13, PALETTE.inkSoft, false, 'left');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 430, y + 138, 150, 48, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Play Again', 505, y + 168, 17, PALETTE.ink, true, 'center');
    ctx.fillStyle = PALETTE.panelCream;
    rr(ctx, 620, y + 138, 150, 48, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    text(ctx, 'Keep Gardening', 695, y + 168, 17, PALETTE.ink, true, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    text(ctx, 'Paused — press P to resume', 640, 360, 28, '#FFF6E0', true, 'center');
  }

  // ---- critters -----------------------------------------------------------------

  function drawCritters(state, t) {
    const season = seasonForDay(state.day);
    // Bees over flowering crops (spring/summer).
    if (season.index <= 1) {
      const bx = 520 + Math.sin(t * 0.7) * 60;
      const by = 220 + Math.cos(t * 0.9) * 24;
      drawBee(ctx, bx, by, t);
      drawBee(ctx, 760 + Math.cos(t * 0.5) * 50, 300 + Math.sin(t * 0.8) * 30, t + 2);
    }
    // Butterflies (2 in summer, 1 otherwise, none in winter).
    if (season.index === 1) {
      drawButterfly(ctx, 480 + Math.sin(t * 0.4) * 80, 180 + Math.cos(t * 0.6) * 20, '#C9A8E8', t);
      drawButterfly(ctx, 820 + Math.cos(t * 0.35) * 70, 260 + Math.sin(t * 0.5) * 24, '#FFD23F', t + 3);
    } else if (season.index <= 2) {
      drawButterfly(ctx, 600 + Math.sin(t * 0.4) * 90, 200 + Math.cos(t * 0.55) * 22, '#C9A8E8', t);
    }
    // Fireflies on winter evenings.
    if (season.index === 3) {
      for (let i = 0; i < 6; i += 1) {
        const fx = 340 + ((i * 113 + t * 10) % 620);
        const fy = 150 + ((i * 67 + t * 6) % 380);
        ctx.fillStyle = `rgba(255,217,138,${0.5 + 0.5 * Math.sin(t * 3 + i)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Miso the cat, asleep on the top fence (right side).
    drawCat(ctx, 962, 116, state.catAwake, t);
  }

  function drawTitleSign(state) {
    // Wooden sign banner across the top of the garden (cover shot only).
    ctx.fillStyle = '#7A4E28';
    rr(ctx, 370, 78, 500, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#B07A45';
    rr(ctx, 376, 82, 488, 32, 6);
    ctx.fill();
    text(ctx, 'Verdant Vale', 620, 100, 22, '#FFF6E0', true, 'center');
    text(ctx, `Grandma Rose's garden — Day ${state.day}`, 620, 116, 12, '#FFF6E0', false, 'center');
    // Sign posts.
    ctx.fillStyle = '#7A4E28';
    ctx.fillRect(382, 118, 6, 12);
    ctx.fillRect(852, 118, 6, 12);
  }

  // ---- hit regions (input.js asks the renderer, which owns the geometry) ----

  function regions(world, ui) {
    const s = world.state;
    const out = { beds: [], tools: [], orders: [], shopItems: [], picker: [] };
    for (let i = 0; i < BED_COUNT; i += 1) out.beds.push(bedRect(i));
    const belt = LAYOUT.toolBelt;
    for (let i = 0; i < TOOLS.length; i += 1) {
      out.tools.push({ x: belt.x + i * (belt.slotW + belt.gap), y: belt.y - 6, w: belt.slotW, h: belt.slotH + 6 });
    }
    out.endDay = { ...LAYOUT.endDayButton };
    out.shopButton = { x: 1210, y: 14, w: 62, h: 36 };
    out.pond = { x: 898, y: 549, w: 104, h: 26 };
    out.cat = { x: 938, y: 92, w: 48, h: 40 };
    // Orders: mirror drawHarvestPanel's layout exactly. On festival day
    // the panel draws no Deliver buttons, so there are no order regions.
    const p = LAYOUT.rightPanel;
    let y = p.y + 48;
    const entries = Object.entries(s.harvest);
    y += entries.length === 0 ? 48 : entries.length * 34;
    y += 4 + 26 + 38;
    if (!s.festival) {
    for (const order of s.orders) {
      out.orders.push({ id: order.id, x: p.x + p.w - 70, y: y - 4, w: 58, h: 24, filled: order.filled });
      y += 34;
    }
    }
    if (ui.shopOpen) {
      for (let i = 0; i < CROPS.length; i += 1) {
        out.shopItems.push({ cropId: CROPS[i].id, x: 830, y: 190 + i * 40 - 2, w: 90, h: 32 });
      }
    }
    if (ui.pickerOpen && s.tool === TOOL_SEED) {
      const seasonCrops = cropsForSeason(s.seasonIndex);
      const owned = Object.keys(s.seeds).filter((id) => (s.seeds[id] || 0) > 0 && !seasonCrops.some((c) => c.id === id));
      const list = [...seasonCrops, ...owned.map((id) => cropById(id))];
      const w = list.length * 108 + 16;
      const x0 = 640 - w / 2;
      list.forEach((crop, i) => {
        out.picker.push({ cropId: crop.id, x: x0 + 12 + i * 108 - 4, y: 516 + 6, w: 100, h: 40 });
      });
    }
    if (s.summary) out.summaryButton = { x: 540, y: 420, w: 200, h: 48 };
    out.titleButton = { x: 490, y: 420, w: 300, h: 54 };
    out.playAgainButton = { x: 430, y: 540, w: 150, h: 48 };
    out.keepGardeningButton = { x: 620, y: 540, w: 150, h: 48 };
    return out;
  }

  // ---- main draw --------------------------------------------------------------

  function draw(world, screen, ui) {
    const s = world.state;
    const t = ui.frozenTime !== undefined ? ui.frozenTime : s.time;
    updateFx(ui.dt || 0);
    drawSky(s, t);
    drawFence(s);
    drawStall(s);
    drawPond(s, t);
    for (let i = 0; i < BED_COUNT; i += 1) drawBed(world, i, t);
    drawCritters(s, t);
    // Gardener: mid-garden with the tool in hand.
    const gp = gardenerPos(world);
    const toolId = s.tool === TOOL_HOE ? 'hoe' : s.tool === TOOL_CAN ? 'can' : s.tool === TOOL_SEED ? 'seed' : 'basket';
    const pouring = s.tool === TOOL_CAN && (gp.pour || ui.pouring);
    drawGardener(ctx, gp.x, gp.y, gp.facing, s.festival ? 'trowel' : toolId, pouring, t);
    // Staged frozen droplet arc (screenshots): droplets mid-air over a bed.
    if (s.fx && s.fx.droplets) {
      ctx.fillStyle = '#7FD8FF';
      for (const [dx, dy] of s.fx.droplets) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#BFE8FF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.fx.droplets[0][0] - 4, s.fx.droplets[0][1] + 30, 5, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    if (ui.coverSign) drawTitleSign(s);
    // Particles + floating texts.
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const f of floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - f.age / 0.9);
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFF6E0';
      ctx.strokeText(f.str, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.str, f.x, f.y);
      ctx.restore();
    }
    // HUD is always on top, never hidden.
    drawTopBar(world);
    drawSeedPanel(world);
    drawHarvestPanel(world);
    drawBottomBar(world, ui);
    drawTooltip(world);
    // Cursor mirrors the selected tool over a bed.
    if (hoverBed >= 0) {
      const toolId = s.tool === TOOL_HOE ? 'hoe' : s.tool === TOOL_CAN ? 'can' : s.tool === TOOL_SEED ? 'seed' : 'basket';
      drawToolIcon(ctx, toolId, mouseX + 20, mouseY + 20, 0.8);
    }
    if (s.banner) drawBanner(world);
    if (screen === SCREEN_TITLE) drawTitle(world);
    if (ui.shopOpen) drawShop(world);
    if (ui.helpOpen) drawHelp();
    if (s.summary && screen === SCREEN_PLAY) drawSummary(world);
    if (screen === SCREEN_RESULTS) drawResults(world);
    if (ui.paused) drawPaused();
  }

  return {
    draw,
    regions,
    addFloat,
    burst,
    poof,
    droplets,
    setHover(bed, x, y) {
      hoverBed = bed;
      mouseX = x;
      mouseY = y;
    },
    setCursorBed(bed) {
      cursorBed = bed;
    },
  };
}
