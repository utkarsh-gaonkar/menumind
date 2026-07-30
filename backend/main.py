"""
main.py

MenuMind backend entrypoint. Wires up FastAPI, CORS middleware, and all
feature routers (OCR, Translate, Analyze, Voice).
"""

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routers import analyze, ocr, translate, voice

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("menumind")

app = FastAPI(
    title="MenuMind API",
    description=(
        "Backend for MenuMind: scans restaurant menus (OCR), translates them, "
        "analyzes dishes against a diner's dietary profile using GPT-4o, and "
        "answers spoken follow-up questions via Azure Speech."
    ),
    version="1.0.0",
)

# NOTE: allow_origins=["*"] + allow_credentials=True is invalid per the CORS
# spec — browsers refuse to honor a wildcard Access-Control-Allow-Origin
# whenever credentials are involved, and it doesn't scope to your Vite dev
# server specifically. Vite's default port also isn't stable across restarts
# (5173, then 5174, etc. if one is taken), so a fixed origin list is fragile
# too. Use a regex that accepts any localhost/127.0.0.1 port instead.
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://menumind-wine.vercel.app",
        "https://menumind-utk6.vercel.app",
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",  # Matches ANY Vercel URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Register feature routers with /api prefix
app.include_router(ocr.router, prefix="/api")
app.include_router(translate.router, prefix="/api")
app.include_router(analyze.router, prefix="/api")
app.include_router(voice.router, prefix="/api")

@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """
    Global safety-net error boundary: prevents raw tracebacks / internal
    details from leaking to clients on unexpected failures.
    """
    logger.exception("Unhandled exception while processing %s %s", request.method, request.url)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred. Please try again."},
    )


@app.get("/", tags=["Health"])
async def health_check():
    """Simple liveness check."""
    return {"status": "ok", "service": "MenuMind API"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)