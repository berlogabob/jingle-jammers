// gen_sprites.js — Jingle Jammers sprite sheet generator
// Node.js, zero deps (zlib is built-in). Usage: node assets/gen_sprites.js
//
// Draws detailed 32x32 pixel sprites compositional-style (outlines, shading,
// facial features, limbs) onto a 512x512 sheet (16x16 cells) and bakes them
// into assets/sprites.png + assets/sprites.json.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const TWO_PI = Math.PI * 2;

// ---- palette ----
const P = {
  null: null,
  K:  [18, 26, 48],      // dark outline (not pure black)
  K2: [34, 46, 74],      // secondary shadow
  W:  [244, 248, 255],   // snow white
  W2: [208, 220, 242],   // shaded white
  R:  [231, 60, 70],     // candy red
  R2: [176, 34, 46],     // dark candy red
  G:  [255, 200, 70],    // gold
  G2: [206, 150, 40],    // dark gold
  Y:  [255, 238, 145],   // bright yellow highlight
  E:  [255, 150, 55],    // engine orange
  E2: [255, 92, 32],     // deep engine
  I:  [125, 205, 255],   // ice blue
  I2: [70, 145, 215],    // deep ice blue
  Te: [55, 196, 185],    // aurora teal
  B:  [190, 208, 240],   // silver hull
  B2: [128, 152, 196],   // hull shadow
  F:  [238, 196, 162],   // skin (elf / reindeer)
  F2: [212, 166, 130],   // skin shadow
  Blk:[58, 58, 72],      // charcoal (hats, buttons, eyes)
  Br: [118, 76, 44],     // brown (antlers, legs)
  Br2:[80, 50, 28],      // dark brown
  Gr: [63, 163, 125],    // evergreen
  Gr2:[40, 110, 84],     // dark evergreen
  Gr3:[96, 200, 152],    // light green
  Sc: [212, 46, 56],     // scarf red
  Sc2:[158, 30, 40],     // dark scarf
  Or: [255, 140, 40],    // carrot orange
  Or2:[214, 98, 18],     // dark carrot
  Pe: [232, 150, 150],   // rosy cheek
  St: [255, 246, 190],   // star gold
};

// ---- 32x32 buffer ----
const CELL = 32;
const COLS = 16;
const ROWS = 16;
const W = COLS * CELL;
const H = ROWS * CELL;
const buf = Buffer.alloc(W * H * 4);

function inB(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }
// OX/OY translate cell-local sprite coordinates into their cell on the sheet.
let OX = 0, OY = 0;
function setPx(x, y, c) {
  if (!c) return;
  x = Math.round(x + OX); y = Math.round(y + OY);
  if (!inB(x, y)) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
  buf[i + 3] = c[3] !== undefined ? c[3] : 255;
}
function filledEllipse(cx, cy, rx, ry, c) {
  if (!c) return;
  rx = Math.max(0.5, rx); ry = Math.max(0.5, ry);
  const x0 = Math.ceil(cx - rx), x1 = Math.floor(cx + rx);
  const y0 = Math.ceil(cy - ry), y1 = Math.floor(cy + ry);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1) setPx(x, y, c);
    }
}
function outlineEllipse(cx, cy, rx, ry, c) {
  if (!c) return;
  const steps = Math.ceil(Math.max(rx, ry) * 3);
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * TWO_PI;
    setPx(cx + rx * Math.cos(a), cy + ry * Math.sin(a), c);
  }
}
function rectShape(x, y, w, h, c) {
  if (!c) return;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setPx(x + i, y + j, c);
}
function outlineRect(x, y, w, h, c) {
  if (!c) return;
  for (let i = 0; i < w; i++) { setPx(x + i, y, c); setPx(x + i, y + h - 1, c); }
  for (let j = 0; j < h; j++) { setPx(x, y + j, c); setPx(x + w - 1, y + j, c); }
}
function drawLine(x1, y1, x2, y2, c, th) {
  if (!c) return;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist));
  th = th || 1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    for (let dx = -th / 2; dx <= th / 2; dx++)
      for (let dy = -th / 2; dy <= th / 2; dy++) setPx(x + dx, y + dy, c);
  }
}
function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function polyFill(pts, c) {
  if (!c) return;
  let xs = [], ys = [];
  for (const p of pts) { xs.push(p[0]); ys.push(p[1]); }
  const minX = Math.floor(Math.min(...xs)), maxX = Math.ceil(Math.max(...xs));
  const minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys));
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++)
      if (pointInPoly(x, y, pts)) setPx(x, y, c);
}
function polyLine(pts, c, th) {
  if (!c) return;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
    drawLine(p1[0], p1[1], p2[0], p2[1], c, th);
  }
}
function poly(pts, c, outline) { polyFill(pts, c); if (outline) polyLine(pts, outline, 1.4); }
function ray(cx, cy, ang, len, aw, c) {
  const p1 = [cx + len * Math.cos(ang - aw), cy + len * Math.sin(ang - aw)];
  const p2 = [cx + len * Math.cos(ang + aw), cy + len * Math.sin(ang + aw)];
  poly([[cx, cy], p1, p2], c);
}
function clearCell(row, col) {
  const ox = col * CELL, oy = row * CELL;
  for (let y = oy; y < oy + CELL; y++)
    for (let x = ox; x < ox + CELL; x++) {
      const i = (y * W + x) * 4;
      buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
    }
}

