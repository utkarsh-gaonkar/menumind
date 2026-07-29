"""
routers/analyze.py

Exposes an endpoint to analyze translated menu text against a user's
DietProfile using Azure OpenAI (GPT-4o), returning structured dish-level
risk assessments.
"""

import asyncio

from fastapi import APIRouter, HTTPException

from models.schemas import AnalyzeRequest, AnalyzeResponse
from services.openai_client import openai_client

router = APIRouter(prefix="/analyze", tags=["Analyze"])


@router.post("", response_model=AnalyzeResponse)
async def analyze_menu(payload: AnalyzeRequest) -> AnalyzeResponse:
    """
    Analyzes the translated menu text against the given diet profile and
    returns a list of Dish objects with risk levels and reasoning.
    """
    if not payload.translated_text.strip():
        raise HTTPException(
            status_code=400, detail="`translated_text` must not be empty."
        )

    # openai_client.analyze_menu is a synchronous (blocking) SDK call;
    # run it in a thread so we don't block the event loop.
    loop = asyncio.get_event_loop()
    dishes = await loop.run_in_executor(
        None, openai_client.analyze_menu, payload.translated_text, payload.diet_profile
    )

    return AnalyzeResponse(dishes=dishes)
