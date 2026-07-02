import React, { useState } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useLocation } from "react-router-dom";
import { calculateClientHealth } from "../utils";
import ClientDetailScreen from "./ClientDetailScreen";

export default function ClientsScreen() {
    const { currentUser } = useApp();
    const { users, projects, invoices, approvals, communications } = useData();
    const { 
        createUser: onCreateUser, 
        updateUser: onUpdateUser, 
        deleteUser: onDeleteUser, 
        createProject: onCreateProject,
        createPortalUser,
        revokePortalAccess: onRevokePortalAccess,
        sendResetPassword 
    } = useActions();

    const clients = users.filter(u => u.role === "client");
    const [showModal, setShowModal] = useState(false);
    const [showLogs, setShowLogs] = useState(false);
    const [activePanelClient, setActivePanelClient] = useState(null);
    const [newLog, setNewLog] = useState("");
    const [editingClient, setEditingClient] = useState(null);
    const [currentScreen, setCurrentScreen] = useState("clients");
    const [selectedClient, setSelectedClient] = useState(null);

    const location = useLocation();

    React.useEffect(() => {
        if (location.state?.clientId) {
            const client = clients.find(c => c.id === location.state.clientId);
            if (client) {
                setSelectedClient(client);
                setCurrentScreen("clientDetail");
                // Clear the state so it doesn't re-open on every render
                window.history.replaceState({}, document.title);
            }
        }
    }, [location.state, clients]);

    const adminId = currentUser?.adminId || currentUser?.id;
    const unacknowledgedComms = React.useMemo(() => {
        const counts = {};
        communications.filter(c => c.status === "pending").forEach(d => {
            counts[d.clientId] = (counts[d.clientId] || 0) + 1;
        });
        return counts;
    }, [communications]);


    const [form, setForm] = useState({
        companyName: "",
        industry: "",
        clientType: "Lead",
        website: "",
        tags: [],
        contactName: "",
        contactRole: "",
        email: "",
        phone: "",
        location: "",
        source: "",
        accountManagerId: "",
        contractValue: "",
        retainerValue: "",
        followUpDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        priorityScore: 5,
        notes: "",
        portalEnabled: false,
        portalEmail: "",
        portalPassword: "",
        portalPasswordConfirm: ""
    });
    const [tagInput, setTagInput] = useState("");
    const [emailError, setEmailError] = useState(false);
    const [submitErrors, setSubmitErrors] = useState({});
    const [portalCreatedModal, setPortalCreatedModal] = useState(null); // holds { email, password } on success

    const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

    function openCreate() {
        setForm({
            companyName: "", industry: "", clientType: "Lead", website: "", tags: [],
            contactName: "", contactRole: "", email: "", phone: "", location: "", source: "",
            accountManagerId: "", contractValue: "", retainerValue: "", 
            followUpDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            priorityScore: 5, notes: ""
        });
        setTagInput("");
        setEmailError(false);
        setSubmitErrors({});
        setEditingClient(null);
        setShowModal(true);
    }

    function openEdit(c) {
        setForm({
            companyName: c.companyName || c.name || "",
            industry: c.industry || "",
            clientType: c.clientType || "Lead",
            website: c.website || "",
            tags: c.tags || [],
            contactName: c.contactName || c.username || "",
            contactRole: c.contactRole || "",
            email: c.email || "",
            phone: c.phone || "",
            location: c.location || "",
            source: c.source || "",
            accountManagerId: c.accountManagerId || "",
            contractValue: c.contractValue || "",
            retainerValue: c.retainerValue || "",
            followUpDate: c.followUpDate || "",
            priorityScore: c.priorityScore || 5, // VIP auto-bump defaults logic will apply
            notes: c.notes || "",
            portalEnabled: c.portalEnabled || false,
            portalEmail: c.portalEmail || c.email || "",
            portalPassword: "",
            portalPasswordConfirm: ""
        });
        setTagInput("");
        setEmailError(false);
        setSubmitErrors({});
        setEditingClient(c);
        setShowModal(true);
    }

    function handleAddLog() {
        if (!newLog.trim() || !activePanelClient) return;
        const logEntry = { id: Date.now().toString(), date: new Date().toLocaleString(), text: newLog.trim() };
        const updatedLogs = [...(activePanelClient.discussionLogs || []), logEntry];
        onUpdateUser(activePanelClient.id, { discussionLogs: updatedLogs });
        setActivePanelClient({ ...activePanelClient, discussionLogs: updatedLogs });
        setNewLog("");
    }

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    };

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

    async function handleSave() {
        const errors = {};
        if (!form.companyName.trim()) errors.companyName = true;
        if (!form.industry) errors.industry = true;
        if (!form.contactName.trim()) errors.contactName = true;
        if (!form.email.trim() || !validateEmail(form.email)) {
            errors.email = true;
            setEmailError(true);
        }
        if (!form.accountManagerId) errors.accountManagerId = true;

        if (Object.keys(errors).length > 0) {
            setSubmitErrors(errors);
            alert("Validation Error: Please fill out all required fields marked with (*) in Sections 1, 2, and 3.");
            return;
        }

        let finalPriority = Number(form.priorityScore);
        if (form.clientType === 'VIP' && finalPriority < 7) {
            finalPriority = 8;
            alert("Priority auto-adjusted to High for VIP client.");
        }

        const am = users.find(u => u.id === form.accountManagerId);
        const payload = {
            id: crypto.randomUUID(),
            companyName: form.companyName,
            name: form.companyName, // Keep name mapped for backward compatibility in table
            industry: form.industry,
            clientType: form.clientType,
            website: form.website || null,
            tags: form.tags,
            contactName: form.contactName,
            contactRole: form.contactRole || null,
            email: form.email,
            phone: form.phone || null,
            location: form.location || null,
            source: form.source || null,
            accountManagerId: form.accountManagerId,
            accountManagerName: am ? am.name : "",
            contractValue: form.contractValue ? Number(form.contractValue) : null,
            retainerValue: form.retainerValue ? Number(form.retainerValue) : null,
            followUpDate: form.followUpDate || null,
            priorityScore: finalPriority,
            notes: form.notes || null,
            role: "client"
        };

        let portalUid = null;
        let finalPortalEmail = null;

        if (form.portalEnabled) {
            if (!form.portalEmail.trim() || !validateEmail(form.portalEmail)) {
                setEmailError(true);
                setSubmitErrors(p => ({...p, portalEmail: true}));
                return;
            }
            if (form.portalPassword.length < 8) {
                setSubmitErrors(p => ({...p, portalPassword: true}));
                return;
            }
            if (form.portalPassword !== form.portalPasswordConfirm) {
                setSubmitErrors(p => ({...p, portalPasswordConfirm: true}));
                return;
            }

            try {
                portalUid = await createPortalUser(
                    form.portalEmail,
                    form.portalPassword,
                    payload.id,
                    payload.companyName,
                    payload.contactName
                );
                finalPortalEmail = form.portalEmail;
            } catch (err) {
                console.error("Portal Creation Error:", err);
                let msg = err.message;
                if (err.code === "auth/email-already-in-use") msg = "This email already has a portal account";
                if (err.code === "auth/weak-password") msg = "Password must be at least 6 characters";
                if (err.code === "auth/invalid-email") msg = "Please enter a valid email address";
                alert(`Portal Creation Failed: ${msg}`);
                return; // halt save if portal generation breaks
            }
        }

        payload.portalEnabled = form.portalEnabled || false;
        payload.portalEmail = finalPortalEmail || null;
        payload.portalUid = portalUid || null;
        payload.portalCreatedAt = form.portalEnabled ? new Date().toISOString() : null;
        // NOTE: portalPassword is never stored in Firestore

        if (editingClient) {
            onUpdateUser(editingClient.id, payload);
        } else {
            // Note: Since onCreateUser manages its own UI states/DB logic in App.jsx,
            // we fire it here. It will append to `clients/adminId/items`.
            try {
                await onCreateUser(payload);
            } catch (creationErr) {
                console.error("User Creation Error:", creationErr);
                alert("Failed to create client user: " + creationErr.message);
                return;
            }
        }
        
        if (form.portalEnabled) {
            setPortalCreatedModal({
                email: form.portalEmail,
                password: form.portalPassword,
                url: window.location.origin
            });
        } else {
            setShowModal(false);
        }
    }

    async function handleResetPortalPassword() {
        if (!editingClient || !editingClient.portalEmail) return;
        try {
            await sendResetPassword(editingClient.portalEmail);
            alert(`A password reset email has been sent to ${editingClient.portalEmail}`);
        } catch (err) {
            console.error("Failed to reset password:", err);
            alert("Failed to send reset email. Ensure the user exists in Authentication.");
        }
    }

    async function handleRevokePortalAccess() {
        if (!editingClient || !window.confirm("Are you sure you want to revoke portal access? This disables their login.")) return;
        try {
            await onRevokePortalAccess(editingClient.id);
            f("portalEnabled", false);
            alert("Portal access has been revoked successfully.");
        } catch (err) {
            console.error(err);
            alert("Failed to revoke access.");
        }
    }

    const industries = ["🖥️ Tech", "🛍️ Retail", "🏥 Healthcare", "💰 Finance", "🏗️ Construction", "📚 Education", "🎯 Marketing", "📦 Other"];
    const sources = ["🤝 Referral", "📱 Social Media", "🔍 Search", "📧 Cold Outreach", "🎪 Event", "❓ Other"];
    const types = [
        { label: "🌱 Lead", color: "#3b82f6" },
        { label: "✅ Active", color: "#10b981" },
        { label: "⭐ VIP", color: "#f59e0b" },
        { label: "⏸️ Inactive", color: "#6b7280" }
    ];
    
    const employees = users.filter(u => u.role !== "client");
    const activeAM = users.find(u => u.id === form.accountManagerId);
    
    // Priority Score Colors
    const getPriorityColor = (val) => {
        if (val <= 3) return "#6b7280"; // Grey
        if (val <= 6) return "#facc15"; // Yellow
        if (val <= 9) return "#f97316"; // Orange
        return "#ef4444"; // Red
    };
    
    const getPriorityLabel = (val) => {
        if (val <= 3) return "Low Priority";
        if (val <= 6) return "Medium Priority";
        if (val <= 9) return "High Priority";
        return "🔥 Top Client";
    };

    const isPastFollowUp = form.followUpDate && new Date(form.followUpDate) < new Date(new Date().setHours(0,0,0,0));

    if (currentScreen === "clientDetail" && selectedClient) {
        return <ClientDetailScreen 
            client={selectedClient}
            onBack={() => { setCurrentScreen("clients"); setSelectedClient(null); }}
            currentUser={currentUser}
            projects={projects}
            invoices={invoices}
            approvals={approvals}
            onUpdateClient={(updatedProps) => {
                // Instantly sync the UI state so going back or inside current screen matches db
                setSelectedClient(prev => ({...prev, ...updatedProps}));
            }}
        />;
    }

    return (
        <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
                <div>
                    <h2 className="title" style={{ fontSize: 28, margin: 0 }}>Client Directory</h2>
                    <div style={{ color: "var(--text-muted)", marginTop: 4, fontSize: 14 }}>Manage clients, requirements, and access credentials</div>
                </div>
                <button className="btn-premium" style={{ background: "#3b82f6", color: "#fff", padding: "10px 24px", borderRadius: 24, fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer", boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)" }} onClick={openCreate}>
                    + Add Client
                </button>
            </div>

            <div className="premium-card scale-in">
                {clients.length === 0 ? (
                    <div className="empty-box" style={{ padding: "60px 20px", textAlign: "center" }}>
                        <div style={{ fontSize: 48, opacity: 0.5, marginBottom: 16 }}>👤</div>
                        <div style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.1em", color: "var(--text-muted)" }}>No clients registered yet.</div>
                    </div>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr>
                                    <th style={{ textAlign: "left", padding: "16px 24px", borderBottom: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Client / Company</th>
                                    <th style={{ textAlign: "left", padding: "16px 24px", borderBottom: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Credentials</th>
                                    <th style={{ textAlign: "left", padding: "16px 24px", borderBottom: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Contact & Business Info</th>
                                    <th style={{ textAlign: "left", padding: "16px 24px", borderBottom: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Health Status</th>
                                    <th style={{ textAlign: "right", padding: "16px 24px", borderBottom: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {clients.map(c => {
                                    const health = calculateClientHealth(c, projects, invoices, approvals);
                                    return (
                                        <tr 
                                            key={c.id} 
                                            style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}
                                            onClick={() => { setSelectedClient(c); setCurrentScreen("clientDetail"); }}
                                            onMouseEnter={e => e.currentTarget.style.background = "#f8fbff"}
                                            onMouseLeave={e => e.currentTarget.style.background = "white"}
                                        >
                                        <td style={{ padding: "16px 24px", position: "relative" }}>
                                            <div style={{ fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", gap: 8 }}>
                                                {c.companyName || c.name}
                                                {unacknowledgedComms[c.id] > 0 && (
                                                    <span style={{ 
                                                        background: "#ef4444", color: "white", borderRadius: 10, padding: "1px 6px", fontSize: 9, fontWeight: 900,
                                                        display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 16
                                                    }} title={`${unacknowledgedComms[c.id]} pending communications`}>
                                                        {unacknowledgedComms[c.id]}
                                                    </span>
                                                )}
                                                {c.industry && <span style={{ background: "var(--surface-core)", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700, color: "var(--text-muted)", border: "1px solid var(--border)" }}>{c.industry.split(' ')[1] || c.industry}</span>}
                                            </div>
                                            <div style={{ fontSize: 13, color: "var(--accent)", marginTop: 4, display: "flex", alignItems: "center", gap: 8 }}>
                                                <span style={{ 
                                                    background: c.clientType === 'Active' ? 'rgba(16, 185, 129, 0.1)' : c.clientType === 'VIP' ? 'rgba(245, 158, 11, 0.1)' : c.clientType === 'Inactive' ? 'rgba(107, 114, 128, 0.1)' : 'rgba(59, 130, 246, 0.1)', 
                                                    color: c.clientType === 'Active' ? '#10b981' : c.clientType === 'VIP' ? '#f59e0b' : c.clientType === 'Inactive' ? '#6b7280' : '#3b82f6', 
                                                    padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 700, border: `1px solid ${c.clientType === 'Active' ? 'rgba(16, 185, 129, 0.2)' : c.clientType === 'VIP' ? 'rgba(245, 158, 11, 0.2)' : c.clientType === 'Inactive' ? 'rgba(107, 114, 128, 0.2)' : 'rgba(59, 130, 246, 0.2)'}` 
                                                }}>{c.clientType || "Lead"}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: "16px 24px" }}>
                                            <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 8 }}>
                                                {c.portalEnabled ? (
                                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                            <span style={{ color: "var(--text-muted)", fontSize: 11, fontWeight: 700, letterSpacing: "0.5px" }}>PORTAL</span>
                                                            <span style={{ padding: "2px 6px", background: "rgba(16, 185, 129, 0.1)", color: "#10b981", borderRadius: 4, fontSize: 9, fontWeight: 800 }}>ACTIVE</span>
                                                        </div>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                            <span style={{ color: "var(--text-muted)" }}>📧</span>
                                                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text)" }}>{c.portalEmail}</span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div style={{ display: "flex", alignItems: "center", gap: 6, opacity: 0.5 }}>
                                                        <span style={{ color: "var(--text-muted)", fontSize: 11, fontWeight: 700, letterSpacing: "0.5px" }}>PORTAL</span>
                                                        <span style={{ padding: "2px 6px", background: "rgba(107, 114, 128, 0.1)", color: "#6b7280", borderRadius: 4, fontSize: 9, fontWeight: 800 }}>DISABLED</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: "16px 24px", maxWidth: 300 }}>
                                            <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                                                {c.contractValue && <div style={{ fontWeight: 600 }}>💰 ${c.contractValue.toLocaleString()} {c.retainerValue ? `(+ $${c.retainerValue}/mo)` : ''}</div>}
                                                {c.followUpDate && (
                                                    <div style={{ color: (new Date(c.followUpDate) < new Date(new Date().setHours(0,0,0,0))) ? "var(--error)" : "var(--text-muted)", fontWeight: (new Date(c.followUpDate) < new Date(new Date().setHours(0,0,0,0))) ? 700 : 400 }}>
                                                        📅 {(new Date(c.followUpDate) < new Date(new Date().setHours(0,0,0,0))) ? `⚠ Follow-up overdue (${c.followUpDate})` : `Follow-up: ${c.followUpDate}`}
                                                    </div>
                                                )}
                                                {!c.contractValue && !c.followUpDate && <div style={{ color: "var(--text-muted)" }}>No financials/dates set</div>}
                                            </div>
                                        </td>
                                        <td style={{ padding: "16px 24px" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <div style={{ width: 40, height: 40, borderRadius: "50%", border: `3px solid ${health.color}33`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: health.color }}>
                                                    {health.score}
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: 12, fontWeight: 700, color: health.color }}>{health.status}</div>
                                                    <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Health Score</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: "16px 24px", textAlign: "right", position: "relative" }}>
                                            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                                                <button style={{ padding: "6px 14px", background: "rgba(59, 130, 246, 0.1)", color: "var(--accent)", border: "1px solid rgba(59, 130, 246, 0.2)", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 500 }} onClick={(e) => { e.stopPropagation(); setActivePanelClient(c); setShowLogs(true); }}>Logs</button>
                                                <button style={{ padding: "6px 14px", background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 6, cursor: "pointer", fontSize: 12 }} onClick={(e) => { e.stopPropagation(); if (window.confirm('Delete this client?')) onDeleteUser(c.id); }}>Delete</button>
                                            </div>
                                            
                                            {/* Bottom Priority Bar + Avatar Overlay */}
                                            <div style={{ position: "absolute", bottom: -1, right: 0, left: -600, height: 2, background: "var(--border)" }}>
                                                <div style={{ height: "100%", width: `${(c.priorityScore || 5) * 10}%`, background: getPriorityColor(c.priorityScore || 5), transition: "width 0.3s" }} />
                                            </div>
                                            {c.accountManagerName && (
                                                <div style={{ position: "absolute", bottom: 8, right: 24, display: "flex", alignItems: "center", gap: 6, background: "var(--surface)", padding: "2px 8px", borderRadius: 12, border: "1px solid var(--border)", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
                                                    <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--surface-core)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 700 }}>
                                                        {c.accountManagerName.charAt(0)}
                                                    </div>
                                                    <span style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600 }}>{c.accountManagerName}</span>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, backdropFilter: "blur(8px)" }}>
                    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, width: "100%", maxWidth: 880, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)" }}>
                        {/* Header */}
                        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg)" }}>
                            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--text)" }}>
                                {editingClient ? "Edit Client Layout Not Supported Yet" : "Create New Client"}
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer", padding: 4 }}>✕</button>
                        </div>

                        {/* Body Split */}
                        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                            
                            {/* Left Form Area */}
                            <div style={{ flex: "0 0 65%", overflowY: "auto", padding: 24, paddingRight: 32, borderRight: "1px solid var(--border)" }}>
                                
                                <style dangerouslySetInnerHTML={{__html: `
                                    .input-premium:focus { border-color: #2b9bdb !important; }
                                    @keyframes shake { 0%, 100% {transform: translateX(0);} 25%, 75% {transform: translateX(-5px);} 50% {transform: translateX(5px);} }
                                    .error-shake { animation: shake 0.3s ease-in-out; }
                                    .priority-slider { -webkit-appearance: none; width: 100%; height: 6px; border-radius: 3px; background: #dde1e7; outline: none; }
                                    .priority-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 20px; height: 20px; border-radius: 50%; background: var(--thumb-color); cursor: pointer; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
                                `}} />

                                {/* SECTION 1: COMPANY INFO */}
                                <div style={{ marginBottom: 32 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 1 — COMPANY INFO</div>
                                    
                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Company / Client Name *</label>
                                        <input 
                                            className={submitErrors.companyName ? "input-premium error-shake" : "input-premium"}
                                            style={{ width: "100%", padding: "8px 12px", border: submitErrors.companyName ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                            placeholder="e.g. Acme Corporation"
                                            value={form.companyName}
                                            onChange={e => { f("companyName", e.target.value); setSubmitErrors(p=>({...p, companyName:false})) }}
                                        />
                                    </div>

                                    <div style={{ marginBottom: 16, border: submitErrors.industry ? "1px dashed var(--error)" : "none", padding: submitErrors.industry ? 8 : 0, borderRadius: 8 }} className={submitErrors.industry ? "error-shake" : ""}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Industry *</label>
                                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                            {industries.map(ind => (
                                                <div 
                                                    key={ind} 
                                                    onClick={() => { f("industry", ind); setSubmitErrors(p=>({...p, industry:false})) }}
                                                    style={{ 
                                                        padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", userSelect: "none", transition: "all 0.2s",
                                                        background: form.industry === ind ? "#2b9bdb" : "transparent",
                                                        color: form.industry === ind ? "#fff" : "var(--text-muted)",
                                                        border: form.industry === ind ? "1px solid #2b9bdb" : "1px solid #dde1e7"
                                                    }}>
                                                    {ind}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Client Type *</label>
                                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                            {types.map(t => (
                                                <div 
                                                    key={t.label} 
                                                    onClick={() => f("clientType", t.label.split(' ')[1])}
                                                    style={{ 
                                                        padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", userSelect: "none", transition: "all 0.2s",
                                                        background: form.clientType === t.label.split(' ')[1] ? t.color : "transparent",
                                                        color: form.clientType === t.label.split(' ')[1] ? "#fff" : "var(--text-muted)",
                                                        border: form.clientType === t.label.split(' ')[1] ? `1px solid ${t.color}` : "1px solid #dde1e7"
                                                    }}>
                                                    {t.label}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Website</label>
                                            <div style={{ position: "relative" }}>
                                                <span style={{ position: "absolute", left: 10, top: 8, fontSize: 14 }}>🌐</span>
                                                <input 
                                                    className="input-premium"
                                                    style={{ width: "100%", padding: "8px 12px 8px 32px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                    placeholder="https://www.example.com"
                                                    value={form.website}
                                                    onChange={e => f("website", e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Location / City</label>
                                            <input 
                                                className="input-premium"
                                                style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                placeholder="e.g. New York, USA"
                                                value={form.location}
                                                onChange={e => f("location", e.target.value)}
                                            />
                                        </div>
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
                                            placeholder="e.g. high-value, referral, Q2 (Press Enter to add)"
                                            value={tagInput}
                                            onChange={e => setTagInput(e.target.value)}
                                            onKeyDown={handleTagKeyDown}
                                        />
                                    </div>
                                </div>

                                {/* SECTION 2: CONTACT DETAILS */}
                                <div style={{ marginBottom: 32 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 2 — CONTACT DETAILS</div>

                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Primary Contact Name *</label>
                                            <input 
                                                className={submitErrors.contactName ? "input-premium error-shake" : "input-premium"}
                                                style={{ width: "100%", padding: "8px 12px", border: submitErrors.contactName ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                placeholder="Main point of contact"
                                                value={form.contactName}
                                                onChange={e => { f("contactName", e.target.value); setSubmitErrors(p=>({...p, contactName:false})) }}
                                            />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Role / Designation</label>
                                            <input 
                                                className="input-premium"
                                                style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                placeholder="e.g. CEO, Marketing Manager"
                                                value={form.contactRole}
                                                onChange={e => f("contactRole", e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Email *</label>
                                            <input 
                                                type="email"
                                                className={(submitErrors.email || emailError) ? "input-premium error-shake" : "input-premium"}
                                                style={{ width: "100%", padding: "8px 12px", border: (submitErrors.email || emailError) ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                placeholder="contact@company.com"
                                                value={form.email}
                                                onChange={e => { f("email", e.target.value); setEmailError(false); setSubmitErrors(p=>({...p, email:false})) }}
                                                onBlur={(e) => { if (e.target.value && !validateEmail(e.target.value)) setEmailError(true); }}
                                            />
                                            {emailError && <div style={{ color: "var(--error)", fontSize: 10, marginTop: 4 }}>Invalid email format</div>}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Phone</label>
                                            <input 
                                                type="tel"
                                                className="input-premium"
                                                style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                placeholder="+1 234 567 8900"
                                                value={form.phone}
                                                onChange={e => f("phone", e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>How Did They Find Us?</label>
                                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                            {sources.map(src => (
                                                <div 
                                                    key={src} 
                                                    onClick={() => f("source", src)}
                                                    style={{ 
                                                        padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", userSelect: "none", transition: "all 0.2s",
                                                        background: form.source === src ? "var(--surface-core)" : "transparent",
                                                        color: form.source === src ? "var(--text)" : "var(--text-muted)",
                                                        border: "1px solid",
                                                        borderColor: form.source === src ? "#dde1e7" : "transparent"
                                                    }}>
                                                    {src}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* SECTION 3: RELATIONSHIP & SCOPE */}
                                <div style={{ marginBottom: 16 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 3 — RELATIONSHIP & SCOPE</div>
                                    
                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Account Manager *</label>
                                        <select 
                                            className={submitErrors.accountManagerId ? "input-premium error-shake" : "input-premium"}
                                            style={{ width: "100%", padding: "8px 12px", border: submitErrors.accountManagerId ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none", appearance: "none" }}
                                            value={form.accountManagerId}
                                            onChange={e => { f("accountManagerId", e.target.value); setSubmitErrors(p=>({...p, accountManagerId:false})) }}
                                        >
                                            <option value="">-- Assign Manager --</option>
                                            {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.role || 'Employee'})</option>)}
                                        </select>
                                    </div>

                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Contract Value</label>
                                            <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4 }}>Total est. deal value</div>
                                            <div style={{ position: "relative" }}>
                                                <span style={{ position: "absolute", left: 12, top: 9, fontSize: 13, color: "var(--text-muted)" }}>$</span>
                                                <input 
                                                    type="number"
                                                    className="input-premium"
                                                    placeholder="e.g. 12000"
                                                    style={{ width: "100%", padding: "8px 12px 8px 24px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                    value={form.contractValue}
                                                    onChange={e => f("contractValue", e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Retainer / Monthly</label>
                                            <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4 }}>Recurring target</div>
                                            <div style={{ position: "relative" }}>
                                                <span style={{ position: "absolute", left: 12, top: 9, fontSize: 13, color: "var(--text-muted)" }}>$</span>
                                                <input 
                                                    type="number"
                                                    className="input-premium"
                                                    placeholder="e.g. 1500"
                                                    style={{ width: "100%", padding: "8px 12px 8px 24px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                    value={form.retainerValue}
                                                    onChange={e => f("retainerValue", e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: 24 }}>
                                        <label style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, marginBottom: 12, color: "var(--text)" }}>
                                            <span>Priority Score</span>
                                            <span style={{ color: getPriorityColor(form.priorityScore) }}>{form.priorityScore}/10 • {getPriorityLabel(form.priorityScore)}</span>
                                        </label>
                                        <input 
                                            type="range" 
                                            min="1" max="10" 
                                            className="priority-slider"
                                            style={{ "--thumb-color": getPriorityColor(form.priorityScore) }}
                                            value={form.priorityScore}
                                            onChange={e => f("priorityScore", e.target.value)}
                                        />
                                    </div>

                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Next Follow-up Date</label>
                                        <input 
                                            type="date"
                                            className="input-premium"
                                            style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                            value={form.followUpDate}
                                            onChange={e => f("followUpDate", e.target.value)}
                                        />
                                        {isPastFollowUp && <div style={{ color: "#f59e0b", fontSize: 11, marginTop: 4 }}>⚠ This date has passed</div>}
                                    </div>

                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 2, color: "var(--text)" }}>Notes / Context</label>
                                        <textarea 
                                            className="input-premium"
                                            style={{ width: "100%", padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, resize: "vertical", minHeight: 60, outline: "none" }}
                                            rows={3}
                                            placeholder="Background info, special requirements, how they prefer to communicate..."
                                            value={form.notes}
                                            onChange={e => f("notes", e.target.value)}
                                        />
                                    </div>
                                    
                                    {/* SECTION 4: PORTAL ACCESS */}
                                    <div style={{ marginTop: 32, marginBottom: 16 }}>
                                        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 16 }}>SECTION 4 — PORTAL ACCESS</div>
                                        
                                        <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: 20 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, color: "var(--text)" }}>Create Client Portal Login</div>
                                                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Client can log in to view their projects & updates</div>
                                                </div>
                                                <label style={{ position: "relative", display: "inline-block", width: 44, height: 24 }}>
                                                    <input type="checkbox" style={{ opacity: 0, width: 0, height: 0 }} checked={form.portalEnabled} onChange={e => f("portalEnabled", e.target.checked)} />
                                                    <span style={{ position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: form.portalEnabled ? "#10b981" : "#cbd5e1", transition: ".4s", borderRadius: 24 }}>
                                                        <span style={{ position: "absolute", height: 18, width: 18, left: form.portalEnabled ? 22 : 3, bottom: 3, backgroundColor: "white", transition: ".4s", borderRadius: "50%" }} />
                                                    </span>
                                                </label>
                                            </div>

                                            {form.portalEnabled && !editingClient && (
                                                <div style={{ marginTop: 24, paddingTop: 24, paddingBottom: 8, borderTop: "1px solid rgba(0,0,0,0.05)", animation: "slide-down 0.3s ease-out" }}>
                                                    <div style={{ marginBottom: 16 }}>
                                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Login Email *</label>
                                                        <input 
                                                            className={submitErrors.portalEmail ? "input-premium error-shake" : "input-premium"}
                                                            style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalEmail ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                            placeholder="client@theircompany.com"
                                                            value={form.portalEmail || form.email}
                                                            onChange={e => { f("portalEmail", e.target.value); setSubmitErrors(p=>({...p, portalEmail:false})) }}
                                                        />
                                                    </div>

                                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                                        <div style={{ flex: 1 }}>
                                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Password *</label>
                                                            <div style={{ position: "relative" }}>
                                                                <input 
                                                                    type="text" // Always show text per standard modern pattern when generating
                                                                    className={submitErrors.portalPassword ? "input-premium error-shake" : "input-premium"}
                                                                    style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalPassword ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                                    placeholder="Min 8 chars, 1 number, 1 special"
                                                                    value={form.portalPassword}
                                                                    onChange={e => { f("portalPassword", e.target.value); setSubmitErrors(p=>({...p, portalPassword:false})) }}
                                                                />
                                                            </div>
                                                            {/* Strength Bar */}
                                                            <div style={{ marginTop: 8, display: "flex", gap: 4, height: 4 }}>
                                                                {(() => {
                                                                    const pwd = form.portalPassword;
                                                                    const hasNum = /\d/.test(pwd);
                                                                    const hasSpec = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
                                                                    const isLong = pwd.length >= 8;
                                                                    let str = 0;
                                                                    if (pwd.length > 0) str = 1; // weak
                                                                    if (isLong && (hasNum || hasSpec)) str = 2; // medium
                                                                    if (isLong && hasNum && hasSpec) str = 3; // strong
                                                                    
                                                                    const getBg = (index) => {
                                                                        if (str === 0) return "#e2e8f0";
                                                                        if (str === 1) return index === 0 ? "#ef4444" : "#e2e8f0"; // red
                                                                        if (str === 2) return index <= 1 ? "#f59e0b" : "#e2e8f0"; // yellow
                                                                        return "#10b981"; // green
                                                                    };
                                                                    return [0,1,2].map(i => (
                                                                        <div key={i} style={{ flex: 1, background: getBg(i), borderRadius: 2, transition: "0.2s" }} />
                                                                    ));
                                                                })()}
                                                            </div>
                                                            {form.portalPassword.length > 0 && form.portalPassword.length < 8 && <div style={{ fontSize: 10, color: "var(--error)", marginTop: 4 }}>Must be at least 8 characters</div>}
                                                        </div>
                                                        <div style={{ flex: 1 }}>
                                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Confirm Password *</label>
                                                            <input 
                                                                type="text"
                                                                className={submitErrors.portalPasswordConfirm ? "input-premium error-shake" : "input-premium"}
                                                                style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalPasswordConfirm ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                                placeholder="Repeat password"
                                                                value={form.portalPasswordConfirm}
                                                                onChange={e => { f("portalPasswordConfirm", e.target.value); setSubmitErrors(p=>({...p, portalPasswordConfirm:false})) }}
                                                            />
                                                            {form.portalPasswordConfirm && form.portalPasswordConfirm !== form.portalPassword && <div style={{ fontSize: 10, color: "var(--error)", marginTop: 4 }}>Passwords do not match</div>}
                                                        </div>
                                                    </div>

                                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16 }}>
                                                        <input type="checkbox" checked={true} readOnly style={{ accentColor: "#2b9bdb" }} />
                                                        <label style={{ fontSize: 12, color: "var(--text-muted)", cursor: "pointer" }}>Note: You must manually share these credentials securely with the client.</label>
                                                    </div>
                                                </div>
                                            )}

                                            {form.portalEnabled && editingClient && editingClient.portalEnabled && (
                                                <div style={{ marginTop: 24, paddingTop: 24, paddingBottom: 8, borderTop: "1px solid rgba(0,0,0,0.05)", animation: "slide-down 0.3s ease-out" }}>
                                                    <div style={{ marginBottom: 16 }}>
                                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Active Login Email</label>
                                                        <div style={{ padding: "8px 12px", border: "1px solid #dde1e7", borderRadius: 6, fontSize: 13, background: "var(--bg)", fontFamily: "var(--font-mono)", color: "var(--text)" }}>
                                                            {editingClient.portalEmail}
                                                        </div>
                                                    </div>

                                                    <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                                                        <button 
                                                            type="button"
                                                            className="btn-ghost"
                                                            style={{ flex: 1, padding: "10px", background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", borderRadius: 6, fontWeight: 600, border: "none", cursor: "pointer", fontSize: 12 }}
                                                            onClick={handleResetPortalPassword}
                                                        >
                                                            Send Password Reset
                                                        </button>
                                                        <button 
                                                            type="button"
                                                            className="btn-ghost"
                                                            style={{ flex: 1, padding: "10px", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", borderRadius: 6, fontWeight: 600, border: "none", cursor: "pointer", fontSize: 12 }}
                                                            onClick={handleRevokePortalAccess}
                                                        >
                                                            Revoke Portal Access
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {form.portalEnabled && editingClient && !editingClient.portalEnabled && (
                                                <div style={{ marginTop: 24, paddingTop: 24, paddingBottom: 8, borderTop: "1px solid rgba(0,0,0,0.05)", animation: "slide-down 0.3s ease-out" }}>
                                                    <div style={{ marginBottom: 16 }}>
                                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Login Email *</label>
                                                        <input 
                                                            className={submitErrors.portalEmail ? "input-premium error-shake" : "input-premium"}
                                                            style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalEmail ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                            placeholder="client@theircompany.com"
                                                            value={form.portalEmail || form.email}
                                                            onChange={e => { f("portalEmail", e.target.value); setSubmitErrors(p=>({...p, portalEmail:false})) }}
                                                        />
                                                    </div>

                                                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                                        <div style={{ flex: 1 }}>
                                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Password *</label>
                                                            <div style={{ position: "relative" }}>
                                                                <input 
                                                                    type="text" // Always show text per standard modern pattern when generating
                                                                    className={submitErrors.portalPassword ? "input-premium error-shake" : "input-premium"}
                                                                    style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalPassword ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                                    placeholder="Min 8 chars, 1 number, 1 special"
                                                                    value={form.portalPassword}
                                                                    onChange={e => { f("portalPassword", e.target.value); setSubmitErrors(p=>({...p, portalPassword:false})) }}
                                                                />
                                                            </div>
                                                            {/* Strength Bar */}
                                                            <div style={{ marginTop: 8, display: "flex", gap: 4, height: 4 }}>
                                                                {(() => {
                                                                    const pwd = form.portalPassword;
                                                                    const hasNum = /\d/.test(pwd);
                                                                    const hasSpec = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
                                                                    const isLong = pwd.length >= 8;
                                                                    let str = 0;
                                                                    if (pwd.length > 0) str = 1; // weak
                                                                    if (isLong && (hasNum || hasSpec)) str = 2; // medium
                                                                    if (isLong && hasNum && hasSpec) str = 3; // strong
                                                                    
                                                                    const getBg = (index) => {
                                                                        if (str === 0) return "#e2e8f0";
                                                                        if (str === 1) return index === 0 ? "#ef4444" : "#e2e8f0"; // red
                                                                        if (str === 2) return index <= 1 ? "#f59e0b" : "#e2e8f0"; // yellow
                                                                        return "#10b981"; // green
                                                                    };
                                                                    return [0,1,2].map(i => (
                                                                        <div key={i} style={{ flex: 1, background: getBg(i), borderRadius: 2, transition: "0.2s" }} />
                                                                    ));
                                                                })()}
                                                            </div>
                                                            {form.portalPassword.length > 0 && form.portalPassword.length < 8 && <div style={{ fontSize: 10, color: "var(--error)", marginTop: 4 }}>Must be at least 8 characters</div>}
                                                        </div>
                                                        <div style={{ flex: 1 }}>
                                                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text)" }}>Confirm Password *</label>
                                                            <input 
                                                                type="text"
                                                                className={submitErrors.portalPasswordConfirm ? "input-premium error-shake" : "input-premium"}
                                                                style={{ width: "100%", padding: "8px 12px", border: submitErrors.portalPasswordConfirm ? "1px solid var(--error)" : "1px solid #dde1e7", borderRadius: 6, fontSize: 13, outline: "none" }}
                                                                placeholder="Repeat password"
                                                                value={form.portalPasswordConfirm}
                                                                onChange={e => { f("portalPasswordConfirm", e.target.value); setSubmitErrors(p=>({...p, portalPasswordConfirm:false})) }}
                                                            />
                                                            {form.portalPasswordConfirm && form.portalPasswordConfirm !== form.portalPassword && <div style={{ fontSize: 10, color: "var(--error)", marginTop: 4 }}>Passwords do not match</div>}
                                                        </div>
                                                    </div>

                                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16 }}>
                                                        <input type="checkbox" checked={true} readOnly style={{ accentColor: "#2b9bdb" }} />
                                                        <label style={{ fontSize: 12, color: "var(--text-muted)", cursor: "pointer" }}>Note: Clicking 'Save Client' will generate these new credentials immediately.</label>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Live Preview Area */}
                            <div style={{ flex: "0 0 35%", background: "var(--surface-2)", padding: 24, display: "flex", flexDirection: "column", borderLeft: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Live Preview</div>
                                
                                <div style={{ 
                                    background: "#f8fbff", 
                                    border: "1px solid #dde1e7", 
                                    borderLeft: `4px solid ${types.find(t=>t.label.includes(form.clientType))?.color || '#2b9bdb'}`, 
                                    borderRadius: 8, 
                                    padding: 20,
                                    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                                    display: "flex", flexDirection: "column", gap: 12
                                }}>
                                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                                        {form.industry && <span style={{ background: "var(--bg)", border: "1px solid #dde1e7", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700, color: "var(--text-muted)" }}>{form.industry.split(' ')[1] || form.industry}</span>}
                                        <span style={{ background: "var(--bg)", border: "1px solid #dde1e7", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700, color: types.find(t=>t.label.includes(form.clientType))?.color }}>{form.clientType}</span>
                                    </div>
                                    
                                    <div style={{ fontSize: 15, fontWeight: 800, color: form.companyName ? "var(--text)" : "var(--text-muted)", fontStyle: form.companyName ? "normal" : "italic", margin: "4px 0" }}>
                                        {form.companyName || "Your Client"}
                                    </div>

                                    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                            <span>👤</span> <span style={{ fontWeight: 600, color: form.contactName ? "var(--text)" : "var(--text-muted)" }}>{form.contactName || "No Contact"}</span>
                                            {form.contactRole && <span style={{ color: "var(--text-muted)", fontSize: 11 }}>· {form.contactRole}</span>}
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                            <span>📧</span> <span style={{ color: form.email ? "var(--text)" : "var(--text-muted)", wordBreak: "break-all" }}>{form.email || "—"}</span>
                                        </div>
                                        {form.phone && (
                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                <span>📞</span> <span style={{ color: "var(--text)" }}>{form.phone}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ marginTop: 8, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", gap: 6, fontSize: 11 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                            <span>👔</span> <span style={{ color: "var(--text-muted)" }}>Acct Manager:</span> <span style={{ fontWeight: 600 }}>{activeAM ? activeAM.name : "None assigned"}</span>
                                        </div>
                                        {(form.contractValue || form.followUpDate) && (
                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                <span>💰</span> <span style={{ fontWeight: 600 }}>{form.contractValue ? `$${form.contractValue}` : "-"}</span>
                                                <span style={{ margin: "0 4px", color: "var(--text-muted)" }}>|</span> 
                                                <span>📅</span> <span>{form.followUpDate || "-"}</span>
                                            </div>
                                        )}
                                        {form.source && (
                                            <div style={{ color: "var(--text-muted)", marginTop: 4 }}>
                                                Source: <span style={{ fontWeight: 600, color: "var(--text)" }}>{form.source.split(' ')[1] || form.source}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", background: "var(--surface)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
                            <button onClick={() => setShowModal(false)} style={{ padding: "8px 24px", borderRadius: 6, border: "1px solid #dde1e7", borderColor: "#dde1e7", background: "transparent", color: "var(--text-muted)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>Cancel</button>
                            <button onClick={handleSave} style={{ background: "#2b9bdb", color: "#fff", borderRadius: 6, padding: "10px 28px", fontWeight: 600, border: "none", cursor: "pointer", fontSize: 13 }}>Create Client</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Discussion Logs Sidebar Panel */}
            {showLogs && activePanelClient && (
                <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: "100%", maxWidth: 400, background: "var(--surface)", borderLeft: "1px solid var(--border)", zIndex: 1100, display: "flex", flexDirection: "column", boxShadow: "-8px 0 24px rgba(0,0,0,0.5)", animation: "slide-in-right 0.3s forwards" }}>
                    <div style={{ padding: "24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface-2)" }}>
                        <div>
                            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>Client Discussions</div>
                            <div style={{ fontSize: 13, color: "var(--accent)", marginTop: 4 }}>{activePanelClient.name} {activePanelClient.companyName ? `(${activePanelClient.companyName})` : ''}</div>
                        </div>
                        <button onClick={() => setShowLogs(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 20, cursor: "pointer" }}>✕</button>
                    </div>

                    <div style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                        {(!activePanelClient.discussionLogs || activePanelClient.discussionLogs.length === 0) ? (
                            <div style={{ textAlign: "center", color: "var(--text-muted)", marginTop: 40, fontSize: 13 }}>No discussions documented yet.</div>
                        ) : (
                            activePanelClient.discussionLogs.map(log => (
                                <div key={log.id} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
                                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 8, fontFamily: "var(--font-mono)" }}>{log.date}</div>
                                    <div style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{log.text}</div>
                                </div>
                            ))
                        )}
                    </div>

                    <div style={{ padding: 24, borderTop: "1px solid var(--border)", background: "var(--surface-2)" }}>
                        <textarea
                            className="input-premium"
                            placeholder="Add meeting notes, discussion points, aims..."
                            style={{ resize: "none", height: 100, marginBottom: 16, width: "100%", boxSizing: "border-box" }}
                            value={newLog}
                            onChange={e => setNewLog(e.target.value)}
                        />
                        <button className="btn-premium" style={{ width: "100%", background: "#3b82f6", color: "#fff", padding: "12px", borderRadius: 12, fontWeight: 700 }} onClick={handleAddLog}>
                            Add Note
                        </button>
                    </div>
                </div>
            )}

            {/* Click-away overlay for logs panel */}
            {showLogs && (
                <div onClick={() => setShowLogs(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1050, backdropFilter: "blur(2px)" }} />
            )}

            {/* Portal Success State Modal */}
            {portalCreatedModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, backdropFilter: "blur(8px)", animation: "fade-in 0.2s" }}>
                    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, width: "100%", maxWidth: 460, overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)", animation: "scale-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)" }}>
                        <div style={{ padding: "32px 32px 24px 32px", textAlign: "center" }}>
                            <div style={{ width: 64, height: 64, background: "rgba(16, 185, 129, 0.1)", color: "#10b981", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 20px" }}>
                                ✅
                            </div>
                            <h2 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 8px 0", color: "var(--text)" }}>Client Portal Created</h2>
                            <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
                                The client can now log in to view their projects. 
                                <br/>Please share these credentials securely.
                            </p>
                        </div>
                        
                        <div style={{ padding: "0 32px 32px 32px" }}>
                            <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, marginBottom: 24 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: 12 }}>
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>Login Email</div>
                                        <div style={{ fontSize: 14, fontWeight: 600, fontFamily: "var(--font-mono)", color: "var(--text)" }}>{portalCreatedModal.email}</div>
                                    </div>
                                    <button 
                                        className="btn-ghost" 
                                        style={{ border: "none", background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                                        onClick={() => navigator.clipboard.writeText(portalCreatedModal.email)}
                                    >
                                        Copy
                                    </button>
                                </div>
                                
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: 12 }}>
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>Temporary Password</div>
                                        <div style={{ fontSize: 14, fontWeight: 600, fontFamily: "var(--font-mono)", color: "var(--text)" }}>{portalCreatedModal.password}</div>
                                    </div>
                                    <button 
                                        className="btn-ghost" 
                                        style={{ border: "none", background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                                        onClick={() => navigator.clipboard.writeText(portalCreatedModal.password)}
                                    >
                                        Copy
                                    </button>
                                </div>

                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>Portal URL</div>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>{portalCreatedModal.url}?portal=client</div>
                                    </div>
                                    <button 
                                        className="btn-ghost" 
                                        style={{ border: "none", background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                                        onClick={() => navigator.clipboard.writeText(`${portalCreatedModal.url}?portal=client`)}
                                    >
                                        Copy
                                    </button>
                                </div>
                            </div>
                            
                            <div style={{ display: "flex", gap: 12 }}>
                                <button 
                                    style={{ flex: 1, padding: "12px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", fontWeight: 600, cursor: "pointer", fontSize: 13 }}
                                    onClick={() => {
                                        setPortalCreatedModal(null);
                                        setShowModal(false);
                                    }}
                                >
                                    Close & Done
                                </button>
                                <button 
                                    className="btn-premium"
                                    style={{ flex: 1, padding: "12px", background: "#3b82f6", border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13, boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)" }}
                                    onClick={() => {
                                        const text = `QMEX Portal Login\nURL: ${portalCreatedModal.url}?portal=client\nEmail: ${portalCreatedModal.email}\nPassword: ${portalCreatedModal.password}`;
                                        navigator.clipboard.writeText(text);
                                        alert("All credentials copied to clipboard!");
                                    }}
                                >
                                    Copy All Detail
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
