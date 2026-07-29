from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class Allergen(BaseModel):
    """
    Matches ProfileSetup.jsx's tap-once/tap-twice contract:
    single tap -> 'avoid', double tap -> 'severe'.
    Was previously `str` in DietProfile.allergens — that's what was
    causing /api/analyze to 422 as soon as a user tapped an allergen chip,
    since the frontend has sent {label, severity} objects since the
    severity feature was added to ProfileSetup.jsx.
    """

    label: str
    severity: Literal["avoid", "severe"] = "avoid"


class DietProfile(BaseModel):
    diet_type: str  # e.g., "Vegetarian", "Vegan", "None"
    allergens: List[Allergen] = []  # was List[str] — see Allergen above
    target_language: str  # e.g., "en", "es", "fr"


class Dish(BaseModel):
    """
    One analyzed menu item.

    original_name/translated_name/modify_note carry camelCase aliases
    because DishCard.jsx / ResultsView.jsx read dish.translatedName,
    dish.originalName, dish.modifyNote directly off the JSON response.
    FastAPI serializes response models by alias by default
    (response_model_by_alias=True), so this alone fixes the previously
    blank dish names/notes in the UI. populate_by_name=True keeps letting
    your service code (openai_client.py) construct Dish(original_name=...,
    translated_name=..., ...) with the snake_case kwargs it already uses.

    id, allergens, and tags were missing entirely before — DishCard.jsx
    and ResultsView.jsx both reference all three (dish.id as a React key
    fallback, dish.allergens.join(', ') in the "Contains:" callout for
    risk == 'avoid', dish.tags for the pill row). Without them the fields
    just silently render nothing; nothing crashed, so it was easy to miss.
    """

    model_config = ConfigDict(populate_by_name=True)

    id: Optional[str] = None
    original_name: str = Field(alias="originalName")
    translated_name: str = Field(alias="translatedName")
    description: str
    risk: Literal["safe", "caution", "avoid"]
    reason: str
    # Shown in DishCard only when risk == "caution"
    modify_note: Optional[str] = Field(default=None, alias="modifyNote")
    # Detected ingredient labels for risk == "avoid" — plain strings,
    # deliberately NOT the Allergen{label, severity} shape above (this is
    # what the dish contains, not a user preference).
    allergens: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class ScanResponse(BaseModel):
    raw_text: str


class TranslateRequest(BaseModel):
    text: str
    target_language: str


class AnalyzeRequest(BaseModel):
    translated_text: str
    diet_profile: DietProfile


class AnalyzeResponse(BaseModel):
    dishes: List[Dish]


class AskRequest(BaseModel):
    question_audio_base64: str
    menu_context: List[Dish]
    # menumindApi.js sends `context.profile?.language ?? null` — was
    # required `str`, so a missing/undetected language 422'd instead of
    # falling through to a server-side default.
    target_language: Optional[str] = None


class AskResponse(BaseModel):
    transcript: str
    answer_text: str
    answer_audio_base64: str