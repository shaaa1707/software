import React, { useState, useMemo } from "react";
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

const PLATFORMS = {
  instagram: { label: "Instagram", color: "#E1306C", bg: "rgba(225, 48, 108, 0.1)" },
  facebook: { label: "Facebook", color: "#1877F2", bg: "rgba(24, 119, 242, 0.1)" },
  linkedin: { label: "LinkedIn", color: "#0077B5", bg: "rgba(0, 119, 181, 0.1)" },
  twitter: { label: "Twitter/X", color: "#1DA1F2", bg: "rgba(29, 161, 242, 0.1)" },
  tiktok: { label: "TikTok", color: "#000000", bg: "rgba(0, 0, 0, 0.1)" }
};

const STATUSES = {
  "Unassigned": { label: "Unassigned", color: "#64748b", bg: "rgba(100, 116, 139, 0.1)", step: 1 },
  "Assigned": { label: "Assigned", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)", step: 2 },
  "In Production": { label: "In Production", color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.1)", step: 3 },
  "Internal Review": { label: "Internal Review", color: "#0ea5e9", bg: "rgba(14, 165, 233, 0.1)", step: 4 },
  "QC Pending": { label: "QC Pending", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.1)", step: 5 },
  "QC Passed": { label: "QC Passed", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)", step: 6 },
  "QC Failed": { label: "QC Failed", color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)", step: 6 },
  "Client Pending": { label: "Client Pending", color: "#f43f5e", bg: "rgba(244, 63, 94, 0.1)", step: 7 },
  "Client Approved": { label: "Client Approved", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)", step: 8 },
  "Scheduled": { label: "Scheduled", color: "#a855f7", bg: "rgba(168, 85, 247, 0.1)", step: 9 },
  "Published": { label: "Published", color: "#065f46", bg: "rgba(6, 95, 70, 0.1)", step: 10 },
  "Missed": { label: "Missed", color: "#7f1d1d", bg: "rgba(127, 29, 29, 0.1)", step: 10 }
};

const ALERT_COLORS = {
  critical: { color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)" },
  warning: { color: "#f59e0b", bg: "rgba(245, 158, 11, 0.1)" },
  info: { color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)" },
  missed: { color: "#7f1d1d", bg: "rgba(127, 29, 29, 0.1)" },
  none: { color: "transparent", bg: "transparent" }
};

/* ═══════════════════════════════════════════
   MODAL: CREATE CONTENT
   ═══════════════════════════════════════════ */
