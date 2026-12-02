// ============================================================================
// Verdant Vale — sprites.js
// Canvas-primitive drawing only: one function per crop (drawLettuce …
// drawTurnip), the gardener in all four tool poses, Miso the cat, bees,
// butterflies, and the tool/coin icons. No image assets anywhere. No state
// lives here — every function takes exactly what it draws.
//
// Crop specs follow ART.md §2; the winter table follows DESIGN.md §6
// (Cabbage, Leek, Golden Turnip). Per the reconciliation note, cabbage is
// drawn with kale's leafy-green visual: a dark curly leafy head.
// ============================================================================

import { PALETTE } from './config.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function outline(ctx) {
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Four-point gold sparkle star above a mature crop. */
export function drawSparkle(ctx, x, y, size, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

/** Stage 0 — seed mound: dark ellipse with three pale seed dots. */
export function drawSeedMound(ctx, x, y) {
  ellipse(ctx, x, y, 11, 5, '#5A3A1E');
  circle(ctx, x - 4, y - 2, 1.6, '#F5E6C8');
  circle(ctx, x, y - 3, 1.6, '#F5E6C8');
  circle(ctx, x + 4, y - 2, 1.6, '#F5E6C8');
}

/** Stage 1 — sprout: two small leaves on a short stem. */
export function drawSprout(ctx, x, y, color = '#8ED081') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 7);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - 8);
  ctx.rotate(-0.5);
  ellipse(ctx, -5, -2, 6, 3.5, color);
  ctx.rotate(1.0);
  ellipse(ctx, 5, -2, 6, 3.5, color);
  ctx.restore();
}

/** Stage 4 — withered: drooped brown plant, stem sagging. */
export function drawWithered(ctx, x, y) {
  ctx.strokeStyle = PALETTE.withered;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3, y - 10, x + 10, y - 6);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 10, y - 6);
  ctx.rotate(0.7);
  ellipse(ctx, 0, 0, 7, 3.5, PALETTE.withered);
  ctx.restore();
  ctx.save();
  ctx.translate(x + 2, y - 12);
  ctx.rotate(-0.6);
  ellipse(ctx, 0, 0, 6, 3, PALETTE.withered);
  ctx.restore();
  circle(ctx, x - 6, y - 2, 2, '#C8A878');
  circle(ctx, x + 12, y + 1, 2, '#C8A878');
}

// ---- spring -----------------------------------------------------------------

export function drawLettuce(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#8ED081');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2) * 1.5;
  if (stage === 2) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, x + sway + Math.cos(a) * 8, y - 8 + Math.sin(a) * 4, 9, 7, '#A8E08A');
    }
    return;
  }
  // Mature head: a leafy ring around a pale heart, so the silhouette is a
  // lettuce, not a bare pale disc.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ellipse(ctx, x + sway + Math.cos(a) * 15, y - 12 + Math.sin(a) * 11, 9, 6.5, i % 2 === 0 ? '#8ED081' : '#7CC24A');
  }
  circle(ctx, x + sway, y - 12, 17, '#B5E89B');
  ctx.strokeStyle = '#7CC24A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + sway, y - 12, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8ED081';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + sway - 6, y - 16, 8, Math.PI * 0.9, Math.PI * 1.9);
  ctx.arc(x + sway + 7, y - 8, 7, Math.PI * 1.1, Math.PI * 2.1);
  ctx.stroke();
  drawSparkle(ctx, x + sway + 16, y - 34, 5);
}

