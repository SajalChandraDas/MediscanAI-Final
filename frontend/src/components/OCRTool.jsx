import { useState } from 'react';
import './OCRTool.css';

function OCRTool() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('eng');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
      setExtractedText('');
    }
  };

  const handleOCR = async () => {
    if (!selectedFile) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch(
        `http://localhost:8000/ocr/extract-with-lang?lang=${language}`,
        {
          method: 'POST',
          body: formData
        }
      );

      const data = await response.json();
      setExtractedText(data.text);
    } catch (error) {
      console.error('OCR Error:', error);
      alert('OCR failed. Make sure Tesseract is installed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ocr-tool">
      <h2>OCR Text Extraction</h2>
      
      <div className="ocr-container">
        <div className="upload-section">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            id="file-input"
          />
          <label htmlFor="file-input" className="file-label">
            Choose Image
          </label>

          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="eng">English</option>
            <option value="ara">Arabic</option>
            <option value="spa">Spanish</option>
            <option value="fra">French</option>
          </select>

          {preview && (
            <div className="preview">
              <img src={preview} alt="Preview" />
            </div>
          )}

          <button 
            onClick={handleOCR} 
            disabled={!selectedFile || loading}
            className="extract-btn"
          >
            {loading ? 'Extracting...' : 'Extract Text'}
          </button>
        </div>

        <div className="result-section">
          <h3>Extracted Text:</h3>
          <textarea
            value={extractedText}
            readOnly
            placeholder="Extracted text will appear here..."
            rows={15}
          />
          {extractedText && (
            <button onClick={() => navigator.clipboard.writeText(extractedText)}>
              Copy Text
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default OCRTool;