function CreateContentModal({ onClose, onSave }) {
  const { isDark } = useApp();
  const { projects } = useData();
  const [form, setForm] = useState({
    title: "",
    projectId: "",
    platform: "instagram",
    scheduledDate: new Date().toISOString().split('T')[0],
    scheduledTime: "10:00",
    contentDescription: "",
    caption: "",
    creativeLink: "",
    status: "Unassigned"
  });

  const handleSubmit = () => {
    if (!form.title || !form.projectId || !form.scheduledDate) {
      alert("Please fill in mandatory fields (Title, Project, Date)");
      return;
    }
    const project = projects.find(p => p.id === form.projectId);
    onSave({ 
      ...form, 
      projectName: project?.title || "", 
      clientId: project?.clientId || "",
      clientName: project?.clientName || "No Client",
      status: "Unassigned"
    });
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Plan New Content</div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>
        
        <div style={{ padding: 24, overflowY: "auto", maxHeight: "70vh" }}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Post Title / Hook</label>
            <input style={styles.formInput} placeholder="e.g. Monday Motivation Quote" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Link to Project</label>
            <select style={styles.formInput} value={form.projectId} onChange={e => setForm({...form, projectId: e.target.value})}>
              <option value="">-- Select Project --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}{p.clientName ? ` (${p.clientName})` : ''}</option>)}
            </select>
          </div>

          <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Platform</label>
              <select style={styles.formInput} value={form.platform} onChange={e => setForm({...form, platform: e.target.value})}>
                {Object.entries(PLATFORMS).map(([id, info]) => <option key={id} value={id}>{info.label}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Post Date</label>
              <input type="date" style={styles.formInput} value={form.scheduledDate} onChange={e => setForm({...form, scheduledDate: e.target.value})} />
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Post Time</label>
            <input type="time" style={styles.formInput} value={form.scheduledTime} onChange={e => setForm({...form, scheduledTime: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Caption / Copy</label>
            <textarea style={{ ...styles.formInput, height: 100, resize: "none" }} placeholder="Enter the exact caption here..." value={form.caption} onChange={e => setForm({...form, caption: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Creative Assets Link</label>
            <input style={styles.formInput} placeholder="Google Drive / Canva link" value={form.creativeLink} onChange={e => setForm({...form, creativeLink: e.target.value})} />
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-premium" onClick={handleSubmit}>Add to Calendar</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MODAL: CONTENT DETAIL & WORKFLOW
   ═══════════════════════════════════════════ */
function ContentDetailModal({ content, onClose, onUpdate }) {
  const { isDark } = useApp();
  const { projects, users } = useData();
  const { createTask: onCreateTask } = useActions();
  const [form, setForm] = useState({ ...content });
  const [showAssign, setShowAssign] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(content.stageHistory?.assignedTo || []);
  const [reason, setReason] = useState("");
  const [showReasonModal, setShowReasonModal] = useState(null); // 'qc-failed' | 'client-rejected'

  const handleSave = () => onUpdate(form);

  const handleAssignTeam = async () => {
    const post = content;
    const adminId = post.adminId;
    
    for (const member of selectedTeam) {
      const daysToPost = Math.ceil((new Date(post.scheduledDate) - new Date()) / 86400000);
      await onCreateTask({
        name: `Create content: ${post.platform} ${post.contentType || ""} — ${post.scheduledDate}`,
        description: `Post for client ${post.clientName}.\nCaption: ${post.caption}\nVisual notes: ${post.visualNotes || ""}\nDelivery deadline: ${post.deadlines?.createBy}\nQC due: ${post.deadlines?.qcBy}\nClient approval needed: ${post.deadlines?.clientBy}\nPost live: ${post.scheduledDate} @ ${post.scheduledTime}`,
        assignedTo: member.id,
        assignedName: member.name,
        deadline: post.deadlines?.createBy,
        priority: daysToPost <= 3 ? "High" : "Medium",
        clientId: post.clientId,
        clientName: post.clientName,
        linkedPostId: post.id,
        status: "Not Started"
      });
    }

    onUpdate({
      ...form,
      status: "Assigned",
      stageHistory: {
        ...form.stageHistory,
        assignedAt: new Date().toISOString(),
        assignedTo: selectedTeam
      }
    });
    alert(`Tasks created for ${selectedTeam.length} members.`);
    setShowAssign(false);
  };

  const updateStatus = (newStatus, historyUpdates = {}) => {
    onUpdate({
      ...form,
      status: newStatus,
      stageHistory: {
        ...form.stageHistory,
        ...historyUpdates
      }
    });
  };

  const copyWhatsApp = () => {
    const text = `Hi ${content.clientName} 👋\nPlease review and approve this post scheduled for ${content.scheduledDate}:\nPlatform: ${content.platform}\nCaption: ${content.caption?.slice(0, 100)}...\nPlease reply ✅ to approve or share changes.`;
    navigator.clipboard.writeText(text);
    updateStatus("Client Pending", { clientSentAt: new Date().toISOString() });
    alert("WhatsApp message copied & status updated to Client Pending!");
  };

  const getAlertStyle = () => {
    if (form.alertLevel === "critical") return { border: "2px solid #ef4444", background: "rgba(239, 68, 68, 0.02)" };
    if (form.alertLevel === "warning") return { border: "2px solid #f59e0b", background: "rgba(245, 158, 11, 0.02)" };
    return {};
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, maxWidth: 650, background: isDark ? "#111b21" : "#fff", ...getAlertStyle() }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>✨</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{content.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{PLATFORMS[content.platform]?.label} • {content.scheduledDate} @ {content.scheduledTime}</div>
            </div>
          </div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>

        {/* Alerts Section */}
        {form.alertMessage && (
          <div style={{ padding: "12px 24px", background: ALERT_COLORS[form.alertLevel]?.bg, color: ALERT_COLORS[form.alertLevel]?.color, fontSize: 12, fontWeight: 700, borderBottom: "1px solid var(--border)" }}>
            {form.alertMessage}
          </div>
        )}

        <div style={{ padding: 32, overflowY: "auto", maxHeight: "65vh" }}>
          
          {/* Timeline Bar */}
          <div style={{ marginBottom: 32 }}>
             <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 12 }}>Production Timeline</div>
             <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {['assignBy', 'createBy', 'qcBy', 'clientBy', 'publishOn'].map((key, i) => {
                  const date = form.deadlines?.[key];
                  const isPast = new Date(date) < new Date().setHours(0,0,0,0);
                  const isToday = date === new Date().toISOString().split('T')[0];
                  return (
                    <React.Fragment key={key}>
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                        <div style={{ 
                          width: 12, height: 12, borderRadius: "50%", 
                          background: isPast ? "var(--error)" : isToday ? "var(--accent)" : "var(--border)",
                          boxShadow: isToday ? "0 0 10px var(--accent)" : "none"
                        }} />
                        <div style={{ fontSize: 9, fontWeight: 700, color: isToday ? "var(--accent)" : "var(--text-muted)" }}>{key.replace('By', '').replace('On', '')}</div>
                         <div style={{ fontSize: 8, color: "var(--text-muted)" }}>{(date || "").split('-').slice(1).join('/')}</div>
                      </div>
                      {i < 4 && <div style={{ flex: 1, height: 2, background: "var(--border)", marginTop: -18 }} />}
                    </React.Fragment>
                  );
                })}
             </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            <div style={infoBlockStyle}>
              <label style={styles.label}>Scheduled Date</label>
              <input type="date" style={styles.formInput} value={form.scheduledDate} onChange={e => setForm({...form, scheduledDate: e.target.value})} />
            </div>
            <div style={infoBlockStyle}>
              <label style={styles.label}>Scheduled Time</label>
              <input type="time" style={styles.formInput} value={form.scheduledTime} onChange={e => setForm({...form, scheduledTime: e.target.value})} />
            </div>
          </div>

          {/* Action Center */}
          <div className="glass" style={{ padding: 20, borderRadius: 16, border: "1px solid var(--border)", marginBottom: 24 }}>
             <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
                <span>ACTION CENTER</span>
                <span style={{ color: STATUSES[form.status]?.color }}>{form.status}</span>
             </div>

             <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {form.status === "Unassigned" && (
                   <button className="btn-premium" onClick={() => setShowAssign(true)}>👥 Assign Team</button>
                )}
                
                {(form.status === "Assigned" || form.status === "In Production") && (
                   <button className="btn-premium" onClick={() => updateStatus("Internal Review", { internalReviewAt: new Date().toISOString() })}>📋 Submit for Review</button>
                )}

                {form.status === "Internal Review" && (
                   <button className="btn-premium" onClick={() => updateStatus("QC Pending", { qcSentAt: new Date().toISOString() })}>✅ Send to QC</button>
                )}

                {form.status === "QC Pending" && (
                   <>
                     <button className="btn-premium" style={{ background: "#10b981" }} onClick={() => updateStatus("QC Passed", { qcPassedAt: new Date().toISOString() })}>✅ QC Passed</button>
                     <button className="btn-premium" style={{ background: "#ef4444" }} onClick={() => setShowReasonModal("qc-failed")}>❌ QC Failed</button>
                   </>
                )}

                {form.status === "QC Passed" && (
                   <button className="btn-premium" onClick={copyWhatsApp}>📤 Send to Client</button>
                )}

                {form.status === "Client Pending" && (
                   <>
                     <button className="btn-premium" style={{ background: "#10b981" }} onClick={() => updateStatus("Client Approved", { clientApprovedAt: new Date().toISOString() })}>✅ Approved</button>
                     <button className="btn-premium" style={{ background: "#ef4444" }} onClick={() => setShowReasonModal("client-rejected")}>❌ Rejected</button>
                   </>
                )}

                {form.status === "Client Approved" && (
                   <button className="btn-premium" onClick={() => updateStatus("Scheduled")}>📅 Mark Scheduled</button>
                )}

                {form.status === "Scheduled" && (
                   <button className="btn-premium" style={{ background: "#065f46" }} onClick={() => updateStatus("Published", { publishedAt: new Date().toISOString() })}>✅ Mark Published</button>
                )}
             </div>
          </div>

          {showAssign && (
            <div className="glass" style={{ padding: 20, borderRadius: 16, border: "1px solid var(--border)", marginBottom: 24 }}>
               <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 12 }}>Select Team Members</div>
               <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                  {users.filter(u => u.role !== 'client').map(u => {
                    const isSelected = selectedTeam.find(m => m.id === u.id);
                    return (
                      <div 
                        key={u.id} 
                        onClick={() => setSelectedTeam(isSelected ? selectedTeam.filter(m => m.id !== u.id) : [...selectedTeam, { id: u.id, name: u.name, role: u.jobTitle }])}
                        style={{ padding: "6px 12px", borderRadius: 20, background: isSelected ? "var(--accent)" : "var(--surface-2)", fontSize: 11, fontWeight: 700, cursor: "pointer", border: "1px solid var(--border)" }}
                      >
                         {u.name}
                      </div>
                    );
                  })}
               </div>
               <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn-premium" style={{ flex: 1 }} onClick={handleAssignTeam}>Confirm Assignment</button>
                  <button className="btn-secondary" onClick={() => setShowAssign(false)}>Cancel</button>
               </div>
            </div>
          )}

          {showReasonModal && (
            <div className="glass" style={{ padding: 20, borderRadius: 16, border: "1px solid var(--border)", marginBottom: 24 }}>
               <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 12 }}>Enter {showReasonModal === 'qc-failed' ? 'QC Fail Reason' : 'Rejection Reason'}</div>
               <textarea 
                  style={{ ...styles.formInput, height: 80, marginBottom: 12 }} 
                  placeholder="Details..." 
                  value={reason} 
                  onChange={e => setReason(e.target.value)}
                />
               <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn-premium" style={{ flex: 1, background: "#ef4444" }} onClick={() => {
                     if (showReasonModal === 'qc-failed') updateStatus("QC Failed", { qcFailReason: reason, qcFailedAt: new Date().toISOString(), status: "In Production" });
                     else updateStatus("In Production", { clientRejectReason: reason, clientRejectedAt: new Date().toISOString() });
                     setShowReasonModal(null);
                     setReason("");
                  }}>Submit</button>
                  <button className="btn-secondary" onClick={() => setShowReasonModal(null)}>Cancel</button>
               </div>
            </div>
          )}

          <div style={styles.formGroup}>
            <label style={styles.label}>Caption</label>
            <textarea style={{ ...styles.formInput, height: 120, resize: "none" }} value={form.caption} onChange={e => setForm({...form, caption: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Visual Notes</label>
            <textarea style={{ ...styles.formInput, height: 80, resize: "none" }} value={form.visualNotes} onChange={e => setForm({...form, visualNotes: e.target.value})} />
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button style={{ background: "none", border: "none", color: "var(--error)", fontSize: 13, fontWeight: 700, cursor: "pointer" }} onClick={() => { if(window.confirm("Remove this post?")) { onUpdate(null); onClose(); } }}>Delete</button>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="btn-secondary" onClick={onClose}>Discard</button>
            <button className="btn-premium" onClick={handleSave}>Save Meta</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN SCREEN: CONTENT CALENDAR
   ═══════════════════════════════════════════ */
export default function ContentCalendarScreen() {
  const { isDark } = useApp();
  const { contentCalendar, projects, users, calendarConfig } = useData();
  const { 
    createContent: onCreateContent, 
    updateContent: onUpdateContent, 
    deleteContent: onDeleteContent, 
    createTask: onCreateTask, 
    saveCalendarConfig: onSaveConfig 
  } = useActions();
  const [view, setView] = useState("calendar"); // calendar | list | swimlane
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showCreate, setShowCreate] = useState(false);
  const [selectedContent, setSelectedContent] = useState(null);
  const [showWeeklyReport, setShowWeeklyReport] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const stats = [
    { label: "In Production", val: contentCalendar.filter(c => ["Assigned", "In Production", "Internal Review", "QC Pending"].includes(c.status)).length, color: "#8b5cf6" },
    { label: "Approval", val: contentCalendar.filter(c => c.status === "Client Pending").length, color: "#f43f5e" },
    { label: "Scheduled", val: contentCalendar.filter(c => c.status === "Scheduled").length, color: "#a855f7" },
    { label: "Live", val: contentCalendar.filter(c => c.status === "Published").length, color: "#10b981" }
  ];

  return (
    <div style={{ padding: 40, maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <div style={styles.greetSub}>Social & Digital</div>
          <h2 style={{ ...styles.greetTitle, margin: "8px 0 0" }}>Content Engine</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 8 }}>Automate approvals and visual planning.</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ display: "flex", background: "var(--surface-2)", borderRadius: 12, padding: 4, border: "1px solid var(--border)" }}>
            <button 
              onClick={() => setView("calendar")}
              style={{ padding: "8px 16px", borderRadius: 8, background: view === "calendar" ? "var(--bg)" : "none", border: "none", color: view === "calendar" ? "var(--accent)" : "var(--text-muted)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >Calendar</button>
            <button 
              onClick={() => setView("list")}
              style={{ padding: "8px 16px", borderRadius: 8, background: view === "list" ? "var(--bg)" : "none", border: "none", color: view === "list" ? "var(--accent)" : "var(--text-muted)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >List</button>
            <button 
              onClick={() => setView("swimlane")}
              style={{ padding: "8px 16px", borderRadius: 8, background: view === "swimlane" ? "var(--bg)" : "none", border: "none", color: view === "swimlane" ? "var(--accent)" : "var(--text-muted)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >Swimlane</button>
          </div>
          <button className="btn-secondary" onClick={() => setShowWeeklyReport(true)}>📊 Report</button>
          <button className="btn-secondary" onClick={() => setShowConfig(true)}>⚙️ Pipeline</button>
          <button className="btn-premium" onClick={() => setShowCreate(true)}>+ New Post</button>
        </div>
      </div>

      {/* TODAY'S FOCUS PANEL */}
      <div className="premium-card" style={{ padding: 24, marginBottom: 40, borderLeft: "4px solid var(--accent)" }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", marginBottom: 16 }}>📌 TODAY'S FOCUS: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20 }}>
           <div>
              <div style={{ fontSize: 10, fontWeight: 900, color: "#ef4444", marginBottom: 8 }}>🔴 CRITICAL ACTION</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {contentCalendar.filter(c => c.alertLevel === "critical").slice(0, 3).map(c => (
                  <div key={c.id} style={{ fontSize: 11, fontWeight: 700, padding: 8, background: "rgba(239, 68, 68, 0.05)", borderRadius: 8, cursor: "pointer" }} onClick={() => setSelectedContent(c)}>
                    {c.clientName || 'No Client'}: {c.title}
                  </div>
                ))}
                {contentCalendar.filter(c => c.alertLevel === "critical").length === 0 && <div style={{ fontSize: 11, color: "var(--text-muted)" }}>No critical alerts.</div>}
              </div>
           </div>
           <div>
              <div style={{ fontSize: 10, fontWeight: 900, color: "#f59e0b", marginBottom: 8 }}>🟡 DUE TODAY</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {contentCalendar.filter(c => c.deadlines?.publishOn === new Date().toISOString().split('T')[0]).map(c => (
                  <div key={c.id} style={{ fontSize: 11, fontWeight: 700, padding: 8, background: "rgba(245, 158, 11, 0.05)", borderRadius: 8, cursor: "pointer" }} onClick={() => setSelectedContent(c)}>
                    🚀 Publish: {c.title}
                  </div>
                ))}
                {contentCalendar.filter(c => c.deadlines?.publishOn !== new Date().toISOString().split('T')[0]).length === contentCalendar.length && <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Nothing due today.</div>}
              </div>
           </div>
           <div>
              <div style={{ fontSize: 10, fontWeight: 900, color: "#3b82f6", marginBottom: 8 }}>🔵 ASSIGN TODAY</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {contentCalendar.filter(c => c.deadlines?.assignBy === new Date().toISOString().split('T')[0] && c.status === "Unassigned").map(c => (
                   <div key={c.id} style={{ fontSize: 11, fontWeight: 700, padding: 8, background: "rgba(59, 130, 246, 0.05)", borderRadius: 8, cursor: "pointer" }} onClick={() => setSelectedContent(c)}>
                    👥 Assign: {c.title}
                  </div>
                ))}
              </div>
           </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, marginBottom: 40 }}>
        {stats.map(s => (
          <div key={s.label} className="premium-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 1 }}>{s.label}</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: s.color }}>{s.val}</div>
          </div>
        ))}
      </div>

      {view === "swimlane" ? (
        <div style={{ display: "flex", gap: 20, overflowX: "auto", paddingBottom: 20, minHeight: "60vh" }}>
          {Object.entries(STATUSES).map(([id, info]) => {
            const laneContent = contentCalendar.filter(c => c.status === id);
            return (
              <div key={id} style={{ minWidth: 280, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, padding: "0 8px" }}>
                  <div style={{ fontSize: 11, fontWeight: 900, color: info.color, textTransform: "uppercase", letterSpacing: 1 }}>{info.label}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 10, background: info.bg, color: info.color }}>{laneContent.length}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {laneContent.map(c => (
                    <div 
                      key={c.id} 
                      className="premium-card" 
                      onClick={() => setSelectedContent(c)}
                      style={{ 
                        padding: 16, cursor: "pointer", 
                        borderLeft: `3px solid ${ALERT_COLORS[c.alertLevel]?.color === 'transparent' ? PLATFORMS[c.platform]?.color : ALERT_COLORS[c.alertLevel]?.color}`,
                        background: c.alertLevel === "none" ? "var(--surface-2)" : ALERT_COLORS[c.alertLevel]?.bg
                      }}
                    >
                      <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                         <span>{PLATFORMS[c.platform]?.label}</span>
                          <span>{(c.scheduledDate || c.postDate || "").split('-').slice(1).join('/')}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>{c.title}</div>
                      <div style={{ fontSize: 10, color: "var(--text-muted)", display: "flex", gap: 4, alignItems: "center" }}>
                         <span>👤</span> {c.clientName || 'No Client'}
                      </div>
                      {c.alertMessage && <div style={{ fontSize: 9, color: ALERT_COLORS[c.alertLevel]?.color, marginTop: 10 }}>{c.alertMessage}</div>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === "calendar" ? (
        <div className="glass" style={{ borderRadius: 24, padding: 32, border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
             <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} style={navBtnStyle}>◀</button>
             <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: -0.5 }}>{monthNames[month]} {year}</div>
             <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} style={navBtnStyle}>▶</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 12, marginBottom: 12 }}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
              <div key={d} style={{ textAlign: "center", fontSize: 12, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 1 }}>{d}</div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 12 }}>
            {days.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} style={{ height: 140, borderRadius: 16, background: "rgba(255,255,255,0.02)" }} />;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayContent = contentCalendar.filter(c => (c.scheduledDate || c.postDate) === dateStr);
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              return (
                <div key={day} style={{ 
                  height: 140, borderRadius: 16, border: isToday ? "2px solid var(--accent)" : "1px solid var(--border)",
                  background: isToday ? "rgba(99, 102, 241, 0.05)" : "var(--surface-2)", padding: 12, overflowY: "auto"
                }}>
                  <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 8, color: isToday ? "var(--accent)" : "var(--text)" }}>{day}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {dayContent.map(c => {
                      const plat = PLATFORMS[c.platform] || PLATFORMS.instagram;
                      const alert = ALERT_COLORS[c.alertLevel] || { color: plat.color, bg: plat.bg };
                      return (
                        <div 
                          key={c.id} 
                          onClick={() => setSelectedContent(c)}
                          style={{ 
                            fontSize: 10, fontWeight: 700, padding: "4px 8px", borderRadius: 4, 
                            background: alert.bg, color: alert.color, borderLeft: `2px solid ${alert.color}`,
                            cursor: "pointer", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                            textDecoration: c.status === "Missed" ? "line-through" : "none"
                          }}
                        >
                          {c.title}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="premium-card">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: 20, fontSize: 12, fontWeight: 800 }}>CONTENT</th>
                <th style={{ padding: 20, fontSize: 12, fontWeight: 800 }}>PLATFORM</th>
                <th style={{ padding: 20, fontSize: 12, fontWeight: 800 }}>DATE</th>
                <th style={{ padding: 20, fontSize: 12, fontWeight: 800 }}>STATUS</th>
                <th style={{ padding: 20, fontSize: 12, fontWeight: 800 }}></th>
              </tr>
            </thead>
            <tbody>
              {contentCalendar.map(c => (
                <tr key={c.id} style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }} onClick={() => setSelectedContent(c)}>
                  <td style={{ padding: 20 }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.projectName}</div>
                  </td>
                  <td style={{ padding: 20 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 20, background: PLATFORMS[c.platform]?.bg, color: PLATFORMS[c.platform]?.color }}>
                      {PLATFORMS[c.platform]?.label}
                    </span>
                  </td>
                  <td style={{ padding: 20, fontSize: 13, fontWeight: 500 }}>{c.scheduledDate || c.postDate} @ {c.scheduledTime || c.postTime}</td>
                  <td style={{ padding: 20 }}>
                     <span style={{ fontSize: 10, fontWeight: 900, padding: "6px 12px", borderRadius: 6, background: STATUSES[c.status]?.bg || "rgba(255,255,255,0.05)", color: STATUSES[c.status]?.color || "var(--text-muted)", textTransform: "uppercase" }}>
                      {STATUSES[c.status]?.label || (c.status || "Assigned")}
                    </span>
                  </td>
                  <td style={{ padding: 20, textAlign: "right", color: "var(--text-muted)" }}>❯</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateContentModal 
          projects={projects} 
          isDark={isDark}
          onClose={() => setShowCreate(false)} 
          onSave={(data) => { onCreateContent(data); setShowCreate(false); }} 
        />
      )}

      {selectedContent && (
        <ContentDetailModal 
          content={selectedContent} 
          isDark={isDark}
          projects={projects}
          users={users}
          onCreateTask={onCreateTask}
          onClose={() => setSelectedContent(null)} 
          onUpdate={(data) => { if(!data) onDeleteContent(selectedContent.id); else onUpdateContent(data); setSelectedContent(null); }}
        />
      )}

      {showWeeklyReport && (
        <WeeklyReportModal 
          contentCalendar={contentCalendar} 
          isDark={isDark} 
          onClose={() => setShowWeeklyReport(false)} 
        />
      )}
      {showConfig && (
        <PipelineConfigModal 
          config={calendarConfig} 
          contentCalendar={contentCalendar}
          onUpdateContent={onUpdateContent}
          onSaveConfig={onSaveConfig}
          isDark={isDark} 
          onClose={() => setShowConfig(false)} 
        />
      )}
    </div>
  );
}

function PipelineConfigModal({ contentCalendar, isDark, onClose }) {
  const { calendarConfig: config } = useData();
  const { 
    updateContent: onUpdateContent, 
    saveCalendarConfig: onSaveConfig 
  } = useActions();
  const [form, setForm] = useState({ ...config });

  const handleSave = async () => {
    await onSaveConfig(form);
    
    const today = new Date().toISOString().split('T')[0];
    const upcoming = contentCalendar.filter(c => c.scheduledDate >= today);
    
    for (const post of upcoming) {
      await onUpdateContent({ ...post, scheduledDate: post.scheduledDate }); // Trigger recalculation in App.jsx
    }
    
    alert(`Settings saved & ${upcoming.length} posts recalculated.`);
    onClose();
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff", padding: 32 }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>Pipeline Lead Times</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 24 }}>Days before post date for each stage.</div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 32 }}>
           {Object.entries(form).map(([key, val]) => (
              <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                 <label style={{ fontSize: 13, fontWeight: 700, textTransform: "capitalize" }}>{key} Team (Days Before)</label>
                 <input 
                    type="number" 
                    style={{ ...styles.formInput, width: 80, textAlign: "center" }} 
                    value={val} 
                    onChange={e => setForm({ ...form, [key]: parseInt(e.target.value) || 0 })} 
                  />
              </div>
           ))}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn-premium" style={{ flex: 1 }} onClick={handleSave}>💾 Save & Recalculate</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function WeeklyReportModal({ isDark, onClose }) {
  const { contentCalendar } = useData();
  const stats = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
    const weekPosts = contentCalendar.filter(c => new Date(c.scheduledDate) >= startOfWeek);
    
    const published = weekPosts.filter(c => c.status === "Published").length;
    const missed = weekPosts.filter(c => c.status === "Missed").length;
    const total = weekPosts.length;
    const approvalRate = weekPosts.filter(c => c.stageHistory?.clientApprovedAt).length / (total || 1) * 100;
    
    return { published, missed, total, approvalRate: approvalRate.toFixed(1) };
  }, [contentCalendar]);

  const copyReport = () => {
    const text = `📊 WEEKLY CONTENT REPORT\nTotal Posts: ${stats.total}\nPublished: ${stats.published}\nMissed: ${stats.missed}\nClient Approval Rate: ${stats.approvalRate}%\nGenerated on: ${new Date().toLocaleDateString()}`;
    navigator.clipboard.writeText(text);
    alert("Report copied to clipboard!");
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff", padding: 32 }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 24 }}>Weekly Performance Summary</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
           <div className="premium-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>PUBLISHED</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "var(--accent)" }}>{stats.published}</div>
           </div>
           <div className="premium-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>MISSED</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "var(--error)" }}>{stats.missed}</div>
           </div>
           <div className="premium-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>APPROVAL RATE</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#10b981" }}>{stats.approvalRate}%</div>
           </div>
           <div className="premium-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>TOTAL PLANNED</div>
              <div style={{ fontSize: 24, fontWeight: 900 }}>{stats.total}</div>
           </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn-premium" style={{ flex: 1 }} onClick={copyReport}>📋 Copy for WhatsApp</button>
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// Inline Styles
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 7000, display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "5vh", backdropFilter: "blur(8px)", padding: 20 };
const modalContentStyle = { width: "100%", maxWidth: 540, borderRadius: 28, position: "relative", boxShadow: "var(--shadow-xl)", border: "1px solid var(--border)", display: "flex", flexDirection: "column" };
const modalHeaderStyle = { padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" };
const closeBtnStyle = { background: "none", border: "none", fontSize: 28, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 };
const infoBlockStyle = { display: "flex", flexDirection: "column", gap: 6 };
const navBtnStyle = { background: "var(--surface-2)", border: "none", width: 44, height: 44, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 16 };
