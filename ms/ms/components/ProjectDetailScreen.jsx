import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { styles } from '../styles';
import CreateTaskModal from "./CreateTaskModal";

function uid() { return "x" + Math.random().toString(36).slice(2, 9); }
const avatarGradients = [
    "linear-gradient(135deg,#a06aff,#00ffe0)",
    "linear-gradient(135deg,#ff6eb4,#a06aff)",
    "linear-gradient(135deg,#ffe566,#ff6eb4)",
    "linear-gradient(135deg,#00ffe0,#ff6eb4)",
    "linear-gradient(135deg,#6adfff,#a06aff)",
];

function Modal({ title, onClose, children, isDark }) {
    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "5vh", zIndex: 6000, backdropFilter: "blur(8px)", paddingLeft: 20, paddingRight: 20, paddingBottom: 20 }} onClick={onClose}>
            <div style={{ background: "var(--modal-bg)", padding: "32px", borderRadius: 28, width: "100%", maxWidth: 500, maxHeight: "90vh", overflowY: "auto", overflowX: "hidden", position: "relative", boxShadow: "var(--shadow-xl)", border: "1px solid var(--modal-border)" }} onClick={e => e.stopPropagation()} className="scale-in custom-scrollbar">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                    <div style={{ fontSize: 24, fontWeight: 900, color: "var(--text)", letterSpacing: -0.5, paddingRight: 40, flexShrink: 0 }}>{title}</div>
                    <button style={{ background: "none", border: "none", fontSize: 28, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 }} onClick={onClose}>×</button>
                </div>
                <div>{children}</div>
            </div>
        </div>
    );
}