export function drawCarrot(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) {
    ctx.strokeStyle = '#6FBF5A';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + i * 4, y - 12);
      ctx.stroke();
    }
    return;
  }
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 1) * 1.5;
  ctx.strokeStyle = stage === 2 ? '#5FA83A' : '#4E9A33';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + sway, y);
    ctx.quadraticCurveTo(x + sway + i * 5, y - 16, x + sway + i * 8, y - (stage === 2 ? 24 : 30));
    ctx.stroke();
  }
  if (stage === 3) {
    ellipse(ctx, x + sway, y - 2, 9, 6, '#FF7A29');
    circle(ctx, x + sway - 3, y - 4, 1.5, '#FFB37A');
    circle(ctx, x + sway + 3, y - 3, 1.5, '#FFB37A');
    drawSparkle(ctx, x + sway + 15, y - 34, 5);
  }
}

export function drawStrawberry(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#7CC24A');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 2) * 1.5;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ellipse(ctx, x + sway + Math.cos(a) * 9, y - 7 + Math.sin(a) * 4, 9, 6, '#4E9A33');
  }
  if (stage === 2) {
    for (const [fx, fy] of [[-8, -14], [6, -16], [0, -10]]) {
      circle(ctx, x + sway + fx, y + fy, 3, '#FFFFFF');
    }
    return;
  }
  for (const [bx, by] of [[-11, -4], [10, -6], [0, -2]]) {
    circle(ctx, x + sway + bx - 3, y + by - 3, 5, '#E8384F');
    circle(ctx, x + sway + bx + 3, y + by - 3, 5, '#E8384F');
    ctx.fillStyle = '#E8384F';
    ctx.beginPath();
    ctx.moveTo(x + sway + bx - 7, y + by - 1);
    ctx.lineTo(x + sway + bx + 7, y + by - 1);
    ctx.lineTo(x + sway + bx, y + by + 7);
    ctx.closePath();
    ctx.fill();
    circle(ctx, x + sway + bx - 2, y + by, 1, '#FFFFFF');
    circle(ctx, x + sway + bx + 2, y + by + 2, 1, '#FFFFFF');
  }
  drawSparkle(ctx, x + sway + 15, y - 26, 5);
}

// ---- summer -----------------------------------------------------------------

export function drawTomato(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#7CC24A');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 3) * 1.5;
  const h = stage === 2 ? 30 : 38;
  ctx.strokeStyle = '#8A6A45';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + sway + 10, y);
  ctx.lineTo(x + sway + 10, y - h);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + sway + 4, y - h + 8);
  ctx.lineTo(x + sway + 16, y - h + 8);
  ctx.stroke();
  ctx.strokeStyle = '#4E9A33';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + sway, y);
  ctx.quadraticCurveTo(x + sway - 4, y - h / 2, x + sway + 2, y - h);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const ly = y - 8 - i * 8;
    ctx.fillStyle = '#4E9A33';
    ctx.beginPath();
    ctx.moveTo(x + sway + (i % 2 === 0 ? -2 : 2), ly);
    ctx.lineTo(x + sway + (i % 2 === 0 ? -12 : 12), ly - 5);
    ctx.lineTo(x + sway + (i % 2 === 0 ? -2 : 2), ly - 10);
    ctx.closePath();
    ctx.fill();
  }
  if (stage === 3) {
    for (const [fx, fy] of [[-8, -14], [8, -22], [2, -30]]) {
      circle(ctx, x + sway + fx, y + fy, 8, '#E8384F');
      ctx.strokeStyle = '#4E9A33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + sway + fx, y + fy - 8);
      ctx.lineTo(x + sway + fx - 4, y + fy - 12);
      ctx.moveTo(x + sway + fx, y + fy - 8);
      ctx.lineTo(x + sway + fx + 4, y + fy - 12);
      ctx.stroke();
      circle(ctx, x + sway + fx - 3, y + fy - 3, 1.5, '#FF8A8A');
    }
    drawSparkle(ctx, x + sway + 15, y - 44, 5);
  }
}