// ================= SPRITES =================

function drawPlayer(cx, cy, thrust) {
  poly([[cx - 1, cy + 3], [cx - 13, cy + 14], [cx - 8, cy + 15], [cx - 1, cy + 6]], P.R, P.K2);
  poly([[cx + 1, cy + 3], [cx + 13, cy + 14], [cx + 8, cy + 15], [cx + 1, cy + 6]], P.R, P.K2);
  filledEllipse(cx, cy + 1, 6, 11, P.B, P.K2);
  poly([[cx - 6, cy - 2], [cx + 6, cy - 2], [cx + 3, cy - 8], [cx - 3, cy - 8]], P.B, P.K2);
  poly([[cx - 3, cy - 8], [cx + 3, cy - 8], [cx, cy - 12]], P.W2, P.K2);
  filledEllipse(cx, cy + 4, 2.6, 4, P.G2);
  filledEllipse(cx, cy - 3, 2.8, 3.2, P.I, P.I2);
  filledEllipse(cx - 1, cy - 4, 1, 1.4, P.W);
  rectShape(cx - 3, cy + 9, 6, 3, P.K2);
  if (thrust) {
    const fl = 6 + (cx % 3);
    poly([[cx - 3, cy + 12], [cx + 3, cy + 12], [cx, cy + 12 + fl]], P.E, P.K);
    poly([[cx - 1.6, cy + 12], [cx + 1.6, cy + 12], [cx, cy + 12 + fl * 0.55]], P.Y);
  }
}

