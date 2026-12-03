from __future__ import annotations

import asyncio
import base64
import binascii
import io
import json
import logging
import os
import re
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, List, Literal, Optional

from fastapi import FastAPI, File, Form, Query, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from openai import AsyncOpenAI
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

try:
    from rag import CropRAG
except ImportError:
    from backend.rag import CropRAG  # pyright: ignore[reportMissingImports]

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("crop_advisor")

BASE_DIR = Path(__file__).resolve().parent
INDEX_HTML_PATH = BASE_DIR / "index.html"
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")

SYSTEM_PROMPT = """You are an offline agricultural crop-disease advisor helping farmers over Web, WhatsApp, and SMS.
Rules:
1. Reply in the farmer's EXACT language and script (for example: Hindi in Devanagari, Hinglish in Latin, English, Tamil, Marathi, etc.).
2. Keep your reply concise, clear, and under 120 words.
3. Base all disease identification and management advice strictly on [Verified Reference Context] and [Vision Model Result]. Cite the source using "Source: <source name>" from [Verified Reference Context].
4. NEVER invent or state unverified chemical doses, pesticide brands, or spray quantities. Refuse unverified chemical dosing requests.
5. If [Vision Model Result] is INCONCLUSIVE or UNAVAILABLE, or if [Verified Reference Context] has no verified match, state clearly that you cannot safely confirm the disease and advise contacting the local Krishi Vigyan Kendra (KVK) or Kisan Call Centre at 1800-180-1551."""

SAFE_FALLBACK_EN = (
    "Advisory model is temporarily unavailable. For safe crop-disease diagnosis and "
    "verified treatment guidance, please contact your nearest Krishi Vigyan Kendra (KVK) "
    "or call the Kisan Call Centre at 1800-180-1551."
)
SAFE_FALLBACK_HI = (
    "सलाहकार सेवा अभी अस्थायी रूप से उपलब्ध नहीं है। सुरक्षित फसल रोग जांच और सही उपचार "
    "जानकारी के लिए कृपया अपने नजदीकी कृषि विज्ञान केंद्र (KVK) से संपर्क करें या किसान कॉल सेंटर "
    "1800-180-1551 पर कॉल करें।"
)

CROP_HI_MAP: dict[str, tuple[str, str]] = {
    "potato": ("Potato", "आलू"),
    "tomato": ("Tomato", "टमाटर"),
    "corn": ("Corn", "मक्का"),
    "apple": ("Apple", "सेब"),
    "grape": ("Grape", "अंगूर"),
    "pepper": ("Bell Pepper", "शिमला मिर्च"),
    "rice": ("Rice", "धान"),
}

CROP_ALIASES: dict[str, str] = {
    "maize": "corn",
    "corn (maize)": "corn",
    "bell pepper": "pepper",
    "pepper, bell": "pepper",
    "pepper bell": "pepper",
    "paddy": "rice",
}