export function drawCorn(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) {
    ctx.strokeStyle = '#A8D94A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 12);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y - 12);
    ctx.stroke();
    return;
  }
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.1 + 4) * 2;
  const h = stage === 2 ? 40 : 52;
  ctx.strokeStyle = '#5FA83A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + sway, y - h);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const by = y - 10 - i * 13;
    const dir = i % 2 === 0 ? -1 : 1;
    ctx.strokeStyle = '#5FA83A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.5, by);
    ctx.quadraticCurveTo(x + sway * 0.5 + dir * 14, by - 4, x + sway * 0.5 + dir * 20, by + 6);
    ctx.stroke();
  }
  if (stage === 3) {
    ellipse(ctx, x + sway + 7, y - 30, 7, 13, '#FFD23F');
    ctx.fillStyle = '#5FA83A';
    ctx.beginPath();
    ctx.moveTo(x + sway + 1, y - 20);
    ctx.lineTo(x + sway + 7, y - 34);
    ctx.lineTo(x + sway + 13, y - 20);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, x + sway + 7, y - 30, 7, 13, 'rgba(255,210,63,0.85)');
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath();
    ctx.moveTo(x + sway + 7, y - 44);
    ctx.lineTo(x + sway + 4, y - 50);
    ctx.lineTo(x + sway + 10, y - 50);
    ctx.closePath();
    ctx.fill();
    drawSparkle(ctx, x + sway + 16, y - 56, 5);
  }
}

export function drawSunflower(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#8ED081');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.1 + 5) * 2;
  const h = stage === 2 ? 36 : 48;
  ctx.strokeStyle = '#5FA83A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + sway, y - h);
  ctx.stroke();
  ellipse(ctx, x + sway - 8, y - h / 2, 9, 5, '#5FA83A');
  ellipse(ctx, x + sway + 8, y - h / 2 - 4, 9, 5, '#5FA83A');
  if (stage === 2) {
    // Closed bud: a yellow-green head ringed with pointed petal tips —
    // clearly a sunflower in waiting, not a generic sprout.
    const bx = x + sway;
    const by = y - h - 4;
    ctx.fillStyle = '#FFD23F';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * 6, by + Math.sin(a) * 6);
      ctx.lineTo(bx + Math.cos(a) * 13, by + Math.sin(a) * 13);
      ctx.lineTo(bx + Math.cos(a + 0.5) * 6, by + Math.sin(a + 0.5) * 6);
      ctx.closePath();
      ctx.fill();
    }
    circle(ctx, bx, by, 8, '#9ACD32');
    return;
  }
  const hx = x + sway;
  const hy = y - h - 6;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 12, hy + Math.sin(a) * 12);
    ctx.lineTo(hx + Math.cos(a + 0.22) * 24, hy + Math.sin(a + 0.22) * 24);
    ctx.lineTo(hx + Math.cos(a - 0.22) * 24, hy + Math.sin(a - 0.22) * 24);
    ctx.closePath();
    ctx.fill();
  }
  circle(ctx, hx, hy, 13, '#6B4226');
  circle(ctx, hx - 4, hy - 3, 1.5, '#8A6A45');
  circle(ctx, hx + 4, hy + 2, 1.5, '#8A6A45');
  circle(ctx, hx, hy + 5, 1.5, '#8A6A45');
  drawSparkle(ctx, hx + 20, hy - 18, 5);
}

// ---- autumn -----------------------------------------------------------------

