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
    description = "Waste classification using YOLOv8",
    version     = "1.0.0"
)

# ── CORS ──────────────────────────────────────────
# WHY: Allows Django backend to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins  = ["*"],
    allow_methods  = ["*"],
    allow_headers  = ["*"],
)

# ── LOAD MODEL ONCE AT STARTUP ────────────────────
# WHY once: Loading takes 2-3 seconds
# Loading every request = very slow
MODEL_PATH  = os.getenv("MODEL_PATH", "model/best.pt")
CONF_THRESH = float(os.getenv("CONFIDENCE_THRESHOLD", "0.40"))

model = None

if os.path.exists(MODEL_PATH):
    model = YOLO(MODEL_PATH)
    print(f"✅ Model loaded from {MODEL_PATH}")
else:
    print(f"❌ Model not found at {MODEL_PATH}")

# ── CLASS CONFIGURATION ───────────────────────────
CLASS_NAMES = [
    "BIODEGRADABLE",
    "CARDBOARD",
    "GLASS",
    "METAL",
    "PAPER",
    "PLASTIC"
]

# Map each class to a category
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
    """
    Health check endpoint
    Django calls this to verify AI is running
    """
    return {
        "service": "Smart Waste AI Service",
        "status":  "running",
        "model":   "loaded" if model else "not loaded",
        "classes": CLASS_NAMES
    }

@app.get("/health")
def health():
    """
    Simple health check
    Returns if service is ready
    """
    return {
        "status": "healthy" if model else "model not loaded",
        "ready":  model is not None
    }

@app.post("/detect")
async def detect_waste(file: UploadFile = File(...)):
    """
    MAIN ENDPOINT
    
    Receives: image file
    Returns:  waste type and confidence
    
    This is the ONLY endpoint Django calls
    """

    # ── VALIDATE FILE ──────────────────────────────
    # Check it is actually an image
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code = 400,
            detail      = "File must be an image (jpg, png, webp)"
        )

    # Check model is loaded
    if model is None:
        raise HTTPException(
            status_code = 503,
            detail      = "AI model not loaded. Contact administrator."
        )

    try:
        # ── READ IMAGE ─────────────────────────────
        image_bytes = await file.read()
        image       = Image.open(
                        io.BytesIO(image_bytes)
                      ).convert("RGB")

        # ── RUN YOLO ───────────────────────────────
        results = model(image, conf=CONF_THRESH)

        # ── PROCESS RESULTS ────────────────────────
        detections = []

        for result in results:
            for box in result.boxes:
                class_id   = int(box.cls[0])
                confidence = float(box.conf[0])

                # Get class name
                if class_id < len(CLASS_NAMES):
                    waste_type = CLASS_NAMES[class_id]
                else:
                    waste_type = "UNKNOWN"

                # Get category
                category = CATEGORY_MAP.get(
                    waste_type,
                    "irrecyclable"
                )

                detections.append({
                    "waste_type":  waste_type,
                    "category":    category,
                    "confidence":  round(confidence * 100, 2),
                })

        # Sort by confidence highest first
        detections.sort(
            key     = lambda x: x["confidence"],
            reverse = True
        )

        # ── GENERATE BOUNDED ANNOTATED IMAGE ───
        annotated_image_base64 = None
        if results and len(results) > 0:
            annotated_frame = results[0].plot()
            rgb_frame = cv2.cvtColor(annotated_frame, cv2.COLOR_BGR2RGB)
            pil_img = Image.fromarray(rgb_frame)
            buffered = io.BytesIO()
            pil_img.save(buffered, format="JPEG")
            annotated_image_base64 = "data:image/jpeg;base64," + base64.b64encode(buffered.getvalue()).decode("utf-8")

        # ── NO WASTE DETECTED ──────────────────────
        if not detections:
            return {
                "status":                 "no_waste_detected",
                "message":                "No waste found in image",
                "waste_type":             None,
                "category":               None,
                "confidence":             0,
                "needs_review":           True,
                "detections":             [],
                "annotated_image_base64": annotated_image_base64
            }

        # ── RETURN BEST DETECTION ──────────────────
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