import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTED = [
  'How can I improve my savings rate?',
  'Analyze my spending habits',
  'What is my biggest expense category?',
  'How do I build an emergency fund?',
  'Tips to reduce my monthly expenses',
];

export default function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your FinWise AI advisor. I have access to your financial data and can help you with budgeting, saving strategies, and personalized advice. What's on your mind?`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;

    setInput('');
    const userMsg = { id: Date.now(), role: 'user', content: msg };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const res = await api.post('/chat', { message: msg, history });

      const aiMsg = { id: Date.now() + 1, role: 'assistant', content: res.data.reply };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Sorry, I encountered an error. Please try again.';
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', content: errMsg }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)]">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-fw-bg-dark text-xl font-bold"
          style={{ background: 'linear-gradient(135deg, #66E38A, #A3FF6B)', boxShadow: '0 0 20px rgba(125,255,155,0.3)' }}>
          ◉
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-fw-text">AI Financial Advisor</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-fw-green animate-pulse" />
            <p className="text-fw-text-subtle text-xs">Powered by GPT-4 • Personalized to your finances</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs mr-3 flex-shrink-0 mt-1"
                  style={{ background: 'linear-gradient(135deg, #66E38A, #A3FF6B)', color: '#0B1E16', fontWeight: 'bold' }}>
                  ƒ
                </div>
              )}
              <div
                className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'text-fw-bg-dark font-medium rounded-br-md'
                    : 'text-fw-text-muted glass-card rounded-bl-md'
                }`}
                style={msg.role === 'user' ? { background: 'linear-gradient(135deg, #66E38A, #A3FF6B)' } : {}}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        {loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #66E38A, #A3FF6B)', color: '#0B1E16', fontWeight: 'bold' }}>
              ƒ
            </div>
            <div className="glass-card px-4 py-3 rounded-2xl rounded-bl-md">
              <div className="flex gap-1.5 items-center">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-fw-green"
                    style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested questions */}
      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {SUGGESTED.map((q, i) => (
            <button
              key={i}
              onClick={() => sendMessage(q)}
              className="text-xs px-3 py-1.5 rounded-xl text-fw-green transition-all"
              style={{ background: 'rgba(125,255,155,0.08)', border: '1px solid rgba(125,255,155,0.2)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(125,255,155,0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(125,255,155,0.08)'}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="glass-card p-3 flex gap-3 items-end">
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your finances… (Enter to send)"
          rows={1}
          className="flex-1 bg-transparent text-fw-text placeholder-fw-text-subtle text-sm resize-none focus:outline-none py-1.5 px-2 max-h-32"
          style={{ lineHeight: '1.5' }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
          className="btn-primary px-4 py-2.5 text-sm flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? '...' : '→'}
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