DISEASE_CATALOG: dict[str, dict[str, Any]] = {
    "early_blight": {
        "name_en": "Early blight",
        "name_hi": "अर्ली ब्लाइट (अगेती झुलसा)",
        "advice": [
            {
                "icon": "leaf",
                "title_en": "Remove infected lower leaves",
                "title_hi": "संक्रमित निचली पत्तियां हटाएं",
                "detail_en": "Carefully pluck heavily spotted lower leaves and dispose of them away from the field to slow spore spread.",
                "detail_hi": "ज्यादा धब्बों वाली निचली पत्तियों को सावधानी से तोड़कर खेत से दूर नष्ट करें ताकि संक्रमण न फैले।",
            },
            {
                "icon": "spacing",
                "title_en": "Improve airflow around plants",
                "title_hi": "पौधों के बीच हवा का संचार बढ़ाएं",
                "detail_en": "Remove weeds and avoid overcrowding so leaves dry faster after morning dew or rain.",
                "detail_hi": "खेत से खरपतवार हटाएं और पौधों में उचित दूरी रखें ताकि ओस या बारिश के बाद पत्तियां जल्दी सूखें।",
            },
            {
                "icon": "water",
                "title_en": "Water at the root zone",
                "title_hi": "जड़ के पास सिंचाई करें",
                "detail_en": "Irrigate near the soil base in the morning instead of overhead sprinkling, and confirm any fungicide dose with your local KVK.",
                "detail_hi": "ऊपर से छिड़काव की बजाय सुबह जड़ के पास पानी दें और किसी भी दवा की मात्रा की पुष्टि नजदीकी KVK से करें।",
            },
        ],
        "followup_question": {
            "question_en": "What color are the rings or halos around the leaf spots?",
            "question_hi": "पत्ती के धब्बों के आसपास का रंग या घेरा कैसा दिखता है?",
            "options": [
                {"value": "yellow", "label_en": "Yellow halo", "label_hi": "पीला घेरा (Yellow)"},
                {"value": "brown_rings", "label_en": "Dark concentric rings", "label_hi": "गहरे गोल छल्ले (Brown rings)"},
                {"value": "unsure", "label_en": "Not sure", "label_hi": "पता नहीं"},
            ],
        },
    },
    "late_blight": {
        "name_en": "Late blight",
        "name_hi": "लेट ब्लाइट (पछेती झुलसा)",
        "advice": [
            {
                "icon": "leaf",
                "title_en": "Isolate and destroy blighted foliage",
                "title_hi": "झुलसी हुई पत्तियां तुरंत अलग करें",
                "detail_en": "Remove water-soaked dark leaves and stems early and bury or burn them away from healthy crops.",
                "detail_hi": "पानी से भीगी काली पत्तियों और तनों को तुरंत हटाकर स्वस्थ फसल से दूर मिट्टी में दबा दें।",
            },
            {
                "icon": "water",
                "title_en": "Avoid overhead irrigation and waterlogging",
                "title_hi": "ऊपरी सिंचाई और जलभराव रोकें",
                "detail_en": "Drain standing rainwater promptly and stop sprinkler watering while weather remains cool and humid.",
                "detail_hi": "खेत में जमा पानी तुरंत निकालें और ठंडे व नम मौसम में ऊपर से सिंचाई बंद रखें।",
            },
            {
                "icon": "spacing",
                "title_en": "Consult KVK immediately for field protection",
                "title_hi": "तुरंत KVK विशेषज्ञ से सलाह लें",
                "detail_en": "Late blight spreads rapidly in humid weather; confirm recommended protective sprays with your local KVK or helpline 1800-180-1551.",
                "detail_hi": "नमी में पछेती झुलसा तेजी से फैलता है; सही बचाव छिड़काव के लिए अपने KVK या 1800-180-1551 पर संपर्क करें।",
            },
        ],
        "followup_question": {
            "question_en": "Do you see white cotton-like growth on the underside of wet leaves?",
            "question_hi": "क्या नमी वाली पत्तियों की निचली सतह पर सफेद फफूंद जैसी परत दिख रही है?",
            "options": [
                {"value": "yes_white_mold", "label_en": "Yes, white growth", "label_hi": "हां, सफेद परत है"},
                {"value": "no_dark_only", "label_en": "No, only dark patches", "label_hi": "नहीं, केवल काले धब्बे हैं"},
                {"value": "unsure", "label_en": "Not sure", "label_hi": "पता नहीं"},
            ],
        },
    },
    "healthy": {
        "name_en": "Healthy",
        "name_hi": "स्वस्थ पत्ता (Healthy)",
        "advice": [
            {
                "icon": "leaf",
                "title_en": "Continue regular crop scouting",
                "title_hi": "नियमित फसल निरीक्षण जारी रखें",
                "detail_en": "The leaf looks healthy. Inspect lower and inner leaves twice a week to catch early stress or pest signs.",
                "detail_hi": "पत्ता स्वस्थ दिख रहा है। शुरुआती रोग या कीट पहचान के लिए सप्ताह में दो बार निचली पत्तियों की जांच करें।",
            },
            {
                "icon": "spacing",
                "title_en": "Keep field clean and weed-free",
                "title_hi": "खेत साफ और खरपतवार-मुक्त रखें",
                "detail_en": "Maintain clean bunds and proper plant spacing so air circulates freely and pests do not harbor nearby.",
                "detail_hi": "मेड़ साफ रखें और पौधों के बीच हवा का अच्छा प्रवाह बनाए रखें ताकि कीट और रोग न पनपें।",
            },
            {
                "icon": "water",
                "title_en": "Maintain balanced root irrigation",
                "title_hi": "संतुलित सिंचाई बनाए रखें",
                "detail_en": "Water according to soil moisture without over-irrigating, and avoid unnecessary chemical sprays.",
                "detail_hi": "मिट्टी की नमी के अनुसार सिंचाई करें, जलभराव न होने दें और अनावश्यक दवा छिड़काव से बचें।",
            },
        ],
        "followup_question": {
            "question_en": "Are any other leaves on the same plant showing yellowing or spots?",
            "question_hi": "क्या इसी पौधे की अन्य पत्तियों पर पीलापन या धब्बे दिखाई दे रहे हैं?",
            "options": [
                {"value": "all_healthy", "label_en": "No, whole plant looks healthy", "label_hi": "नहीं, पूरा पौधा स्वस्थ है"},
                {"value": "other_spots", "label_en": "Yes, some spots on other leaves", "label_hi": "हां, दूसरी पत्तियों पर धब्बे हैं"},
                {"value": "yellowing", "label_en": "Leaves are turning yellow", "label_hi": "पत्तियां पीली पड़ रही हैं"},
            ],
        },
    },
}

