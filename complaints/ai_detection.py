import importlib.util
import logging
import threading
from io import BytesIO
from pathlib import Path

from django.conf import settings
from PIL import Image

logger = logging.getLogger(__name__)

_MODEL_LOCK = threading.Lock()
_CACHED_MODEL = None
_CACHED_MODEL_PATH = None

CLASS_TO_CATEGORY = {
    "pothole": "ROAD",
    "potholes": "ROAD",
    "road": "ROAD",
    "road_damage": "ROAD",
    "road damage": "ROAD",
    "garbage": "GARBAGE",
    "waste": "GARBAGE",
    "trash": "GARBAGE",
    "litter": "GARBAGE",
    "streetlight": "STREETLIGHT",
    "street_light": "STREETLIGHT",
    "street light": "STREETLIGHT",
    "damaged_streetlight": "STREETLIGHT",
    "damaged streetlight": "STREETLIGHT",
    "water": "WATER",
    "water_leakage": "WATER",
    "water leakage": "WATER",
    "pipe_leak": "WATER",
    "drainage": "DRAINAGE",
    "drainage_problem": "DRAINAGE",
    "drainage problem": "DRAINAGE",
    "blocked_drain": "DRAINAGE",
}


def _resolve_model_path():
    raw_path = getattr(settings, "AI_MODEL_PATH", "") or ""
    if not raw_path:
        return None
    path = Path(raw_path)
    if not path.is_absolute():
        path = Path(settings.BASE_DIR) / path
    return path


def get_ai_status():
    """Check whether non-empty YOLO11 weights and ultralytics runtime exist."""
    model_path = _resolve_model_path()
    if not model_path:
        return {
            "available": False,
            "reason": "AI_MODEL_PATH is not configured; manual category selection is active.",
        }
    if not model_path.exists() or model_path.stat().st_size == 0:
        return {
            "available": False,
            "reason": "Trained YOLO11 weights (best.pt) are not present; manual category selection is active.",
        }
    if importlib.util.find_spec("ultralytics") is None:
        return {
            "available": False,
            "reason": "YOLO11 runtime is excluded on free-tier (512 MB RAM); manual category selection is active.",
        }
    return {
        "available": True,
        "reason": "YOLO11 CPU model ready.",
    }


def _get_loaded_model():
    global _CACHED_MODEL, _CACHED_MODEL_PATH

    status = get_ai_status()
    if not status["available"]:
        return None, status["reason"]

    model_path = str(_resolve_model_path())
    with _MODEL_LOCK:
        if _CACHED_MODEL is not None and _CACHED_MODEL_PATH == model_path:
            return _CACHED_MODEL, None
        try:
            from ultralytics import YOLO

            model = YOLO(model_path)
            _CACHED_MODEL = model
            _CACHED_MODEL_PATH = model_path
            logger.info("Loaded YOLO11 model from %s", model_path)
            return _CACHED_MODEL, None
        except Exception as exc:
            logger.exception("Failed to load YOLO11 model: %s", exc)
            return None, "Failed to load AI model weights; manual category selection is active."


def map_class_to_category(class_name):
    normalized = (class_name or "").strip().lower()
    if normalized in CLASS_TO_CATEGORY:
        return CLASS_TO_CATEGORY[normalized]
    for key, category in CLASS_TO_CATEGORY.items():
        if key in normalized:
            return category
    return "OTHER"


def analyze_complaint_image(uploaded_file):
    """Run CPU inference if YOLO11 weights and runtime are available."""
    model, reason = _get_loaded_model()
    if model is None:
        return {
            "available": False,
            "category": None,
            "detected_class": None,
            "confidence": None,
            "message": reason,
        }

    try:
        pos = uploaded_file.tell()
    except Exception:
        pos = 0

    try:
        raw_bytes = uploaded_file.read()
        with Image.open(BytesIO(raw_bytes)) as img:
            rgb_img = img.convert("RGB")
            rgb_img.thumbnail((1280, 1280))

        conf_threshold = getattr(settings, "AI_CONFIDENCE_THRESHOLD", 0.25)
        results = model.predict(
            source=rgb_img,
            device="cpu",
            conf=conf_threshold,
            verbose=False,
        )

        if not results or len(results[0].boxes) == 0:
            return {
                "available": True,
                "category": "OTHER",
                "detected_class": None,
                "confidence": 0.0,
                "message": "No civic issue detected above confidence threshold. Please select category manually.",
            }

        boxes = results[0].boxes
        best_idx = int(boxes.conf.argmax().item())
        best_conf = round(float(boxes.conf[best_idx].item()) * 100.0, 2)
        cls_id = int(boxes.cls[best_idx].item())
        detected_class = results[0].names.get(cls_id, str(cls_id))
        mapped_category = map_class_to_category(detected_class)

        return {
            "available": True,
            "category": mapped_category,
            "detected_class": detected_class,
            "confidence": best_conf,
            "message": f"Detected '{detected_class}' mapped to '{mapped_category}'.",
        }
    except Exception as exc:
        logger.exception("YOLO11 inference error: %s", exc)
        return {
            "available": False,
            "category": None,
            "detected_class": None,
            "confidence": None,
            "message": "AI analysis could not be completed. Please select category manually.",
        }
    finally:
        try:
            uploaded_file.seek(pos)
        except Exception:
            pass
