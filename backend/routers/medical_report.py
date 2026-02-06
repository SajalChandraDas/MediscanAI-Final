from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse
from typing import Optional
import os
import torch
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from PIL import Image
import pytesseract
import io

# Import existing loaded models from other routers
try:
    import whisper
    from langchain_ollama import ChatOllama
    from langchain_core.prompts import ChatPromptTemplate
    from transformers import pipeline
    
    print("Loading Whisper model for medical report...")
    whisper_model = whisper.load_model("small")
    print("Whisper loaded!")

    print("Loading medical LLM for report analysis...")
    medical_llm = ChatOllama(model="llama3", temperature=0.4)  # Changed to llama3 for compatibility
    print("Medical LLM loaded!")

    print("Loading skin disease classifier for medical report...")
    skin_classifier = pipeline(
        "image-classification",
        model="Anwarkh1/Skin_Cancer-Image_Classification",
        device=0 if torch.cuda.is_available() else -1
    )
    print("Skin classifier loaded!")
    
except Exception as e:
    print(f"Warning: Error loading models for medical report: {e}")
    whisper_model = None
    medical_llm = None
    skin_classifier = None

router = APIRouter(prefix="/medical-report", tags=["medical-report"])


def analyze_voice(audio_file_path: str) -> dict:
    """Transcribe and analyze voice symptoms"""
    if not whisper_model:
        return {"success": False, "error": "Whisper model not loaded"}
    
    try:
        result = whisper_model.transcribe(audio_file_path, language=None, fp16=False)
        transcription = result["text"].strip()
        detected_lang_code = result["language"]
        language = "Bangla" if detected_lang_code == "bn" else "English"
        
        return {
            "success": True,
            "transcription": transcription,
            "language": language
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def analyze_text_symptoms(text: str) -> dict:
    """Analyze text-based symptom description"""
    if not medical_llm:
        return {"success": False, "error": "Medical LLM not loaded"}
    
    template = """
    You are a medical assistant. The patient described these symptoms:
    
    "{symptoms}"
    
    Please provide:
    1. List of identified symptoms
    2. 2-3 most likely common conditions
    3. Brief explanation for each condition
    4. General health recommendations
    
    Keep the response professional and concise.
    """
    
    prompt = ChatPromptTemplate.from_template(template)
    chain = prompt | medical_llm
    
    try:
        response = chain.invoke({"symptoms": text})
        return {
            "success": True,
            "analysis": response.content
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def analyze_image(image_bytes: bytes, image_type: str = "general") -> dict:
    """Analyze medical image (skin or document)"""
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        
        if image_type == "skin" and skin_classifier:
            # Skin disease detection
            results = skin_classifier(image)
            predictions = []
            for res in results[:3]:
                predictions.append({
                    "condition": res["label"],
                    "confidence": f"{res['score'] * 100:.2f}%",
                    "score": res['score']
                })
            return {
                "success": True,
                "type": "skin_analysis",
                "predictions": predictions
            }
        else:
            # OCR for medical documents/prescriptions
            text = pytesseract.image_to_string(image)
            return {
                "success": True,
                "type": "document_ocr",
                "extracted_text": text
            }
    except Exception as e:
        return {"success": False, "error": str(e)}


def generate_comprehensive_analysis(data: dict) -> str:
    """Generate comprehensive medical analysis based on all inputs"""
    
    if not medical_llm:
        return "Medical analysis unavailable - LLM model not loaded."
    
    analysis_parts = []
    
    if data.get("voice_transcription"):
        analysis_parts.append(f"Voice Symptoms: {data['voice_transcription']}")
    
    if data.get("text_symptoms"):
        analysis_parts.append(f"Written Symptoms: {data['text_symptoms']}")
    
    if data.get("document_text"):
        analysis_parts.append(f"Document Information: {data['document_text']}")
    
    if not analysis_parts:
        return "No symptoms provided for analysis."
    
    combined_input = "\n\n".join(analysis_parts)
    
    template = """
    You are an experienced medical assistant preparing a comprehensive health report.
    
    PATIENT INFORMATION:
    {patient_info}
    
    Based on the above information, provide a detailed medical analysis report with:
    
    1. CHIEF COMPLAINTS: List all symptoms mentioned
    2. PRELIMINARY ASSESSMENT: 3-4 most likely conditions with explanations
    3. RECOMMENDED TESTS: Suggest relevant diagnostic tests
    4. LIFESTYLE RECOMMENDATIONS: Diet, exercise, rest advice
    5. URGENCY LEVEL: Rate from Low/Medium/High
    6. NEXT STEPS: When to see a doctor and which specialist
    
    Be professional, thorough, and empathetic. Format with clear sections.
    """
    
    prompt = ChatPromptTemplate.from_template(template)
    chain = prompt | medical_llm
    
    try:
        response = chain.invoke({"patient_info": combined_input})
        return response.content
    except Exception as e:
        return f"Error generating analysis: {str(e)}"


def create_medical_pdf_report(data: dict, output_path: str):
    """Generate a professional medical PDF report"""
    
    doc = SimpleDocTemplate(output_path, pagesize=letter,
                           rightMargin=72, leftMargin=72,
                           topMargin=72, bottomMargin=18)
    
    # Styles
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1f2937'),
        spaceAfter=30,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#3b82f6'),
        spaceAfter=12,
        spaceBefore=12,
        fontName='Helvetica-Bold'
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=11,
        leading=16,
        alignment=TA_JUSTIFY,
        spaceAfter=12
    )
    
    warning_style = ParagraphStyle(
        'Warning',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#dc2626'),
        leftIndent=20,
        rightIndent=20,
        spaceAfter=12,
        spaceBefore=12,
        borderColor=colors.HexColor('#dc2626'),
        borderWidth=1,
        borderPadding=10
    )
    
    # Build document
    story = []
    
    # Header
    story.append(Paragraph("MEDICAL ANALYSIS REPORT", title_style))
    story.append(Spacer(1, 12))
    
    # Report metadata table
    report_date = datetime.now().strftime("%B %d, %Y at %I:%M %p")
    patient_name = data.get("patient_name", "Not Provided")
    patient_age = data.get("patient_age", "Not Provided")
    patient_gender = data.get("patient_gender", "Not Provided")
    
    metadata_data = [
        ["Report Date:", report_date],
        ["Patient Name:", patient_name],
        ["Age:", patient_age],
        ["Gender:", patient_gender],
        ["Report ID:", f"MR-{datetime.now().strftime('%Y%m%d%H%M%S')}"]
    ]
    
    metadata_table = Table(metadata_data, colWidths=[2*inch, 4*inch])
    metadata_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey)
    ]))
    
    story.append(metadata_table)
    story.append(Spacer(1, 20))
    
    # Voice Analysis Section
    if data.get("voice_transcription"):
        story.append(Paragraph("VOICE SYMPTOM ANALYSIS", heading_style))
        story.append(Paragraph(f"<b>Language Detected:</b> {data.get('voice_language', 'N/A')}", body_style))
        story.append(Paragraph(f"<b>Transcription:</b> {data['voice_transcription']}", body_style))
        story.append(Spacer(1, 12))
    
    # Text Symptoms Section
    if data.get("text_symptoms"):
        story.append(Paragraph("WRITTEN SYMPTOMS", heading_style))
        story.append(Paragraph(data["text_symptoms"], body_style))
        story.append(Spacer(1, 12))
    
    # Document OCR Section
    if data.get("document_text") and data["document_text"].strip():
        story.append(Paragraph("MEDICAL DOCUMENT ANALYSIS", heading_style))
        story.append(Paragraph(data["document_text"][:500], body_style))  # Limit length
        story.append(Spacer(1, 12))
    
    # Skin Analysis Section
    if data.get("skin_predictions"):
        story.append(Paragraph("SKIN LESION ANALYSIS", heading_style))
        
        skin_data = [["Rank", "Condition", "Confidence"]]
        for i, pred in enumerate(data["skin_predictions"], 1):
            skin_data.append([
                str(i),
                pred["condition"],
                pred["confidence"]
            ])
        
        skin_table = Table(skin_data, colWidths=[0.8*inch, 3.5*inch, 1.5*inch])
        skin_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('TOPPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 10),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')])
        ]))
        
        story.append(skin_table)
        story.append(Spacer(1, 12))
    
    # Page break before comprehensive analysis
    story.append(PageBreak())
    
    # Comprehensive Analysis
    story.append(Paragraph("COMPREHENSIVE MEDICAL ANALYSIS", heading_style))
    
    analysis_text = data.get("comprehensive_analysis", "Analysis not available")
    
    # Split analysis into paragraphs
    for paragraph in analysis_text.split('\n\n'):
        if paragraph.strip():
            story.append(Paragraph(paragraph.strip(), body_style))
            story.append(Spacer(1, 8))
    
    story.append(Spacer(1, 20))
    
    # Medical Disclaimer
    disclaimer_text = """
    <b>MEDICAL DISCLAIMER:</b><br/><br/>
    This report is generated by AI for EDUCATIONAL PURPOSES ONLY. It is NOT a substitute 
    for professional medical diagnosis, treatment, or advice. The information provided should 
    not be used for diagnosing or treating health problems or diseases.<br/><br/>
    
    <b>Always consult a qualified healthcare provider for:</b><br/>
    - Accurate diagnosis of medical conditions<br/>
    - Treatment recommendations<br/>
    - Medical emergencies (call emergency services immediately)<br/>
    - Any health concerns or questions<br/><br/>
    
    Do not disregard professional medical advice or delay seeking it because of information 
    in this AI-generated report.
    """
    
    story.append(Paragraph(disclaimer_text, warning_style))
    
    # Footer
    story.append(Spacer(1, 20))
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.grey,
        alignment=TA_CENTER
    )
    story.append(Paragraph(f"Generated by AI Medical Analysis System | {report_date}", footer_style))
    
    # Build PDF
    doc.build(story)


