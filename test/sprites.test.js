// test/sprites.test.js — dependency-free PNG decoder + occupancy oracle.
//
// Decodes assets/sprites.png (RGBA, 512x512) with Node's built-in zlib and
// asserts every sprite cell in the sheet is non-blank (has at least one pixel
// with alpha > 20). This is the test oracle for T2–T6: the HUD icons and
// explosion frames must not be blank. Run:  node test/sprites.test.js
//
// The [name,row,col] list MUST stay in sync with the LAYOUT in
// assets/gen_sprites.js and SPRITE_INDEX in index.html.
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const PNG = path.join(__dirname, '..', 'assets', 'sprites.png');
const png = fs.readFileSync(PNG);
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!png.slice(0, 8).equals(SIG)) throw new Error('bad PNG signature');

let width = 0, height = 0, idat = [];
let o = 8;
while (o < png.length) {
  const len = png.readUInt32BE(o);
  const type = png.toString('ascii', o + 4, o + 8);
  const data = png.subarray(o + 8, o + 8 + len);
  if (type === 'IHDR') { width = png.readUInt32BE(o + 8); height = png.readUInt32BE(o + 12); }
  else if (type === 'IDAT') idat.push(data);
  else if (type === 'IEND') break;
  o += 12 + len;
}
const raw = zlib.inflateSync(Buffer.concat(idat));
const cell = 32;
const px = (x, y) => { const i = 1 + y * (width * 4 + 1) + x * 4; return raw[i + 3]; }; // alpha
const cellHas = (col, row) => {
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) if (px(col * cell + x, row * cell + y) > 20) return true;
  return false;
};

// [name, row, col] — mirrors LAYOUT in gen_sprites.js / SPRITE_INDEX in index.html
const cells = [
  ['player_idle', 0, 0], ['player_thrust', 0, 1],
  ['reindeer_idle', 1, 0], ['reindeer_blink', 1, 1],
  ['elf_idle', 2, 0], ['elf_blink', 2, 1],
  ['snowman_idle', 3, 0], ['snowman_blink', 3, 1],
  ['gift_idle', 4, 0], ['gift_blink', 4, 1],
  ['bullet_player_A', 5, 0], ['bullet_player_B', 5, 1],
  ['bullet_enemy_A', 5, 2], ['bullet_enemy_B', 5, 3],
  ['orb_A', 6, 0], ['orb_B', 6, 1],
  ['star_A', 7, 0], ['star_B', 7, 1],
  ['icon_shield', 8, 0], ['icon_gun', 8, 1], ['icon_heart', 8, 2],
  ['expA_f1', 9, 0], ['expA_f2', 9, 1], ['expA_f3', 9, 2], ['expA_f4', 9, 3],
  ['expB_f1', 10, 0], ['expB_f2', 10, 1], ['expB_f3', 10, 2], ['expB_f4', 10, 3],
];

let fail = 0;
for (const [name, row, col] of cells) {
  const ok = cellHas(col, row);
  if (!ok) fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + ` [${col},${row}]`);
}
console.log(fail ? `\n${fail} cell(s) BLANK` : '\nAll 29 sprite cells present');
process.exit(fail ? 1 : 0);
