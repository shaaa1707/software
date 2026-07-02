import React, { useState } from 'react';

const avatarGradients = [
    "linear-gradient(135deg,#a06aff,#00ffe0)",
    "linear-gradient(135deg,#ff6eb4,#a06aff)",
    "linear-gradient(135deg,#ffe566,#ff6eb4)",
    "linear-gradient(135deg,#00ffe0,#ff6eb4)",
    "linear-gradient(135deg,#6adfff,#a06aff)",
];

function uid() { return "x" + Math.random().toString(36).slice(2, 9); }

export default function EditProjectModal({ project, users, onSave, onClose }) {
    const [form, setForm] = useState({ ...project });
    const [newMilestone, setNewMilestone] = useState({ title: "", date: "", status: "pending", note: "" });
    const [newEmp, setNewEmp] = useState({ name: "", role: "", update: "", hours: "" });
    const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

    function save() {
        onSave({ ...form, lastUpdated: new Date().toLocaleString("en-IN", { hour12: true, hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }) });
    }

    function addMilestone() {
        if (!newMilestone.title) return;
        setForm(p => ({ ...p, milestones: [...(p.milestones || []), { id: uid(), ...newMilestone }] }));
        setNewMilestone({ title: "", date: "", status: "pending", note: "" });
    }

    function removeMilestone(id) { setForm(p => ({ ...p, milestones: p.milestones.filter(m => m.id !== id) })); }

    function addEmp() {
        if (!newEmp.name) return;
        const matched = users.find(u => u.name === newEmp.name);
        const initials = newEmp.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

        setForm(p => ({
            ...p,
            assignedEmployees: [
                ...(p.assignedEmployees || []),
                {
                    id: matched?.id || uid(),
                    name: newEmp.name,
                    role: newEmp.role || matched?.role || "Employee",
                    initials: matched?.avatar || initials,
                    color: matched?.color || avatarGradients[Math.floor(Math.random() * avatarGradients.length)],
                    update: newEmp.update || "",
                    hours: newEmp.hours || "",
                    userId: matched?.id || null
                }
            ]
        }));
        setNewEmp({ name: "", role: "", update: "", hours: "" });
    }

    function quickAdd(u) {
        if (form.assignedEmployees?.some(e => e.userId === u.id || e.id === u.id)) return;
        const initials = u.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
        setForm(p => ({
            ...p,
            assignedEmployees: [
                ...(p.assignedEmployees || []),
                {
                    id: u.id,
                    name: u.name,
                    role: u.role || "Employee",
                    initials: u.avatar || initials,
                    color: u.color || avatarGradients[Math.floor(Math.random() * avatarGradients.length)],
                    update: "",
                    hours: "",
                    userId: u.id
                }
            ]
        }));
    }
    
    function removeEmp(id) {
        setForm(p => ({ ...p, assignedEmployees: p.assignedEmployees.filter(e => e.id !== id) }));
    }

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 24, paddingTop: 40, backdropFilter: "blur(8px)", overflowY: "auto" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 24, padding: 36, width: "100%", maxWidth: 680, marginBottom: 40 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>Edit Project</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer" }}>✕</button>
                </div>

                {/* Basic fields */}
                <div className="form-grid">
                    <div className="field-group" style={{ gridColumn: "1/-1" }}><label className="field-label">Project Title</label><input className="input-premium" value={form.title} onChange={e => f("title", e.target.value)} /></div>
                    <div className="field-group"><label className="field-label">Status</label>
                        <select className="input-premium" value={form.status} onChange={e => f("status", e.target.value)} style={{ appearance: "none" }}>
                            <option value="planning">Planning</option><option value="in_progress">In Progress</option><option value="review">In Review</option><option value="completed">Completed</option><option value="on_hold">On Hold</option>
                        </select>
                    </div>
                    <div className="field-group"><label className="field-label">Priority</label>
                        <select className="input-premium" value={form.priority} onChange={e => f("priority", e.target.value)} style={{ appearance: "none" }}>
                            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                        </select>
                    </div>
                    <div className="field-group"><label className="field-label">Progress %</label><input className="input-premium" type="number" min={0} max={100} value={form.progress} onChange={e => f("progress", Number(e.target.value))} /></div>
                    <div className="field-group"><label className="field-label">Budget</label><input className="input-premium" value={form.budget} onChange={e => f("budget", e.target.value)} /></div>
                    <div className="field-group"><label className="field-label">Start Date</label><input className="input-premium" type="date" value={form.startDate} onChange={e => f("startDate", e.target.value)} /></div>
                    <div className="field-group"><label className="field-label">Deadline</label><input className="input-premium" type="date" value={form.deadline} onChange={e => f("deadline", e.target.value)} /></div>
                    <div className="field-group" style={{ gridColumn: "1/-1" }}><label className="field-label">Description</label><input className="input-premium" value={form.description} onChange={e => f("description", e.target.value)} /></div>
                </div>

                {/* Milestones */}
                <div style={{ marginTop: 28, marginBottom: 12, fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)" }}>Milestones</div>
                {(form.milestones || []).map(m => (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                        <select style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: 11, cursor: "pointer", outline: "none", appearance: "none" }} value={m.status} onChange={e => setForm(p => ({ ...p, milestones: p.milestones.map(x => x.id === m.id ? { ...x, status: e.target.value } : x) }))}>
                            <option value="pending">Pending</option><option value="active">Active</option><option value="done">Done</option>
                        </select>
                        <span style={{ flex: 1, fontSize: 13 }}>{m.title}</span>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>{m.date}</span>
                        <button style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 10 }} onClick={() => removeMilestone(m.id)}>✕</button>
                    </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input className="input-premium" style={{ flex: 2, minWidth: 120, padding: 8, fontSize: 12 }} placeholder="Milestone title" value={newMilestone.title} onChange={e => setNewMilestone(p => ({ ...p, title: e.target.value }))} />
                    <input className="input-premium" style={{ flex: 1, minWidth: 100, padding: 8, fontSize: 12 }} type="date" value={newMilestone.date} onChange={e => setNewMilestone(p => ({ ...p, date: e.target.value }))} />
                    <input className="input-premium" style={{ flex: 2, minWidth: 140, padding: 8, fontSize: 12 }} placeholder="Note (optional)" value={newMilestone.note} onChange={e => setNewMilestone(p => ({ ...p, note: e.target.value }))} />
                    <button className="btn-premium" style={{ padding: "8px 16px", borderRadius: 8, fontSize: 12 }} onClick={addMilestone}>+ Add</button>
                </div>

                {/* Employees */}
                <div style={{ marginTop: 28, marginBottom: 12, fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--success)" }}>Assigned Employees</div>
                {(form.assignedEmployees || []).map(e => (
                    <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                        <div className="emp-av-sm" style={{ background: e.color, width: 30, height: 30, fontSize: 11 }}>{e.initials}</div>
                        <div style={{ flex: 1 }}>
                            <input
                                list="employee-names-list"
                                style={{ background: "transparent", border: "none", fontSize: 13, fontWeight: 600, color: "var(--text)", outline: "none", width: "100%" }}
                                value={e.name}
                                onChange={e2 => {
                                    const val = e2.target.value;
                                    const matched = users.find(u => u.name === val);
                                    setForm(p => ({
                                        ...p,
                                        assignedEmployees: p.assignedEmployees.map(x => x.id === e.id ? {
                                            ...x,
                                            name: val,
                                            role: matched?.role || x.role,
                                            userId: matched?.id || x.userId
                                        } : x)
                                    }));
                                }}
                            />
                            <input style={{ background: "transparent", border: "none", fontSize: 11, color: "var(--text-muted)", outline: "none", width: "100%" }} value={e.role} onChange={e2 => setForm(p => ({ ...p, assignedEmployees: p.assignedEmployees.map(x => x.id === e.id ? { ...x, role: e2.target.value } : x) }))} />
                        </div>
                        <input className="input-premium" style={{ flex: 2, fontSize: 12, padding: "6px 10px" }} placeholder="Today's update..." value={e.update} onChange={ev => setForm(p => ({ ...p, assignedEmployees: p.assignedEmployees.map(x => x.id === e.id ? { ...x, update: ev.target.value } : x) }))} />
                        <input className="input-premium" style={{ width: 80, fontSize: 12, padding: "6px 10px" }} placeholder="6h today" value={e.hours} onChange={ev => setForm(p => ({ ...p, assignedEmployees: p.assignedEmployees.map(x => x.id === e.id ? { ...x, hours: ev.target.value } : x) }))} />
                        <button style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 10 }} onClick={() => removeEmp(e.id)}>✕</button>
                    </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                        className="input-premium"
                        list="employee-names-list"
                        style={{ flex: 2, minWidth: 120, padding: 8, fontSize: 12 }}
                        placeholder="Employee name"
                        value={newEmp.name}
                        onChange={e => {
                            const val = e.target.value;
                            const matched = users.find(u => u.name === val);
                            setNewEmp(p => ({ ...p, name: val, role: matched?.role || p.role }));
                        }}
                    />
                    <datalist id="employee-names-list">
                        {users.filter(u => !['client', 'owner'].includes(u.role)).map(u => (
                            <option key={u.id} value={u.name}>{u.role}</option>
                        ))}
                    </datalist>
                    <input className="input-premium" style={{ flex: 1, minWidth: 100, padding: 8, fontSize: 12 }} placeholder="Role" value={newEmp.role} onChange={e => setNewEmp(p => ({ ...p, role: e.target.value }))} />
                    <input className="input-premium" style={{ flex: 3, minWidth: 160, padding: 8, fontSize: 12 }} placeholder="Today's update" value={newEmp.update} onChange={e => setNewEmp(p => ({ ...p, update: e.target.value }))} />
                    <input className="input-premium" style={{ width: 80, padding: 8, fontSize: 12 }} placeholder="Hours" value={newEmp.hours} onChange={e => setNewEmp(p => ({ ...p, hours: e.target.value }))} />
                    <button className="btn-premium" style={{ padding: "8px 16px", borderRadius: 8, fontSize: 12 }} onClick={addEmp}>+ Add</button>
                </div>

                <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--accent)", letterSpacing: 1.5, fontWeight: 800 }}>QUICK-ADD TEAM MEMBERS</div>
                        <div style={{ fontSize: 9, color: "var(--text-muted)" }}>{users.filter(u => u.role !== "client").length} Available</div>
                    </div>
                    <div style={{ background: "rgba(0,0,0,0.15)", borderRadius: 16, padding: 12, border: "1px solid var(--border)" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, maxHeight: 150, overflowY: "auto", padding: 4 }}>
                            {users.filter(u => u.role !== "client").length === 0 ? (
                                <div style={{ fontSize: 11, color: "var(--text-muted)", padding: 10, textAlign: "center", width: "100%" }}>
                                    No employees found in the system. Please register them in the "Team" or "Register" tab first.
                                </div>
                            ) : (
                                users.filter(u => u.role !== "client").map(u => {
                                    const isAssigned = form.assignedEmployees?.some(e => (e.userId === u.id || e.id === u.id) || e.name === u.name);
                                    return (
                                        <button
                                            key={u.id}
                                            onClick={() => quickAdd(u)}
                                            disabled={isAssigned}
                                            title={isAssigned ? "Already assigned" : `Add ${u.name}`}
                                            style={{
                                                padding: "9px 14px",
                                                background: isAssigned ? "rgba(255,255,255,0.03)" : "rgba(99, 102, 241, 0.1)",
                                                borderRadius: 20,
                                                fontSize: 11,
                                                fontWeight: 600,
                                                cursor: isAssigned ? "default" : "pointer",
                                                border: isAssigned ? "1px solid transparent" : "1px solid var(--accent)",
                                                color: isAssigned ? "var(--text-muted)" : "var(--text)",
                                                opacity: isAssigned ? 0.6 : 1,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 6,
                                                transition: "all 0.2s"
                                            }}
                                        >
                                            <span style={{ width: 18, height: 18, borderRadius: "50%", background: "var(--accent)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8 }}>{u.avatar || u.name[0]}</span>
                                            <span>{u.name}</span>
                                            {!isAssigned && <span style={{ color: "var(--success)" }}>+</span>}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                <div className="form-actions" style={{ marginTop: 28, display: "flex", gap: 10 }}>
                    <button className="btn-premium" onClick={save}>Save Changes</button>
                    <button className="btn-ghost" onClick={onClose} style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-muted)", cursor: "pointer", fontWeight: 600 }}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
