import { useState } from 'react';
import './MedicalReport.css';

function MedicalReport() {
  // Patient info
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('');

  // Input files
  const [voiceFile, setVoiceFile] = useState(null);
  const [textSymptoms, setTextSymptoms] = useState('');
  const [documentImage, setDocumentImage] = useState(null);
  const [skinImage, setSkinImage] = useState(null);

  // Previews
  const [documentPreview, setDocumentPreview] = useState(null);
  const [skinPreview, setSkinPreview] = useState(null);

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [pdfFilename, setPdfFilename] = useState('');
  const [reportSummary, setReportSummary] = useState(null);

  // Voice Recording Functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        setVoiceFile(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
      setError('');
    } catch (err) {
      setError('Microphone access denied or not available');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const removeVoiceFile = () => {
    setVoiceFile(null);
    setAudioChunks([]);
  };

  // File handlers
  const handleDocumentChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDocumentImage(file);
      setDocumentPreview(URL.createObjectURL(file));
    }
  };

  const handleSkinImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSkinImage(file);
      setSkinPreview(URL.createObjectURL(file));
    }
  };

  // Form validation
  const validateForm = () => {
    if (!patientName) {
      setError('Patient name is required');
      return false;
    }
    
    if (!voiceFile && !textSymptoms && !documentImage && !skinImage) {
      setError('Please provide at least one input (voice, text, document, or skin image)');
      return false;
    }

    return true;
  };

  // Generate report
  const generateReport = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setError('');
    setSuccess(false);

    const formData = new FormData();
    formData.append('patient_name', patientName);
    formData.append('patient_age', patientAge || 'Not Provided');
    formData.append('patient_gender', patientGender || 'Not Provided');

    if (voiceFile) {
      formData.append('voice_file', voiceFile, 'recording.wav');
    }

    if (textSymptoms) {
      formData.append('text_symptoms', textSymptoms);
    }

    if (documentImage) {
      formData.append('document_image', documentImage);
    }

    if (skinImage) {
      formData.append('skin_image', skinImage);
    }

    try {
      const response = await fetch('http://localhost:8000/medical-report/generate', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setPdfFilename(data.pdf_filename);
        setReportSummary(data.report_summary);
      } else {
        setError(data.message || 'Failed to generate report');
      }
    } catch (err) {
      setError('Failed to connect to backend. Make sure the server is running.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Download PDF
  const downloadPDF = () => {
    window.open(`http://localhost:8000/medical-report/download/${pdfFilename}`, '_blank');
  };

  // Reset form
  const resetForm = () => {
    setPatientName('');
    setPatientAge('');
    setPatientGender('');
    setVoiceFile(null);
    setTextSymptoms('');
    setDocumentImage(null);
    setSkinImage(null);
    setDocumentPreview(null);
    setSkinPreview(null);
    setAudioChunks([]);
    setError('');
    setSuccess(false);
    setPdfFilename('');
    setReportSummary(null);
  };

  return (
    <div className="medical-report">
      <div className="report-header">
        <h1>🏥 Comprehensive Medical Analysis Report</h1>
        <p className="subtitle">AI-Powered Multi-Modal Health Assessment</p>
      </div>

      <div className="warning-banner-report">
        ⚠️ <strong>Medical Disclaimer:</strong> This is an AI educational tool only. 
        NOT a substitute for professional medical diagnosis. Always consult a qualified healthcare provider.
      </div>

      {!success ? (
        <div className="report-form">
          {/* Patient Information */}
          <div className="form-section">
            <h3>👤 Patient Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name <span className="required">*</span></label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter patient name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Age</label>
                <input
                  type="text"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="Enter age"
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select value={patientGender} onChange={(e) => setPatientGender(e.target.value)}>
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Input Methods Grid */}
          <div className="inputs-grid">
            {/* Voice Input */}
            <div className="input-card">
              <h3>🎤 Voice Symptoms</h3>
              <p className="card-desc">Record your symptoms in Bangla or English</p>
              
              {!voiceFile && !isRecording && (
                <button onClick={startRecording} className="btn-record-report">
                  🔴 Start Recording
                </button>
              )}

              {isRecording && (
                <div className="recording-indicator-report">
                  <div className="pulse-report"></div>
                  <span>Recording...</span>
                  <button onClick={stopRecording} className="btn-stop-report">
                    ⏹️ Stop
                  </button>
                </div>
              )}

              {voiceFile && !isRecording && (
                <div className="file-success">
                  <p>✅ Voice recorded successfully!</p>
                  <button onClick={removeVoiceFile} className="btn-remove">
                    🗑️ Remove
                  </button>
                </div>
              )}
            </div>

            {/* Text Input */}
            <div className="input-card">
              <h3>📝 Written Symptoms</h3>
              <p className="card-desc">Describe your symptoms in detail</p>
              <textarea
                value={textSymptoms}
                onChange={(e) => setTextSymptoms(e.target.value)}
                placeholder="Describe your symptoms, pain level, duration, etc..."
                rows={6}
              />
              <small>{textSymptoms.length} characters</small>
            </div>

            {/* Document Upload */}
            <div className="input-card">
              <h3>📄 Medical Documents</h3>
              <p className="card-desc">Upload prescriptions, lab reports, etc.</p>
              
              <input
                type="file"
                accept="image/*"
                onChange={handleDocumentChange}
                id="document-input"
                className="file-input-hidden"
              />
              <label htmlFor="document-input" className="file-label-report">
                📎 Choose Document
              </label>

              {documentPreview && (
                <div className="preview-container">
                  <img src={documentPreview} alt="Document preview" />
                  <button 
                    onClick={() => {
                      setDocumentImage(null);
                      setDocumentPreview(null);
                    }}
                    className="btn-remove-preview"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* Skin Image Upload */}
            <div className="input-card">
              <h3>🔬 Skin Lesion Image</h3>
              <p className="card-desc">Upload image of skin condition</p>
              
              <input
                type="file"
                accept="image/*"
                onChange={handleSkinImageChange}
                id="skin-input"
                className="file-input-hidden"
              />
              <label htmlFor="skin-input" className="file-label-report">
                📷 Choose Image
              </label>

              {skinPreview && (
                <div className="preview-container">
                  <img src={skinPreview} alt="Skin preview" />
                  <button 
                    onClick={() => {
                      setSkinImage(null);
                      setSkinPreview(null);
                    }}
                    className="btn-remove-preview"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="error-message-report">
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* Generate Button */}
          <div className="action-section">
            <button 
              onClick={generateReport} 
              disabled={loading}
              className="btn-generate"
            >
              {loading ? '⏳ Generating Report...' : '📊 Generate Medical Report'}
            </button>
            
            {loading && (
              <div className="loading-info">
                <div className="spinner-report"></div>
                <p>Analyzing all inputs and generating comprehensive report...</p>
                <small>This may take 15-30 seconds</small>
              </div>
            )}
          </div>
        </div>
      ) : (
        // Success Screen
        <div className="success-screen">
          <div className="success-card">
            <div className="success-icon">✅</div>
            <h2>Report Generated Successfully!</h2>
            <p>Your comprehensive medical analysis report is ready.</p>

            {reportSummary && (
              <div className="summary-stats">
                <h3>📋 Analysis Summary</h3>
                <div className="stats-grid">
                  <div className={`stat-item ${reportSummary.voice_analyzed ? 'active' : ''}`}>
                    <span className="stat-icon">🎤</span>
                    <span>Voice Analysis</span>
                    <span className="stat-status">
                      {reportSummary.voice_analyzed ? '✓' : '✗'}
                    </span>
                  </div>
                  <div className={`stat-item ${reportSummary.text_analyzed ? 'active' : ''}`}>
                    <span className="stat-icon">📝</span>
                    <span>Text Symptoms</span>
                    <span className="stat-status">
                      {reportSummary.text_analyzed ? '✓' : '✗'}
                    </span>
                  </div>
                  <div className={`stat-item ${reportSummary.document_analyzed ? 'active' : ''}`}>
                    <span className="stat-icon">📄</span>
                    <span>Document OCR</span>
                    <span className="stat-status">
                      {reportSummary.document_analyzed ? '✓' : '✗'}
                    </span>
                  </div>
                  <div className={`stat-item ${reportSummary.skin_analyzed ? 'active' : ''}`}>
                    <span className="stat-icon">🔬</span>
                    <span>Skin Analysis</span>
                    <span className="stat-status">
                      {reportSummary.skin_analyzed ? '✓' : '✗'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="action-buttons-report">
              <button onClick={downloadPDF} className="btn-download">
                📥 Download PDF Report
              </button>
              <button onClick={resetForm} className="btn-new-report">
                🔄 Generate New Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Section */}
      <div className="info-section-report">
        <h3>ℹ️ About This Feature</h3>
        <div className="info-grid-report">
          <div className="info-card-report">
            <h4>Multi-Modal Analysis</h4>
            <p>Combines voice, text, images, and documents for comprehensive health assessment</p>
          </div>
          <div className="info-card-report">
            <h4>AI Models Used</h4>
            <p>Whisper (voice), Llama3-Med42 (medical analysis), Vision Transformer (skin detection), Tesseract (OCR)</p>
          </div>
          <div className="info-card-report">
            <h4>Report Contents</h4>
            <p>Patient info, symptom analysis, preliminary assessment, recommendations, and urgency rating</p>
          </div>
          <div className="info-card-report">
            <h4>Privacy & Security</h4>
            <p>100% local processing - all analysis happens on your machine, no data sent to external servers</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MedicalReport;