function EditProjectModal({ project, users, onSave, onClose }) {
    const [form, setForm] = useState({ ...project });
    const [newMilestone, setNewMilestone] = useState({ title: "", date: "", status: "pending", note: "" });
    const [newEmp, setNewEmp] = useState({ name: "", role: "", update: "", hours: "" });
    const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

    function save() {
        onSave({ ...form, lastUpdated: new Date().toLocaleString("en-IN", { hour12: true, hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }) });
        onClose();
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
                    userId: u.id
                }
            ]
        }));
    }

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 3000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 24, paddingTop: 40, backdropFilter: "blur(8px)", overflowY: "auto" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 24, padding: 36, width: "100%", maxWidth: 680, marginBottom: 40 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>Edit Project</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer" }}>✕</button>
                </div>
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
                    <div style={{ gridColumn: "1/-1" }} className="field-group"><label className="field-label">Client Name</label><input className="input-premium" value={form.clientName || ""} onChange={e => f("clientName", e.target.value)} /></div>
                    <div style={{ gridColumn: "1/-1" }} className="field-group"><label className="field-label">Description</label><input className="input-premium" value={form.description} onChange={e => f("description", e.target.value)} /></div>
                </div>

                <div style={{ marginTop: 28, marginBottom: 12, fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)" }}>Milestones</div>
                {(form.milestones || []).map(m => (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                        <select style={{ background: "transparent", border: "none", fontSize: 11, color: "var(--text-muted)", outline: "none", cursor: "pointer" }} value={m.status} onChange={e => setForm(p => ({ ...p, milestones: p.milestones.map(x => x.id === m.id ? { ...x, status: e.target.value } : x) }))}>
                            <option value="pending">Pending</option><option value="active">Active</option><option value="done">Done</option>
                        </select>
                        <input style={{ flex: 1, background: "transparent", border: "none", fontSize: 13, color: "var(--text)", outline: "none", borderBottom: "1px dashed rgba(255,255,255,0.1)" }} value={m.title} onChange={e => setForm(p => ({ ...p, milestones: p.milestones.map(x => x.id === m.id ? { ...x, title: e.target.value } : x) }))} />
                        <input style={{ width: 90, background: "transparent", border: "none", fontSize: 11, color: "var(--text-muted)", outline: "none" }} type="date" value={m.date} onChange={e => setForm(p => ({ ...p, milestones: p.milestones.map(x => x.id === m.id ? { ...x, date: e.target.value } : x) }))} />
                        <button style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 10 }} onClick={() => removeMilestone(m.id)}>✕</button>
                    </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input className="input-premium" style={{ flex: 2, minWidth: 120, padding: 8, fontSize: 12 }} placeholder="Milestone title" value={newMilestone.title} onChange={e => setNewMilestone(p => ({ ...p, title: e.target.value }))} />
                    <input className="input-premium" style={{ flex: 1, minWidth: 100, padding: 8, fontSize: 12 }} type="date" value={newMilestone.date} onChange={e => setNewMilestone(p => ({ ...p, date: e.target.value }))} />
                    <button className="btn-premium" style={{ padding: "8px 16px", borderRadius: 8, fontSize: 12 }} onClick={addMilestone}>+ Add</button>
                </div>

                <div style={{ marginTop: 28, marginBottom: 12, fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--success)" }}>Assigned Employees</div>
                {(form.assignedEmployees || []).map(e => (
                    <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                        <div style={{ background: e.color, width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>{e.initials}</div>
                        <div style={{ flex: 1 }}>
                            <input
                                list="employee-names-project"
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
                        <button style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 10 }} onClick={() => removeEmp(e.id)}>✕</button>
                    </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                        className="input-premium"
                        list="employee-names-project"
                        style={{ flex: 2, minWidth: 120, padding: 8, fontSize: 12 }}
                        placeholder="Employee name"
                        value={newEmp.name}
                        onChange={e => {
                            const val = e.target.value;
                            const matched = users.find(u => u.name === val);
                            setNewEmp(p => ({ ...p, name: val, role: matched?.role || p.role }));
                        }}
                    />
                    <datalist id="employee-names-project">
                        {users.filter(u => u.role === "user" || u.role === "admin").map(u => (
                            <option key={u.id} value={u.name}>{u.role}</option>
                        ))}
                    </datalist>
                    <input className="input-premium" style={{ flex: 1, minWidth: 100, padding: 8, fontSize: 12 }} placeholder="Role" value={newEmp.role} onChange={e => setNewEmp(p => ({ ...p, role: e.target.value }))} />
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
                                                padding: "8px 14px",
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

function TaskEditModal({ task, users, onClose, onUpdate, isDark, taskTemplates }) {
    const [form, setForm] = useState({ ...task });
    const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

    const save = () => {
        if (!form.title.trim()) return alert("Task title is required");
        if (!form.assignedTo) return alert("Assignee is required");
        if (!form.due) return alert("Due date is required");
        if (!form.status) return alert("Status is required");
        if (!form.desc || form.desc.length < 50) return alert(`Description must be at least 50 characters. Current: ${form.desc?.length || 0}`);
        
        onUpdate(form);
        onClose();
    };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, backdropFilter: "blur(4px)" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 24, padding: 32, width: "100%", maxWidth: 500 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>Edit Task</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer" }}>✕</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div className="field-group">
                        <label className="field-label">Task Title</label>
                        <input className="input-premium" list="task-titles-edit" style={{ width: "100%", boxSizing: "border-box" }} placeholder="Title" value={form.title} onChange={e => f("title", e.target.value)} />
                        <datalist id="task-titles-edit">
                            {(taskTemplates || []).map(t => <option key={t.id} value={t.title} />)}
                        </datalist>
                    </div>
                    <div className="field-group">
                        <label className="field-label">Description</label>
                        <textarea className="input-premium" style={{ width: "100%", height: 80, boxSizing: "border-box", resize: "none" }} placeholder="Details..." value={form.desc} onChange={e => f("desc", e.target.value)} />
                    </div>
                    <div className="field-group">
                        <label className="field-label">Assign To</label>
                        <select className="input-premium" style={{ width: "100%" }} value={form.assignedTo} onChange={e => f("assignedTo", e.target.value)}>
                            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <div className="field-group">
                            <label className="field-label">Priority</label>
                            <select className="input-premium" style={{ width: "100%" }} value={form.priority} onChange={e => f("priority", e.target.value)}>
                                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                            </select>
                        </div>
                        <div className="field-group">
                            <label className="field-label">Due Date</label>
                            <input className="input-premium" style={{ width: "100%", boxSizing: "border-box" }} type="date" value={form.due} onChange={e => f("due", e.target.value)} />
                        </div>
                    </div>
                    <button className="btn-premium" style={{ width: "100%", marginTop: 12 }} onClick={save}>SAVE TASK</button>
                    <button className="btn-ghost" style={{ width: "100%" }} onClick={onClose}>Discard</button>
                </div>
            </div>
        </div>
    );
}

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function ProjectDetailScreen() {
    const { currentUser, isDark, settings } = useApp();
    const { projects, users, tasks, finance, projectTemplates: taskTemplates } = useData();
    const { 
        createTask: onCreateTask, 
        updateProject: onUpdateProject, 
        onUpdateTask 
    } = useActions();
    
    const { id } = useParams();
    const navigate = useNavigate();
    const onBack = () => navigate(-1);

    const [showCreateTask, setShowCreateTask] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editTask, setEditTask] = useState(null);

    const [taskForm, setTaskForm] = useState({
        title: "",
        desc: "",
        assignedTo: "",
        priority: "medium",
        due: new Date().toISOString().split('T')[0],
        allocatedTime: 1,
        status: "todo"
    });

    const project = projects.find(p => p.id === id);

    if (!project) {
        return (
            <div style={{ padding: 40, textAlign: "center" }}>
                <h2 style={{ color: "var(--error)" }}>Project Not Found</h2>
                <button className="btn-premium" onClick={onBack}>Go Back</button>
            </div>
        );
    }

    const isAdmin = ['admin', 'owner'].includes(currentUser?.role);
    const canCreateTask = isAdmin || currentUser?.teamRole === 'team_leader';
    const projectTasks = tasks.filter(t => t.projectId === project.id || t.project === project.title);
    const completedTasks = projectTasks.filter(t => t.status === 'completed' || t.status === 'done').length;

    const projectExpenses = (finance || []).filter(f => f.projectId === project.id);
    const totalSpent = projectExpenses.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const budgetValue = parseFloat(String(project.budget || "0").replace(/[^0-9.]/g, '')) || 0;
    const remainingBudget = budgetValue - totalSpent;

    const handleCreateTask = (taskData) => {
        onCreateTask({ ...taskData, project: project.title, projectId: project.id });
        setShowCreateTask(false);
    };

    return (
        <div style={{ padding: "32px 24px", maxWidth: 1200, margin: "0 auto" }} className="fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <button onClick={onBack} style={{ ...styles.inlineBackBtn, fontSize: 24 }}>←</button>
                    <div>
                        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 28, margin: 0 }}>{project.title}</h2>
                        <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>Client: <span style={{ color: "var(--accent)", fontWeight: 700 }}>{project.clientName}</span></div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {isAdmin && (
                        <button
                            onClick={() => setShowEditModal(true)}
                            style={{ background: "rgba(16, 185, 129, 0.1)", color: "var(--success)", border: "1px solid var(--success)", borderRadius: 16, padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
                        >
                            <span>✏️</span> Edit Project
                        </button>
                    )}
                    <button
                        onClick={() => navigate('/chat', { state: { channelId: project.id } })}
                        style={{ background: "rgba(99, 102, 241, 0.1)", color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: 16, padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
                    >
                        <span>💬</span> Project Discussion
                    </button>
                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1 }}>PROJECT ID</div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text)" }}>#{project.id}</div>
                    </div>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20, marginBottom: 32 }}>
                <div className="premium-card" style={{ padding: 24, display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(16, 185, 129, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>📈</div>
                    <div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1 }}>PROGRESS</div>
                        <div style={{ fontSize: 24, fontWeight: 900, color: "var(--success)" }}>{project.progress}%</div>
                    </div>
                </div>
                <div className="premium-card" style={{ padding: 24, display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(99, 102, 241, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>💰</div>
                    <div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1 }}>SPENT vs BUDGET</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: totalSpent > budgetValue ? "var(--error)" : "var(--accent)" }}>
                            ${totalSpent.toLocaleString()} / <span style={{ opacity: 0.6 }}>${budgetValue.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
                <div className="premium-card" style={{ padding: 24, display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: totalSpent > budgetValue ? "rgba(239, 68, 68, 0.1)" : "rgba(245, 158, 11, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>⚖️</div>
                    <div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1 }}>REMAINING</div>
                        <div style={{ fontSize: 24, fontWeight: 900, color: remainingBudget < 0 ? "var(--error)" : "var(--warning)" }}>
                            ${remainingBudget.toLocaleString()}
                        </div>
                    </div>
                </div>
            </div>

            {/* Financial Alert */}
            {totalSpent > budgetValue && budgetValue > 0 && (
                <div className="fade-in" style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", padding: 16, borderRadius: 16, marginBottom: 32, border: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", alignItems: "center", gap: 16, fontWeight: 800 }}>
                    <span style={{ fontSize: 24 }}>⚠️</span>
                    <div>
                        <div>BUDGET OVERRUN DETECTED</div>
                        <div style={{ fontSize: 12, opacity: 0.8, fontWeight: 400 }}>This project has exceeded its allocated budget by ${ (totalSpent - budgetValue).toLocaleString() }.</div>
                    </div>
                </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24, flexWrap: "wrap" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                    <div className="premium-card" style={{ padding: 32 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent)", letterSpacing: 2, marginBottom: 16 }}>PROJECT SCOPE</div>
                        <p style={{ color: "var(--text-muted)", lineHeight: 1.8, fontSize: 15, margin: 0 }}>{project.description || "No detailed description provided for this project."}</p>
                    </div>

                    <div className="premium-card" style={{ padding: 32 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent)", letterSpacing: 2 }}>FINANCIAL HISTORY</div>
                            <span className="badge badge-blue">{projectExpenses.length} TRANSACTIONS</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {projectExpenses.length === 0 ? (
                                <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 20, fontSize: 13 }}>No expenses linked to this project.</div>
                            ) : (
                                projectExpenses.map(f => (
                                    <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "var(--surface-2)", borderRadius: 12, border: "1px solid var(--border)" }}>
                                        <div>
                                            <div style={{ fontSize: 14, fontWeight: 700 }}>{f.desc}</div>
                                            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.date} · {f.category}</div>
                                        </div>
                                        <div style={{ fontWeight: 800, color: "var(--error)" }}>-${f.amount.toLocaleString()}</div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="premium-card" style={{ padding: 32 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent)", letterSpacing: 2 }}>KEY MILESTONES</div>
                            <span className="badge badge-purple">{project.milestones?.length || 0} PHASES</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {(project.milestones || []).map((m, idx) => (
                                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 20, padding: 16, background: "var(--surface-2)", borderRadius: 16, border: "1px solid var(--border)" }}>
                                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: m.status === 'done' ? 'var(--success)' : 'var(--surface-2)', display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14, fontWeight: 800 }}>
                                        {m.status === 'done' ? "✓" : idx + 1}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 14, fontWeight: 800, color: m.status === 'done' ? 'var(--text-muted)' : 'var(--text)' }}>{m.title}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{m.date}</div>
                                    </div>
                                    <span className={`badge ${m.status === 'done' ? 'badge-green' : m.status === 'active' ? 'badge-blue' : 'badge-ghost'}`} style={{ fontSize: 9 }}>{m.status.toUpperCase()}</span>
                                </div>
                            ))}
                            {(!project.milestones || project.milestones.length === 0) && (
                                <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 20, fontSize: 13 }}>No milestones defined for this project.</div>
                            )}
                        </div>
                    </div>

                    <div className="premium-card" style={{ padding: 32 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent)", letterSpacing: 2 }}>PROJECT TASKS</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                                <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>{completedTasks}/{projectTasks.length} COMPLETED</div>
                                {canCreateTask && (
                                    <button
                                        onClick={() => setShowCreateTask(true)}
                                        style={{ background: "var(--success)", color: "#fff", border: "none", borderRadius: 12, padding: "8px 16px", fontSize: 11, fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 10px rgba(16, 185, 129, 0.3)", display: "flex", alignItems: "center", gap: 6 }}
                                    >
                                        <span>+</span> ASSIGN TASK
                                    </button>
                                )}
                            </div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {projectTasks.map(t => (
                                <div key={t.id} style={{ padding: 16, background: "var(--surface-2)", borderRadius: 12, borderLeft: `4px solid ${t.priority === 'high' ? 'var(--error)' : 'var(--info)'}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 14, fontWeight: 700 }}>{t.title}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Due: {t.due} | Assigned to: {users.find(u => u.id === t.assignedTo)?.name || "Unassigned"}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <span className={`badge ${t.status === 'completed' || t.status === 'done' ? 'badge-green' : t.status === 'in_progress' ? 'badge-blue' : t.status === 'blocked' ? 'badge-red' : 'badge-yellow'}`} style={{ fontSize: 10, fontWeight: 800 }}>
                                            {(t.status || 'pending').toUpperCase()}
                                        </span>
                                        {t.status !== 'completed' && t.status !== 'done' ? (
                                            <button 
                                                onClick={() => onUpdateTask({ ...t, status: "completed", completedAt: new Date().toISOString() })}
                                                style={{ background: "rgba(16, 185, 129, 0.1)", color: "var(--success)", border: "1px solid var(--success)", borderRadius: 8, padding: "4px 8px", fontSize: 10, fontWeight: 700, cursor: "pointer" }}
                                            >
                                                Mark Complete ✓
                                            </button>
                                        ) : (
                                            <button 
                                                onClick={() => onUpdateTask({ ...t, status: "pending", completedAt: null })}
                                                style={{ background: "rgba(99, 102, 241, 0.1)", color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: 8, padding: "4px 8px", fontSize: 10, fontWeight: 700, cursor: "pointer" }}
                                            >
                                                Reopen
                                            </button>
                                        )}
                                        {isAdmin && <button onClick={() => setEditTask(t)} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 14 }}>✏️</button>}
                                    </div>
                                </div>
                            ))}
                            {projectTasks.length === 0 && <div style={{ color: "var(--text-muted)", textAlign: "center", padding: 20, fontSize: 13 }}>No tasks specifically linked to this project name.</div>}
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                    <div className="premium-card" style={{ padding: 32 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "var(--success)", letterSpacing: 2, marginBottom: 24 }}>PROJECT TEAM</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                            {(project.assignedEmployees || []).map(e => (
                                <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 16, cursor: "pointer" }} onClick={() => navigate("/", { state: { tab: "performance", userId: e.userId || e.id } })}>
                                    <div style={{ ...styles.avatar, background: e.color, width: 44, height: 44 }}>{e.initials}</div>
                                    <div>
                                        <div style={{ fontSize: 14, fontWeight: 800 }}>{e.name}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{e.role}</div>
                                    </div>
                                </div>
                            ))}
                            {(!project.assignedEmployees || project.assignedEmployees.length === 0) && (
                                <div style={{ color: "var(--text-muted)", fontSize: 13 }}>No team members assigned yet.</div>
                            )}
                        </div>
                    </div>

                    <div className="premium-card" style={{ padding: 32, background: "var(--accent-gradient)", color: "#fff" }}>
                        <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 2, marginBottom: 20, opacity: 0.9 }}>QUICK SUMMARY</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                <span style={{ opacity: 0.8 }}>Start Date:</span>
                                <strong>{project.startDate}</strong>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                <span style={{ opacity: 0.8 }}>Expected End:</span>
                                <strong>{project.deadline}</strong>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                <span style={{ opacity: 0.8 }}>Last Updated:</span>
                                <strong>{project.lastUpdated}</strong>
                            </div>
                            <div style={{ height: 1, background: "rgba(255,255,255,0.2)", margin: "8px 0" }} />
                            <div style={{ textAlign: "center" }}>
                                <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 8 }}>OVERALL HEALTH</div>
                                <div style={{ fontSize: 24, fontWeight: 900 }}>STABLE</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showCreateTask && (
                <CreateTaskModal 
                    currentUser={currentUser}
                    users={users}
                    projects={projects}
                    preselectedProjectId={project.id}
                    onClose={() => setShowCreateTask(false)}
                    onCreate={handleCreateTask}
                    isDark={isDark}
                />
            )}

            {showEditModal && <EditProjectModal project={project} users={users} onSave={onUpdateProject} onClose={() => setShowEditModal(false)} />}
            {editTask && <TaskEditModal task={editTask} users={users} taskTemplates={taskTemplates} onClose={() => setEditTask(null)} onUpdate={onUpdateTask} isDark={isDark} />}
            <div style={{ height: 100 }} />
        </div>
    );
}
