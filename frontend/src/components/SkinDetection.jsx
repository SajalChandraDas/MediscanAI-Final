import { useState } from 'react';
import './SkinDetection.css';

function SkinDetection() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
      setPredictions([]);
      setError('');
      setDisclaimer('');
    }
  };

  const handleSubmit = async () => {
    if (!image) return;

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', image);

    try {
      const response = await fetch('http://localhost:8000/skin/predict', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setPredictions(data.predictions);
        setDisclaimer(data.disclaimer);
      }
    } catch (err) {
      setError('Failed to connect to backend. Make sure it\'s running and the AI model is loaded.');
    } finally {
      setLoading(false);
    }
  };

  const getRiskLevel = (condition) => {
    const cancerKeywords = ['melanoma', 'carcinoma', 'cancer'];
    const preCancerKeywords = ['actinic', 'pre-cancerous'];
    
    const lowerCondition = condition.toLowerCase();
    
    if (cancerKeywords.some(keyword => lowerCondition.includes(keyword))) {
      return 'high-risk';
    } else if (preCancerKeywords.some(keyword => lowerCondition.includes(keyword))) {
      return 'medium-risk';
    }
    return 'low-risk';
  };

  return (
    <div className="skin-detection">
      <div className="skin-header">
        <h1>🩺 Skin Disease Detection</h1>
        <p className="educational-note">Educational AI Tool - Not a Medical Diagnosis</p>
      </div>

      <div className="warning-banner">
        ⚠️ <strong>Important:</strong> This tool is for educational purposes only. 
        Results are AI predictions and NOT medical advice. Always consult a dermatologist for skin concerns.
      </div>

      <div className="skin-container">
        <div className="upload-section-skin">
          <h3>Upload Skin Lesion Image</h3>
          
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            id="skin-file-input"
          />
          <label htmlFor="skin-file-input" className="file-label-skin">
            📷 Choose Image
          </label>

          {preview && (
            <div className="preview-skin">
              <img src={preview} alt="Skin lesion preview" />
            </div>
          )}

          <button 
            onClick={handleSubmit} 
            disabled={!image || loading}
            className="detect-btn"
          >
            {loading ? '🔍 Analyzing...' : '🔬 Detect Disease'}
          </button>

          {error && <p className="error-msg">{error}</p>}
        </div>

        <div className="results-section-skin">
          <h3>Detection Results</h3>
          
          {predictions.length === 0 && !loading && (
            <div className="no-results">
              <p>Upload an image to see AI predictions</p>
              <small>Supported formats: JPG, PNG, JPEG</small>
            </div>
          )}

          {predictions.length > 0 && (
            <>
              <div className="predictions-list">
                {predictions.map((pred, i) => (
                  <div 
                    key={i} 
                    className={`prediction-card ${getRiskLevel(pred.condition)}`}
                  >
                    <div className="rank">#{i + 1}</div>
                    <div className="prediction-info">
                      <h4>{pred.condition}</h4>
                      <div className="confidence-bar">
                        <div 
                          className="confidence-fill" 
                          style={{width: pred.confidence}}
                        ></div>
                      </div>
                      <p className="confidence-text">{pred.confidence} confidence</p>
                    </div>
                  </div>
                ))}
              </div>

              {disclaimer && (
                <div className="disclaimer-box">
                  <strong>⚠️ Medical Disclaimer:</strong>
                  <p>{disclaimer}</p>
                </div>
              )}

              <div className="action-buttons">
                <button onClick={() => {
                  setImage(null);
                  setPreview(null);
                  setPredictions([]);
                  setDisclaimer('');
                }}>
                  🔄 Analyze Another Image
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="info-section">
        <h3>ℹ️ About This Tool</h3>
        <div className="info-grid">
          <div className="info-card">
            <h4>AI Model</h4>
            <p>Vision Transformer (ViT) fine-tuned on HAM10000 dataset</p>
          </div>
          <div className="info-card">
            <h4>Detectable Conditions</h4>
            <p>7 common skin lesion types including melanoma and carcinoma</p>
          </div>
          <div className="info-card">
            <h4>Accuracy</h4>
            <p>~97% on test data (may vary in real-world scenarios)</p>
          </div>
          <div className="info-card">
            <h4>Privacy</h4>
            <p>100% local processing - no data sent to external servers</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SkinDetection;