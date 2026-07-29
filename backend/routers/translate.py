"""
routers/translate.py

Exposes an endpoint to translate raw menu text into the user's target
language via Azure Translator.
"""

from fastapi import APIRouter, HTTPException

from models.schemas import TranslateRequest, ScanResponse
from services.translator_client import translator_client

router = APIRouter(prefix="/translate", tags=["Translate"])


@router.post("", response_model=ScanResponse)
async def translate_text(payload: TranslateRequest) -> ScanResponse:
    """
    Translates `payload.text` into `payload.target_language`.
    Reuses ScanResponse (raw_text) as the response shape for the translated text.
    """
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="`text` must not be empty.")

    translated = await translator_client.translate_text(
        payload.text, payload.target_language
    )
    return ScanResponse(raw_text=translated)
