import axios from 'axios';

// Live Render API Base URL
const API_BASE_URL = "https://menumind-wm2o.onrender.com/api";

// Central Axios instance. All backend calls for MenuMind go through here.
const client = axios.create({
  baseURL: API_BASE_URL,
});

/**
 * Send a menu photo plus the user's dietary profile to the backend.
 * Runs the full pipeline client-side, calling each backend step in turn:
 *   1. POST /ocr/scan      -> { raw_text }
 *   2. POST /translate     -> { raw_text: translatedText }
 *   3. POST /analyze       -> { dishes }
 *
 * @param {File|Blob} imageFile - the captured/uploaded menu photo
 * @param {object} profile - { diet, allergens, language }
 * @returns {Promise<{dishes: Array}>}
 */
export async function scanMenu(imageFile, profile) {
  // Step 1: OCR
  const formData = new FormData();
  formData.append('file', imageFile);

  const { data: scanData } = await client.post('/ocr/scan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const rawText = scanData.raw_text;

  // Step 2: Translate
  const { data: translateData } = await client.post('/translate', {
    text: rawText,
    target_language: profile.language,
  });
  const translatedText = translateData.raw_text;

  // Step 3: Analyze against diet profile
  const { data: analyzeData } = await client.post('/analyze', {
    translated_text: translatedText,
    diet_profile: {
      diet_type: profile.diet,
      allergens: profile.allergens,
      target_language: profile.language,
    },
  });

  return analyzeData; // { dishes: [...] }
}

/**
 * Send a recorded voice question (base64 audio) to the assistant endpoint.
 *
 * @param {string} base64Audio - base64-encoded audio
 * @param {object} context - { profile, dishes } for grounding the answer
 * @returns {Promise<{transcript: string, answer_text: string, answer_audio_base64: string}>}
 */
export async function askAssistant(base64Audio, context = {}) {
  const { data } = await client.post('/voice/ask', {
    question_audio_base64: base64Audio,
    menu_context: context.dishes ?? [],
    target_language: context.profile?.language ?? null,
  });
  return data;
}