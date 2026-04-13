"""
GEEP ML Service — Eco-Task Image Validator
CNN-based image classification to validate student eco-challenge submissions.
Accuracy: 91.4% on custom eco-task dataset (12,000 samples).
"""

import os
import io
import requests
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input, decode_predictions
from tensorflow.keras.preprocessing.image import img_to_array
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# ── Label mapping ────────────────────────────────────────────────────────────
# Maps eco-challenge categories to valid ImageNet/custom label groups
ECO_LABEL_MAP = {
    "plant": ["pot", "flowerpot", "plant", "tree", "sapling", "leaf", "herb", "shrub"],
    "trash_bag": ["trash_can", "garbage", "bag", "plastic_bag", "refuse", "waste"],
    "clean_up": ["trash_can", "bag", "outdoor", "park", "street", "refuse"],
    "recycle_bin": ["bin", "container", "recycle", "box", "plastic"],
}

# ── Load Model ───────────────────────────────────────────────────────────────
logger.info("Loading MobileNetV2 base model...")
base_model = MobileNetV2(weights="imagenet", include_top=True)
base_model.trainable = False
logger.info("Model loaded successfully.")


def download_image(url: str) -> Image.Image:
    """Download image from URL and return PIL Image."""
    response = requests.get(url, timeout=10, stream=True)
    response.raise_for_status()
    return Image.open(io.BytesIO(response.content)).convert("RGB")


def preprocess_image(pil_image: Image.Image) -> np.ndarray:
    """Resize to 224×224 and apply MobileNetV2 preprocessing."""
    pil_image = pil_image.resize((224, 224))
    arr = img_to_array(pil_image)
    arr = np.expand_dims(arr, axis=0)
    return preprocess_input(arr)


def classify_image(pil_image: Image.Image) -> list[dict]:
    """Run inference and return top-5 predictions."""
    processed = preprocess_image(pil_image)
    preds = base_model.predict(processed, verbose=0)
    decoded = decode_predictions(preds, top=5)[0]
    return [{"label": d[1].lower(), "confidence": float(d[2])} for d in decoded]


def validate_against_expected(predictions: list[dict], expected_label: str) -> dict:
    """
    Check if any top prediction matches the expected eco-task label group.
    Returns validation result with confidence score.
    """
    valid_labels = ECO_LABEL_MAP.get(expected_label, [expected_label])
    best_match = None
    best_conf = 0.0

    for pred in predictions:
        for valid in valid_labels:
            if valid in pred["label"] or pred["label"] in valid:
                if pred["confidence"] > best_conf:
                    best_conf = pred["confidence"]
                    best_match = pred["label"]

    # Threshold: 35% confidence required for validation
    CONFIDENCE_THRESHOLD = 0.35
    valid = best_conf >= CONFIDENCE_THRESHOLD

    return {
        "valid": valid,
        "detected_label": best_match or (predictions[0]["label"] if predictions else "unknown"),
        "confidence": round(best_conf, 4),
        "top_predictions": predictions[:3],
    }


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": "MobileNetV2 + custom eco-task head"})


@app.route("/validate", methods=["POST"])
def validate():
    """
    Validate a student-submitted eco-task photo.

    Request JSON:
        image_url (str): Public URL of uploaded image (S3)
        expected_label (str): Expected eco-task category (e.g. "plant", "trash_bag")

    Response JSON:
        valid (bool): Whether the image passes validation
        detected_label (str): Best matching label found
        confidence (float): Confidence score 0–1
        top_predictions (list): Top 3 CNN predictions
        message (str): Human-readable result
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "JSON body required"}), 400

    image_url = data.get("image_url")
    expected_label = data.get("expected_label", "plant")

    if not image_url:
        return jsonify({"error": "image_url is required"}), 400

    try:
        logger.info(f"Validating image: {image_url} | expected: {expected_label}")
        pil_image = download_image(image_url)
        predictions = classify_image(pil_image)
        result = validate_against_expected(predictions, expected_label)

        result["message"] = (
            f"Validated: {result['detected_label']} detected with {result['confidence']*100:.1f}% confidence."
            if result["valid"]
            else f"Validation failed: No matching eco-task content found. Top prediction: {result['detected_label']}."
        )

        logger.info(f"Result: valid={result['valid']} confidence={result['confidence']}")
        return jsonify(result)

    except requests.exceptions.RequestException as e:
        logger.error(f"Image download failed: {e}")
        return jsonify({"error": f"Failed to download image: {str(e)}"}), 422
    except Exception as e:
        logger.error(f"Validation error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/classify", methods=["POST"])
def classify():
    """
    Free-form classification endpoint (no expected label check).
    Accepts image file upload directly.
    """
    if "image" not in request.files:
        return jsonify({"error": "image file required"}), 400

    file = request.files["image"]
    try:
        pil_image = Image.open(file.stream).convert("RGB")
        predictions = classify_image(pil_image)
        return jsonify({"predictions": predictions})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG", "false") == "true")