@router.post("/generate")
async def generate_medical_report(
    patient_name: Optional[str] = Form(None),
    patient_age: Optional[str] = Form(None),
    patient_gender: Optional[str] = Form(None),
    text_symptoms: Optional[str] = Form(None),
    voice_file: Optional[UploadFile] = File(None),
    document_image: Optional[UploadFile] = File(None),
    skin_image: Optional[UploadFile] = File(None)
):
    """
    Generate a comprehensive medical report from multiple inputs
    """
    
    try:
        report_data = {
            "patient_name": patient_name or "Not Provided",
            "patient_age": patient_age or "Not Provided",
            "patient_gender": patient_gender or "Not Provided"
        }
        
        # Create temp directory if it doesn't exist
        temp_dir = os.path.join(os.getcwd(), "temp_reports")
        os.makedirs(temp_dir, exist_ok=True)
        
        # Process voice file
        if voice_file:
            try:
                voice_content = await voice_file.read()
                temp_audio = os.path.join(temp_dir, "temp_medical_audio.wav")
                with open(temp_audio, "wb") as f:
                    f.write(voice_content)
                
                voice_result = analyze_voice(temp_audio)
                if voice_result["success"]:
                    report_data["voice_transcription"] = voice_result["transcription"]
                    report_data["voice_language"] = voice_result["language"]
                
                # Clean up
                if os.path.exists(temp_audio):
                    os.remove(temp_audio)
            except Exception as e:
                print(f"Voice processing error: {e}")
        
        # Process text symptoms
        if text_symptoms:
            report_data["text_symptoms"] = text_symptoms
        
        # Process document image (OCR)
        if document_image:
            try:
                doc_content = await document_image.read()
                doc_result = analyze_image(doc_content, image_type="document")
                if doc_result["success"]:
                    report_data["document_text"] = doc_result["extracted_text"]
            except Exception as e:
                print(f"Document processing error: {e}")
        
        # Process skin image
        if skin_image:
            try:
                skin_content = await skin_image.read()
                skin_result = analyze_image(skin_content, image_type="skin")
                if skin_result["success"]:
                    report_data["skin_predictions"] = skin_result["predictions"]
            except Exception as e:
                print(f"Skin image processing error: {e}")
        
        # Generate comprehensive analysis
        comprehensive_analysis = generate_comprehensive_analysis(report_data)
        report_data["comprehensive_analysis"] = comprehensive_analysis
        
        # Generate PDF report
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        pdf_filename = f"medical_report_{timestamp}.pdf"
        pdf_path = os.path.join(temp_dir, pdf_filename)
        
        create_medical_pdf_report(report_data, pdf_path)
        
        return {
            "success": True,
            "message": "Medical report generated successfully",
            "pdf_filename": pdf_filename,
            "report_summary": {
                "voice_analyzed": bool(voice_file),
                "text_analyzed": bool(text_symptoms),
                "document_analyzed": bool(document_image),
                "skin_analyzed": bool(skin_image)
            }
        }
        
    except Exception as e:
        print(f"Error generating report: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error generating report: {str(e)}")


@router.get("/download/{filename}")
async def download_report(filename: str):
    """Download the generated PDF report"""
    
    temp_dir = os.path.join(os.getcwd(), "temp_reports")
    file_path = os.path.join(temp_dir, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Report not found")
    
    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=filename
    )