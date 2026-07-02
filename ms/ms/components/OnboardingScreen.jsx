import React, { useState, useMemo } from "react";
import { styles } from '../styles';

const STAGES = [
  { id: 1, label: "Contract Signed", icon: "📑", color: "#3b82f6" },
  { id: 2, label: "Payment Received", icon: "💰", color: "#10b981" },
  { id: 3, label: "Kick-off Call", icon: "📞", color: "#f59e0b" },
  { id: 4, label: "Branding Assets", icon: "🎨", color: "#8b5cf6" },
  { id: 5, label: "Strategy Approved", icon: "🎯", color: "#ec4899" },
  { id: 6, label: "Ad Accounts", icon: "🔑", color: "#6366f1" },
  { id: 7, label: "Campaign Live", icon: "🚀", color: "#10b981" }
];

/* ═══════════════════════════════════════════
   MODAL: START ONBOARDING
   ═══════════════════════════════════════════ */
function StartOnboardingModal({ users, onClose, onSave, isDark }) {
  const [form, setForm] = useState({
    clientId: "",
    clientName: "",
    startDate: new Date().toISOString().split('T')[0],
    notes: ""
  });

  const clients = (users || []).filter(u => u.role === "client");

  const handleSubmit = () => {
    if (!form.clientId) return alert("Select a client first.");
    const client = clients.find(c => c.id === form.clientId);
    onSave({ ...form, clientName: client.name });
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Start Client Onboarding</div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>
        
        <div style={{ padding: 24 }}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Select Client</label>
            <select style={styles.formInput} value={form.clientId} onChange={e => setForm({...form, clientId: e.target.value})}>
              <option value="">-- Choose Client --</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Onboarding Start Date</label>
            <input type="date" style={styles.formInput} value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Initial Notes</label>
            <textarea style={{ ...styles.formInput, height: 80, resize: "none" }} placeholder="e.g. Needs fast-track setup" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-premium" onClick={handleSubmit}>Launch Pipeline</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MODAL: ONBOARDING DETAIL & PIPELINE
   ═══════════════════════════════════════════ */
function OnboardingDetailModal({ item, onClose, onUpdate, isDark }) {
  const [form, setForm] = useState({ ...item });
  
  const currentStage = STAGES.find(s => s.id === form.stage);
  
  const daysElapsed = Math.floor((new Date() - new Date(item.startDate)) / (1000 * 60 * 60 * 24));
  const daysLeft = Math.max(0, 30 - daysElapsed);
  const countdownColor = daysLeft < 5 ? "#ef4444" : daysLeft < 15 ? "#f59e0b" : "#10b981";

  const handleUpdate = (updates) => {
    const updated = { ...form, ...updates };
    setForm(updated);
    onUpdate(updated);
  };

  const toggleChecklist = (stageId, index) => {
    const currentList = form.checklist?.[`stage${stageId}`] || [];
    const newList = [...currentList];
    newList[index] = !newList[index];
    handleUpdate({ checklist: { ...form.checklist, [`stage${stageId}`]: newList } });
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, maxWidth: 800, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>🚀</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{item.clientName}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Onboarding Drive • Day {daysElapsed} / 30</div>
            </div>
          </div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>

        {/* Pipeline Stepper */}
        <div style={{ padding: "32px 40px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", position: "relative", overflowX: "auto" }}>
          <div style={{ position: "absolute", top: 48, left: 60, right: 60, height: 2, background: "var(--border)", zIndex: 1 }} />
          {STAGES.map(s => {
            const isActive = form.stage >= s.id;
            const isCurrent = form.stage === s.id;
            return (
              <div key={s.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, zIndex: 2, minWidth: 80, cursor: "pointer" }} onClick={() => handleUpdate({ stage: s.id })}>
                <div style={{ 
                  width: 32, height: 32, borderRadius: "50%", background: isCurrent ? s.color : isActive ? `${s.color}88` : (isDark ? "#202c33" : "#f1f5f9"),
                  display: "flex", alignItems: "center", justifyContent: "center", color: isActive ? "#fff" : "var(--text-muted)",
                  border: isCurrent ? `4px solid ${s.color}33` : "none", transition: "all 0.2s", fontSize: 12, fontWeight: 800
                }}>
                  {isActive ? "✓" : s.id}
                </div>
                <div style={{ fontSize: 9, fontWeight: 800, textAlign: "center", width: 60, color: isActive ? "var(--text)" : "var(--text-muted)", textTransform: "uppercase" }}>{s.label}</div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Main Info */}
          <div style={{ flex: 1, padding: 32, overflowY: "auto", borderRight: "1px solid var(--border)" }}>
             <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
                <div>
                   <div style={styles.label}>Current Stage</div>
                   <div style={{ fontSize: 20, fontWeight: 900, color: currentStage.color }}>{currentStage.icon} {currentStage.label}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                   <div style={styles.label}>Retention Countdown</div>
                   <div style={{ fontSize: 20, fontWeight: 900, color: countdownColor }}>{daysLeft} Days Left</div>
                </div>
             </div>

             <div style={styles.formGroup}>
                <label style={styles.label}>Stage Checklist</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {["Action Item A", "Action Item B", "Action Item C"].map((item, idx) => {
                    const checked = form.checklist?.[`stage${form.stage}`]?.[idx];
                    return (
                      <div key={idx} onClick={() => toggleChecklist(form.stage, idx)} style={{ 
                        display: "flex", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, cursor: "pointer",
                        background: checked ? "rgba(16, 185, 129, 0.05)" : "var(--surface-2)", border: checked ? "1px solid #10b981" : "1px solid var(--border)"
                      }}>
                        <div style={{ width: 18, height: 18, borderRadius: 4, border: "2px solid #10b981", background: checked ? "#10b981" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12 }}>✓</div>
                        <span style={{ fontSize: 13, fontWeight: 600, textDecoration: checked ? "line-through" : "none", opacity: checked ? 0.6 : 1 }}>{item} for {currentStage.label}</span>
                      </div>
                    );
                  })}
                </div>
             </div>
          </div>

          {/* Action Panel */}
          <div style={{ width: 300, padding: 32, background: "var(--surface-2)", overflowY: "auto" }}>
             <div style={{ marginBottom: 24 }}>
                <label style={styles.label}>Agreement Status</label>
                <select style={styles.formInput} value={form.agreementStatus || "pending"} onChange={e => handleUpdate({ agreementStatus: e.target.value })}>
                  <option value="pending">Pending</option>
                  <option value="uploaded">Uploaded</option>
                  <option value="signed">Signed & Verified</option>
                </select>
             </div>
             
             <div style={{ marginBottom: 24 }}>
                <label style={styles.label}>Quotation Status</label>
                <select style={styles.formInput} value={form.quotationStatus || "pending"} onChange={e => handleUpdate({ quotationStatus: e.target.value })}>
                  <option value="pending">Pending</option>
                  <option value="sent">Sent to Client</option>
                  <option value="approved">Approved</option>
                </select>
             </div>

             <div style={{ marginBottom: 24 }}>
                <label style={styles.label}>Initial Payment</label>
                <select style={styles.formInput} value={form.paymentStatus || "pending"} onChange={e => handleUpdate({ paymentStatus: e.target.value })}>
                  <option value="pending">Awaiting</option>
                  <option value="partial">Partial Payment</option>
                  <option value="paid">Paid in Full</option>
                </select>
             </div>

             <div style={{ marginTop: 40, borderTop: "1px solid var(--border)", paddingTop: 24 }}>
                <button className="btn-premium" style={{ width: "100%", height: 50, fontSize: 14 }} onClick={() => handleUpdate({ stage: Math.min(form.stage + 1, 7) })}>Nex Stage ❯</button>
             </div>
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button style={{ background: "none", border: "none", color: "var(--error)", fontSize: 13, fontWeight: 700, cursor: "pointer" }} onClick={() => { if(window.confirm("Remove this pipeline?")) { onUpdate(null); onClose(); } }}>Terminate Onboarding</button>
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

/* ═══════════════════════════════════════════
   MAIN SCREEN: ONBOARDING PIPELINE
   ═══════════════════════════════════════════ */
export default function OnboardingScreen() {
  const { isDark } = useApp();
  const { onboarding, users } = useData();
  const { 
    createOnboarding: onCreate, 
    updateOnboarding: onUpdate, 
    deleteOnboarding: onDelete 
  } = useActions();

  const [showStart, setShowStart] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const stats = [
    { label: "Active Pipelines", val: (onboarding || []).length, icon: "⚡" },
    { label: "Critical Priority", val: (onboarding || []).filter(o => Math.floor((new Date() - new Date(o.startDate)) / (1000 * 60 * 60 * 24)) > 15 && o.stage < 4).length, icon: "⚠️" },
    { label: "Completed This Month", val: (onboarding || []).filter(o => o.stage === 7).length, icon: "🎯" }
  ];

  return (
    <div style={{ padding: 40, maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <div style={styles.greetSub}>Customer Success</div>
          <h2 style={{ ...styles.greetTitle, margin: "8px 0 0" }}>Onboarding Pipeline</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 8 }}>Track the 30-day journey from contract to campaign.</p>
        </div>
        <button className="btn-premium" onClick={() => setShowStart(true)}>+ New Onboarding</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, marginBottom: 40 }}>
        {stats.map(s => (
          <div key={s.label} className="premium-card" style={{ padding: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
               <div style={styles.statLabel}>{s.label}</div>
               <div style={styles.statValueLarge}>{s.val}</div>
            </div>
            <div style={{ fontSize: 32 }}>{s.icon}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 12, marginBottom: 40 }}>
        {STAGES.map(s => (
          <div key={s.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ padding: "12px 16px", background: "var(--surface-2)", borderRadius: 12, borderBottom: `3px solid ${s.color}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <span style={{ fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</span>
               <span style={{ fontSize: 11, fontWeight: 900, color: s.color }}>{(onboarding || []).filter(o => o.stage === s.id).length}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
               {(onboarding || []).filter(o => o.stage === s.id).map(item => (
                 <div key={item.id} className="premium-card card-hover" style={{ padding: 16, cursor: "pointer" }} onClick={() => setSelectedItem(item)}>
                    <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 4 }}>{item.clientName}</div>
                    <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Day {Math.floor((new Date() - new Date(item.startDate)) / (1000 * 60 * 60 * 24))} elapsed</div>
                 </div>
               ))}
               {(onboarding || []).filter(o => o.stage === s.id).length === 0 && (
                 <div style={{ height: 60, borderRadius: 12, border: "1px dashed var(--border)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 10 }}>Empty</div>
               )}
            </div>
          </div>
        ))}
      </div>

      {showStart && (
        <StartOnboardingModal 
          users={users}
          isDark={isDark}
          onClose={() => setShowStart(false)} 
          onSave={(data) => { onCreate(data); setShowStart(false); }} 
        />
      )}

      {selectedItem && (
        <OnboardingDetailModal 
          item={selectedItem} 
          isDark={isDark}
          onClose={() => setSelectedItem(null)} 
          onUpdate={(data) => { if(!data) onDelete(selectedItem.id); else onUpdate(data); setSelectedItem(null); }}
        />
      )}
    </div>
  );
}

// Inline Styles
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 7000, display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "5vh", backdropFilter: "blur(8px)", padding: 20 };
const modalContentStyle = { width: "100%", maxWidth: 540, borderRadius: 28, position: "relative", boxShadow: "var(--shadow-xl)", border: "1px solid var(--border)", display: "flex", flexDirection: "column" };
const modalHeaderStyle = { padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" };
const closeBtnStyle = { background: "none", border: "none", fontSize: 28, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 };
