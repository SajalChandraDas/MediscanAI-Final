from fastapi import APIRouter, UploadFile, File
import whisper
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
import os

router = APIRouter(prefix="/voice", tags=["voice-symptom"])

# Load Whisper model
print("Loading Whisper 'small' model for voice transcription...")
whisper_model = whisper.load_model("small")
print("Whisper model loaded successfully!")

# Load medical model
print("Loading medical AI model...")
medical_llm = ChatOllama(model="thewindmom/llama3-med42-8b", temperature=0.4)
print("Medical model ready!")

# Prompt template
template = """
You are a kind and professional medical assistant.

The user described their symptoms. Here is what they said:
"{transcription}"

Detected language: {language}

Please do the following:
1. List the main symptoms clearly.
2. Suggest 2-3 most likely common conditions (e.g., viral fever, cold, gastric, migraine, allergy).
3. Briefly explain why each condition might match the symptoms.
4. Give safe general advice (rest, drink water, eat light food, etc.).
5. ALWAYS end with: "This is NOT a real diagnosis. Please consult a qualified doctor as soon as possible."

Respond in the same language the user spoke ({language}) in a calm and caring way.

Answer:
"""

prompt = ChatPromptTemplate.from_template(template)
chain = prompt | medical_llm

@router.post("/analyze")
async def analyze_audio(file: UploadFile = File(...)):
    """Analyze voice symptoms in Bangla or English"""
    if not file.content_type.startswith("audio/"):
        return {"error": "Please upload an audio file"}

    try:
        # Save uploaded audio temporarily
        contents = await file.read()
        temp_file = "temp_audio.wav"
        with open(temp_file, "wb") as f:
            f.write(contents)

        # Transcribe with automatic language detection
        print("Transcribing audio...")
        result = whisper_model.transcribe(temp_file, language=None, fp16=False)
        transcription = result["text"].strip()
        detected_lang_code = result["language"]
        language = "Bangla" if detected_lang_code == "bn" else "English"

        if not transcription:
            os.remove(temp_file)
            return {"error": "No speech detected. Please speak clearly and try again."}

        print(f"Transcription: {transcription}")
        print(f"Detected language: {language}")

        # Get medical analysis
        response = chain.invoke({
            "transcription": transcription,
            "language": language
        })

        # Clean up
        os.remove(temp_file)

        return {
            "transcription": transcription,
            "detected_language": language,
            "analysis": response.content,
            "disclaimer": "⚠️ Educational purposes only. NOT medical diagnosis. Always consult a qualified doctor."
        }

    except Exception as e:
        if os.path.exists("temp_audio.wav"):
            os.remove("temp_audio.wav")
        print(f"Error: {e}")
        return {"error": "Something went wrong during processing. Please try again."}