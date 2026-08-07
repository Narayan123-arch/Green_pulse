# ai-server/main.py

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
from PIL import Image
from dotenv import load_dotenv
import io
import os
import base64
import cv2

# Load environment variables
load_dotenv()

# ── CREATE APP ────────────────────────────────────
app = FastAPI(
    title       = "Smart Waste AI Service",
    description = "Waste classification using YOLOv8 (best.pt)",
    version     = "1.2.0"
)

# ── CORS ──────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins  = ["*"],
    allow_methods  = ["*"],
    allow_headers  = ["*"],
)

# ── LOAD BEST MODEL AT STARTUP ────────────────────
MODEL_PATH  = os.getenv("MODEL_PATH", "model/best.pt")
CONF_THRESH = float(os.getenv("CONFIDENCE_THRESHOLD", "0.15"))

model = None

if os.path.exists(MODEL_PATH):
    try:
        model = YOLO(MODEL_PATH)
        print(f"✅ Model successfully loaded from {MODEL_PATH}")
    except Exception as err:
        print(f"❌ Error loading model from {MODEL_PATH}: {err}")
else:
    print(f"❌ Model file not found at {MODEL_PATH}")

# ── CLASS CONFIGURATION ───────────────────────────
CLASS_NAMES = [
    "BIODEGRADABLE",
    "CARDBOARD",
    "GLASS",
    "METAL",
    "PAPER",
    "PLASTIC"
]

CATEGORY_MAP = {
    "BIODEGRADABLE": "disposable",
    "CARDBOARD":     "recyclable",
    "GLASS":         "recyclable",
    "METAL":         "recyclable",
    "PAPER":         "recyclable",
    "PLASTIC":       "recyclable",
}

# ── ROUTES ────────────────────────────────────────

@app.get("/")
def root():
    return {
        "service": "Smart Waste AI Service",
        "status":  "running",
        "model":   "loaded" if model else "not loaded",
        "classes": CLASS_NAMES
    }


@app.get("/health")
def health():
    return {
        "status": "healthy" if model else "model not loaded",
        "ready":  model is not None
    }


@app.post("/detect")
async def detect_waste(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(
            status_code = 503,
            detail      = "AI model (best.pt) not loaded."
        )

    try:
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Uploaded photo is empty.")

        image_pil = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Run YOLO inference on best.pt
        results = model(image_pil, conf=CONF_THRESH, verbose=False)

        detections = []
        annotated_image_base64 = None

        if results and len(results) > 0:
            result = results[0]

            for box in result.boxes:
                cls_id     = int(box.cls[0])
                confidence = float(box.conf[0])

                # Get class name dynamically from model names or fallback
                raw_name = model.names.get(cls_id, "UNKNOWN")
                waste_type = str(raw_name).upper()

                category = CATEGORY_MAP.get(waste_type, "irrecyclable")

                detections.append({
                    "waste_type":  waste_type,
                    "category":    category,
                    "confidence":  round(confidence * 100, 2),
                })

            # Sort highest confidence first
            detections.sort(key=lambda x: x["confidence"], reverse=True)

            # Generate annotated plot image if detections found
            if len(result.boxes) > 0:
                annotated_frame = result.plot()
                rgb_frame = cv2.cvtColor(annotated_frame, cv2.COLOR_BGR2RGB)
                pil_img = Image.fromarray(rgb_frame)
                buffered = io.BytesIO()
                pil_img.save(buffered, format="JPEG")
                annotated_image_base64 = "data:image/jpeg;base64," + base64.b64encode(buffered.getvalue()).decode("utf-8")

        if not detections:
            return {
                "status":                 "no_waste_detected",
                "message":                "No waste found in image",
                "waste_type":             "UNKNOWN",
                "category":               "irrecyclable",
                "confidence":             0,
                "needs_review":           True,
                "detections":             [],
                "annotated_image_base64": None
            }

        best = detections[0]

        return {
            "status":                 "success",
            "waste_type":             best["waste_type"],
            "category":               best["category"],
            "confidence":             best["confidence"],
            "needs_review":           best["confidence"] < 60,
            "detections":             detections,
            "total_found":            len(detections),
            "annotated_image_base64": annotated_image_base64
        }

    except Exception as e:
        raise HTTPException(
            status_code = 500,
            detail      = f"Detection failed: {str(e)}"
        )