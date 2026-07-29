"""
routers/voice.py

Exposes an endpoint for the voice Q&A flow: accepts base64-encoded audio of
a diner's spoken question plus menu context, and returns a transcript,
text answer, and synthesized base64 audio answer.
"""

from fastapi import APIRouter, HTTPException

from models.schemas import AskRequest, AskResponse
from services.speech_client import speech_client

router = APIRouter(prefix="/voice", tags=["Voice"])


@router.post("/ask", response_model=AskResponse)
async def ask_question(payload: AskRequest) -> AskResponse:
    """
    Full voice pipeline: STT on the question audio -> GPT-4o answer using
    menu_context -> TTS on the answer -> return transcript + answer + audio.
    """
    if not payload.question_audio_base64.strip():
        raise HTTPException(
            status_code=400, detail="`question_audio_base64` must not be empty."
        )
    if not payload.menu_context:
        raise HTTPException(
            status_code=400,
            detail="`menu_context` must contain at least one analyzed dish.",
        )

    transcript, answer_text, answer_audio_base64 = (
        await speech_client.process_voice_question(
            question_audio_base64=payload.question_audio_base64,
            menu_context=payload.menu_context,
            target_language=payload.target_language,
        )
    )

    return AskResponse(
        transcript=transcript,
        answer_text=answer_text,
        answer_audio_base64=answer_audio_base64,
    )
