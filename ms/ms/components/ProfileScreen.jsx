import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useActions } from '../context/ActionsContext';

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { currentUser, isDark, settings } = useApp();
  const { updateUser } = useActions();
  const onBack = () => navigate(-1);

  const [form, setForm] = useState({ ...currentUser });
  const [message, setMessage] = useState("");

  const handleUpdate = async () => {
    await updateUser(currentUser.id, form);
    setMessage("Profile updated successfully!");
    setTimeout(() => setMessage(""), 3000);
  };

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button>Personal Profile
        </div>
      </div>

      <div style={{ ...styles.statCard, padding: 32, maxWidth: 600, margin: "0 auto" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 32 }}>
          <div style={{ ...styles.avatar, width: 100, height: 100, fontSize: 32, background: currentUser.color || "var(--accent)", color: "#fff", marginBottom: 16 }}>{currentUser.avatar}</div>
          <div style={{ fontSize: 24, fontWeight: 900 }}>{currentUser.name}</div>
          <div style={{ fontSize: 14, color: "var(--accent)", fontWeight: 800, marginTop: 4 }}>{(currentUser.dept || "").toUpperCase()} · {currentUser.role === 'owner' ? 'OWNER' : currentUser.role === 'admin' ? 'ADMINISTRATOR' : currentUser.role === 'team_leader' ? 'TEAM LEADER' : 'TEAM MEMBER'}</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Email Address</label>
            <input style={styles.formInput} value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div style={styles.formGroup}>
            <label style={styles.label}>Job Title</label>
            <input style={styles.formInput} value={form.jobTitle || ""} onChange={e => setForm({ ...form, jobTitle: e.target.value })} />
          </div>
        </div>

        <div style={{ marginTop: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8, fontWeight: 700 }}>
            <span style={{ color: "var(--text-muted)" }}>PERFORMANCE INDEX</span>
            <span style={{ color: "var(--accent)" }}>{currentUser.performance || 0}%</span>
          </div>
          <div style={{ height: 8, background: "rgba(255,255,255,0.05)", borderRadius: 10 }}>
            <div style={{ height: "100%", width: `${currentUser.performance || 0}%`, background: "var(--accent)", borderRadius: 10 }} />
          </div>
        </div>

        {message && (
          <div style={{ marginTop: 24, padding: 12, borderRadius: 12, background: "#dcfce7", color: "#166534", fontSize: 13, fontWeight: 800, textAlign: "center" }}>
            {message}
          </div>
        )}

        <button style={{ ...styles.submitBtn, marginTop: 32 }} onClick={handleUpdate}>Update Credentials</button>
      </div>
    </div>
  );
}
