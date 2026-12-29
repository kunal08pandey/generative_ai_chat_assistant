/**
 * Client-Side Model Routing Helpers
 * =================================
 * Keeps image-generation intent detection and image-model resolution
 * consistent with backend/src/routing/model_router.py.
 */

export const AUTO_MODEL_ID = "auto";

const IMAGE_PROMPT_REGEX =
  /^(?:please\s+|can\s+you\s+(?:please\s+)?|could\s+you\s+(?:please\s+)?|i\s+want\s+(?:you\s+to\s+)?|help\s+me\s+)?(?:generate|create|draw|make|render|produce)\s+(?:an?\s+)?(?:image|picture|photo|photograph|illustration|drawing|art|portrait|wallpaper|logo|poster|icon)\b/i;

const IMAGE_VERB_REGEX = /^(draw|paint|render|sketch)\s+/i;

const IMAGE_PREFIXES = [
  "generate an image",
  "generate image",
  "create an image",
  "create image",
  "create a picture",
  "draw a picture",
  "draw an image",
  "generate a photo",
  "make an image",
  "show me an image",
  "draw ",
  "paint ",
];

export function isImageGenerationPrompt(text = "") {
  const lower = (text || "").trim().toLowerCase();
  if (!lower) return false;
  return (
    IMAGE_PROMPT_REGEX.test(lower) ||
    IMAGE_VERB_REGEX.test(lower) ||
    IMAGE_PREFIXES.some((prefix) => lower.startsWith(prefix))
  );
}

export function isImageGenerationModel(modelName = "") {
  const lower = (modelName || "").toLowerCase();
  return lower.includes("flux") || lower.includes("imagen") || lower.includes("image");
}

/**
 * Pick the best available image-generation model from the loaded catalog.
 * Prefers local Ollama `x/flux2-klein` when present, else Gemini image-capable models.
 */
export function resolveImageGenerationModel(models = [], modelsByProvider = {}) {
  const all = Array.isArray(models) && models.length > 0
    ? models
    : Object.values(modelsByProvider || {}).flat();

  const fluxMatch = all.find((m) => (m || "").toLowerCase().includes("flux"));
  if (fluxMatch) return fluxMatch;

  const explicitImage = all.find((m) => isImageGenerationModel(m));
  if (explicitImage) return explicitImage;

  const geminiOrder = [
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ];
  for (const cand of geminiOrder) {
    if (all.includes(cand)) return cand;
  }

  const anyGemini = all.find((m) => (m || "").toLowerCase().includes("gemini"));
  if (anyGemini) return anyGemini;

  return "x/flux2-klein";
}
