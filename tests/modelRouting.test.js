import assert from "node:assert/strict";
import test from "node:test";

import {
  isImageGenerationModel,
  isImageGenerationPrompt,
  resolveImageGenerationModel,
} from "../src/utils/modelRouting.js";

test("isImageGenerationPrompt detects image creation intents accurately", () => {
  assert.equal(isImageGenerationPrompt("Generate an image of a mountain lake"), true);
  assert.equal(isImageGenerationPrompt("Create image of a sleek logo"), true);
  assert.equal(isImageGenerationPrompt("Draw a cyberpunk street"), true);
  assert.equal(isImageGenerationPrompt("Can you make a picture of a cat?"), true);
  assert.equal(isImageGenerationPrompt("Explain how JPEG compression works"), false);
  assert.equal(isImageGenerationPrompt(""), false);
});

test("isImageGenerationModel detects image-capable model identifiers", () => {
  assert.equal(isImageGenerationModel("x/flux2-klein"), true);
  assert.equal(isImageGenerationModel("gemini-3.1-flash-image"), true);
  assert.equal(isImageGenerationModel("llama-3.3-70b-versatile"), false);
  assert.equal(isImageGenerationModel("auto"), false);
});

test("resolveImageGenerationModel prefers local flux model and falls back to Gemini", () => {
  const localCatalog = {
    groq: ["llama-3.3-70b-versatile"],
    gemini: ["gemini-3.5-flash"],
    ollama: ["gemma4:e4b", "x/flux2-klein"],
  };
  assert.equal(resolveImageGenerationModel([], localCatalog), "x/flux2-klein");

  const cloudCatalog = {
    groq: ["llama-3.3-70b-versatile"],
    gemini: ["gemini-3.5-flash", "gemini-3.5-flash-lite"],
  };
  assert.equal(resolveImageGenerationModel([], cloudCatalog), "gemini-3.5-flash");
});
