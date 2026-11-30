// ai_assets.config.mjs — provider / model / auth config for gen_ai_assets.mjs
//
// Edit ONE object here to point at whatever image endpoint you have. Everything
// (request body shape, auth header) is parameterised so you don't have to touch
// the generator logic when switching providers.
//
// The defaults below target MiniMax H3-Image via Unifi/OpenRouter-style /v1/chat
// completions with a `modalities:["image","text"]` tool. If your real endpoint
// differs, change API_BASE_URL / API_MODEL / auth + the request body in
// REQUEST_BODY and set REQUEST_MODE accordingly.
export const CONFIG = {
  // Base URL of the API (no trailing slash). OpenRouter = https://openrouter.ai/api
  API_BASE_URL: process.env.AI_IMAGE_API_BASE_URL || 'https://router.unifi.ai/api',

  // Auth header value. Defaults to OpenRouter-style; swap for your provider.
  AUTH_HEADER: process.env.AI_IMAGE_AUTH_HEADER
    || `Bearer ${process.env.AI_IMAGE_API_KEY || ''}`,

  // Model id for image generation.
  API_MODEL: process.env.AI_IMAGE_API_MODEL || 'MiniMax/H3-Image',

  // HTTP method used for the request.
  REQUEST_METHOD: 'POST',

  // HTTP mode:
  //  "completions" -> JSON request body shaped like OpenAI-style chat completions
  //                   with { modalities: ["image","text"], input: { text } }
  //  "raw"         -> send REQUEST_BODY verbatim (use for non-OpenAI APIs)
  REQUEST_MODE: 'completions',

  // Extra request headers merged into every request.
  EXTRA_HEADERS: {},

  // Default generation params (can be overridden per item in the manifest).
  DEFAULTS: {
    prompt: '',           // filled in by the manifest
    image_size: '1024x1024',
    quality: 'standard',  // 'standard' | 'hd' (or whatever the API accepts)
    batch_index: 0,       // N candidate images to generate; saved as _n.png
    file: 'asset.png',    // output filename per item
  },
};

export default CONFIG;
