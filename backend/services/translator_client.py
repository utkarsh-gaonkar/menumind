"""
services/translator_client.py

Wraps the Azure Translator REST API (v3.0) to translate raw menu text into
the user's target language.
"""

import uuid

import httpx
from fastapi import HTTPException

from config import settings

TRANSLATE_PATH = "/translate"
API_VERSION = "3.0"


class TranslatorClient:
    def __init__(self) -> None:
        self.endpoint = settings.AZURE_TRANSLATOR_ENDPOINT.rstrip("/")
        self.key = settings.AZURE_TRANSLATOR_KEY
        self.region = settings.AZURE_TRANSLATOR_REGION

    async def translate_text(self, text: str, target_language: str) -> str:
        """
        Translates `text` into `target_language` using Azure Translator.
        Returns the translated string.
        """
        if not text.strip():
            return ""

        url = f"{self.endpoint}{TRANSLATE_PATH}"
        params = {
            "api-version": API_VERSION,
            "to": target_language,
        }
        headers = {
            "Ocp-Apim-Subscription-Key": self.key,
            "Ocp-Apim-Subscription-Region": self.region,
            "Content-Type": "application/json",
            "X-ClientTraceId": str(uuid.uuid4()),
        }
        body = [{"text": text}]

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                url, params=params, headers=headers, json=body
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail=(
                        "Azure Translator request failed: "
                        f"{response.status_code} - {response.text}"
                    ),
                )

            result = response.json()
            try:
                return result[0]["translations"][0]["text"]
            except (IndexError, KeyError, TypeError) as exc:
                raise HTTPException(
                    status_code=502,
                    detail=f"Unexpected Azure Translator response format: {result}",
                ) from exc


translator_client = TranslatorClient()
