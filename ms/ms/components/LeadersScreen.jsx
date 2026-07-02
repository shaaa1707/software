import React from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

export default function LeadersScreen() {
  const navigate = useNavigate();
  const { currentUser, isDark } = useApp();
  const { users, tasks } = useData();
  const onBack = () => navigate(-1);

  const leaderboard = users.filter(u => u.role === "user").map(u => {
    const uTasks = tasks.filter(t => t.assignedTo === u.id);
    const completed = uTasks.filter(t => t.status === "done").length;
    return { ...u, completed, score: completed * 10 + (u.performance || 10) };
  }).sort((a, b) => b.score - a.score);
  const myLeader = users.find(u => u.id === currentUser?.teamLeaderId);

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}><button onClick={onBack} style={styles.inlineBackBtn}>←</button>Leaders & Team</div>
      </div>

      {myLeader && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 4, height: 12, background: "var(--accent)", borderRadius: 2 }} />
            MY REPORTING LEADER
          </div>
          <div style={{ ...styles.statCard, background: "rgba(99, 102, 241, 0.1)", border: "2px solid rgba(99, 102, 241, 0.4)", position: "relative" }}>
            <div style={{ position: "absolute", top: -10, right: 12, background: "#6366f1", color: "#fff", fontSize: 9, fontWeight: 900, padding: "2px 8px", borderRadius: 10 }}>DIRECT MANAGER</div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ ...styles.avatar, width: 48, height: 48 }}>{myLeader.avatar}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 17, fontWeight: 800 }}>{myLeader.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>{myLeader.dept} · Team Leader</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)" }}>CONTACT</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#6366f1" }}>{myLeader.email || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 4, height: 12, background: "#ffd700", borderRadius: 2 }} />
        GLOBAL LEADERBOARD
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingBottom: 100 }}>
        {leaderboard.map((u, i) => (
          <div key={u.id} style={{ ...styles.statCard, borderLeft: i < 3 ? `4px solid ${["#ffd700", "#c0c0c0", "#cd7f32"][i]}` : "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 900, width: 24, color: i < 3 ? "var(--text)" : "var(--text-muted)" }}>#{i + 1}</div>
              <div style={{ ...styles.avatar, width: 44, height: 44 }}>{u.avatar}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800 }}>{u.name}</div>
                <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700 }}>{u.dept} · {u.completed} Tasks Done</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 16, fontWeight: 900, color: "var(--accent)" }}>{u.score}</div>
                <div style={{ fontSize: 9, color: "var(--text-muted)", fontWeight: 700 }}>PTS</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
