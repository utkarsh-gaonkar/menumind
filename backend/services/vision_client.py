"""
services/vision_client.py

Wraps the Azure Computer Vision "Read" API (v3.2) to extract text from an
uploaded menu image. Uses direct REST calls (httpx) rather than the SDK to
keep full control over the async submit -> poll -> retrieve workflow, which
is required because the Read API is asynchronous.
"""

import asyncio
import time
from typing import Optional

import httpx
from fastapi import HTTPException

from config import settings

READ_API_PATH = "vision/v3.2/read/analyze"
MAX_POLL_ATTEMPTS = 20
POLL_INTERVAL_SECONDS = 1.0


class VisionClient:
    def __init__(self) -> None:
        self.endpoint = settings.AZURE_VISION_ENDPOINT.rstrip("/")
        self.key = settings.AZURE_VISION_KEY

    async def extract_text_from_image(self, image_bytes: bytes) -> str:
        """
        Submits image bytes to the Azure Read API, polls the operation-location
        URL until the analysis completes, and returns the concatenated
        extracted text (in reading order, line by line).
        """
        analyze_url = f"{self.endpoint}/{READ_API_PATH}"
        headers = {
            "Ocp-Apim-Subscription-Key": self.key,
            "Content-Type": "application/octet-stream",
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            # Step 1: submit image, get operation-location header
            submit_response = await client.post(
                analyze_url, headers=headers, content=image_bytes
            )

            if submit_response.status_code != 202:
                raise HTTPException(
                    status_code=502,
                    detail=(
                        "Azure Vision OCR submission failed: "
                        f"{submit_response.status_code} - {submit_response.text}"
                    ),
                )

            operation_location: Optional[str] = submit_response.headers.get(
                "operation-location"
            )
            if not operation_location:
                raise HTTPException(
                    status_code=502,
                    detail="Azure Vision OCR did not return an operation-location header.",
                )

            # Step 2: poll the operation-location until status is succeeded/failed
            result_headers = {"Ocp-Apim-Subscription-Key": self.key}
            for _ in range(MAX_POLL_ATTEMPTS):
                await asyncio.sleep(POLL_INTERVAL_SECONDS)

                poll_response = await client.get(
                    operation_location, headers=result_headers
                )
                if poll_response.status_code != 200:
                    raise HTTPException(
                        status_code=502,
                        detail=(
                            "Azure Vision OCR polling failed: "
                            f"{poll_response.status_code} - {poll_response.text}"
                        ),
                    )

                result = poll_response.json()
                status = result.get("status")

                if status == "succeeded":
                    return self._extract_text(result)
                elif status == "failed":
                    raise HTTPException(
                        status_code=502,
                        detail="Azure Vision OCR analysis failed.",
                    )
                # else: status is "running" or "notStarted" -> keep polling

            raise HTTPException(
                status_code=504,
                detail="Azure Vision OCR polling timed out.",
            )

    @staticmethod
    def _extract_text(result: dict) -> str:
        """
        Flattens the Read API result JSON into a single newline-joined string
        of all recognized lines, in reading order.
        """
        lines_out = []
        analyze_result = result.get("analyzeResult", {})
        read_results = analyze_result.get("readResults", [])

        for page in read_results:
            for line in page.get("lines", []):
                text = line.get("text", "")
                if text:
                    lines_out.append(text)

        return "\n".join(lines_out)


vision_client = VisionClient()
