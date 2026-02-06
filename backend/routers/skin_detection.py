from fastapi import APIRouter, UploadFile, File
from transformers import pipeline
from PIL import Image
import io
import torch

router = APIRouter(prefix="/skin", tags=["skin-detection"])

# Load model (this will be loaded once when the app starts)
print("Loading skin disease classification model...")
classifier = pipeline(
    "image-classification",
    model="Anwarkh1/Skin_Cancer-Image_Classification",
    device=0 if torch.cuda.is_available() else -1
)
print("Skin disease model loaded successfully!")

@router.post("/predict")
async def predict_skin_disease(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        return {"error": "Uploaded file is not a valid image. Please upload JPG, PNG, etc."}

    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        
        results = classifier(image)
        
        top_predictions = []
        for res in results[:3]:
            top_predictions.append({
                "condition": res["label"],
                "confidence": f"{res['score'] * 100:.2f}%"
            })

        return {
            "predictions": top_predictions,
            "disclaimer": "⚠️ This is an AI prediction for EDUCATIONAL PURPOSES ONLY. "
                          "It is NOT a medical diagnosis. Always consult a dermatologist for skin concerns."
        }

    except Exception as e:
        return {"error": f"Error processing image: {str(e)}"}