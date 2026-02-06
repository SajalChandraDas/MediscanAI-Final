import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ChatBot from './components/ChatBot';
import OCRTool from './components/OCRTool';
import SkinDetection from './components/SkinDetection';
import VoiceSymptom from './components/VoiceSymptom';
import MedicalReport from './components/MedicalReport';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <nav className="navbar">
          <h1>🤖 MediScan AI Tools</h1>
          <div className="nav-links">
            <Link to="/">Home</Link>
            <Link to="/chat">Chatbot</Link>
            <Link to="/ocr">OCR</Link>
            <Link to="/skin">Skin Detection</Link>
            <Link to="/voice">Voice Symptom</Link>
            <Link to="/report">Medical Report</Link>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/chat" element={<ChatBot />} />
          <Route path="/ocr" element={<OCRTool />} />
          <Route path="/skin" element={<SkinDetection />} />
          <Route path="/voice" element={<VoiceSymptom />} />
          <Route path="/report" element={<MedicalReport />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

function Home() {
  return (
    <div className="home">
      <h2>Welcome to MediScan AI Tools</h2>
      <div className="features">
        <div className="feature-card">
          <h3>🤖 AI Chatbot</h3>
          <p>Chat with Llama 3 running locally</p>
          <Link to="/chat">Open Chatbot</Link>
        </div>
        <div className="feature-card">
          <h3>📄 OCR Tool</h3>
          <p>Extract text from images using Tesseract</p>
          <Link to="/ocr">Open OCR</Link>
        </div>
        <div className="feature-card">
          <h3>🩺 Skin Detection</h3>
          <p>AI-powered skin disease detection (Educational)</p>
          <Link to="/skin">Open Detector</Link>
        </div>
        <div className="feature-card">
          <h3>🎤 Voice Symptom</h3>
          <p>Speak your symptoms in Bangla or English</p>
          <Link to="/voice">Open Voice Check</Link>
        </div>
        <div className="feature-card highlight">
          <h3>🏥 Medical Report</h3>
          <p>Comprehensive multi-modal health analysis with PDF report</p>
          <Link to="/report">Generate Report</Link>
        </div>
      </div>
    </div>
  );
}

export default App;