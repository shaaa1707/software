import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import Modal from './Modal';

export default function UsersScreen() {
  const navigate = useNavigate();
  const { isDark } = useApp();
  const { users, tasks, reports } = useData();
  const onBack = () => navigate(-1);
  const [selectedUser, setSelectedUser] = useState(null);

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button>Department Registry
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24, paddingBottom: 100 }}>
        {users.map(u => (
          <div key={u.id} className="premium-card card-hover" style={{ padding: 24, cursor: "pointer" }} onClick={() => setSelectedUser(u)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ ...styles.avatar, width: 48, height: 48, background: u.color || "var(--accent)" }}>{u.avatar}</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>{u.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{u.dept} · {u.role === "owner" ? "OWNER" : u.role === "admin" ? "ADMIN" : u.role === "team_leader" ? "LEADER" : "USER"}</div>
              </div>
            </div>
            <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--accent)" }}>PERFORMANCE</div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>{u.performance || 0}%</div>
            </div>
            <div style={{ height: 4, background: "rgba(255,255,255,0.05)", borderRadius: 10, marginTop: 8 }}>
              <div style={{ height: "100%", width: `${u.performance || 0}%`, background: "var(--accent)", borderRadius: 10 }} />
            </div>
          </div>
        ))}
      </div>

      {selectedUser && (
        <Modal title="Member Dossier" onClose={() => setSelectedUser(null)} isDark={isDark}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ ...styles.avatar, width: 80, height: 80, fontSize: 24, background: selectedUser.color || "var(--accent)", margin: "0 auto 16px" }}>{selectedUser.avatar}</div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{selectedUser.name}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>{selectedUser.dept} · {selectedUser.jobTitle || "Resource"}</div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
            <div style={{ ...styles.statCard, padding: 20, textAlign: "center" }}>
              <div style={styles.statLabel}>Attendance</div>
              <div style={{ ...styles.statValueLarge, fontSize: 20 }}>{selectedUser.attendance || 0}%</div>
            </div>
            <div style={{ ...styles.statCard, padding: 20, textAlign: "center" }}>
              <div style={styles.statLabel}>Rating</div>
              <div style={{ ...styles.statValueLarge, fontSize: 20, color: "var(--success)" }}>{selectedUser.performance / 10 || 0}/10</div>
            </div>
          </div>

          <div style={styles.sectionTitle}>ACTIVE MISSIONS ({tasks.filter(t => t.assignedTo === selectedUser.id).length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 32 }}>
            {tasks.filter(t => t.assignedTo === selectedUser.id).map(t => (
              <div key={t.id} style={{ padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                {t.title} <span style={{ fontSize: 10, color: "var(--text-muted)", marginLeft: 8 }}>[{(t.status || "").toUpperCase()}]</span>
              </div>
            ))}
            {tasks.filter(t => t.assignedTo === selectedUser.id).length === 0 && <div style={{ fontSize: 12, color: "var(--text-muted)" }}>No active missions.</div>}
          </div>

          <div style={styles.sectionTitle}>LATEST FIELD LOGS</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {reports.filter(r => r.userId === selectedUser.id).slice(0, 3).map(r => (
              <div key={r.id} style={{ padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 }}>
                "{r.text?.substring(0, 100)}{r.text?.length > 100 ? "..." : ""}"
                <div style={{ fontSize: 9, color: "var(--text-muted)", marginTop: 6 }}>{r.createdAt}</div>
              </div>
            ))}
            {reports.filter(r => r.userId === selectedUser.id).length === 0 && <div style={{ fontSize: 12, color: "var(--text-muted)" }}>No log entries found.</div>}
          </div>
        </Modal>
      )}
    </div>
  );
}