DEFAULT_ADVICE: list[dict[str, str]] = [
    {
        "icon": "leaf",
        "title_en": "Retake a clear close-up leaf photo",
        "title_hi": "साफ और नजदीकी फोटो दोबारा लें",
        "detail_en": "Confidence is not high enough for a confirmed match. Capture 2–3 well-lit photos of both sides of affected leaves against a plain background.",
        "detail_hi": "रोग की पक्की पहचान के लिए स्पष्टता कम है। साफ रोशनी में प्रभावित पत्ती के दोनों तरफ की 2-3 नजदीकी फोटो लें।",
    },
    {
        "icon": "spacing",
        "title_en": "Do not apply unverified chemical sprays",
        "title_hi": "बिना पुष्टि के रासायनिक दवा न डालें",
        "detail_en": "Avoid guessing pesticides or dosages, as wrong sprays can burn leaves or increase cost without fixing the problem.",
        "detail_hi": "बिना जांच के कीटनाशक या फफूंदनाशी का छिड़काव न करें; गलत दवा फसल को नुकसान पहुंचा सकती है।",
    },
    {
        "icon": "water",
        "title_en": "Verify with local KVK or helpline",
        "title_hi": "नजदीकी KVK या हेल्पलाइन से जांच कराएं",
        "detail_en": "Share the leaf sample or symptoms with your nearest Krishi Vigyan Kendra (KVK) or call Kisan Call Centre at 1800-180-1551.",
        "detail_hi": "सही जांच और उपचार के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) जाएं या किसान कॉल सेंटर 1800-180-1551 पर कॉल करें।",
    },
]

DEFAULT_FOLLOWUP_QUESTION: dict[str, Any] = {
    "question_en": "Which symptom is most visible across your affected plants?",
    "question_hi": "आपकी प्रभावित फसल में सबसे प्रमुख लक्षण कौन सा दिख रहा है?",
    "options": [
        {"value": "spots", "label_en": "Brown or black leaf spots", "label_hi": "भूरे या काले धब्बे"},
        {"value": "yellow", "label_en": "Yellowing or leaf curling", "label_hi": "पीलापन या पत्तियां मुड़ना"},
        {"value": "powder", "label_en": "White powder or mold", "label_hi": "सफेद पाउडर या फफूंद"},
    ],
}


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


def _resolve_backend_path(raw_path: str) -> Path:
    candidate = Path(raw_path)
    return candidate if candidate.is_absolute() else (BASE_DIR / candidate).resolve()


