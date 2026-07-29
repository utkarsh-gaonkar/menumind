import axios from 'axios';

// Central Axios instance. All backend calls for MenuMind go through here.
const client = axios.create({
  baseURL: 'http://localhost:8000/api',
  timeout: 60000,
});

/**
 * Send a menu photo plus the user's dietary profile to the backend.
 * Runs the full pipeline client-side, calling each backend step in turn:
 *   1. POST /ocr/scan      -> { raw_text }
 *   2. POST /translate     -> { raw_text: translatedText }
 *   3. POST /analyze       -> { dishes }
 *
 * NOTE: this used to POST to a single `/scan` endpoint that doesn't exist
 * on the backend (main.py only registers /api/ocr/scan, /api/translate,
 * /api/analyze, /api/voice/ask). Fixed to call each real endpoint in
 * sequence instead.
 *
 * @param {File|Blob} imageFile - the captured/uploaded menu photo
 * @param {object} profile - { diet, allergens, language }
 * @returns {Promise<{dishes: Array}>}
 */
export async function scanMenu(imageFile, profile) {
  // Step 1: OCR
  const formData = new FormData();
  formData.append('file', imageFile); // ocr.py expects `file: UploadFile = File(...)`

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
  // DietProfile (schemas.py) requires diet_type, allergens, target_language.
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
 * Backend returns a transcript, text answer, and base64-encoded synthesized
 * speech answer.
 *
 * NOTE: this used to POST to `/ask` (404 — no such route) with a payload
 * shape that didn't match AskRequest. Fixed to hit `/voice/ask` with the
 * field names voice.py actually reads (question_audio_base64, menu_context,
 * target_language). Verify these against models/schemas.py if AskRequest
 * differs from what voice.py implies.
 *
 * @param {string} base64Audio - base64-encoded audio (no data: prefix)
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