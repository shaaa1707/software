import React, { useState, useMemo } from "react";
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

function uid() { return "s" + Math.random().toString(36).slice(2, 9); }

const STATUS_MAP = {
  scheduled: { label: "Scheduled", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)" },
  completed: { label: "Completed", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)" },
  cancelled: { label: "Cancelled", color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)" }
};

const EDIT_STATUS_MAP = {
  pending: { label: "Pending", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.1)" },
  "in-progress": { label: "In Progress", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)" },
  review: { label: "Review", color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.1)" },
  done: { label: "Done", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)" }
};

/* ═══════════════════════════════════════════
   MODAL: SCHEDULE SHOOT
   ═══════════════════════════════════════════ */
function ScheduleShootModal({ onClose, onSave }) {
  const { isDark } = useApp();
  const { projects, users } = useData();
  const [form, setForm] = useState({
    title: "",
    projectId: "",
    shootDate: "",
    shootTime: "",
    location: "",
    teamAssigned: [],
    requirements: "",
    status: "scheduled"
  });

  const handleSubmit = () => {
    if (!form.title || !form.projectId || !form.shootDate || !form.shootTime) {
      alert("Please fill in all mandatory fields (Title, Project, Date, Time)");
      return;
    }
    const project = projects.find(p => p.id === form.projectId);
    onSave({ 
      ...form, 
      projectName: project?.title || "", 
      clientId: project?.clientId || "",
      clientName: project?.clientName || ""
    });
  };

  const toggleMember = (id) => {
    setForm(p => ({
      ...p,
      teamAssigned: p.teamAssigned.includes(id) 
        ? p.teamAssigned.filter(m => m !== id) 
        : [...p.teamAssigned, id]
    }));
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Schedule Production Shoot</div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>
        
        <div style={{ padding: 24, overflowY: "auto", maxHeight: "70vh" }}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Shoot Title / Campaign</label>
            <input style={styles.formInput} placeholder="e.g. Summer Collection Launch" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Link to Project</label>
            <select style={styles.formInput} value={form.projectId} onChange={e => setForm({...form, projectId: e.target.value})}>
              <option value="">-- Select Project --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title} ({p.clientName})</option>)}
            </select>
          </div>

          <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Shoot Date</label>
              <input type="date" style={styles.formInput} value={form.shootDate} onChange={e => setForm({...form, shootDate: e.target.value})} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Shoot Time</label>
              <input type="time" style={styles.formInput} value={form.shootTime} onChange={e => setForm({...form, shootTime: e.target.value})} />
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Location</label>
            <input style={styles.formInput} placeholder="Studio, On-site address, etc." value={form.location} onChange={e => setForm({...form, location: e.target.value})} />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Assign Team</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {users.filter(u => u.role !== "client").map(u => (
                <div 
                  key={u.id} 
                  onClick={() => toggleMember(u.id)}
                  style={{ 
                    padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
                    background: form.teamAssigned.includes(u.id) ? "var(--accent)" : "rgba(255,255,255,0.05)",
                    color: form.teamAssigned.includes(u.id) ? "#fff" : "var(--text)",
                    border: "1px solid var(--border)"
                  }}
                >
                  {u.name}
                </div>
              ))}
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Requirements / Equipment</label>
            <textarea style={{ ...styles.formInput, height: 80, resize: "none" }} placeholder="List cameras, lenses, props, etc." value={form.requirements} onChange={e => setForm({...form, requirements: e.target.value})} />
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-premium" onClick={handleSubmit}>Initialize Shoot</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   SHOOT DETAIL VIEW
   ═══════════════════════════════════════════ */