def _log_request_metadata(user_id: str, latency_ms: float, status: int) -> None:
    record = {
        "user_id": user_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "latency_ms": round(latency_ms, 2),
        "status": status,
    }
    logger.info(json.dumps(record, ensure_ascii=False))


def _offline_fallback_reply(message: str) -> str:
    if DEVANAGARI_RE.search(message):
        return SAFE_FALLBACK_HI
    return SAFE_FALLBACK_EN


def _decode_image(image_base64: str) -> Image.Image:
    payload = image_base64.strip()
    if payload.startswith("data:") and "," in payload:
        payload = payload.split(",", 1)[1]
    raw_bytes = base64.b64decode(payload, validate=True)
    with Image.open(io.BytesIO(raw_bytes)) as img:
        return img.convert("RGB")


def _resolve_crop_pair(raw_crop: str) -> tuple[str, str]:
    cleaned = re.sub(r"[_]+", " ", raw_crop).strip(" ,.-_")
    lowered = re.sub(r"\s+", " ", cleaned).lower()
    if not lowered:
        return "Unknown", "अज्ञात"

    if lowered in CROP_ALIASES:
        key = CROP_ALIASES[lowered]
        return CROP_HI_MAP[key]
    if lowered in CROP_HI_MAP:
        return CROP_HI_MAP[lowered]

    for alias, target in CROP_ALIASES.items():
        if alias in lowered:
            return CROP_HI_MAP[target]
    for key, pair in CROP_HI_MAP.items():
        if key in lowered:
            return pair

    readable = re.sub(r"\s*\([^)]*\)", "", cleaned).strip()
    readable = re.sub(r"\s+plant$", "", readable, flags=re.IGNORECASE).strip()
    title = readable.title() if readable else "Unknown"
    return title, title


