import React, { useState } from 'react';

export default function CreateProjectModal({ clients, users, projectTemplates, onSave, onClose }) {
    const today = new Date().toISOString().split('T')[0];

    const [form, setForm] = useState({ 
        title: "", 
        type: "", 
        priority: "Medium", 
        description: "", 
        tags: [], 
        clientId: "", 
        leadId: "", 
        teamMembers: [], 
        startDate: today, 
        deadline: "", 
        estimatedHours: "", 
        budget: "", 
        milestones: [] 
    });

    const [tagInput, setTagInput] = useState("");
    const [milestoneInput, setMilestoneInput] = useState({ title: "", date: "" });
    const [errors, setErrors] = useState({});

    const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

    const handleTagKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const val = tagInput.trim().replace(/,$/, '');
            if (val && !form.tags.includes(val)) {
                f("tags", [...form.tags, val]);
            }
            setTagInput("");
        }
    };

    const removeTag = (tag) => {
        f("tags", form.tags.filter(t => t !== tag));
    };

    const toggleTeamMember = (u) => {
        const isSelected = form.teamMembers.some(m => m.id === u.id);
        if (isSelected) {
            f("teamMembers", form.teamMembers.filter(m => m.id !== u.id));
        } else {
            f("teamMembers", [...form.teamMembers, { id: u.id, name: u.name }]);
        }
    };

    const addMilestone = () => {
        if (!milestoneInput.title || !milestoneInput.date) return;
        if (form.milestones.length >= 6) return alert("Maximum 6 milestones allowed.");
        f("milestones", [...form.milestones, { title: milestoneInput.title, dueDate: milestoneInput.date, done: false }]);
        setMilestoneInput({ title: "", date: "" });
    };

    const removeMilestone = (idx) => {
        f("milestones", form.milestones.filter((_, i) => i !== idx));
    };

    const handleSave = () => {
        const newErrors = {};
        if (!form.title.trim()) newErrors.title = true;
        if (!form.type) newErrors.type = true;
        if (!form.leadId) newErrors.leadId = true;
        if (!form.startDate) newErrors.startDate = true;
        if (!form.deadline) newErrors.deadline = true;
        
        if (form.startDate && form.deadline && new Date(form.deadline) <= new Date(form.startDate)) {
            newErrors.deadline = "Deadline must be after start date";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            if (!form.leadId && form.teamMembers.length === 0) {
                alert("⚠ Please assign a project lead or team members.");
            }
            return;
        }

        const selectedClient = clients.find(c => c.id === form.clientId);
        const selectedLead = users.find(u => u.id === form.leadId);
        const selectedTemplate = projectTemplates.find(t => t.id === form.templateId);

        const newProject = {
            id: crypto.randomUUID(),
            title: form.title,
            type: form.type,
            priority: form.priority,
            description: form.description,
            tags: form.tags,
            clientId: form.clientId || null,
            clientName: selectedClient ? (selectedClient.companyName || selectedClient.name) : null,
            leadId: form.leadId,
            leadName: selectedLead ? selectedLead.name : "",
            teamMembers: form.teamMembers,
            startDate: form.startDate,
            deadline: form.deadline,
            estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
            budget: form.budget ? Number(form.budget.replace(/[^0-9.-]+/g,"")) : null,
            milestones: form.milestones,
            status: "planning",
            progress: 0,
            categories: form.categories || [],
            templateTasks: selectedTemplate ? selectedTemplate.tasks : []
        };

        onSave(newProject);
    };

    const isTightDeadline = form.startDate && form.deadline && 
        (new Date(form.deadline) - new Date()) < 3 * 24 * 60 * 60 * 1000 && 
        new Date(form.deadline) > new Date(form.startDate);

    const projectTypes = ["💻 Web Dev", "🎨 Design", "📱 Mobile", "📣 Marketing", "🧾 Consulting", "📦 Other"];
    const priorities = [
        { label: "🟢 Low", value: "Low", color: "#10b981" },
        { label: "🟡 Medium", value: "Medium", color: "#f59e0b" },
        { label: "🔴 High", value: "High", color: "#ef4444" },
        { label: "🚨 Critical", value: "Critical", color: "#b91c1c" }
    ];

    const employees = users.filter(u => u.role !== "client");
    const activeLead = users.find(u => u.id === form.leadId);
    const activeClient = clients.find(c => c.id === form.clientId);

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, backdropFilter: "blur(8px)" }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, width: "100%", maxWidth: 880, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)" }}>
                {/* Header */}
                <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg)" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--text)" }}>Create New Project</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer", padding: 4 }}>✕</button>
                </div>

                {/* Body Split */}
                <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                    
                    {/* Left Form Area */}
                    <div style={{ flex: "0 0 65%", overflowY: "auto", padding: 24, paddingRight: 32, borderRight: "1px solid var(--border)" }}>
                        
                        {/* SECTION 1: PROJECT BASICS */}
                        <div style={{ marginBottom: 32 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 1 — PROJECT BASICS</div>
                            
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Use Template <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></label>
                                <select 
                                    className="input-premium"
                                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                    value={form.templateId || ""}
                                    onChange={e => {
                                        const tpl = projectTemplates.find(t => t.id === e.target.value);
                                        if (tpl) {
                                            setForm(prev => ({
                                                ...prev,
                                                templateId: tpl.id,
                                                title: tpl.name || prev.title,
                                                description: tpl.description || prev.description,
                                                categories: tpl.categories || []
                                            }));
                                        } else {
                                            f("templateId", "");
                                        }
                                    }}
                                >
                                    <option value="">-- Select Template --</option>
                                    {projectTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </select>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Project Name *</label>
                                <input 
                                    className={errors.title ? "input-premium error-shake" : "input-premium"}
                                    style={{ width: "100%", padding: "8px 12px", border: errors.title ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                    placeholder="e.g. Website Redesign for Acme Corp"
                                    value={form.title}
                                    onChange={e => { f("title", e.target.value); setErrors(prev => ({...prev, title: false})) }}
                                />
                            </div>

                            <div style={{ marginBottom: 16, border: errors.type ? "1px dashed var(--error)" : "none", padding: errors.type ? 8 : 0, borderRadius: 8 }} className={errors.type ? "error-shake" : ""}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Project Type *</label>
                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    {projectTypes.map(pt => (
                                        <div 
                                            key={pt} 
                                            onClick={() => { f("type", pt); setErrors(prev => ({...prev, type: false})) }}
                                            style={{ 
                                                padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", userSelect: "none", transition: "all 0.2s",
                                                background: form.type === pt ? "#2b9bdb" : "transparent",
                                                color: form.type === pt ? "#fff" : "var(--text-muted)",
                                                border: form.type === pt ? "1px solid #2b9bdb" : "1px solid #dde1e7"
                                            }}>
                                            {pt}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Priority *</label>
                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    {priorities.map(pr => (
                                        <div 
                                            key={pr.value} 
                                            onClick={() => f("priority", pr.value)}
                                            style={{ 
                                                padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", userSelect: "none", transition: "all 0.2s",
                                                background: form.priority === pr.value ? pr.color : "transparent",
                                                color: form.priority === pr.value ? "#fff" : "var(--text-muted)",
                                                border: form.priority === pr.value ? `1px solid ${pr.color}` : "1px solid #dde1e7"
                                            }}>
                                            {pr.label}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Description / Brief <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Recommended)</span></label>
                                <textarea 
                                    className="input-premium"
                                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, resize: "vertical", minHeight: 60, outline: "none" }}
                                    rows={3}
                                    placeholder="What is this project about? Goals, deliverables, context..."
                                    value={form.description}
                                    onChange={e => f("description", e.target.value)}
                                />
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Tags</label>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                                    {form.tags.map(tag => (
                                        <div key={tag} style={{ background: "var(--surface-2)", border: "1px solid #dde1e7", padding: "2px 8px", borderRadius: 12, fontSize: 11, display: "flex", alignItems: "center", gap: 6 }}>
                                            {tag} <span onClick={() => removeTag(tag)} style={{ cursor: "pointer", opacity: 0.5 }}>✕</span>
                                        </div>
                                    ))}
                                </div>
                                <input 
                                    className="input-premium"
                                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                    placeholder="e.g. urgent, revision, Q2 (Press Enter to add)"
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyDown={handleTagKeyDown}
                                />
                            </div>
                        </div>

                        {/* SECTION 2: TEAM & CLIENT */}
                        <div style={{ marginBottom: 32 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 2 — TEAM & CLIENT</div>
                            
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Client <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></label>
                                {activeClient ? (
                                    <div style={{ display: "inline-flex", background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)", padding: "4px 10px", borderRadius: 16, fontSize: 12, fontWeight: 600, alignItems: "center", gap: 8 }}>
                                        {activeClient.name} {activeClient.companyName ? `(${activeClient.companyName})` : ""}
                                        <span onClick={() => f("clientId", "")} style={{ cursor: "pointer", opacity: 0.7 }}>✕</span>
                                    </div>
                                ) : (
                                    <select 
                                        className="input-premium"
                                        style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                        value={form.clientId}
                                        onChange={e => f("clientId", e.target.value)}
                                    >
                                        <option value="">-- Search & Select Client --</option>
                                        {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.companyName ? `(${c.companyName})` : ''}</option>)}
                                    </select>
                                )}
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Project Lead *</label>
                                <select 
                                    className={errors.leadId ? "input-premium error-shake" : "input-premium"}
                                    style={{ width: "100%", padding: "8px 12px", border: errors.leadId ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                    value={form.leadId}
                                    onChange={e => { f("leadId", e.target.value); setErrors(prev => ({...prev, leadId: false})) }}
                                >
                                    <option value="">-- Assign Lead --</option>
                                    {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.role || 'Employee'})</option>)}
                                </select>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>
                                    <span>Team Members <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>
                                    {form.teamMembers.length > 0 && <span style={{ color: "#2b9bdb", fontSize: 11 }}>{form.teamMembers.length} selected</span>}
                                </label>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                    {employees.map(emp => {
                                        const isSel = form.teamMembers.some(m => m.id === emp.id);
                                        const initials = emp.name ? emp.name.substring(0,2).toUpperCase() : "U";
                                        
                                        let hash = 0; for(let i=0; i<initials.length; i++) hash = initials.charCodeAt(i) + ((hash<<5)-hash);
                                        const color = "#" + "00000".substring(0, 6 - (hash & 0x00FFFFFF).toString(16).length) + (hash & 0x00FFFFFF).toString(16);

                                        return (
                                            <div 
                                                key={emp.id} 
                                                onClick={() => toggleTeamMember(emp)}
                                                title={emp.name}
                                                style={{ 
                                                    width: 32, height: 32, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", 
                                                    fontSize: 12, fontWeight: 700, color: "#fff", cursor: "pointer",
                                                    background: color,
                                                    border: isSel ? "2px solid #2b9bdb" : "2px solid transparent",
                                                    boxShadow: isSel ? "0 0 0 2px var(--bg) inset" : "none",
                                                    opacity: isSel ? 1 : 0.4,
                                                    transition: "all 0.1s"
                                                }}
                                            >
                                                {initials}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* SECTION 3: TIMELINE & SCOPE */}
                        <div style={{ marginBottom: 16 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 3 — TIMELINE & SCOPE</div>
                            
                            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Start Date *</label>
                                    <input 
                                        type="date"
                                        className={errors.startDate ? "input-premium error-shake" : "input-premium"}
                                        style={{ width: "100%", padding: "8px 12px", border: errors.startDate ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                        value={form.startDate}
                                        onChange={e => { f("startDate", e.target.value); setErrors(p=>({...p, startDate: false})) }}
                                    />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Deadline *</label>
                                    <input 
                                        type="date"
                                        className={errors.deadline ? "input-premium error-shake" : "input-premium"}
                                        style={{ width: "100%", padding: "8px 12px", border: errors.deadline ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                        value={form.deadline}
                                        onChange={e => { f("deadline", e.target.value); setErrors(p=>({...p, deadline: false})) }}
                                    />
                                    {errors.deadline && <div style={{ color: "var(--error)", fontSize: 10, marginTop: 4 }}>{errors.deadline}</div>}
                                    {isTightDeadline && <div style={{ color: "#f59e0b", fontSize: 10, marginTop: 4 }}>⚠ Very tight deadline</div>}
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Est. Hours</label>
                                    <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4 }}>Total hours for team</div>
                                    <input 
                                        type="number"
                                        className="input-premium"
                                        placeholder="e.g. 40"
                                        style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                        value={form.estimatedHours}
                                        onChange={e => f("estimatedHours", e.target.value)}
                                    />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Budget <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></label>
                                    <div style={{ position: "relative", marginTop: 18 }}>
                                        <span style={{ position: "absolute", left: 12, top: 9, fontSize: 13, color: "var(--text-muted)" }}>$</span>
                                        <input 
                                            className="input-premium"
                                            placeholder="e.g. 5000"
                                            style={{ width: "100%", padding: "8px 12px 8px 24px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                            value={form.budget}
                                            onChange={e => f("budget", e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, marginBottom: 8, color: "var(--text)" }}>
                                    <span>Key Milestones <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>
                                    <button onClick={addMilestone} disabled={!milestoneInput.title || !milestoneInput.date} style={{ background: "none", border: "none", color: "#2b9bdb", fontSize: 12, fontWeight: 700, cursor: (!milestoneInput.title || !milestoneInput.date) ? "default" : "pointer", opacity: (!milestoneInput.title || !milestoneInput.date) ? 0.5 : 1 }}>+ Add</button>
                                </label>
                                
                                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                                    <input 
                                        className="input-premium"
                                        placeholder="e.g. Wireframes Complete"
                                        style={{ flex: 1, padding: "6px 10px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 12, outline: "none" }}
                                        value={milestoneInput.title}
                                        onChange={e => setMilestoneInput(p => ({...p, title: e.target.value}))}
                                    />
                                    <input 
                                        type="date"
                                        className="input-premium"
                                        style={{ width: 130, padding: "6px 10px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 12, outline: "none" }}
                                        value={milestoneInput.date}
                                        onChange={e => setMilestoneInput(p => ({...p, date: e.target.value}))}
                                    />
                                </div>

                                {form.milestones.length > 0 && (
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
                                        {form.milestones.map((ms, idx) => (
                                            <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface-2)", padding: "6px 10px", borderRadius: 6, fontSize: 12, border: "1px solid #dde1e7" }}>
                                                <div><span style={{ fontWeight: 600 }}>{ms.title}</span> • <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{ms.dueDate}</span></div>
                                                <button onClick={() => removeMilestone(idx)} style={{ background: "none", border: "none", cursor: "pointer", opacity: 0.6, fontSize: 14 }}>✕</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    {/* Right Live Preview Area */}
                    <div style={{ flex: "0 0 35%", background: "var(--surface-2)", padding: 24, display: "flex", flexDirection: "column", borderLeft: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Live Preview</div>
                        
                        <div style={{ 
                            background: "var(--surface-2)", 
                            border: "1px solid #dde1e7", 
                            borderLeft: "4px solid #2b9bdb", 
                            borderRadius: 8, 
                            padding: 20,
                            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                            display: "flex", flexDirection: "column", gap: 12
                        }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                {form.type && <span style={{ background: "var(--bg)", border: "1px solid #dde1e7", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700 }}>{form.type}</span>}
                                {form.priority && <span style={{ background: "var(--bg)", border: "1px solid #dde1e7", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700, color: priorities.find(p=>p.value === form.priority)?.color }}>{form.priority} Priority</span>}
                            </div>
                            
                            <div style={{ fontSize: 15, fontWeight: 800, color: form.title ? "var(--text)" : "var(--text-muted)", fontStyle: form.title ? "normal" : "italic", margin: "4px 0" }}>
                                {form.title || "Your Project"}
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <span>👤</span> <span style={{ fontWeight: 600, color: activeLead ? "var(--text)" : "var(--text-muted)" }}>{activeLead ? activeLead.name : "No Lead Name"}</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <span>👥</span> <span style={{ color: "var(--text-muted)" }}>{form.teamMembers.length} members</span>
                                </div>
                                {(form.startDate || form.deadline) && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                                        <span>📅</span> <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{form.startDate || "?"} → {form.deadline || "?"}</span>
                                    </div>
                                )}
                                {(form.budget || form.estimatedHours) && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                                        <span>💰</span> <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>{form.budget ? `$${form.budget}` : "-"} <span style={{ fontWeight: 400, margin: "0 6px" }}>|</span> ⏱ {form.estimatedHours ? `${form.estimatedHours} hrs` : "-"}</span>
                                    </div>
                                )}
                            </div>

                            {activeClient && (
                                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.05)", fontSize: 11, color: "var(--text-muted)" }}>
                                    Client: <span style={{ fontWeight: 600, color: "var(--text)" }}>{activeClient.name} {activeClient.companyName ? `(${activeClient.companyName})` : ""}</span>
                                </div>
                            )}

                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", background: "var(--surface)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
                    <button onClick={onClose} style={{ padding: "8px 24px", borderRadius: 6, border: "1px solid #dde1e7", background: "transparent", color: "var(--text-muted)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>Cancel</button>
                    <button onClick={handleSave} style={{ background: "var(--accent)", color: "#fff", borderRadius: 6, padding: "10px 28px", fontWeight: 600, border: "none", cursor: "pointer", fontSize: 13 }}>Create Project</button>
                </div>

            </div>
        </div>
    );
}
