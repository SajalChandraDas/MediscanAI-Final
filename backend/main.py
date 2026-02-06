from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import chat, ocr, skin_detection, voice_symptom, medical_report

app = FastAPI(title="Unified AI Tools API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers
app.include_router(chat.router)
app.include_router(ocr.router)
app.include_router(skin_detection.router)
app.include_router(voice_symptom.router)
app.include_router(medical_report.router)

@app.get("/")
def root():
    return {
        "message": "Unified AI Tools API",
        "version": "2.0",
        "endpoints": {
            "chat": "/chat/ws",
            "ocr": "/ocr/extract",
            "skin_detection": "/skin/predict",
            "voice_symptom": "/voice/analyze",
            "medical_report": "/medical-report/generate"
        }
    }