def _parse_plantvillage_label(raw_label: str) -> tuple[str, str, str, str, str]:
    normalized = raw_label.replace("___", " | ")
    normalized = re.sub(r"[_]+", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()

    crop_raw = ""
    disease_raw = normalized

    if " | " in normalized:
        crop_raw, disease_raw = [part.strip() for part in normalized.split(" | ", 1)]
    elif re.match(r"^healthy\s+(.+?)(?:\s+plant)?$", normalized, flags=re.IGNORECASE):
        match = re.match(r"^healthy\s+(.+?)(?:\s+plant)?$", normalized, flags=re.IGNORECASE)
        crop_raw = match.group(1).strip() if match else ""
        disease_raw = "healthy"
    elif re.search(r"\s+with\s+", normalized, flags=re.IGNORECASE):
        crop_raw, disease_raw = re.split(r"\s+with\s+", normalized, maxsplit=1, flags=re.IGNORECASE)
        crop_raw = crop_raw.strip()
        disease_raw = disease_raw.strip()
    else:
        lowered = normalized.lower()
        for token in list(CROP_ALIASES.keys()) + list(CROP_HI_MAP.keys()):
            if token in lowered:
                crop_raw = token
                if lowered.startswith(token + " "):
                    candidate = normalized[len(token) :].strip()
                    if candidate and " " in candidate:
                        disease_raw = candidate
                break

    crop_en, crop_hi = _resolve_crop_pair(crop_raw)

    disease_clean = re.sub(r"\s+", " ", disease_raw).strip(" ,.-_")
    disease_id = re.sub(r"[^a-z0-9]+", "_", disease_clean.lower()).strip("_") or "unknown"

    if disease_id in DISEASE_CATALOG:
        entry = DISEASE_CATALOG[disease_id]
        return crop_en, crop_hi, disease_id, entry["name_en"], entry["name_hi"]

    name_en = disease_clean[:1].upper() + disease_clean[1:] if disease_clean else "Unknown"
    return crop_en, crop_hi, disease_id, name_en, name_en


def _classify_image_sync(
    image: Image.Image,
    processor: Any,
    model: Any,
    torch_module: Any,
    confidence_threshold: float,
) -> tuple[str, str]:
    inputs = processor(images=image, return_tensors="pt")
    with torch_module.no_grad():
        outputs = model(**inputs)
        probs = torch_module.softmax(outputs.logits[0], dim=-1)

    num_classes = int(probs.shape[0])
    k = min(2, num_classes)
    top_probs, top_indices = torch_module.topk(probs, k=k)

    id2label: dict[Any, str] = getattr(model.config, "id2label", {}) or {}

    def _label_for(idx: int) -> str:
        return str(id2label.get(idx, id2label.get(str(idx), f"Class_{idx}")))

    top1_prob = float(top_probs[0].item())
    top1_label = _label_for(int(top_indices[0].item()))

    if top1_prob >= confidence_threshold:
        vision_text = f"[Vision Model Result: CONFIDENT | Top-1: {top1_label} ({top1_prob:.1%})]"
        rag_label = top1_label.replace("___", " ").replace("_", " ").strip()
        return vision_text, rag_label

    if k >= 2:
        top2_prob = float(top_probs[1].item())
        top2_label = _label_for(int(top_indices[1].item()))
        vision_text = (
            f"[Vision Model Result: INCONCLUSIVE | "
            f"Top-1: {top1_label} ({top1_prob:.1%}) | "
            f"Top-2: {top2_label} ({top2_prob:.1%})]"
        )
    else:
        vision_text = f"[Vision Model Result: INCONCLUSIVE | Top-1: {top1_label} ({top1_prob:.1%})]"
    return vision_text, ""


def _classify_multi_images_sync(app_state: Any, raw_images: list[bytes]) -> list[tuple[str, float]]:
    processor = app_state.vision_processor
    model = app_state.vision_model
    torch_module = app_state.torch_module

    probs_list = []
    with torch_module.no_grad():
        for raw_bytes in raw_images:
            try:
                with Image.open(io.BytesIO(raw_bytes)) as img:
                    rgb_img = img.convert("RGB")
            except (UnidentifiedImageError, OSError, ValueError) as exc:
                raise ValueError("Invalid image file.") from exc

            inputs = processor(images=rgb_img, return_tensors="pt")
            outputs = model(**inputs)
            probs = torch_module.softmax(outputs.logits[0], dim=-1)
            probs_list.append(probs)

    avg_probs = torch_module.stack(probs_list, dim=0).mean(dim=0)
    num_classes = int(avg_probs.shape[0])
    k = min(3, num_classes)
    top_probs, top_indices = torch_module.topk(avg_probs, k=k)

    id2label: dict[Any, str] = getattr(model.config, "id2label", {}) or {}
    results: list[tuple[str, float]] = []
    for prob_tensor, idx_tensor in zip(top_probs, top_indices):
        idx = int(idx_tensor.item())
        label = str(id2label.get(idx, id2label.get(str(idx), f"Class_{idx}")))
        results.append((label, float(prob_tensor.item())))
    return results


@asynccontextmanager
async def lifespan(app: FastAPI):
    llm_base_url = os.getenv("LLM_BASE_URL", "http://localhost:11434/v1")
    llm_api_key = os.getenv("LLM_API_KEY", "ollama")
    app.state.llm_model = os.getenv("LLM_MODEL", "crop-advisor")
    app.state.generation_timeout = float(os.getenv("GENERATION_TIMEOUT", "25.0"))
    app.state.confidence_threshold = float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))

    app.state.llm_client = AsyncOpenAI(base_url=llm_base_url, api_key=llm_api_key)

    model_dir = _resolve_backend_path(os.getenv("MODEL_PATH", "./plant_vision_model"))
    app.state.vision_processor = None
    app.state.vision_model = None
    app.state.torch_module = None

    if not model_dir.is_dir():
        logger.warning(
            "Vision model directory not found at %s; running in text-only mode.",
            model_dir,
        )
    else:
        try:
            import torch
            from transformers import AutoImageProcessor, AutoModelForImageClassification

            processor = AutoImageProcessor.from_pretrained(str(model_dir), local_files_only=True)
            model = AutoModelForImageClassification.from_pretrained(str(model_dir), local_files_only=True)
            model.to("cpu")
            model.eval()
            app.state.vision_processor = processor
            app.state.vision_model = model
            app.state.torch_module = torch
            logger.info("Loaded vision classifier from %s on CPU.", model_dir)
        except Exception as exc:
            logger.warning(
                "Could not load vision model from %s (%s); continuing in text-only mode.",
                model_dir,
                type(exc).__name__,
            )

    rag_path = _resolve_backend_path(os.getenv("RAG_PATH", "./crop_advisory_rag.jsonl"))
    app.state.rag = CropRAG(rag_path=rag_path)

    try:
        yield
    finally:
        await app.state.llm_client.close()


