// gen_ai_assets.mjs — generate AI image assets for Jingle Jammers
//
// Usage:
//   node assets/gen_ai_assets.mjs                 # generate every manifest item
//   node assets/gen_ai_assets.mjs sleigh elf      # generate only those items
//
// Config + prompts live in:
//   assets/ai_assets.config.mjs   (endpoint, auth, model, request shape)
//   assets/ai_assets.manifest.mjs (what to generate)
//
// Output:
//   assets/ai/<item>.png  (one per batch candidate, e.g. sleigh_0.png)
//   assets/ai/manifest.json  (what was produced)
//
// Provider-agnostic: point CONFIG at your endpoint. Works out of the box for
// OpenRouter-style /v1/chat/completions with a modalities image tool
// (e.g. MiniMax H3-Image). The response is an in-memory image buffer written
// straight to disk — no temp files.
//
// Notes:
//   * No internet in the game build. These outputs are for your reference /
//     art pipeline; the shipped game still uses the bundled pixel-art sheet.
//   * Rate-limit friendly: small sleep between requests (configurable).

import { CONFIG } from './ai_assets.config.mjs';
import { MANIFEST } from './ai_assets.manifest.mjs';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'ai');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- helpers ----------

function abort(msg) {
  console.error(`\n✗ ${msg}`);
  process.exit(1);
}

// Extract the raw image bytes from a provider response.
// Handles OpenRouter-style { output: { images: [{ image: { b64_json } } ] } }.
function extractImageBuffer(resp) {
  const imgs =
    resp?.output?.images ??
    resp?.images ??
    resp?.choices?.[0]?.message?.images ??
    resp?.data ?? [];
  for (const img of imgs) {
    const b64 = img?.image?.b64_json ?? img?.b64_json ?? img?.b64 ?? img?.b64json;
    if (b64) return Buffer.from(b64, 'base64');
  }
  abort('no image bytes found in API response (check RESPONSE_EXTRACT or body shape).');
}

function buildRequestBody(item) {
  const d = CONFIG.DEFAULTS;
  const body = {
    modalities: ['image', 'text'],
    input: { text: item.prompt || d.prompt },
    ...CONFIG.DEFAULT_BODY,
  };
  // Common param names — override per API as needed.
  if (body.parameters) {
    body.parameters.image_size = item.image_size || d.image_size;
    body.parameters.quality = item.quality || d.quality;
    body.parameters.batch_index = item.batch_index ?? d.batch_index;
  }
  return JSON.stringify(body);
}

// ---------- request ----------

async function generateImage(item) {
  const url = `${CONFIG.API_BASE_URL.replace(/\/$/, '')}/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: CONFIG.AUTH_HEADER,
    ...CONFIG.EXTRA_HEADERS,
  };

  let body;
  if (CONFIG.REQUEST_MODE === 'completions') {
    body = buildRequestBody(item);
  } else {
    body = JSON.stringify({ ...CONFIG.DEFAULTS, ...item });
  }

  console.log(`  → ${CONFIG.API_MODEL}  (${item.image_size || CONFIG.DEFAULTS.image_size})`);

  let resp, data;
  try {
    resp = await fetch(url, {
      method: CONFIG.REQUEST_METHOD,
      headers,
      body,
    });
    data = await resp.json();
  } catch (e) {
    abort(`network error contacting ${url}: ${e.message}`);
  }

  if (!resp.ok) {
    console.error('  ✗ API error:', JSON.stringify(data).slice(0, 500));
    abort(`HTTP ${resp.status} for item "${item.key}"`);
  }

  return extractImageBuffer(data);
}

// ---------- main ----------

async function main() {
  const wanted = process.argv.slice(2).filter(Boolean);
  const items = wanted.length
    ? MANIFEST.filter((m) => wanted.includes(m.key))
    : MANIFEST;

  if (!items.length) {
    abort(`no matching items for: ${wanted.join(', ') || '(none)'}`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const results = [];

  for (const item of items) {
    const key = item.item || item.key;
    const batchIndex = item.batch_index ?? CONFIG.DEFAULTS.batch_index;
    console.log(`\n${key}`);
    const png = await generateImage(item);
    const outFile = path.join(OUT_DIR, `${key}_${batchIndex}.png`);
    writeFileSync(outFile, png);
    console.log(`  ✓ wrote ${path.relative(__dirname, outFile)} (${png.length} bytes)`);
    results.push({ key, file: outFile, bytes: png.length });
    await sleep(300); // be nice to the API
  }

  writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify({ out_dir: 'assets/ai', generated: results }, null, 2) + '\n'
  );
  console.log(`\n✓ generated ${results.length} image(s) in assets/ai/`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