function drawReindeerIdle() {
  const B = P.Br, B2 = P.Br2;
  drawLine(11, 11, 10, 5, B, 2.4); drawLine(10, 6, 7, 3, B, 1.8); drawLine(10, 6, 13, 3, B, 1.8); drawLine(11, 9, 8, 7, B, 1.6);
  drawLine(21, 11, 22, 5, B, 2.4); drawLine(22, 6, 25, 3, B, 1.8); drawLine(22, 6, 19, 3, B, 1.8); drawLine(21, 9, 24, 7, B, 1.6);
  filledEllipse(5, 11, 3, 4, B, B2); filledEllipse(27, 11, 3, 4, B, B2);
  filledEllipse(16, 13, 7, 6, B, B2);
  filledEllipse(16, 17, 4, 3, P.F, P.F2);
  filledEllipse(13, 12.5, 1.6, 2, P.Blk); filledEllipse(19, 12.5, 1.6, 2, P.Blk);
  setPx(12.5, 12, P.W); setPx(19.5, 12, P.W);
  filledEllipse(16, 19.5, 2.7, 2.3, P.R, P.R2);
  filledEllipse(15.2, 18.9, 0.9, 0.7, P.Y);
  filledEllipse(16, 21, 3.5, 1.5, P.G, P.G2); setPx(16, 21, P.Y);
  filledEllipse(16, 25.5, 7, 4.5, B, B2);
  rectShape(10, 28, 2, 3, B, B2); rectShape(14, 28, 2, 3, B, B2);
  rectShape(18, 28, 2, 3, B, B2); rectShape(22, 28, 2, 3, B, B2);
  rectShape(10, 30, 2, 1, P.Blk); rectShape(14, 30, 2, 1, P.Blk);
  rectShape(18, 30, 2, 1, P.Blk); rectShape(22, 30, 2, 1, P.Blk);
}
function drawReindeerBlink() {
  drawReindeerIdle();
  drawLine(12, 13.5, 14.6, 13.5, P.Blk, 1.7);
  drawLine(17.4, 13.5, 20, 13.5, P.Blk, 1.7);
}

function drawElfIdle() {
  poly([[16, 2], [10, 12], [22, 12]], P.Gr, P.Gr2);
  filledEllipse(16, 4.5, 1.9, 1.7, P.G, P.G2); setPx(16, 4.2, P.Y);
  rectShape(11, 12, 10, 2, P.Gr2);
  poly([[8, 13], [3, 10], [8, 17]], P.F, P.F2); poly([[24, 13], [29, 10], [24, 17]], P.F, P.F2);
  filledEllipse(16, 15, 6, 5.2, P.F, P.F2);
  filledEllipse(13, 14.5, 1.5, 1.9, P.Blk); filledEllipse(19, 14.5, 1.5, 1.9, P.Blk);
  setPx(12.5, 14, P.W); setPx(18.5, 14, P.W);
  filledEllipse(11, 17, 1.4, 1, P.Pe); filledEllipse(21, 17, 1.4, 1, P.Pe);
  drawLine(13, 18.5, 16, 20, P.R2, 1.5); drawLine(16, 20, 19, 18.5, P.R2, 1.5);
  poly([[11, 20], [21, 20], [23.5, 31], [8.5, 31]], P.Gr, P.Gr2);
  rectShape(12, 20, 8, 1.2, P.G2);
  setPx(16, 23, P.G); setPx(16, 26, P.G); setPx(16, 29, P.G);
  filledEllipse(8.5, 27, 2, 2, P.F, P.F2); filledEllipse(23.5, 27, 2, 2, P.F, P.F2);
}
function drawElfBlink() {
  drawElfIdle();
  drawLine(11.6, 15.2, 14.4, 15.2, P.Blk, 1.7);
  drawLine(17.6, 15.2, 20.4, 15.2, P.Blk, 1.7);
}

function drawGiftIdle() {
  rectShape(5, 9, 22, 4, P.R, P.R2);
  rectShape(7, 13, 18, 17, P.R, P.R2);
  rectShape(14, 9, 4, 21, P.G, P.G2);
  rectShape(5, 17, 22, 3, P.G, P.G2);
  poly([[16, 11], [11, 6.5], [13.5, 11]], P.G, P.G2);
  poly([[16, 11], [21, 6.5], [18.5, 11]], P.G, P.G2);
  filledEllipse(16, 10.5, 2, 1.9, P.Y, P.G2);
  rectShape(8, 14, 2, 6, [255, 255, 255, 60]);
}
function drawGiftBlink() {
  drawGiftIdle();
  poly([[19, 7], [20, 8.6], [21.6, 7], [20, 5.4], [19.2, 7]], P.W);
}

