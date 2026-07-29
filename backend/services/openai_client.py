"""
services/openai_client.py

Wraps Azure OpenAI (GPT-4o) to:
  1. Analyze a translated menu against a user's DietProfile and return a
     structured List[Dish] risk assessment.
  2. Answer free-form follow-up questions about the menu (used by the
     voice/ask flow in speech_client.py).
"""

import json
from typing import List

from fastapi import HTTPException
from openai import APIError, AzureOpenAI

from config import settings
from models.schemas import Dish, DietProfile

ANALYZE_SYSTEM_PROMPT = """You are MenuMind, an expert multilingual dietary-safety assistant \
for restaurant menus. You will be given a translated restaurant menu (raw text, possibly \
messy OCR output) and a user's dietary profile (diet type, allergens to avoid, and target \
language).

Your job:
1. Parse the menu text into individual distinct dishes/items.
2. For each dish, evaluate its likely ingredients against the user's diet_type and allergens.
   Allergens marked "severe" in the profile represent a severe/life-threatening allergy — treat
   any plausible presence of that ingredient (including cross-contact, shared fryers, or
   commonly hidden sources like sauces/stocks) as grounds for "avoid", not merely "caution".
   Allergens marked "avoid" are a preference/mild sensitivity — ambiguous cases can be "caution".
3. Assign a risk level:
   - "safe": the dish is clearly compatible with the diet and contains none of the listed allergens.
   - "caution": the dish MIGHT be compatible but has ambiguous ingredients, hidden allergens, \
or common preparation risks (e.g. shared fryers, sauces that often contain allergens).
   - "avoid": the dish clearly violates the diet_type, clearly contains a listed allergen, or \
plausibly contains an allergen marked "severe".
4. Provide a concise, clear reason for the assigned risk level, written in plain language.
5. Provide translated_name in the user's target_language, and a short description of the dish.
6. Provide modify_note: for risk == "caution" ONLY, a short, actionable instruction the diner \
could give their server to make the dish safe (e.g. "Ask for the sauce on the side — it may \
contain peanuts"). For "safe" or "avoid" dishes, set modify_note to null.
7. Provide allergens: for risk == "avoid" ONLY, a list of the specific allergen or diet-violating \
ingredient labels detected in the dish (e.g. ["Peanuts", "Fish Sauce"]). For "safe" or "caution" \
dishes, set allergens to null or an empty list.
8. Provide tags: 1-4 short descriptive labels for the dish (e.g. "Spicy", "Grilled", \
"Contains Dairy", "Vegetarian-Friendly"). Always populate this regardless of risk level. Use \
an empty list only if truly nothing distinctive applies.

CRITICAL OUTPUT RULES:
- You MUST respond with ONLY valid JSON — a JSON array of objects.
- Do NOT include any markdown code fences, commentary, or text outside the JSON array.
- Each object in the array MUST match exactly this shape:
  {
    "original_name": string,
    "translated_name": string,
    "description": string,
    "risk": "safe" | "caution" | "avoid",
    "reason": string,
    "modify_note": string | null,
    "allergens": array of strings | null,
    "tags": array of strings
  }
- If the menu text contains no identifiable dishes, return an empty JSON array: []
"""

ASK_SYSTEM_PROMPT = """You are MenuMind's voice assistant. You will be given the analyzed \
menu (a list of dishes with their risk levels and reasons) and a diner's spoken question, \
transcribed to text. Answer the diner's question helpfully, accurately, and concisely, using \
only the information available in the provided menu context. If the question cannot be \
answered from the menu context, say so honestly. Respond in the target language requested. \
Keep your answer conversational and suitable for being read aloud (2-4 sentences)."""


def _format_allergens(allergens) -> str:
    """
    Renders the profile's List[Allergen] as a human-readable string for the
    GPT-4o prompt.

    diet_profile.allergens is List[Allergen] (label: str, severity: 'avoid' | 'severe'),
    not List[str] — joining it directly raises:
      TypeError: sequence item 0: expected str instance, Allergen found
    Severity is surfaced inline (e.g. "Peanuts (severe)") rather than dropped,
    since it changes how aggressively the model should flag a dish.
    """
    if not allergens:
        return "none"
    parts = []
    for a in allergens:
        if getattr(a, "severity", "avoid") == "severe":
            parts.append(f"{a.label} (severe)")
        else:
            parts.append(a.label)
    return ", ".join(parts)


