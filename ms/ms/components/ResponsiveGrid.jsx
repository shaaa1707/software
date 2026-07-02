import React from "react";
import { useResponsive } from "../hooks/useResponsive";

export function ResponsiveGrid({ children, cols, minWidth = 280, gap }) {
  const layout = useResponsive();
  const columns = cols || layout.gridCols;
  const gapSize = gap || layout.cardGap;

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `repeat(${columns}, minmax(${minWidth}px, 1fr))`,
      gap: gapSize,
    }}>
      {children}
    </div>
  );
}

export function StatsGrid({ children }) {
  const layout = useResponsive();
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `repeat(${layout.statsCols}, 1fr)`,
      gap: layout.cardGap,
      marginBottom: layout.sectionGap,
    }}>
      {children}
    </div>
  );
}

export function ResponsiveModal({ children, onClose, title }) {
  const layout = useResponsive();
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.6)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: layout.isMobile ? "flex-end" : "center",
      justifyContent: "center",
      zIndex: 1000,
      padding: layout.isMobile ? 0 : 24,
    }} onClick={onClose}>
      <div style={{
        width: layout.modalWidth,
        maxWidth: "100%",
        maxHeight: layout.isMobile ? "92vh" : "88vh",
        background: "var(--surface)",
        borderRadius: layout.modalRadius,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 24px 48px rgba(0,0,0,0.3)",
      }} onClick={e => e.stopPropagation()}>
        <div style={{
          padding: `16px ${layout.cardPadding}`,
          borderBottom: "1px solid var(--border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}>
          <span style={{ fontSize: layout.subheadingSize, fontWeight: 800 }}>{title}</span>
          <button onClick={onClose} style={{
            background: "none", border: "none",
            fontSize: 22, cursor: "pointer",
            color: "var(--text-muted)", width: 32, height: 32,
            display: "flex", alignItems: "center", justifyContent: "center",
            borderRadius: 8,
          }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: layout.cardPadding }}>
          {children}
        </div>
      </div>
    </div>
  );
}