function drawPlayerBulletA() {
  poly([[16, 5], [19.5, 15], [16, 27], [12.5, 15]], P.I, P.I2);
  filledEllipse(16, 16, 2, 6, P.W);
  poly([[12.5, 15], [8.5, 12.5], [12.5, 12]], P.I2);
  poly([[19.5, 15], [23.5, 12.5], [19.5, 12]], P.I2);
}
function drawPlayerBulletB() {
  poly([[16, 5], [19.5, 15], [16, 27], [12.5, 15]], P.Te, P.K2);
  filledEllipse(16, 16, 2, 6, P.W);
  poly([[12.5, 15], [8.5, 12.5], [12.5, 12]], P.Te);
  poly([[19.5, 15], [23.5, 12.5], [19.5, 12]], P.Te);
}
function drawEnemyBulletA() {
  filledEllipse(16, 16, 7, 7, P.R, P.R2);
  filledEllipse(14, 14, 2.4, 2, P.W);
  poly([[16, 8], [18.5, 12.5], [13.5, 12.5]], P.R, P.R2);
  poly([[16, 24], [18.5, 19.5], [13.5, 19.5]], P.R, P.R2);
}
function drawEnemyBulletB() {
  filledEllipse(16, 16, 7, 7, P.W, P.W2);
  filledEllipse(14, 14, 2.2, 1.8, P.W);
  poly([[16, 8], [18.5, 12.5], [13.5, 12.5]], P.W, P.W2);
  poly([[16, 24], [18.5, 19.5], [13.5, 19.5]], P.W, P.W2);
}

function drawOrbA() {
  filledEllipse(16, 16, 9, 9, P.G, P.G2);
  rectShape(6, 14, 20, 4, P.R);
  filledEllipse(13, 12.5, 2, 1.6, P.Y);
  setPx(22, 11, P.W);
}
function drawOrbB() {
  filledEllipse(16, 16, 9, 9, P.Gr, P.Gr2);
  rectShape(6, 14, 20, 4, P.R);
  filledEllipse(13, 12.5, 2, 1.6, P.Y);
  setPx(22, 11, P.W);
}
function drawStar(cx, cy, c) {
  poly([[cx, cy - 4], [cx + 1.1, cy - 1.1], [cx + 4, cy], [cx + 1.1, cy + 1.1],
        [cx, cy + 4], [cx - 1.1, cy + 1.1], [cx - 4, cy], [cx - 1.1, cy - 1.1]], c);
}

function drawShield() {
  poly([[9, 7], [23, 7], [23, 18], [16, 27], [9, 18]], P.I, P.W);
  poly([[11, 9], [21, 9], [21, 17], [16, 24], [9, 17]], P.I2);
  drawLine(16, 10, 16, 22, P.W, 1.6);
  filledEllipse(16, 15, 2, 2.5, P.W);
}
function drawGun() {
  rectShape(12, 5, 8, 4, P.G, P.G2);
  rectShape(13, 9, 6, 12, P.G2, P.Br2);
  rectShape(11, 20, 10, 6, P.G, P.G2);
  rectShape(14, 12, 4, 6, P.K2);
  rectShape(12, 18, 8, 1.4, P.R);
  setPx(16, 6.5, P.Blk);
}
function drawHeart() {
  filledEllipse(11, 11, 4.2, 4.2, P.R, P.R2);
  filledEllipse(21, 11, 4.2, 4.2, P.R, P.R2);
  poly([[8, 13], [24, 13], [16, 27]], P.R, P.R2);
  filledEllipse(12, 9.5, 1.2, 1, P.Y);
}

