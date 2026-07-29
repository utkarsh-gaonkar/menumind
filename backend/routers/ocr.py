"""
routers/ocr.py

Exposes an endpoint to upload a menu photo and extract raw text via
Azure Computer Vision's Read API.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException

from models.schemas import ScanResponse
from services.vision_client import vision_client

router = APIRouter(prefix="/ocr", tags=["OCR"])

# PhotoCapture.jsx's file input uses accept="image/*,application/pdf" and lets
# users upload PDFs, but application/pdf was missing here, so PDF uploads were
# rejected with a 415 before ever reaching Azure. Azure's Read API (v3.2)
# accepts PDF documents at this same analyze endpoint, so no other change is
# needed downstream in vision_client.py.
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/bmp",
    "image/tiff",
    "application/pdf",
}


@router.post("/scan", response_model=ScanResponse)
async def scan_menu_image(file: UploadFile = File(...)) -> ScanResponse:
    """
    Accepts an uploaded menu image and returns the raw OCR-extracted text.
    """
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail=(
                f"Unsupported content type '{file.content_type}'. "
                f"Allowed types: {', '.join(sorted(ALLOWED_CONTENT_TYPES))}"
            ),
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    raw_text = await vision_client.extract_text_from_image(image_bytes)
    return ScanResponse(raw_text=raw_text)