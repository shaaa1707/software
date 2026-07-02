import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { styles } from '../styles';
import { useNavigate } from 'react-router-dom';

export default function GlobalSearch() {
  const { isSearchOpen, setIsSearchOpen, isDark } = useApp();
  const { tasks, users, projects, leaves, announcements, reports } = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const onClose = () => {
    setQ("");
    setIsSearchOpen(false);
  };

  const results = useMemo(() => {
    if (!q || q.length < 2) return [];
    const query = q.toLowerCase();
    
    const searchData = [
      ...(tasks || []).map(t => ({ ...t, searchType: "Task", searchTitle: t.title, searchIcon: "📋", searchPath: "/tasks", searchId: t.id })),
      ...(users || []).map(u => ({ ...u, searchType: "Member", searchTitle: u.name, searchIcon: "👤", searchPath: "/employees", searchId: u.id })),
      ...(projects || []).map(p => ({ ...p, searchType: "Project", searchTitle: p.title, searchIcon: "🚀", searchPath: "/projects", searchId: p.id })),
      ...(leaves || []).map(l => ({ ...l, searchType: "Leave", searchTitle: `${l.userName} (${l.type})`, searchIcon: "🗓️", searchPath: "/leave", searchId: l.id })),
      ...(announcements || []).map(a => ({ ...a, searchType: "Announcement", searchTitle: a.title, searchIcon: "📢", searchPath: "/announcements", searchId: a.id })),
      ...(reports || []).map(r => ({ ...r, searchType: "Report", searchTitle: r.title || r.userName, searchIcon: "📊", searchPath: "/reports", searchId: r.id }))
    ];

    return searchData.filter(item => 
      (item.searchTitle || "").toLowerCase().includes(query) ||
      (item.id || "").toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      (item.reason || "").toLowerCase().includes(query)
    ).slice(0, 8);
  }, [q, tasks, users, projects, leaves, announcements, reports]);

  if (!isSearchOpen) return null;

  const handleSelect = (item) => {
    navigate(item.searchPath);
    onClose();
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 3000, display: "flex", justifyContent: "center", paddingTop: 80 }} onClick={onClose}>
      <div style={{ width: "90%", maxWidth: 500, background: "var(--surface)", borderRadius: 24, overflow: "hidden", border: "1px solid var(--border)", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: 24, borderBottom: "1px solid var(--border)" }}>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}>🔍</span>
            <input 
              autoFocus 
              style={{ ...styles.formInput, background: "var(--surface-2)", color: "var(--text)", paddingLeft: 48, fontSize: 16, border: "none", borderRadius: 16 }} 
              placeholder="Search tasks, projects, people..." 
              value={q} 
              onChange={e => setQ(e.target.value)} 
            />
          </div>
        </div>
        <div style={{ maxHeight: 400, overflowY: "auto", padding: 8 }}>
          {results.length > 0 ? results.map((r, i) => (
            <div 
              key={i} 
              onClick={() => handleSelect(r)}
              style={{ padding: "12px 16px", borderRadius: 12, display: "flex", gap: 16, alignItems: "center", cursor: "pointer", transition: "all 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--surface-2)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                {r.searchIcon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{r.searchTitle}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>{r.searchType} • {r.id}</div>
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: 12 }}>→</div>
            </div>
          )) : q.length > 1 ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>🏜️</div>
              <div style={{ fontWeight: 600 }}>No results found for "{q}"</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>Try a different search term</div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Quick Navigation</div>
              <div style={{ fontSize: 13, marginTop: 8 }}>Start typing to search across the system</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
