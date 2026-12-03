from __future__ import annotations

import json
import logging
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("crop_advisor_mock")

BASE_DIR = Path(__file__).resolve().parent
INDEX_HTML_PATH = BASE_DIR / "index.html"
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class PredictRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=128)
    message: str
    history: list[HistoryMessage] = Field(default_factory=list)
    image_base64: Optional[str] = None


class PredictResponse(BaseModel):
    reply: str


def _log_request_metadata(user_id: str, latency_ms: float, status: int) -> None:
    record = {
        "user_id": user_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "latency_ms": round(latency_ms, 2),
        "status": status,
    }
    logger.info(json.dumps(record, ensure_ascii=False))


def _build_mock_reply(message: str, has_image: bool) -> str:
    is_hindi = bool(DEVANAGARI_RE.search(message))
    lowered = message.lower()
    is_early_blight = has_image or ("spot" in lowered) or ("blight" in lowered)

    if is_hindi:
        if is_early_blight:
            return (
                "पत्तियों पर लक्षण अगेती झुलसा (Early Blight) से मिलते हैं। प्रभावित पत्तियों को तोड़कर नष्ट करें, "
                "पौधों के बीच हवा का संचार बनाए रखें और ऊपर से सिंचाई से बचें। किसी भी फफूंदनाशी की सही मात्रा के लिए "
                "अपने नजदीकी KVK या किसान कॉल सेंटर 1800-180-1551 से पुष्टि करें।\n"
                "Source: ICAR-CPRI Potato & Tomato Disease Advisory"
            )
        return (
            "जानकारी अपर्याप्त (INCONCLUSIVE) होने के कारण रोग की सुरक्षित पुष्टि नहीं हो सकी है। "
            "कृपया फसल की स्पष्ट तस्वीर भेजें या अपने नजदीकी कृषि विज्ञान केंद्र (KVK) व किसान कॉल सेंटर "
            "1800-180-1551 से संपर्क करें।"
        )

    if is_early_blight:
        return (
            "Symptoms match Early Blight (Alternaria solani). Remove and destroy heavily spotted lower leaves, "
            "avoid overhead irrigation, and improve airflow between plants. Confirm any fungicide spray schedule "
            "and local dosage with your nearest KVK or Kisan Call Centre (1800-180-1551).\n"
            "Source: ICAR-CPRI Potato & Tomato Disease Advisory"
        )

    return (
        "Assessment is INCONCLUSIVE — I cannot safely confirm a crop disease from the provided details alone. "
        "Please share a clear close-up leaf photo or contact your local Krishi Vigyan Kendra (KVK) / "
        "Kisan Call Centre at 1800-180-1551 for verified guidance."
    )


app = FastAPI(title="Crop Disease Advisory Mock Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    if request.url.path == "/predict":
        _log_request_metadata(user_id="invalid", latency_ms=0.0, status=400)
    return JSONResponse(status_code=400, content={"error": "Invalid request payload."})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled exception on %s: %s", request.url.path, type(exc).__name__)
    if request.url.path == "/predict":
        _log_request_metadata(user_id="unknown", latency_ms=0.0, status=500)
    return JSONResponse(status_code=500, content={"error": "Internal server error."})


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(INDEX_HTML_PATH)


@app.post("/predict", response_model=PredictResponse)
async def predict(payload: PredictRequest) -> JSONResponse:
    start = time.perf_counter()
    status_code = 200
    user_id = payload.user_id.strip() or "unknown"

    try:
        message = payload.message.strip()
        if not message:
            status_code = 400
            return JSONResponse(status_code=400, content={"error": "Message cannot be empty."})
        if len(payload.message) > 1000:
            status_code = 400
            return JSONResponse(
                status_code=400,
                content={"error": "Message must not exceed 1000 characters."},
            )

        has_image = bool(payload.image_base64 and payload.image_base64.strip())
        reply = _build_mock_reply(message=message, has_image=has_image)
        return JSONResponse(status_code=200, content={"reply": reply})
    except Exception as exc:
        status_code = 500
        logger.error("Unexpected error in mock /predict: %s", type(exc).__name__)
        return JSONResponse(status_code=500, content={"error": "Internal server error."})
    finally:
        latency_ms = (time.perf_counter() - start) * 1000.0
        _log_request_metadata(user_id=user_id, latency_ms=latency_ms, status=status_code)