app = FastAPI(title="Crop Disease Advisory Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    if request.url.path in {"/predict", "/api/predict"}:
        _log_request_metadata(user_id="invalid", latency_ms=0.0, status=400)
    if request.url.path == "/api/predict":
        return JSONResponse(status_code=400, content={"error": "At least one leaf image is required."})
    return JSONResponse(status_code=400, content={"error": "Invalid request payload."})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled exception on %s: %s", request.url.path, type(exc).__name__)
    if request.url.path in {"/predict", "/api/predict"}:
        _log_request_metadata(user_id="unknown", latency_ms=0.0, status=500)
    return JSONResponse(status_code=500, content={"error": "Internal server error."})


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(INDEX_HTML_PATH)


@app.post("/predict", response_model=PredictResponse)
async def predict(payload: PredictRequest, request: Request) -> JSONResponse:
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

        vision_context = ""
        vision_label_for_rag = ""

        if payload.image_base64 and payload.image_base64.strip():
            try:
                image = _decode_image(payload.image_base64)
            except (binascii.Error, UnidentifiedImageError, ValueError, OSError):
                status_code = 400
                return JSONResponse(
                    status_code=400,
                    content={"error": "Invalid image_base64 payload."},
                )

            vision_model = request.app.state.vision_model
            vision_processor = request.app.state.vision_processor
            torch_module = request.app.state.torch_module

            if vision_model is not None and vision_processor is not None and torch_module is not None:
                try:
                    vision_context, vision_label_for_rag = await asyncio.wait_for(
                        asyncio.to_thread(
                            _classify_image_sync,
                            image,
                            vision_processor,
                            vision_model,
                            torch_module,
                            request.app.state.confidence_threshold,
                        ),
                        timeout=5.0,
                    )
                except asyncio.TimeoutError:
                    logger.warning("Vision inference timed out after 5s.")
                    vision_context = "[Vision Model Result: INCONCLUSIVE | Vision inference timed out]"
                except Exception as exc:
                    logger.warning("Vision inference failed: %s", type(exc).__name__)
                    vision_context = "[Vision Model Result: INCONCLUSIVE | Vision inference failed]"
            else:
                vision_context = "[Vision Model Result: UNAVAILABLE | Text-only mode active]"

        rag: CropRAG = request.app.state.rag
        retrieved_context = await asyncio.to_thread(
            rag.retrieve,
            message,
            vision_label_for_rag,
        )

        context_sections: list[str] = []
        if vision_context:
            context_sections.append(vision_context)
        if retrieved_context:
            context_sections.append(f"[Verified Reference Context]\n{retrieved_context}")
        else:
            context_sections.append("[Verified Reference Context]\nNone available.")
        context_sections.append(f"[Farmer Message]\n{message}")

        messages: list[dict[str, str]] = [{"role": "system", "content": SYSTEM_PROMPT}]
        for turn in payload.history[-8:]:
            messages.append({"role": turn.role, "content": turn.content})
        messages.append({"role": "user", "content": "\n\n".join(context_sections)})

        try:
            completion = await asyncio.wait_for(
                request.app.state.llm_client.chat.completions.create(
                    model=request.app.state.llm_model,
                    messages=messages,
                    temperature=0.2,
                    max_tokens=300,
                ),
                timeout=request.app.state.generation_timeout,
            )
            reply = (completion.choices[0].message.content or "").strip()
            if not reply:
                reply = _offline_fallback_reply(message)
        except (asyncio.TimeoutError, Exception) as exc:
            logger.warning("LLM generation fallback triggered (%s).", type(exc).__name__)
            reply = _offline_fallback_reply(message)

        return JSONResponse(status_code=200, content={"reply": reply})
    except Exception as exc:
        status_code = 500
        logger.error("Unexpected error in /predict: %s", type(exc).__name__)
        return JSONResponse(status_code=500, content={"error": "Internal server error."})
    finally:
        latency_ms = (time.perf_counter() - start) * 1000.0
        _log_request_metadata(user_id=user_id, latency_ms=latency_ms, status=status_code)


@app.post("/api/predict")
async def api_predict(
    request: Request,
    files: List[UploadFile] = File(...),
    crop_form: Optional[str] = Form(default=None, alias="crop"),
    crop_query: Optional[str] = Query(default=None, alias="crop"),
) -> JSONResponse:
    start = time.perf_counter()
    status_code = 200

    try:
        if not files:
            status_code = 400
            return JSONResponse(
                status_code=400,
                content={"error": "At least one leaf image is required."},
            )

        if (
            request.app.state.vision_model is None
            or request.app.state.vision_processor is None
            or request.app.state.torch_module is None
        ):
            status_code = 500
            return JSONResponse(
                status_code=500,
                content={"error": "Vision model is not loaded."},
            )

        raw_images: list[bytes] = []
        for upload in files:
            data = await upload.read()
            if data:
                raw_images.append(data)

        if not raw_images:
            status_code = 400
            return JSONResponse(
                status_code=400,
                content={"error": "At least one leaf image is required."},
            )

        try:
            top3 = await asyncio.wait_for(
                asyncio.to_thread(_classify_multi_images_sync, request.app.state, raw_images),
                timeout=10.0,
            )
        except ValueError:
            status_code = 400
            return JSONResponse(
                status_code=400,
                content={"error": "Invalid image file uploaded."},
            )
        except asyncio.TimeoutError:
            status_code = 500
            logger.warning("Multi-image vision inference timed out after 10s.")
            return JSONResponse(
                status_code=500,
                content={"error": "Vision inference timed out."},
            )

        top_label, top_conf = top3[0]
        threshold_passed = top_conf >= request.app.state.confidence_threshold
        status_label = "confident" if threshold_passed else "inconclusive"

        crop_en, crop_hi, top_disease_id, _, _ = _parse_plantvillage_label(top_label)

        crop_input = crop_form if (crop_form and crop_form.strip()) else crop_query
        if crop_input and crop_input.strip():
            crop_key = crop_input.strip().lower()
            crop_key = CROP_ALIASES.get(crop_key, crop_key)
            if crop_key in CROP_HI_MAP:
                crop_en, crop_hi = CROP_HI_MAP[crop_key]

        predictions = []
        for raw_label, conf in top3:
            _, _, disease_id, name_en, name_hi = _parse_plantvillage_label(raw_label)
            predictions.append(
                {
                    "id": disease_id,
                    "name_en": name_en,
                    "name_hi": name_hi,
                    "confidence": round(conf * 100),
                }
            )

        if threshold_passed and top_disease_id in DISEASE_CATALOG:
            catalog_entry = DISEASE_CATALOG[top_disease_id]
            advice = catalog_entry["advice"]
            followup_question = catalog_entry["followup_question"]
        else:
            advice = DEFAULT_ADVICE
            followup_question = DEFAULT_FOLLOWUP_QUESTION

        return JSONResponse(
            status_code=200,
            content={
                "status": status_label,
                "is_leaf": True,
                "crop_detected": {"en": crop_en, "hi": crop_hi},
                "photo_count": len(raw_images),
                "threshold_passed": threshold_passed,
                "predictions": predictions,
                "advice": advice,
                "followup_question": followup_question,
                "helpline": "1800-180-1551",
            },
        )
    except Exception as exc:
        status_code = 500
        logger.error("Unexpected error in /api/predict: %s", type(exc).__name__)
        return JSONResponse(status_code=500, content={"error": "Internal server error."})
    finally:
        latency_ms = (time.perf_counter() - start) * 1000.0
        _log_request_metadata(user_id="api", latency_ms=latency_ms, status=status_code)
