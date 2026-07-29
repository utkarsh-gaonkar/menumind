"""
services/speech_client.py

Wraps the Azure Cognitive Services Speech SDK to:
  1. Decode base64 audio and run Speech-To-Text (STT) to get a transcript.
  2. Delegate to openai_client to generate a text answer using menu context.
  3. Run Text-To-Speech (TTS) on that answer and return base64-encoded audio.

Because the Speech SDK's recognize/synthesize calls are blocking (synchronous
C++ bindings), they are run in a thread pool executor via
`asyncio.get_event_loop().run_in_executor` so they don't block the FastAPI
event loop.
"""

import asyncio
import base64
import gc
import io
import os
import tempfile
import time
from typing import List, Tuple

import azure.cognitiveservices.speech as speechsdk
from fastapi import HTTPException
from pydub import AudioSegment

from config import settings
from models.schemas import Dish
from services.openai_client import openai_client

# Map of ISO language codes to Azure neural voice names for TTS.
# Extend this map as needed for additional target languages.
VOICE_MAP = {
    "en": "en-US-JennyNeural",
    "es": "es-ES-ElviraNeural",
    "fr": "fr-FR-DeniseNeural",
    "de": "de-DE-KatjaNeural",
    "it": "it-IT-ElsaNeural",
    "pt": "pt-BR-FranciscaNeural",
    "hi": "hi-IN-SwaraNeural",
    "ja": "ja-JP-NanamiNeural",
    "zh": "zh-CN-XiaoxiaoNeural",
    "ar": "ar-SA-ZariyahNeural",
}

# Map of ISO language codes to Azure STT recognition locales.
STT_LOCALE_MAP = {
    "en": "en-US",
    "es": "es-ES",
    "fr": "fr-FR",
    "de": "de-DE",
    "it": "it-IT",
    "pt": "pt-BR",
    "hi": "hi-IN",
    "ja": "ja-JP",
    "zh": "zh-CN",
    "ar": "ar-SA",
}