class OpenAIClient:
    def __init__(self) -> None:
        self.client = AzureOpenAI(
            api_key=settings.AZURE_OPENAI_KEY,
            azure_endpoint=settings.AZURE_OPENAI_ENDPOINT,
            api_version=settings.AZURE_OPENAI_API_VERSION,
        )
        self.deployment = settings.AZURE_OPENAI_DEPLOYMENT

    def analyze_menu(
        self, translated_text: str, diet_profile: DietProfile
    ) -> List[Dish]:
        """
        Sends the translated menu text and diet profile to GPT-4o and parses
        the response into a validated List[Dish].
        """
        user_prompt = (
            "MENU TEXT:\n"
            f"{translated_text}\n\n"
            "DIET PROFILE:\n"
            f"- diet_type: {diet_profile.diet_type}\n"
            f"- allergens: {_format_allergens(diet_profile.allergens)}\n"
            f"- target_language: {diet_profile.target_language}\n\n"
            "Return the JSON array of dish assessments now."
        )

        try:
            response = self.client.chat.completions.create(
                model=self.deployment,
                temperature=0.2,
                messages=[
                    {"role": "system", "content": ANALYZE_SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            )
        except APIError as exc:
            raise HTTPException(
                status_code=502, detail=f"Azure OpenAI request failed: {exc}"
            ) from exc

        raw_content = response.choices[0].message.content or "[]"
        dishes_data = self._parse_json_array(raw_content)

        dishes: List[Dish] = []
        for item in dishes_data:
            try:
                dishes.append(Dish(**item))
            except Exception as exc:
                raise HTTPException(
                    status_code=502,
                    detail=f"Azure OpenAI returned a malformed dish object: {item} ({exc})",
                ) from exc

        return dishes

    def answer_question(
        self, transcript: str, menu_context: List[Dish], target_language: str
    ) -> str:
        """
        Uses GPT-4o to answer a diner's transcribed question using the
        already-analyzed menu context, in the requested target language.
        """
        menu_context_json = json.dumps(
            [dish.model_dump() for dish in menu_context], ensure_ascii=False
        )

        user_prompt = (
            f"MENU CONTEXT (JSON):\n{menu_context_json}\n\n"
            f"DINER'S QUESTION (transcribed):\n{transcript}\n\n"
            f"TARGET LANGUAGE FOR YOUR ANSWER: {target_language}\n\n"
            "Answer the diner's question now."
        )

        try:
            response = self.client.chat.completions.create(
                model=self.deployment,
                temperature=0.3,
                messages=[
                    {"role": "system", "content": ASK_SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            )
        except APIError as exc:
            raise HTTPException(
                status_code=502, detail=f"Azure OpenAI request failed: {exc}"
            ) from exc

        return (response.choices[0].message.content or "").strip()

    @staticmethod
    def _parse_json_array(raw_content: str) -> list:
        """
        Safely parses the model's JSON output, stripping any accidental
        markdown code fences before parsing.
        """
        cleaned = raw_content.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
            cleaned = cleaned.strip()

        try:
            parsed = json.loads(cleaned)
        except json.JSONDecodeError as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Azure OpenAI returned invalid JSON: {raw_content[:500]}",
            ) from exc

        # The model may wrap the array under a key despite instructions; handle both.
        if isinstance(parsed, dict):
            for value in parsed.values():
                if isinstance(value, list):
                    return value
            raise HTTPException(
                status_code=502,
                detail=f"Azure OpenAI JSON did not contain a dish array: {raw_content[:500]}",
            )

        if isinstance(parsed, list):
            return parsed

        raise HTTPException(
            status_code=502,
            detail=f"Azure OpenAI JSON had unexpected top-level type: {raw_content[:500]}",
        )


openai_client = OpenAIClient()