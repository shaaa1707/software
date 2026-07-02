import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

// ─── TOAST CONTEXT ────────────────────────────────────────────────────────────
const ToastContext = createContext(null);

const ICONS = {
  success: '✅',
  error: '❌',
  info: 'ℹ️',
  warning: '⚠️',
};

const COLORS = {
  success: { bg: '#10b98122', border: '#10b981', text: '#10b981' },
  error:   { bg: '#ef444422', border: '#ef4444', text: '#ef4444' },
  info:    { bg: '#3b82f622', border: '#3b82f6', text: '#3b82f6' },
  warning: { bg: '#f59e0b22', border: '#f59e0b', text: '#f59e0b' },
};

// ─── TOAST ITEM ───────────────────────────────────────────────────────────────
function ToastItem({ id, type = 'info', message, onRemove }) {
  const [visible, setVisible] = useState(false);
  const color = COLORS[type] || COLORS.info;

  useEffect(() => {
    // Animate in
    requestAnimationFrame(() => setVisible(true));
    // Auto-remove after 4s
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onRemove(id), 300);
    }, 4000);
    return () => clearTimeout(timer);
  }, [id, onRemove]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '14px 18px',
        background: '#1a1a2e',
        border: `1px solid ${color.border}`,
        borderLeft: `4px solid ${color.border}`,
        borderRadius: 12,
        boxShadow: `0 8px 32px rgba(0,0,0,0.4), 0 0 12px ${color.border}33`,
        minWidth: 280,
        maxWidth: 420,
        cursor: 'pointer',
        transform: visible ? 'translateX(0) scale(1)' : 'translateX(80px) scale(0.95)',
        opacity: visible ? 1 : 0,
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        backdropFilter: 'blur(20px)',
      }}
      onClick={() => { setVisible(false); setTimeout(() => onRemove(id), 300); }}
    >
      <span style={{ fontSize: 18, flexShrink: 0 }}>{ICONS[type]}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', lineHeight: 1.4, flex: 1 }}>
        {message}
      </span>
      <span style={{ fontSize: 16, color: color.text, opacity: 0.7, flexShrink: 0, fontWeight: 700 }}>×</span>
    </div>
  );
}

// ─── TOAST PROVIDER ───────────────────────────────────────────────────────────
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Container */}
      <div
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 99999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        {toasts.map(t => (
          <div key={t.id} style={{ pointerEvents: 'all' }}>
            <ToastItem {...t} onRemove={removeToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── HOOK ─────────────────────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fallback: return no-op if used outside provider
    return { showToast: (msg, type) => console.log(`[Toast:${type}]`, msg) };
  }
  return ctx;
}