export function drawPumpkin(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) {
    ellipse(ctx, x - 5, y - 6, 7, 5, '#7CC24A');
    ellipse(ctx, x + 5, y - 6, 7, 5, '#7CC24A');
    return;
  }
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 6) * 1.5;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    ellipse(ctx, x + sway + Math.cos(a) * 14, y - 8 + Math.sin(a) * 5, 12, 9, '#4E9A33');
  }
  ctx.strokeStyle = '#4E9A33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + sway + 16, y - 16, 5, 0, Math.PI * 1.5);
  ctx.stroke();
  if (stage === 3) {
    ellipse(ctx, x + sway, y - 10, 26, 17, '#FF7A29');
    ctx.strokeStyle = '#D95D1A';
    ctx.lineWidth = 2;
    for (const off of [-14, -5, 5, 14]) {
      ctx.beginPath();
      ctx.ellipse(x + sway + off * 0.6, y - 10, 5, 15, 0, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#7A4E28';
    ctx.fillRect(x + sway - 3, y - 30, 6, 8);
    circle(ctx, x + sway - 8, y - 16, 1.5, '#FFB37A');
    drawSparkle(ctx, x + sway + 24, y - 32, 5);
  }
}

export function drawApple(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#7CC24A');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 7) * 1.5;
  if (stage === 2) {
    ctx.strokeStyle = '#7A4E28';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y - 16);
    ctx.stroke();
    circle(ctx, x + sway, y - 24, 14, '#5FA83A');
    circle(ctx, x + sway - 10, y - 18, 9, '#5FA83A');
    circle(ctx, x + sway + 10, y - 18, 9, '#5FA83A');
    return;
  }
  ctx.strokeStyle = '#7A4E28';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + sway, y - 18);
  ctx.stroke();
  circle(ctx, x + sway, y - 30, 17, '#4E9A33');
  circle(ctx, x + sway - 13, y - 22, 11, '#5FA83A');
  circle(ctx, x + sway + 13, y - 22, 11, '#5FA83A');
  for (const [ax, ay] of [[-10, -28], [8, -34], [2, -20], [-2, -40]]) {
    circle(ctx, x + sway + ax, y + ay, 6, '#E8384F');
    circle(ctx, x + sway + ax - 2, y + ay - 2, 1.5, '#FF8A8A');
  }
  drawSparkle(ctx, x + sway + 20, y - 50, 5);
}

export function drawPotato(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#6FBF5A');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 8) * 1.5;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ellipse(ctx, x + sway + Math.cos(a) * 9, y - 10 + Math.sin(a) * 5, 9, 6, stage === 2 ? '#5FA83A' : '#4E9A33');
  }
  if (stage === 3) {
    // Heaped golden potatoes breaking the soil: three big tan mounds on a
    // soil heap — nothing like the small leafy sprout of stage 1.
    ellipse(ctx, x + sway, y - 6, 17, 7, '#8A5A33');
    ellipse(ctx, x + sway - 11, y - 4, 10, 7, '#D9B380');
    ellipse(ctx, x + sway + 11, y - 4, 10, 7, '#C8A878');
    ellipse(ctx, x + sway, y - 7, 11, 8, '#E8D8B8');
    circle(ctx, x + sway - 11, y - 6, 1.5, '#8A5A33');
    circle(ctx, x + sway + 2, y - 9, 1.5, '#8A5A33');
    circle(ctx, x + sway + 12, y - 5, 1.5, '#8A5A33');
    drawSparkle(ctx, x + sway + 16, y - 26, 5);
  }
}

// ---- winter (DESIGN.md §6: Cabbage, Leek, Golden Turnip) -------------------

export function drawCabbage(ctx, x, y, stage, t) {
  // Cabbage drawn with kale's leafy-green visual: a dark curly leafy head.
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#7FBF8A');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 9) * 1.5;
  if (stage === 2) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, x + sway + Math.cos(a) * 8, y - 8 + Math.sin(a) * 4, 9, 7, '#8AC8A0');
    }
    return;
  }
  // Dense curly head: layered scalloped mass, deep green with pale centre.
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(ctx, x + sway + Math.cos(a) * 11, y - 12 + Math.sin(a) * 7, 10, 8, '#2F7A26');
  }
  circle(ctx, x + sway, y - 12, 15, '#3F8A2E');
  ctx.strokeStyle = '#2F7A26';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.arc(x + sway + Math.cos(a) * 13, y - 12 + Math.sin(a) * 8, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  circle(ctx, x + sway, y - 14, 7, '#8AC8A0');
  drawSparkle(ctx, x + sway + 17, y - 32, 5);
}

