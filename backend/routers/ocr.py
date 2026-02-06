from fastapi import APIRouter, UploadFile, File, HTTPException
import pytesseract
from PIL import Image
import io

router = APIRouter(prefix="/ocr", tags=["ocr"])

# Set tesseract path if needed (Windows)
# pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

@router.post("/extract")
async def extract_text(file: UploadFile = File(...)):
    try:
        # Read image file
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        
        # Perform OCR
        text = pytesseract.image_to_string(image)
        
        return {
            "success": True,
            "text": text,
            "filename": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/extract-with-lang")
async def extract_text_with_language(
    file: UploadFile = File(...),
    lang: str = "eng"
):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        
        # OCR with specific language
        text = pytesseract.image_to_string(image, lang=lang)
        
        return {
            "success": True,
            "text": text,
            "language": lang,
            "filename": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))