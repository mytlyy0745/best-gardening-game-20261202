// ============================================================================
// Verdant Vale — input.js
// Mouse + keyboard. The renderer owns the hit geometry (renderer.regions),
// this module only translates events into game actions and hands them to the
// callbacks main.js wires up. Keyboard-only play is fully supported: arrow
// keys move a gold-outlined bed cursor, Enter uses the selected tool on it,
// Tab cycles tools, 1-4 select tools, Space ends the day, R refills the can.
// ============================================================================

import { BED_COLS, BED_COUNT } from './config.js';
import { TOOL_BASKET, TOOL_CAN, TOOL_HOE, TOOL_SEED } from './world.js';

function inside(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, handlers, getRegions) {
  let cursorBed = -1;

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onMove(event) {
    const { x, y } = canvasPos(event);
    const regs = getRegions();
    let hover = -1;
    for (let i = 0; i < regs.beds.length; i += 1) {
      if (inside(x, y, regs.beds[i])) {
        hover = i;
        break;
      }
    }
    handlers.onHover(hover, x, y);
    // Pointer cursor over anything clickable.
    const clickable = hover >= 0
      || regs.tools.some((r) => inside(x, y, r))
      || inside(x, y, regs.endDay) || inside(x, y, regs.shopButton)
      || inside(x, y, regs.pond) || inside(x, y, regs.cat)
      || regs.orders.some((r) => inside(x, y, r))
      || regs.shopItems.some((r) => inside(x, y, r))
      || regs.picker.some((r) => inside(x, y, r));
    canvas.style.cursor = clickable ? 'pointer' : 'default';
  }

  function onClick(event) {
    const { x, y } = canvasPos(event);
    const regs = getRegions();
    handlers.onPointerDown(x, y);
    // Title screen: the big Start button.
    if (handlers.isTitle() && inside(x, y, regs.titleButton)) {
      handlers.onTitleStart();
      return;
    }
    // Results screen buttons — and nothing else: on the festival screen
    // the Deliver buttons, beds and tools behind the card are not clickable
    // (a click must never change the coins after the final tally).
    if (handlers.isResults()) {
      if (inside(x, y, regs.playAgainButton)) {
        handlers.onPlayAgain();
        return;
      }
      if (inside(x, y, regs.keepGardeningButton)) {
        handlers.onKeepGardening();
        return;
      }
      return;
    }
    // End-of-day summary: the continue button dismisses it.
    if (handlers.hasSummary() && inside(x, y, regs.summaryButton)) {
      handlers.onSummaryDismiss();
      return;
    }
    // Shop buy buttons (shop is a modal over everything).
    if (handlers.isShopOpen()) {
      for (const item of regs.shopItems) {
        if (inside(x, y, item)) {
          handlers.onShopBuy(item.cropId);
          return;
        }
      }
      return; // clicks outside the shop list do nothing while it is open
    }
    // Seed picker.
    if (handlers.isPickerOpen()) {
      for (const item of regs.picker) {
        if (inside(x, y, item)) {
          handlers.onPickerSelect(item.cropId);
          return;
        }
      }
    }
    // Orders: Deliver buttons.
    for (const order of regs.orders) {
      if (inside(x, y, order)) {
        handlers.onOrderDeliver(order.id);
        return;
      }
    }
    // Tool belt.
    for (let i = 0; i < regs.tools.length; i += 1) {
      if (inside(x, y, regs.tools[i])) {
        handlers.onToolSelect(i);
        return;
      }
    }
    if (inside(x, y, regs.endDay)) {
      handlers.onEndDay();
      return;
    }
    if (inside(x, y, regs.shopButton)) {
      handlers.onShopToggle();
      return;
    }
    if (inside(x, y, regs.pond)) {
      handlers.onRefill();
      return;
    }
    if (inside(x, y, regs.cat)) {
      handlers.onCatClick();
      return;
    }
    // Beds.
    for (let i = 0; i < regs.beds.length; i += 1) {
      if (inside(x, y, regs.beds[i])) {
        handlers.onBedAction(i);
        return;
      }
    }
  }

  function onKey(event) {
    const key = event.key;
    if (key === '1') handlers.onToolSelect(TOOL_HOE);
    else if (key === '2') handlers.onToolSelect(TOOL_CAN);
    else if (key === '3') handlers.onToolSelect(TOOL_SEED);
    else if (key === '4') handlers.onToolSelect(TOOL_BASKET);
    else if (key === 'r' || key === 'R') handlers.onRefill();
    else if (key === 'b' || key === 'B') handlers.onShopToggle();
    else if (key === 'm' || key === 'M') handlers.onMute();
    else if (key === 'p' || key === 'P') handlers.onPause();
    else if (key === 'h' || key === 'H') handlers.onHelp();
    else if (key === 'Escape') handlers.onEscape();
    else if (key === 'Tab') {
      event.preventDefault();
      handlers.onCycleTool(event.shiftKey ? -1 : 1);
    } else if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      if (handlers.hasSummary()) handlers.onSummaryDismiss();
      else if (handlers.isTitle()) handlers.onTitleStart();
      else if (handlers.isResults()) handlers.onPlayAgain();
      else if (cursorBed >= 0 && key === 'Enter') handlers.onBedAction(cursorBed);
      else handlers.onEndDay();
    } else if (key.startsWith('Arrow')) {
      event.preventDefault();
      if (cursorBed < 0) cursorBed = 11;
      else {
        const row = Math.floor(cursorBed / BED_COLS);
        const col = cursorBed % BED_COLS;
        if (key === 'ArrowLeft') cursorBed = row * BED_COLS + Math.max(0, col - 1);
        if (key === 'ArrowRight') cursorBed = row * BED_COLS + Math.min(BED_COLS - 1, col + 1);
        if (key === 'ArrowUp') cursorBed = Math.max(0, cursorBed - BED_COLS);
        if (key === 'ArrowDown') cursorBed = Math.min(BED_COUNT - 1, cursorBed + BED_COLS);
      }
      handlers.onCursorBed(cursorBed);
    }
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    getCursorBed() {
      return cursorBed;
    },
    setCursorBed(bed) {
      cursorBed = bed;
    },
    destroy() {
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