export function drawLeek(ctx, x, y, stage, t) {
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) {
    ctx.strokeStyle = '#A8D94A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 12);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y - 12);
    ctx.stroke();
    return;
  }
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 10) * 1.5;
  const h = stage === 2 ? 28 : 36;
  for (let i = -2; i <= 2; i += 1) {
    ctx.strokeStyle = '#7FBF8A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.quadraticCurveTo(x + i * 5, y - h / 2, x + i * 7 + sway, y - h);
    ctx.stroke();
  }
  if (stage === 3) {
    ctx.fillStyle = '#F5F2E8';
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 16, 14, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#A8D94A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 10);
    ctx.lineTo(x + 6, y - 10);
    ctx.moveTo(x - 6, y - 5);
    ctx.lineTo(x + 6, y - 5);
    ctx.stroke();
    drawSparkle(ctx, x + sway + 14, y - 40, 5);
  }
}

export function drawTurnip(ctx, x, y, stage, t) {
  // Golden Turnip: leafy top + golden root shoulder (not purple).
  if (stage === 0) return drawSeedMound(ctx, x, y);
  if (stage === 1) return drawSprout(ctx, x, y, '#8ED081');
  if (stage === 4) return drawWithered(ctx, x, y);
  const sway = Math.sin(t * 1.2 + 11) * 1.5;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ellipse(ctx, x + sway + Math.cos(a) * 10, y - 8 + Math.sin(a) * 4, 10, 5, '#5FA83A');
  }
  if (stage === 3) {
    ellipse(ctx, x + sway, y - 2, 10, 7, '#FFC93C');
    ellipse(ctx, x + sway, y + 1, 10, 4, '#F5F2E8');
    circle(ctx, x + sway - 3, y - 4, 1.5, '#FFF3C4');
    circle(ctx, x + sway + 3, y - 3, 1.5, '#FFF3C4');
    drawSparkle(ctx, x + sway + 16, y - 26, 5);
  }
}

export const DRAW_CROP = {
  lettuce: drawLettuce,
  carrot: drawCarrot,
  strawberry: drawStrawberry,
  tomato: drawTomato,
  corn: drawCorn,
  sunflower: drawSunflower,
  pumpkin: drawPumpkin,
  apple: drawApple,
  potato: drawPotato,
  cabbage: drawCabbage,
  leek: drawLeek,
  turnip: drawTurnip,
};

/** Crop colours used by the HUD dots and seed packets. */
export const CROP_COLORS = {
  lettuce: '#B5E89B',
  carrot: '#FF7A29',
  strawberry: '#E8384F',
  tomato: '#E8384F',
  corn: '#FFD23F',
  sunflower: '#FFD23F',
  pumpkin: '#FF7A29',
  apple: '#E8384F',
  potato: '#C8A878',
  cabbage: '#3F8A2E',
  leek: '#A8D94A',
  turnip: '#FFC93C',
};

export function drawCrop(ctx, cropId, stage, x, y, t) {
  const fn = DRAW_CROP[cropId];
  if (fn) fn(ctx, x, y, stage, t);
}

// ---- gardener (ART.md §4) ----------------------------------------------------
// ~64px tall: straw hat, blue shirt, cream apron, brown boots. Faces left or
// right; the tool in hand is the largest hand-held prop and always readable.

