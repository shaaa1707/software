import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { safeMarkdown } from '../utils/sanitize';
import { askAiAssistant } from '../aiService';

const AIAssistantPanel = () => {
  const { isAiAssistantOpen: isOpen, setIsAiAssistantOpen, isDark } = useApp();
  const { users, tasks, projects, currentUser } = useData();
  const onClose = () => setIsAiAssistantOpen(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm your QMEX AI Assistant. How can I help you manage your projects and team today?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userMessage = { role: 'user', content: query };
    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setIsLoading(true);

    try {
      const context = { tasks, users, projects, currentUser };
      const response = await askAiAssistant(query, context);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      const errMsg = error.message?.includes("VITE_GEMINI_API_KEY")
        ? "⚠️ AI not configured. Please add your Gemini API key to the .env file."
        : "⚠️ AI is temporarily unavailable. Please try again in a moment.";
      setMessages(prev => [...prev, { role: 'assistant', content: errMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedPrompts = [
    "Summarize my pending tasks",
    "Who has the highest workload?",
    "Check project health for active projects",
    "What should I focus on tomorrow?"
  ];

  if (!isOpen) return null;

  return (
    <div 
      className="scale-in"
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '400px',
        maxWidth: '100vw',
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        zIndex: 10000,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: 'var(--shadow-xl)',
        backdropFilter: 'var(--glass-blur)'
      }}
    >
      {/* Header */}
      <div style={{ 
        padding: '20px 24px', 
        borderBottom: '1px solid var(--border)', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        background: 'var(--accent-gradient)',
        color: 'white'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>✨</span>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>AI Assistant</h3>
        </div>
        <button 
          onClick={onClose}
          style={{ 
            background: 'rgba(255,255,255,0.2)', 
            border: 'none', 
            color: 'white', 
            width: 32, 
            height: 32, 
            borderRadius: '50%', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            fontWeight: 800
          }}
        >
          &times;
        </button>
      </div>

      {/* Messages */}
      <div 
        className="custom-scrollbar"
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '24px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: 16 
        }}
      >
        {messages.map((msg, i) => (
          <div 
            key={i} 
            style={{ 
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: '12px 16px',
              borderRadius: msg.role === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
              background: msg.role === 'user' ? 'var(--accent)' : 'var(--surface-2)',
              color: msg.role === 'user' ? 'white' : 'var(--text)',
              fontSize: 14,
              lineHeight: 1.5,
              border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
             <div dangerouslySetInnerHTML={{ __html: safeMarkdown(msg.content) }} />
          </div>
        ))}
        {isLoading && (
          <div style={{ alignSelf: 'flex-start', padding: '12px 16px', borderRadius: '16px 16px 16px 2px', background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <div className="pulse" style={{ width: 8, height: 8, background: 'var(--accent)', borderRadius: '50%' }}></div>
            <div className="pulse" style={{ width: 8, height: 8, background: 'var(--accent)', borderRadius: '50%', animationDelay: '0.2s' }}></div>
            <div className="pulse" style={{ width: 8, height: 8, background: 'var(--accent)', borderRadius: '50%', animationDelay: '0.4s' }}></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts */}
      {messages.length === 1 && (
        <div style={{ padding: '0 24px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {suggestedPrompts.map((p, i) => (
            <button 
              key={i}
              onClick={() => { setQuery(p); }}
              style={{ 
                padding: '8px 12px', 
                borderRadius: 20, 
                border: '1px solid var(--border)', 
                background: 'var(--surface-2)', 
                color: 'var(--text-muted)', 
                fontSize: 12, 
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent)'; }}
              onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-muted)'; }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: '24px', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12 }}>
          <input 
            type="text" 
            className="input-premium"
            placeholder="Ask me anything..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ flex: 1 }}
          />
          <button 
            type="submit" 
            className="btn-premium"
            disabled={isLoading || !query.trim()}
            style={{ width: 44, height: 44, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: (isLoading || !query.trim()) ? 0.6 : 1 }}
          >
            🚀
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIAssistantPanel;