function drawExpA(f) {
  const mul = [1, 0.92, 0.72, 0.42][f];
  for (let i = 0; i < 12; i++) {
    const c = i % 2 ? [255, 255, 255, mul * 255] : [255, 120, 130, mul * 255];
    ray(16, 16, (i / 12) * TWO_PI, 5 + f * 4, 0.13, c);
  }
  filledEllipse(16, 16, 3 + f, 3 + f, [255, 240, 200, mul * 255]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TWO_PI + 0.3;
    setPx(16 + (9 + f) * Math.cos(a), 16 + (9 + f) * Math.sin(a), [255, 190, 140, mul * 255]);
  }
}
function drawExpB(f) {
  const mul = [1, 0.9, 0.68, 0.42][f];
  for (let i = 0; i < 8; i++) ray(16, 16, (i / 8) * TWO_PI, 5 + f * 4, 0.2, [255, 200, 70, mul * 255]);
  if (f >= 1) outlineEllipse(16, 16, 4 + f * 2, 4 + f * 2, [255, 150, 50, mul * 220]);
  filledEllipse(16, 16, 2.5 + f, 2.5 + f, [255, 235, 150, mul * 255]);
}

function drawSnowmanIdle() {
  const Wc = P.W, Ws = P.W2, Kc = P.K2;
  filledEllipse(16, 24, 9, 8, Wc, Ws); outlineEllipse(16, 24, 9, 8, Kc);
  filledEllipse(16, 14, 7.5, 6.5, Wc, Ws); outlineEllipse(16, 14, 7.5, 6.5, Kc);
  filledEllipse(16, 6, 5.8, 5.6, Wc, Ws); outlineEllipse(16, 6, 5.8, 5.6, Kc);
  filledEllipse(12.5, 5.5, 1.1, 1.4, P.Blk); filledEllipse(19.5, 5.5, 1.1, 1.4, P.Blk);
  setPx(12, 5, P.Blk); setPx(20, 5, P.Blk);
  poly([[16, 7], [13.5, 8.5], [18.5, 8.5]], P.Or, P.Or2);
  setPx(16, 8, P.W);
  filledEllipse(10.5, 4.5, 1.1, 0.9, P.Pe); filledEllipse(21.5, 4.5, 1.1, 0.9, P.Pe);
  rectShape(11, 10.5, 10, 2.2, P.Sc);
  poly([[11, 10.5], [13, 10.5], [12, 16], [10.5, 15]], P.Sc, P.Sc2);
  drawLine(14, 11.5, 13, 15, P.Sc2, 1.4);
  drawLine(18, 11.5, 19, 13, P.Sc, 1.6); drawLine(19, 13, 21, 12.5, P.Sc, 1.4);
  drawLine(8.5, 14, 3, 8.5, P.Br, 1.6); drawLine(3, 8.5, 1.5, 6.5, P.Br, 1.2); drawLine(3, 8.5, 4.5, 6, P.Br, 1.2);
  drawLine(23.5, 14, 29, 8.5, P.Br, 1.6); drawLine(29, 8.5, 30.5, 6.5, P.Br, 1.2); drawLine(29, 8.5, 27.5, 6, P.Br, 1.2);
  filledEllipse(16, 13, 0.9, 1, P.G2); filledEllipse(16, 16.5, 0.9, 1, P.G2); filledEllipse(16, 20, 0.9, 1, P.G2);
  poly([[12, -0.5], [20, -0.5], [18, -3.5], [14, -3.5]], P.Blk);
  rectShape(9, 0, 14, 1.8, P.Blk);
  rectShape(12, -1.2, 8, 1, P.R);
}
function drawSnowmanBlink() {
  drawSnowmanIdle();
  drawLine(11.5, 6, 13.6, 6, P.Blk, 1.6);
  drawLine(18.4, 6, 20.5, 6, P.Blk, 1.6);
}

