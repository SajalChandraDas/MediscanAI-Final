import { useState, useRef } from 'react';
import './VoiceSymptom.css';

function VoiceSymptom() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [transcription, setTranscription] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setError('');
      setTranscription('');
      setAnalysis('');
    } catch (err) {
      setError('Microphone permission denied or not available');
      console.error('Error accessing microphone:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const analyzeSymptoms = async () => {
    if (!audioBlob) return;

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.wav');

    try {
      const response = await fetch('http://localhost:8000/voice/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setTranscription(data.transcription);
        setDetectedLanguage(data.detected_language);
        setAnalysis(data.analysis);
        setDisclaimer(data.disclaimer);
      }
    } catch (err) {
      setError('Failed to connect to backend. Make sure it\'s running.');
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setAudioBlob(null);
    setTranscription('');
    setDetectedLanguage('');
    setAnalysis('');
    setDisclaimer('');
    setError('');
  };

  return (
    <div className="voice-symptom">
      <div className="voice-header">
        <h1>🎤 Voice Symptom Checker</h1>
        <p className="subtitle">Speak your symptoms in Bangla or English</p>
      </div>

      <div className="warning-banner-voice">
        ⚠️ <strong>Medical Disclaimer:</strong> This is an educational AI tool only. 
        NOT a substitute for professional medical diagnosis. Always consult a qualified doctor.
      </div>

      <div className="voice-container">
        <div className="recording-section">
          <h3>🎙️ Record Your Symptoms</h3>
          
          <div className="recording-controls">
            {!isRecording && !audioBlob && (
              <button onClick={startRecording} className="btn-record">
                🔴 Start Recording
              </button>
            )}

            {isRecording && (
              <>
                <div className="recording-indicator">
                  <div className="pulse"></div>
                  <span>Recording...</span>
                </div>
                <button onClick={stopRecording} className="btn-stop">
                  ⏹️ Stop Recording
                </button>
              </>
            )}

            {audioBlob && !isRecording && (
              <div className="recorded-actions">
                <div className="success-msg">✅ Recording complete!</div>
                <button onClick={analyzeSymptoms} disabled={loading} className="btn-analyze">
                  {loading ? '🔍 Analyzing...' : '🔬 Analyze Symptoms'}
                </button>
                <button onClick={reset} className="btn-reset">
                  🔄 Record Again
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="error-box">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div className="instructions">
            <h4>📋 Instructions:</h4>
            <ol>
              <li>Click "Start Recording"</li>
              <li>Speak clearly in <strong>Bangla</strong> or <strong>English</strong></li>
              <li>Describe your symptoms (e.g., fever, headache, cough)</li>
              <li>Click "Stop Recording"</li>
              <li>Click "Analyze Symptoms"</li>
            </ol>
          </div>
        </div>

        <div className="results-section-voice">
          <h3>📊 Analysis Results</h3>
          
          {!transcription && !loading && (
            <div className="no-results-voice">
              <p>🎤 Record and analyze your symptoms to see results</p>
            </div>
          )}

          {loading && (
            <div className="loading-animation">
              <div className="spinner"></div>
              <p>Processing your voice... Please wait</p>
              <small>This may take 5-15 seconds</small>
            </div>
          )}

          {transcription && (
            <>
              <div className="result-card">
                <h4>🗣️ What You Said:</h4>
                <div className="transcription-box">
                  <p>{transcription}</p>
                  <span className="language-badge">{detectedLanguage}</span>
                </div>
              </div>

              <div className="result-card">
                <h4>🏥 Medical Analysis:</h4>
                <div className="analysis-box">
                  {analysis.split('\n').map((line, idx) => (
                    <p key={idx}>{line}</p>
                  ))}
                </div>
              </div>

              {disclaimer && (
                <div className="disclaimer-box-voice">
                  <strong>⚠️ Important:</strong>
                  <p>{disclaimer}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="info-footer">
        <div className="info-grid-voice">
          <div className="info-item">
            <h4>🌐 Languages</h4>
            <p>Automatic detection of Bangla (বাংলা) and English</p>
          </div>
          <div className="info-item">
            <h4>🤖 AI Models</h4>
            <p>Whisper (speech) + Llama3-Med42 (medical analysis)</p>
          </div>
          <div className="info-item">
            <h4>🔒 Privacy</h4>
            <p>100% local processing - no data sent to external servers</p>
          </div>
          <div className="info-item">
            <h4>⚡ Speed</h4>
            <p>Analysis takes 5-15 seconds on CPU</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VoiceSymptom;