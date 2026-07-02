import React, { useMemo } from "react";
import { useApp } from "../context/AppContext";
import { useData } from "../context/DataContext";

export default function EmployeeDashboardScreen() {
  const { currentUser } = useApp();
  const { tasks, announcements, leaves, messages } = useData();
  const unread = (messages || []).filter(m => m.to === currentUser?.id && !m.read).length;
  const myTasks = useMemo(() => (tasks || []).filter(t => t.assignedTo === currentUser?.id || t.assignedTo === currentUser?.uid), [tasks, currentUser]);
  const pending = (myTasks || []).filter(t => t.status !== "done" && t.status !== "completed");
  const done = (myTasks || []).filter(t => t.status === "done" || t.status === "completed");
  const myLeaves = useMemo(() => (leaves || []).filter(l => l.userId === currentUser?.id || l.userId === currentUser?.uid), [leaves, currentUser]);
  const pendingLeave = (myLeaves || []).filter(l => l.status === "pending");
  const recentAnnouncements = (announcements || []).slice(0, 3);

  const card = (emoji, label, value, color) => (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 28 }}>{emoji}</div>
      <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 900, color: color || "var(--text)" }}>{value}</div>
    </div>
  );

  return (
    <div style={{ animation: "fade-in 0.3s ease", paddingBottom: 60 }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 }}>My Dashboard</div>
        <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>Welcome back, {currentUser?.name?.split(" ")[0] || "User"} 👋</h1>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 16, marginBottom: 32 }}>
        {card("📋", "Pending Tasks", pending.length, "var(--warning)")}
        {card("✅", "Completed Tasks", done.length, "var(--success)")}
        {card("🗓️", "Leave Requests", pendingLeave.length, "var(--accent-light)")}
        {card("💬", "Unread Messages", unread || 0, "var(--accent)")}
      </div>
      {pending.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>My Pending Tasks</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pending.slice(0, 5).map(t => (
              <div key={t.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{t.title}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{t.dueDate ? `Due: ${t.dueDate}` : "No due date"}</div>
                </div>
                <div style={{ padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700, background: "rgba(245,158,11,0.1)", color: "var(--warning)", textTransform: "uppercase" }}>
                  {t.status || "pending"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {recentAnnouncements.length > 0 && (
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>Recent Announcements</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recentAnnouncements.map(a => (
              <div key={a.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 18px" }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</div>
                <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>{a.message || a.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