function ShootDetailModal({ shoot, onClose, onUpdate }) {
  const { isDark } = useApp();
  const { users, projects } = useData();
  const { createTask: onCreateTask } = useActions();
  const [tab, setTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...shoot });

  const handleSave = async () => {
    await onUpdate(form);
    setEditing(false);
  };

  const handleReadyForEditing = () => {
    setForm(p => ({ ...p, isReadyForEditing: true, editingStatus: "pending" }));
    // Automatically open task creation or prompt?
    // Let's just update the state for now.
  };

  const team = users.filter(u => shoot.teamAssigned?.includes(u.id));
  const editor = users.find(u => u.id === form.assignedEditor);

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, maxWidth: 700, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>📸</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{shoot.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{shoot.projectName} • {shoot.shootDate}</div>
            </div>
          </div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>

        <div style={{ display: "flex", borderBottom: "1px solid var(--border)" }}>
          {["overview", "team", "post-production", "production-handover"].map(t => (
            <button 
              key={t}
              onClick={() => setTab(t)}
              style={{ 
                padding: "16px 24px", background: "none", border: "none", color: tab === t ? "var(--accent)" : "var(--text-muted)",
                fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer",
                borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent"
              }}
            >
              {t.replace("-", " ")}
            </button>
          ))}
        </div>

        <div style={{ padding: 32, minHeight: 400, overflowY: "auto", maxHeight: "60vh" }}>
          {tab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                <div style={infoBlockStyle}>
                  <div style={styles.label}>Location</div>
                  <div style={{ fontWeight: 600 }}>📍 {shoot.location || "Not specified"}</div>
                </div>
                <div style={infoBlockStyle}>
                  <div style={styles.label}>Status</div>
                  <select 
                    style={{ ...styles.formInput, width: "auto" }} 
                    value={form.status} 
                    onChange={e => setForm({...form, status: e.target.value})}
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div style={infoBlockStyle}>
                <div style={styles.label}>Requirements</div>
                <div style={{ whiteSpace: "pre-wrap", color: "var(--text-muted)" }}>{shoot.requirements || "No special requirements listed."}</div>
              </div>
            </div>
          )}

          {tab === "team" && (
            <div>
              <div style={styles.label}>Shooting Crew</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
                {team.length === 0 && <div style={{ color: "var(--text-muted)", fontSize: 13 }}>No team members assigned.</div>}
                {team.map(u => (
                  <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid var(--border)" }}>
                    <div style={{ ...styles.avatar, width: 32, height: 32 }}>{u.avatar || u.name[0]}</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{u.dept || "Crew Member"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "post-production" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {!form.isReadyForEditing ? (
                <div style={{ textAlign: "center", padding: "40px 20px" }}>
                  <div style={{ fontSize: 40, marginBottom: 16 }}>🎬</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>Shoot Completion Pending</div>
                  <p style={{ color: "var(--text-muted)", fontSize: 14, maxWidth: 400, margin: "12px auto" }}>
                    Once the shoot is finished, mark it as ready for editing to start the post-production workflow.
                  </p>
                  <button className="btn-premium" onClick={handleReadyForEditing}>Mark Ready for Editing</button>
                </div>
              ) : (
                <>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Assigned Editor</label>
                    <select style={styles.formInput} value={form.assignedEditor} onChange={e => setForm({...form, assignedEditor: e.target.value})}>
                      <option value="">-- Choose Editor --</option>
                      {users.filter(u => u.role !== "client").map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>

                  <div style={{ display: "flex", gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>Editing Deadline</label>
                      <input type="date" style={styles.formInput} value={form.editingDeadline} onChange={e => setForm({...form, editingDeadline: e.target.value})} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>Editing Status</label>
                      <select style={styles.formInput} value={form.editingStatus} onChange={e => setForm({...form, editingStatus: e.target.value})}>
                        {Object.entries(EDIT_STATUS_MAP).map(([val, {label}]) => <option key={val} value={val}>{label}</option>)}
                      </select>
                    </div>
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.label}>Raw Footage Link</label>
                    <input style={styles.formInput} placeholder="Frame.io, Drive, Dropbox link..." value={form.rawFootageLink} onChange={e => setForm({...form, rawFootageLink: e.target.value})} />
                  </div>

                  {form.assignedEditor && (
                    <button 
                      className="btn-secondary" 
                      style={{ background: "rgba(99, 102, 241, 0.1)", color: "var(--accent)", border: "1px solid var(--accent)" }}
                      onClick={() => {
                        const editor = users.find(u => u.id === form.assignedEditor);
                        onCreateTask({
                          title: `Edit: ${shoot.title}`,
                          desc: `Post-production for shoot: ${shoot.title}. \nProject: ${shoot.projectName} \nFootage: ${form.rawFootageLink || "Pending"}`,
                          assignedTo: form.assignedEditor,
                          due: form.editingDeadline,
                          status: "pending",
                          priority: "high"
                        });
                        alert(`Task created and assigned to ${editor?.name}`);
                      }}
                    >
                      ⚡ Generate Editor Task in QMEX
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {tab === "production-handover" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div style={styles.greetSub}>Digital Handover Sheet</div>
              <div style={{ padding: 24, background: "var(--surface-2)", borderRadius: 20, border: "1px solid var(--border)" }}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Handover Notes</label>
                  <textarea 
                    style={{ ...styles.formInput, height: 100, resize: "none" }} 
                    placeholder="Specific instructions for the editing team..."
                    value={form.handoverNotes} 
                    onChange={e => setForm({...form, handoverNotes: e.target.value})} 
                  />
                </div>
                
                <div style={{ display: "flex", gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Footage Link</label>
                    <input style={styles.formInput} placeholder="Link to raw footage" value={form.rawFootageLink} onChange={e => setForm({...form, rawFootageLink: e.target.value})} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Backup Verified?</label>
                    <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                      <button 
                        onClick={() => setForm({...form, backupVerified: true})}
                        style={{ flex: 1, padding: 8, borderRadius: 8, background: form.backupVerified ? "#10b981" : "var(--bg)", color: form.backupVerified ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 11, fontWeight: 700 }}
                      >YES</button>
                      <button 
                        onClick={() => setForm({...form, backupVerified: false})}
                        style={{ flex: 1, padding: 8, borderRadius: 8, background: form.backupVerified === false ? "#ef4444" : "var(--bg)", color: form.backupVerified === false ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 11, fontWeight: 700 }}
                      >NO</button>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
                  <button 
                    className="btn-premium" 
                    style={{ flex: 1 }}
                    onClick={() => {
                       const printContent = `
                         QMEX PRODUCTION HANDOVER
                         ------------------------
                         Shoot: ${shoot.title}
                         Project: ${shoot.projectName}
                         Client: ${shoot.clientName}
                         Date: ${shoot.shootDate}
                         
                         NOTES:
                         ${form.handoverNotes || "N/A"}
                         
                         FOOTAGE:
                         ${form.rawFootageLink || "Pending"}
                       `;
                       const win = window.open("", "_blank");
                       win.document.write(`<pre style="font-family: monospace; padding: 40px;">${printContent}</pre>`);
                       win.print();
                    }}
                  >🖨️ Print Handover Sheet</button>
                  <button 
                    className="btn-secondary" 
                    style={{ flex: 1 }}
                    onClick={() => {
                       const editor = users.find(u => u.id === form.assignedEditor);
                       if(!editor) return alert("Please assign an editor first in the Post-Production tab.");
                       onCreateTask({
                         title: `Handover Revision: ${shoot.title}`,
                         desc: `Production handover received for ${shoot.title}. Check footage at: ${form.rawFootageLink}. Notes: ${form.handoverNotes}`,
                         assignedTo: form.assignedEditor,
                         due: form.editingDeadline || new Date().toISOString().split('T')[0],
                         status: "pending",
                         priority: "medium"
                       });
                       alert("Syncing with QMEX Board... Editor notified.");
                    }}
                  >⚡ Sync to QMEX Board</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button style={{ background: "none", border: "none", color: "var(--error)", fontSize: 13, fontWeight: 700, cursor: "pointer" }} onClick={() => { if(window.confirm("Delete this shoot record?")) { onUpdate(null); onClose(); } }}>Delete Record</button>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="btn-secondary" onClick={onClose}>Close</button>
            <button className="btn-premium" onClick={handleSave}>Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   CALENDAR VIEW COMPONENT
   ═══════════════════════════════════════════ */
function ShootsCalendarView({ shoots, isDark, onSelectShoot }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const shootsByDate = useMemo(() => {
    const map = {};
    shoots.forEach(s => {
      if (s.shootDate) {
        if (!map[s.shootDate]) map[s.shootDate] = [];
        map[s.shootDate].push(s);
      }
    });
    return map;
  }, [shoots]);

  const today = new Date().toISOString().split("T")[0];

  return (
    <div>
      {/* Month Navigator */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24, marginBottom: 28 }}>
        <button
          onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid var(--border)", color: "var(--text)", width: 40, height: 40, borderRadius: 12, fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
        >◀</button>
        <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", minWidth: 200, textAlign: "center" }}>
          {monthNames[month]} <span style={{ color: "var(--accent)" }}>{year}</span>
        </div>
        <button
          onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid var(--border)", color: "var(--text)", width: 40, height: 40, borderRadius: 12, fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
        >▶</button>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: 20, justifyContent: "flex-end", marginBottom: 16, flexWrap: "wrap" }}>
        {Object.entries(STATUS_MAP).map(([key, val]) => (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: val.color }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: val.color }} />
            {val.label}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div style={{ background: isDark ? "rgba(255,255,255,0.02)" : "#fff", borderRadius: 24, padding: 20, border: "1px solid var(--border)", overflowX: "auto" }}>
        {/* Day Headers */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 12 }}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
            <div key={d} style={{ textAlign: "center", fontWeight: 800, fontSize: 12, paddingBottom: 8, letterSpacing: 1,
              color: i === 0 ? "#ef4444" : "var(--text-muted)" }}>
              {d}{i === 0 ? " 🔴" : ""}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
          {days.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} style={{ minHeight: 110, borderRadius: 14 }} />;

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayShoot = shootsByDate[dateStr] || [];
            const isToday = today === dateStr;
            const isSunday = new Date(year, month, day).getDay() === 0;

            return (
              <div
                key={day}
                style={{
                  minHeight: 110, borderRadius: 14, padding: "10px 8px",
                  display: "flex", flexDirection: "column", gap: 4,
                  background: isSunday
                    ? (isDark ? "rgba(239,68,68,0.08)" : "rgba(254,226,226,0.5)")
                    : isToday
                      ? (isDark ? "rgba(56,189,248,0.1)" : "#f0f9ff")
                      : (isDark ? "#202c33" : "#f8fafc"),
                  border: isToday ? "2px solid #38bdf8" : isSunday ? "1px solid rgba(239,68,68,0.3)" : "1px solid var(--border)",
                  opacity: isSunday ? 0.75 : 1,
                  transition: "all 0.2s"
                }}
              >
                <div style={{
                  fontSize: 13, fontWeight: 800, textAlign: "right", marginBottom: 2,
                  color: isToday ? "#38bdf8" : isSunday ? "#ef4444" : "var(--text)"
                }}>{day}</div>

                {isSunday && (
                  <div style={{ fontSize: 8, fontWeight: 900, letterSpacing: 1, color: "#ef4444", opacity: 0.6, textAlign: "center", marginBottom: 2 }}>OFF</div>
                )}

                {!isSunday && dayShoot.slice(0, 3).map(s => {
                  const st = STATUS_MAP[s.status] || STATUS_MAP.scheduled;
                  return (
                    <div
                      key={s.id}
                      onClick={() => onSelectShoot(s)}
                      title={`${s.title} @ ${s.shootTime}`}
                      style={{
                        fontSize: 10, fontWeight: 800, padding: "4px 8px", borderRadius: 6,
                        background: st.bg, color: st.color, cursor: "pointer",
                        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        border: `1px solid ${st.color}30`,
                        transition: "transform 0.15s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.transform = "scale(1.04)"}
                      onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
                    >
                      📸 {s.title}
                    </div>
                  );
                })}

                {!isSunday && dayShoot.length > 3 && (
                  <div
                    onClick={() => onSelectShoot(dayShoot[3])}
                    style={{ fontSize: 10, fontWeight: 800, color: "var(--accent)", cursor: "pointer", paddingLeft: 4 }}
                  >
                    +{dayShoot.length - 3} more
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN SCREEN: SHOOTS HUB
   ═══════════════════════════════════════════ */
export default function ShootsScreen() {
  const { isDark } = useApp();
  const { shoots, projects, users, tasks } = useData();
  const { 
    createShoot: onCreateShoot, 
    updateShoot: onUpdateShoot, 
    deleteShoot: onDeleteShoot, 
    createTask: onCreateTask 
  } = useActions();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedShoot, setSelectedShoot] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "calendar"

  const filteredShoots = useMemo(() => {
    return shoots.filter(s => filterStatus === "all" || s.status === filterStatus);
  }, [shoots, filterStatus]);

  const stats = [
    { label: "Planned", val: shoots.filter(s => s.status === "scheduled").length, icon: "📅", color: "var(--info)" },
    { label: "Completed", val: shoots.filter(s => s.status === "completed").length, icon: "🎥", color: "var(--success)" },
    { label: "Editing", val: shoots.filter(s => s.isReadyForEditing && s.editingStatus !== "done").length, icon: "✂️", color: "var(--accent)" },
    { label: "Delivered", val: shoots.filter(s => s.editingStatus === "done").length, icon: "📦", color: "var(--success)" }
  ];

  return (
    <div style={{ padding: 40, maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <div style={styles.greetSub}>Production & Creative</div>
          <h2 style={{ ...styles.greetTitle, margin: "8px 0 0" }}>Shoots Hub</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 8 }}>Schedule, coordinate, and track production workflows.</p>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {/* View Mode Toggle */}
          <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: 14, padding: 4, border: "1px solid var(--border)" }}>
            <button
              onClick={() => setViewMode("grid")}
              style={{
                padding: "8px 18px", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "none",
                background: viewMode === "grid" ? "var(--accent)" : "transparent",
                color: viewMode === "grid" ? "#fff" : "var(--text-muted)",
                transition: "all 0.2s"
              }}
            >
              ▦ Grid
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              style={{
                padding: "8px 18px", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "none",
                background: viewMode === "calendar" ? "var(--accent)" : "transparent",
                color: viewMode === "calendar" ? "#fff" : "var(--text-muted)",
                transition: "all 0.2s"
              }}
            >
              📅 Calendar
            </button>
          </div>
          <button className="btn-premium" onClick={() => setShowCreate(true)}>+ Schedule Shoot</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, marginBottom: 40 }}>
        {stats.map(s => (
          <div key={s.label} className="premium-card" style={{ padding: 24, display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ ...styles.avatar, width: 44, height: 44, background: s.color, fontSize: 20 }}>{s.icon}</div>
            <div>
              <div style={styles.statLabel}>{s.label}</div>
              <div style={styles.statValueLarge}>{s.val}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar — only shown in Grid mode */}
      {viewMode === "grid" && (
        <div className="glass" style={{ padding: 20, borderRadius: 20, marginBottom: 32, display: "flex", gap: 20, alignItems: "center", border: "1px solid var(--border)" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 800, color: "var(--accent)", letterSpacing: 1 }}>FILTER STATUS:</div>
          <div style={{ display: "flex", gap: 10 }}>
            {["all", "scheduled", "completed", "cancelled"].map(st => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                style={{
                  padding: "8px 16px", borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: "pointer",
                  background: filterStatus === st ? "var(--accent-gradient)" : "rgba(255,255,255,0.05)",
                  color: filterStatus === st ? "#fff" : "var(--text-muted)",
                  border: "none"
                }}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GRID VIEW */}
      {viewMode === "grid" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 24 }}>
          {filteredShoots.length === 0 && (
            <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "60px 20px", color: "var(--text-muted)" }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📷</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>No shoots found</div>
              <p style={{ marginTop: 8 }}>Schedule a new shoot to get started.</p>
            </div>
          )}
          {filteredShoots.map(shoot => {
            const status = STATUS_MAP[shoot.status] || STATUS_MAP.scheduled;
            const editStatus = shoot.isReadyForEditing && (EDIT_STATUS_MAP[shoot.editingStatus] || EDIT_STATUS_MAP.pending);
            return (
              <div
                key={shoot.id}
                className="premium-card card-hover"
                style={{ padding: 24, position: "relative", cursor: "pointer", borderLeft: `4px solid ${status.color}` }}
                onClick={() => setSelectedShoot(shoot)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                  <span style={{ fontSize: 10, fontWeight: 900, color: "var(--accent)", letterSpacing: 1.5 }}>{shoot.clientName?.toUpperCase()}</span>
                  <span style={{ ...styles.statusPill, background: status.bg, color: status.color }}>{status.label}</span>
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{shoot.title}</div>
                <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 16 }}>{shoot.projectName}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>📅</span> <span>{shoot.shootDate} @ {shoot.shootTime}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>📍</span> <span style={{ textOverflow: "ellipsis", whiteSpace: "nowrap", overflow: "hidden" }}>{shoot.location || "N/A"}</span>
                  </div>
                </div>
                {shoot.isReadyForEditing && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px dashed var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 14 }}>✂️</span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: editStatus.color }}>{editStatus.label.toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Due: {shoot.editingDeadline || "N/A"}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CALENDAR VIEW */}
      {viewMode === "calendar" && (
        <ShootsCalendarView
          shoots={shoots}
          isDark={isDark}
          onSelectShoot={setSelectedShoot}
        />
      )}

      {/* Modals */}
      {showCreate && (
        <ScheduleShootModal
          projects={projects}
          users={users}
          isDark={isDark}
          onClose={() => setShowCreate(false)}
          onSave={(data) => { onCreateShoot(data); setShowCreate(false); }}
        />
      )}

      {selectedShoot && (
        <ShootDetailModal
          shoot={selectedShoot}
          users={users}
          projects={projects}
          isDark={isDark}
          onClose={() => setSelectedShoot(null)}
          onUpdate={(data) => { if (!data) onDeleteShoot(selectedShoot.id); else onUpdateShoot(data); setSelectedShoot(null); }}
          onCreateTask={onCreateTask}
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
const infoBlockStyle = { display: "flex", flexDirection: "column", gap: 6 };