export function drawGardener(ctx, x, y, facing, tool, pouring, t) {
  // y is the ground line (feet). facing: 1 = right, -1 = left.
  const bob = Math.sin(t * 2) * 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  // Legs / boots.
  ctx.fillStyle = '#7A4E28';
  ctx.beginPath();
  ctx.roundRect(-9, -12, 7, 12, 3);
  ctx.roundRect(2, -12, 7, 12, 3);
  ctx.fill();
  // Body: blue shirt + cream apron.
  ctx.fillStyle = '#5EC8F2';
  ctx.beginPath();
  ctx.roundRect(-11, -38, 22, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#FFF6E0';
  ctx.beginPath();
  ctx.roundRect(-8, -32, 16, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#7A5C3E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -24);
  ctx.lineTo(8, -24);
  ctx.moveTo(-4, -32);
  ctx.lineTo(-4, -12);
  ctx.moveTo(4, -32);
  ctx.lineTo(4, -12);
  ctx.stroke();
  // Head + hat.
  circle(ctx, 0, -46, 9, '#F2C89B');
  circle(ctx, -3, -47, 1.2, '#3A2A18');
  circle(ctx, 3, -47, 1.2, '#3A2A18');
  ctx.strokeStyle = '#3A2A18';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -44, 3.5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  circle(ctx, -6, -43, 1.8, '#F2A0A0');
  circle(ctx, 6, -43, 1.8, '#F2A0A0');
  // Straw hat: wide brim + dome + band.
  ctx.fillStyle = '#E8C86A';
  ctx.beginPath();
  ctx.ellipse(0, -53, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F2D98A';
  ctx.beginPath();
  ctx.arc(0, -53, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#C8A83A';
  ctx.fillRect(-9, -55, 18, 3);

  if (tool === 'can') {
    // Both hands in front, can tilted 30 degrees, spout pointing down-forward.
    ctx.strokeStyle = '#F2C89B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -30);
    ctx.lineTo(10, -26);
    ctx.moveTo(6, -30);
    ctx.lineTo(14, -24);
    ctx.stroke();
    ctx.save();
    ctx.translate(16, -28);
    ctx.rotate(0.5);
    ctx.fillStyle = '#5EC8F2';
    ctx.beginPath();
    ctx.roundRect(-8, -9, 20, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#2E7FA8';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Spout: tapered quad pointing down-forward.
    ctx.fillStyle = '#5EC8F2';
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(24, 2);
    ctx.lineTo(22, 7);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    // Handle arc on the back.
    ctx.strokeStyle = '#2E7FA8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-9, -2, 6, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
    if (pouring) {
      // Frozen mid-pour droplet arc from the spout to the soil.
      ctx.fillStyle = '#7FD8FF';
      const drops = [[30, 2], [34, 10], [36, 18], [33, 26], [28, 32]];
      for (const [dx, dy] of drops) circle(ctx, dx, dy - 2, 3, '#7FD8FF');
      ctx.strokeStyle = '#BFE8FF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(30, 34, 5, Math.PI, Math.PI * 2);
      ctx.arc(38, 34, 4, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (tool === 'hoe') {
    // Hoe held over one shoulder, diagonal.
    ctx.strokeStyle = '#B07A45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -30);
    ctx.lineTo(14, -58);
    ctx.stroke();
    ctx.fillStyle = '#8A8A8A';
    ctx.beginPath();
    ctx.moveTo(12, -60);
    ctx.lineTo(24, -56);
    ctx.lineTo(22, -48);
    ctx.lineTo(12, -52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F2C89B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(12, -44);
    ctx.stroke();
  } else if (tool === 'basket') {
    // Basket in one hand at the side, fruit poking above the rim.
    ctx.strokeStyle = '#F2C89B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(16, -14);
    ctx.stroke();
    ctx.fillStyle = '#B07A45';
    ctx.beginPath();
    ctx.moveTo(10, -16);
    ctx.lineTo(26, -16);
    ctx.lineTo(23, -2);
    ctx.lineTo(13, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7A4E28';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, -11);
    ctx.lineTo(24, -11);
    ctx.moveTo(13, -6);
    ctx.lineTo(23, -6);
    ctx.stroke();
    circle(ctx, 14, -18, 4, '#E8384F');
    circle(ctx, 20, -19, 4, '#FF7A29');
    circle(ctx, 24, -17, 3.5, '#FFD23F');
  } else if (tool === 'seed') {
    // One hand extended toward the bed, seed dots falling.
    ctx.strokeStyle = '#F2C89B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(22, -22);
    ctx.stroke();
    ctx.fillStyle = '#8ED081';
    ctx.beginPath();
    ctx.roundRect(18, -30, 12, 16, 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(21, -27, 6, 4);
    circle(ctx, 26, -12, 1.8, '#F5E6C8');
    circle(ctx, 29, -6, 1.8, '#F5E6C8');
    circle(ctx, 24, -2, 1.8, '#F5E6C8');
  } else if (tool === 'trowel') {
    // Golden Trowel: festival award pose, held up high.
    ctx.strokeStyle = '#F2C89B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(14, -52);
    ctx.stroke();
    ctx.strokeStyle = '#7A4E28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -52);
    ctx.lineTo(20, -66);
    ctx.stroke();
    ctx.fillStyle = '#FFC93C';
    ctx.beginPath();
    ctx.moveTo(20, -66);
    ctx.lineTo(30, -78);
    ctx.lineTo(26, -62);
    ctx.closePath();
    ctx.fill();
    drawSparkle(ctx, 28, -82, 5);
  }
  ctx.restore();
}

// ---- Miso the cat (ART.md §11) ----------------------------------------------

export function drawCat(ctx, x, y, awake, t) {
  const twitch = Math.sin(t * 0.5) > 0.96 ? 3 : 0;
  ctx.save();
  ctx.translate(x, y);
  // Curled body.
  ctx.fillStyle = '#E8913A';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stripes.
  ctx.strokeStyle = '#C96A2B';
  ctx.lineWidth = 2;
  for (const sx of [-8, -2, 4]) {
    ctx.beginPath();
    ctx.moveTo(sx, -7);
    ctx.lineTo(sx, 7);
    ctx.stroke();
  }
  // Head resting on paws.
  circle(ctx, 13, -3, 7, '#E8913A');
  // Ears.
  ctx.fillStyle = '#E8913A';
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.lineTo(10, -14);
  ctx.lineTo(13, -8);
  ctx.moveTo(14, -9);
  ctx.lineTo(17, -14);
  ctx.lineTo(19, -8);
  ctx.closePath();
  ctx.fill();
  if (awake) {
    circle(ctx, 15, -4, 1.5, '#3A2A18');
  } else {
    ctx.strokeStyle = '#3A2A18';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(15, -4, 2.5, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // Tail tip twitching.
  ctx.strokeStyle = '#E8913A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.quadraticCurveTo(-22, 0, -20, -6 - twitch);
  ctx.stroke();
  ctx.restore();
}

// ---- critters -----------------------------------------------------------------

export function drawBee(ctx, x, y, t) {
  const wob = Math.sin(t * 6) * 2;
  ellipse(ctx, x, y + wob, 5, 3.5, '#FFD23F');
  ctx.strokeStyle = '#3A2A18';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 1, y + wob - 3);
  ctx.lineTo(x - 1, y + wob + 3);
  ctx.moveTo(x + 2, y + wob - 3);
  ctx.lineTo(x + 2, y + wob + 3);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - 1, y + wob - 5, 3.5, 2, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 2, y + wob - 5, 3.5, 2, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawButterfly(ctx, x, y, color, t) {
  // Two broad wings per side (one big upper wing, one smaller lower wing)
  // with pale inner spots and a slim body: at thumbnail size this reads
  // as an insect, never as a stray "!" alert.
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 8));
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-7 * flap, -4, 8, 5.5, -0.35, 0, Math.PI * 2);
  ctx.ellipse(7 * flap, -4, 8, 5.5, 0.35, 0, Math.PI * 2);
  ctx.ellipse(-5 * flap, 5, 5.5, 4, -0.25, 0, Math.PI * 2);
  ctx.ellipse(5 * flap, 5, 5.5, 4, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-7 * flap, -4, 3.5, 2.5, -0.35, 0, Math.PI * 2);
  ctx.ellipse(7 * flap, -4, 3.5, 2.5, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3A2A18';
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.6, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3A2A18';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.lineTo(-3, -10);
  ctx.moveTo(1, -6);
  ctx.lineTo(3, -10);
  ctx.stroke();
  ctx.restore();
}

// ---- icons --------------------------------------------------------------------

export function drawCoinIcon(ctx, x, y, r = 11) {
  circle(ctx, x, y, r, PALETTE.gold);
  ctx.strokeStyle = PALETTE.goldDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, x - 3, y - 4, 2, '#FFE9A8');
}

export function drawToolIcon(ctx, toolId, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (toolId === 'hoe') {
    ctx.strokeStyle = '#B07A45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.fillStyle = '#8A8A8A';
    ctx.beginPath();
    ctx.moveTo(6, -10);
    ctx.lineTo(14, -6);
    ctx.lineTo(11, 1);
    ctx.lineTo(4, -3);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'can') {
    ctx.fillStyle = '#5EC8F2';
    ctx.beginPath();
    ctx.roundRect(-9, -6, 18, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#2E7FA8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5EC8F2';
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(16, 4);
    ctx.lineTo(14, 8);
    ctx.lineTo(7, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7FD8FF';
    circle(ctx, 18, 10, 2, '#7FD8FF');
    circle(ctx, 15, 14, 2, '#7FD8FF');
  } else if (toolId === 'seed') {
    ctx.fillStyle = '#8ED081';
    ctx.beginPath();
    ctx.roundRect(-7, -10, 14, 20, 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(-4, -6, 8, 6);
    ctx.strokeStyle = '#4E9A33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 5);
    ctx.stroke();
    ellipse(ctx, -3, 4, 3, 2, '#4E9A33');
    ellipse(ctx, 3, 4, 3, 2, '#4E9A33');
  } else if (toolId === 'basket') {
    ctx.fillStyle = '#B07A45';
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(9, -2);
    ctx.lineTo(6, 9);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.fill();
    circle(ctx, -4, -4, 4, '#E8384F');
    circle(ctx, 3, -5, 4, '#FF7A29');
    circle(ctx, 7, -3, 3.5, '#FFD23F');
  }
  ctx.restore();
}

export function drawSeedPacket(ctx, cropId, x, y, w, h) {
  const color = CROP_COLORS[cropId] || '#8ED081';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#4E9A33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h * 0.62);
  ctx.lineTo(x + w / 2, y + h * 0.38);
  ctx.stroke();
  ellipse(ctx, x + w / 2 - 3, y + h * 0.4, 3.5, 2.2, '#4E9A33');
  ellipse(ctx, x + w / 2 + 3, y + h * 0.4, 3.5, 2.2, '#4E9A33');
}

export function drawTrowelIcon(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#7A4E28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(4, -4);
  ctx.stroke();
  ctx.fillStyle = '#FFC93C';
  ctx.beginPath();
  ctx.moveTo(4, -4);
  ctx.lineTo(14, -16);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Grandma Rose portrait: grey bun, green apron, warm smile. */
export function drawGrandma(ctx, x, y, r = 26) {
  circle(ctx, x, y, r, '#F2C89B');
  ctx.fillStyle = '#E8E8E8';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.55, r * 0.8, Math.PI, 0);
  ctx.fill();
  circle(ctx, x, y - r - 4, 8, '#E8E8E8');
  ctx.fillStyle = '#2E5E3A';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x - 9, y - 2, 1.8, '#3A2A18');
  circle(ctx, x + 9, y - 2, 1.8, '#3A2A18');
  ctx.strokeStyle = '#3A2A18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 6, 7, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  circle(ctx, x - 14, y + 4, 2.5, '#F2A0A0');
  circle(ctx, x + 14, y + 4, 2.5, '#F2A0A0');
}