// ---- dispatch ----
const DRAW = {
  player_idle: () => drawPlayer(16, 15, false),
  player_thrust: () => drawPlayer(16, 15, true),
  reindeer_idle: drawReindeerIdle, reindeer_blink: drawReindeerBlink,
  elf_idle: drawElfIdle, elf_blink: drawElfBlink,
  snowman_idle: drawSnowmanIdle, snowman_blink: drawSnowmanBlink,
  gift_idle: drawGiftIdle, gift_blink: drawGiftBlink,
  bullet_player_A: drawPlayerBulletA, bullet_player_B: drawPlayerBulletB,
  bullet_enemy_A: drawEnemyBulletA, bullet_enemy_B: drawEnemyBulletB,
  orb_A: drawOrbA, orb_B: drawOrbB,
  star_A: () => drawStar(16, 16, P.St), star_B: () => drawStar(16, 16, P.W),
  icon_shield: drawShield, icon_gun: drawGun, icon_heart: drawHeart,
  expA_f1: () => drawExpA(0), expA_f2: () => drawExpA(1), expA_f3: () => drawExpA(2), expA_f4: () => drawExpA(3),
  expB_f1: () => drawExpB(0), expB_f2: () => drawExpB(1), expB_f3: () => drawExpB(2), expB_f4: () => drawExpB(3),
};

// layout: [name, row, col]  (MUST stay in sync with SPRITE_INDEX in index.html)
const LAYOUT = [
  ['player_idle', 0, 0],
  ['player_thrust', 0, 1],
  ['reindeer_idle', 1, 0],
  ['reindeer_blink', 1, 1],
  ['elf_idle', 2, 0],
  ['elf_blink', 2, 1],
  ['snowman_idle', 3, 0],
  ['snowman_blink', 3, 1],
  ['gift_idle', 4, 0],
  ['gift_blink', 4, 1],
  ['bullet_player_A', 5, 0],
  ['bullet_player_B', 5, 1],
  ['bullet_enemy_A', 5, 2],
  ['bullet_enemy_B', 5, 3],
  ['orb_A', 6, 0],
  ['orb_B', 6, 1],
  ['star_A', 7, 0],
  ['star_B', 7, 1],
  ['icon_shield', 8, 0],
  ['icon_gun', 8, 1],
  ['icon_heart', 8, 2],
  ['expA_f1', 9, 0],
  ['expA_f2', 9, 1],
  ['expA_f3', 9, 2],
  ['expA_f4', 9, 3],
  ['expB_f1', 10, 0],
  ['expB_f2', 10, 1],
  ['expB_f3', 10, 2],
  ['expB_f4', 10, 3],
];

for (const [name, row, col] of LAYOUT) {
  clearCell(row, col);
  OX = col * CELL; OY = row * CELL;
  (DRAW[name] || (() => {}))();
  OX = 0; OY = 0;
}

// ---- PNG encoder (RGBA, 8-bit) ----
function crc32(b) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 0x80000000) ? (((c << 1) & 0xFFFFFFFF) ^ 0xEDB88320) : (c << 1) & 0xFFFFFFFF;
    table[i] = c >>> 0;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) crc = (table[(crc ^ b[i]) & 0xFF] ^ (crc >>> 8)) >>> 0;
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function chunk(data, type) {
  const out = Buffer.alloc(4 + type.length + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4);
  out.set(data, 4 + type.length);
  out.writeUInt32BE(zlib.crc32(out.subarray(4, 4 + type.length + data.length)) >>> 0, 4 + type.length + data.length);
  return out;
}
const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const raw = Buffer.allocUnsafe(H * (W * 4 + 1));
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  raw.set(buf.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
}
const comp = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([sig, chunk(ihdr, 'IHDR'), chunk(comp, 'IDAT'), chunk(Buffer.alloc(0), 'IEND')]);

// ---- write outputs ----
const assetsDir = __dirname;
fs.writeFileSync(path.join(assetsDir, 'sprites.png'), png);
const sheetMap = {};
for (const [name, row, col] of LAYOUT) sheetMap[name] = [col, row];
fs.writeFileSync(path.join(assetsDir, 'sprites.json'),
  JSON.stringify({ cell: CELL, width: COLS, height: ROWS, sprites: sheetMap }, null, 2) + '\n');

console.log('wrote sprites.png (' + png.length + ' bytes) and sprites.json');
console.log('sheet: ' + W + 'x' + H + ' px, ' + LAYOUT.length + ' sprites');
