import React from 'react';

export default function Modal({ title, onClose, children, isDark, headerExtra }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "5vh", zIndex: 6000, backdropFilter: "blur(8px)", paddingLeft: 20, paddingRight: 20, paddingBottom: 20 }} onClick={onClose} aria-hidden="true">
      <div 
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ background: "var(--bg)", padding: "32px", borderRadius: 28, width: "100%", maxWidth: 500, maxHeight: "90vh", overflowY: "auto", overflowX: "hidden", position: "relative", boxShadow: isDark ? "0 25px 50px -12px rgba(0,0,0,0.5)" : "0 25px 50px -12px rgba(0,0,0,0.15)", border: "1px solid var(--border)" }} 
        onClick={e => e.stopPropagation()} 
        onKeyDown={e => e.key === 'Escape' && onClose()}
        tabIndex={-1}
        className="scale-in custom-scrollbar"
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: "var(--text)", letterSpacing: -0.5, paddingRight: 40, flexShrink: 0 }}>{title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {headerExtra}
            <button aria-label="Close dialog" style={{ background: "none", border: "none", fontSize: 28, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 }} onClick={onClose}>×</button>
          </div>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