class SpeechClient:
    def __init__(self) -> None:
        self.speech_key = settings.AZURE_SPEECH_KEY
        self.speech_region = settings.AZURE_SPEECH_REGION

    async def process_voice_question(
        self,
        question_audio_base64: str,
        menu_context: List[Dish],
        target_language: str,
    ) -> Tuple[str, str, str]:
        """
        Full pipeline: base64 audio -> transcript -> GPT-4o answer -> base64 audio.
        Returns (transcript, answer_text, answer_audio_base64).
        """
        audio_bytes = self._decode_base64_audio(question_audio_base64)

        loop = asyncio.get_event_loop()

        transcript = await loop.run_in_executor(
            None, self._speech_to_text, audio_bytes, target_language
        )

        if not transcript.strip():
            raise HTTPException(
                status_code=422,
                detail="Speech recognition could not detect any speech in the provided audio.",
            )

        answer_text = await loop.run_in_executor(
            None,
            openai_client.answer_question,
            transcript,
            menu_context,
            target_language,
        )

        answer_audio_base64 = await loop.run_in_executor(
            None, self._text_to_speech, answer_text, target_language
        )

        return transcript, answer_text, answer_audio_base64

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _decode_base64_audio(audio_base64: str) -> bytes:
        try:
            # Strip potential data URI prefix, e.g. "data:audio/wav;base64,...."
            if "," in audio_base64 and audio_base64.strip().startswith("data:"):
                audio_base64 = audio_base64.split(",", 1)[1]
            return base64.b64decode(audio_base64)
        except Exception as exc:
            raise HTTPException(
                status_code=400, detail=f"Invalid base64 audio payload: {exc}"
            ) from exc

    def _speech_to_text(self, audio_bytes: bytes, target_language: str) -> str:
        """
        Runs Azure Speech-To-Text on raw audio bytes. Writes to a temporary
        WAV file since the Speech SDK's simplest file-based API expects a
        file path.
        """
        locale = STT_LOCALE_MAP.get(target_language, "en-US")

        speech_config = speechsdk.SpeechConfig(
            subscription=self.speech_key, region=self.speech_region
        )
        speech_config.speech_recognition_language = locale

        tmp_path = None
        try:
            # The browser records WebM/Opus (or MP4) via MediaRecorder, not WAV.
            # Writing those bytes directly into a ".wav" file doesn't transcode
            # anything -- the Speech SDK still sees a WebM/EBML header where it
            # expects a RIFF/WAV header, which raises SPXERR_INVALID_HEADER.
            # Decode with pydub (requires ffmpeg on PATH) and re-export as
            # 16kHz mono 16-bit PCM WAV, which is what the Speech SDK expects.
            try:
                audio_segment = AudioSegment.from_file(io.BytesIO(audio_bytes))
            except Exception as exc:
                raise HTTPException(
                    status_code=400,
                    detail=f"Could not decode incoming audio (expected WebM/Opus or MP4): {exc}",
                ) from exc

            audio_segment = audio_segment.set_frame_rate(16000).set_channels(1).set_sample_width(2)

            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_file:
                audio_segment.export(tmp_file.name, format="wav")
                tmp_path = tmp_file.name

            audio_config = speechsdk.audio.AudioConfig(filename=tmp_path)
            recognizer = speechsdk.SpeechRecognizer(
                speech_config=speech_config, audio_config=audio_config
            )

            result = recognizer.recognize_once()

            # The Speech SDK's native (C++) layer keeps the WAV file open via
            # audio_config/recognizer even after recognize_once() returns.
            # On Windows this file handle isn't released synchronously when
            # the Python wrapper objects go out of scope, so deleting the
            # temp file immediately raises PermissionError (WinError 32).
            # Drop references and force garbage collection to release the
            # native handle before cleanup runs in `finally`.
            del recognizer
            del audio_config
            gc.collect()

            if result.reason == speechsdk.ResultReason.RecognizedSpeech:
                return result.text
            elif result.reason == speechsdk.ResultReason.NoMatch:
                return ""
            elif result.reason == speechsdk.ResultReason.Canceled:
                cancellation = result.cancellation_details
                raise HTTPException(
                    status_code=502,
                    detail=f"Azure Speech-To-Text canceled: {cancellation.reason} - {cancellation.error_details}",
                )
            else:
                return ""
        finally:
            if tmp_path and os.path.exists(tmp_path):
                # Retry deletion briefly in case the native handle is still
                # being released (seen on Windows even after gc.collect()).
                for attempt in range(5):
                    try:
                        os.remove(tmp_path)
                        break
                    except PermissionError:
                        if attempt == 4:
                            # Don't fail the request over a leftover temp
                            # file; just leave it for the OS to clean up.
                            break
                        time.sleep(0.1)

    def _text_to_speech(self, text: str, target_language: str) -> str:
        """
        Runs Azure Text-To-Speech on the given text and returns base64-encoded
        audio bytes (WAV format).
        """
        voice_name = VOICE_MAP.get(target_language, "en-US-JennyNeural")

        speech_config = speechsdk.SpeechConfig(
            subscription=self.speech_key, region=self.speech_region
        )
        speech_config.speech_synthesis_voice_name = voice_name
        speech_config.set_speech_synthesis_output_format(
            speechsdk.SpeechSynthesisOutputFormat.Riff16Khz16BitMonoPcm
        )

        # Synthesize to an in-memory pull stream so we never need to touch disk.
        synthesizer = speechsdk.SpeechSynthesizer(
            speech_config=speech_config, audio_config=None
        )

        result = synthesizer.speak_text_async(text).get()

        if result.reason == speechsdk.ResultReason.SynthesizingAudioCompleted:
            audio_bytes = result.audio_data
            return base64.b64encode(audio_bytes).decode("utf-8")
        elif result.reason == speechsdk.ResultReason.Canceled:
            cancellation = result.cancellation_details
            raise HTTPException(
                status_code=502,
                detail=f"Azure Text-To-Speech canceled: {cancellation.reason} - {cancellation.error_details}",
            )
        else:
            raise HTTPException(
                status_code=502,
                detail="Azure Text-To-Speech failed for an unknown reason.",
            )


speech_client = SpeechClient()