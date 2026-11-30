// ai_assets.manifest.mjs — the list of images to generate for Jingle Jammers
//
// Each entry maps to ONE generated PNG saved in assets/ai/ under `item.file`.
// Edit the `prompt` to describe exactly what you want. You already have a
// hand-drawn 16x16 pixel-art sheet (gen_sprites.js); these prompts aim to
// match that style so AI assets fit the game.
//
// Per-item keys (all optional except `item` + `prompt`):
//   item      unique key / filename (defaults to key)
//   prompt    the generation prompt (required)
//   image_size   e.g. "1024x1024"
//   quality      e.g. "standard" | "hd"
//   batch_index  number of candidate images (0..N)
//   file         output filename in assets/ai/

export const MANIFEST = [
  {
    key: 'sleigh',
    prompt:
      `16x16 pixel art sprite, Christmas sleigh ship, chunky top-down shooter asset, ` +
      `red wooden sleigh with gold trim, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'reindeer_drone',
    prompt:
      `16x16 pixel art enemy drone, cute reindeer with brown antlers and red nose, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'elf_drone',
    prompt:
      `16x16 pixel art enemy drone, mischievous elf with pointy green hat and ears, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'snowman_tank',
    prompt:
      `16x16 pixel art enemy tank, snowman with black top hat and red scarf, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'gift_drone',
    prompt:
      `16x16 pixel art enemy drone, wrapped Christmas gift box with gold ribbon and bow, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'snowflake_bullet',
    prompt:
      `16x16 pixel art snowflake projectile, icy blue crystal star shape, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'candy_bullet',
    prompt:
      `16x16 pixel art candy ball projectile, round red sweet with glossy highlight, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'perk_orb',
    prompt:
      `16x16 pixel art perk orb, glowing golden coin with red band, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'falling_gift',
    prompt:
      `16x16 pixel art falling gift box pickup, wrapped present with bow, ` +
      `chunky Space Invaders style, glossy 1px dark outlines, flat colors, ` +
      `no anti-aliasing, transparent black background, centered, game asset`,
  },
  {
    key: 'shield_icon',
    prompt:
      `16x16 pixel art HUD shield icon, blue ice shield, chunky flat icon, ` +
      `glossy 1px white outline, flat colors, no anti-aliasing, ` +
      `transparent black background, centered, game HUD icon`,
  },
  {
    key: 'gun_icon',
    prompt:
      `16x16 pixel art HUD gun icon, gold cannon, chunky flat icon, ` +
      `glossy 1px outline, flat colors, no anti-aliasing, ` +
      `transparent black background, centered, game HUD icon`,
  },
  {
    key: 'heart_icon',
    prompt:
      `16x16 pixel art HUD heart icon, red heart, chunky flat icon, ` +
      `glossy 1px outline, flat colors, no anti-aliasing, ` +
      `transparent black background, centered, game HUD icon`,
  },
];

export default MANIFEST;
