import { useState, useEffect, useRef } from 'react';
import './ChatBot.css';

function ChatBot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef(null);

  useEffect(() => {
    ws.current = new WebSocket('ws://localhost:8000/chat/ws');
    
    ws.current.onopen = () => setIsConnected(true);
    ws.current.onclose = () => setIsConnected(false);
    
    ws.current.onmessage = (event) => {
      setMessages(prev => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        
        if (lastMessage && lastMessage.sender === 'bot' && lastMessage.isStreaming) {
          lastMessage.text += event.data;
        } else {
          newMessages.push({
            sender: 'bot',
            text: event.data,
            isStreaming: true
          });
        }
        return newMessages;
      });
    };

    return () => ws.current?.close();
  }, []);

  const sendMessage = () => {
    if (!input.trim() || !isConnected) return;

    setMessages(prev => [...prev, { sender: 'user', text: input }]);
    ws.current.send(input);
    setInput('');
  };

  return (
    <div className="chatbot">
      <div className="chat-header">
        <h2>AI Chatbot</h2>
        <span className={isConnected ? 'status connected' : 'status'}>
          {isConnected ? '● Connected' : '○ Disconnected'}
        </span>
      </div>
      
      <div className="messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.sender}`}>
            {msg.text}
          </div>
        ))}
      </div>

      <div className="input-area">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type your message..."
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}

export default ChatBot;