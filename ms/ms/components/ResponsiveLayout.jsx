import React from "react";
import { useResponsive } from "../hooks/useResponsive";

export default function ResponsiveLayout({ sidebar, bottomNav, topBar, children }) {
  const layout = useResponsive();

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "100vh",
      width: "100vw",
      overflow: "hidden",
      background: "var(--bg)",
    }}>
      {/* Top Bar — always shown */}
      {topBar && (
        <div style={{
          height: layout.topBarHeight,
          flexShrink: 0,
          borderBottom: "1px solid var(--border)",
          background: "var(--surface)",
          zIndex: 100,
        }}>
          {topBar}
        </div>
      )}

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Sidebar — desktop + tablet only */}
        {layout.showSidebar && sidebar && (
          <div style={{
            width: layout.sidebarWidth,
            flexShrink: 0,
            height: "100%",
            overflowY: "auto",
            borderRight: "1px solid var(--border)",
            background: "var(--surface)",
            transition: "width 0.2s ease",
          }}>
            {sidebar}
          </div>
        )}

        {/* Main content */}
        <div style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          padding: layout.pagePadding,
          paddingBottom: layout.showBottomNav ? `${layout.bottomNavHeight + 16}px` : layout.pagePadding,
        }}>
          {children}
        </div>
      </div>

      {/* Bottom Nav — mobile only */}
      {layout.showBottomNav && bottomNav && (
        <div style={{
          height: layout.bottomNavHeight,
          flexShrink: 0,
          borderTop: "1px solid var(--border)",
          background: "var(--surface)",
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 200,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}>
          {bottomNav}
        </div>
      )}
    </div>
  );
}
