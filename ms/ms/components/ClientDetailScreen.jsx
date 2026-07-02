import React, { useState } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { calculateClientHealth } from "../utils";

export default function ClientDetailScreen({ client, onBack, onUpdateClient }) {
    const { currentUser } = useApp();
    const { projects, invoices, approvals, communications, clientActivity } = useData();
    const { 
        logClientActivity, 
        createPortalUser, 
        revokePortalAccess: onRevokePortalAccess, 
        sendResetPassword,
        submitCommLog,
        updateCommLog 
    } = useActions();

    const adminId = currentUser?.adminId || currentUser?.id;
    
    // UI state
    const [filterComm, setFilterComm] = useState("All");
    const [showLogModal, setShowLogModal] = useState(false);
    const [logType, setLogType] = useState("call_summary"); // "call_summary" | "group_message"
    const [logForm, setLogForm] = useState({ content: "", actionItems: "", deadline: "" });
    const [isSavingLog, setIsSavingLog] = useState(false);

    // Filtered data from context
    const linkedProjects = projects.filter(p => p.clientId === client.id);
    const activityLogs = clientActivity.filter(log => log.clientId === client.id).sort((a,b) => (b.timestamp?.toDate?.() || 0) - (a.timestamp?.toDate?.() || 0)).slice(0, 10);
    const comms = communications.filter(c => c.clientId === client.id).sort((a,b) => (b.sentAt?.toDate?.() || 0) - (a.sentAt?.toDate?.() || 0));

    // Portal state
    const [portalEmail, setPortalEmail] = useState(client.portalEmail || client.email || "");
    const [portalPassword, setPortalPassword] = useState("");
    const [portalPasswordConfirm, setPortalPasswordConfirm] = useState("");
    const [showPortalForm, setShowPortalForm] = useState(false);
    const [portalCreating, setPortalCreating] = useState(false);
    const [copyState, setCopyState] = useState("");

    const logActivity = async (action) => {
        try {
            await logClientActivity(client.id, client.companyName || client.name, action);
        } catch (e) {
            console.error("Failed to log activity:", e);
        }
    };

    const handleCreatePortal = async (e) => {
        e.preventDefault();
        if(!portalEmail || portalEmail.indexOf('@') === -1) return alert("Valid email required");
        if(portalPassword.length < 8) return alert("Password must be at least 8 chars");
        if(portalPassword !== portalPasswordConfirm) return alert("Passwords do not match");

        setPortalCreating(true);
        try {
            const portalUid = await createPortalUser(
                portalEmail, 
                portalPassword, 
                client.id, 
                client.companyName || client.name, 
                client.contactName
            );
            
            const updatePayload = { 
                portalEnabled: true, 
                portalEmail, 
                portalUid, 
                portalCreatedAt: new Date().toISOString() 
            };
            onUpdateClient({...client, ...updatePayload});

            await logActivity("Portal access created");
            setShowPortalForm(false);
            setPortalPassword("");
            setPortalPasswordConfirm("");
        } catch (err) {
            alert("Error creating portal: " + err.message);
        }
        setPortalCreating(false);
    };

    const handleResetPassword = async () => {
        if(!client.portalEmail) return;
        if(window.confirm("Send password reset email to " + client.portalEmail + "?")) {
            try {
                await sendResetPassword(client.portalEmail);
                alert("Password reset email sent to " + client.portalEmail);
                await logActivity("Password reset sent");
            } catch (err) {
                alert("Error sending reset email: " + err.message);
            }
        }
    };

    const handleRevokeAccess = async () => {
        if(window.confirm("Are you sure? Client will lose portal access immediately.")) {
            try {
                await onRevokePortalAccess(client.id);
                onUpdateClient({...client, portalEnabled: false });
                await logActivity("Portal access revoked");
            } catch (err) {
                alert("Error revoking access: " + err.message);
            }
        }
    };

    const handleLogSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!logForm.content) return alert("Content is required");
        
        setIsSavingLog(true);
        try {
            const payload = {
                type: logType,
                clientId: client.id,
                clientName: client.companyName || client.name,
                content: logForm.content,
                sentBy: currentUser.name || currentUser.username,
                status: "pending",
                attachments: []
            };

            if (logType === "call_summary") {
                payload.actionItems = logForm.actionItems;
                payload.deadline = logForm.deadline;
            }

            await submitCommLog(payload);
            await logActivity(`Logged ${logType.replace('_', ' ')}`);
            setLogForm({ content: "", actionItems: "", deadline: "" });
            setShowLogModal(false);
        } catch (err) {
            console.error("Error saving log:", err);
            alert("Failed to save log");
        }
        setIsSavingLog(false);
    };

    const handleMarkAcknowledged = async (logId) => {
        try {
            await updateCommLog(logId, {
                acknowledgedBy: currentUser.name || currentUser.username,
                status: "acknowledged"
            });
            await logActivity("Marked communication as acknowledged");
        } catch (err) {
            console.error("Error acknowledging log:", err);
            alert("Failed to update status");
        }
    };

    return (
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: 24, animation: "fade-in 0.3s ease-out" }}>
            {/* Top Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", color: "var(--text-muted)", fontSize: 14, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                    ← Client Directory
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                    <button style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #dde1e7", background: "white", color: "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>✏️ Edit</button>
                    <button style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#ef4444", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🗑️ Delete</button>
                </div>
            </div>

            {/* Header Card */}
            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 10, padding: 24, marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                    <div style={{ width: 80, height: 80, borderRadius: "50%", background: getColor(client.companyName || client.name || "Client"), color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}>
                        {getInitials(client.companyName || client.name)}
                    </div>
                    <div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>{client.companyName || client.name}</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            {client.industry && <span style={{ background: "#f3f4f6", border: "1px solid #e5e7eb", padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, color: "#4b5563" }}>{client.industry.replace(/[^a-zA-Z\s]/g, '').trim()}</span>}
                            <span style={{ 
                                background: client.clientType === 'Active' ? '#dcfce7' : client.clientType === 'VIP' ? '#fef3c7' : client.clientType === 'Inactive' ? '#f3f4f6' : '#dbeafe', 
                                color: client.clientType === 'Active' ? '#166534' : client.clientType === 'VIP' ? '#92400e' : client.clientType === 'Inactive' ? '#374151' : '#1e40af', 
                                padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, border: `1px solid ${client.clientType === 'Active' ? '#bbf7d0' : client.clientType === 'VIP' ? '#fde68a' : client.clientType === 'Inactive' ? '#e5e7eb' : '#bfdbfe'}` 
                            }}>{client.clientType || "Lead"}</span>
                            {client.tags && client.tags.map(t => <span key={t} style={{ color: "#6b7280", fontSize: 11 }}>#{t}</span>)}
                        </div>
                    </div>
                </div>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-end" }}>
                    {/* Health Score Widget */}
                    {(() => {
                        const health = calculateClientHealth(client, projects, invoices, approvals);
                        return (
                            <div style={{ display: "flex", alignItems: "center", gap: 12, background: `${health.color}11`, padding: "8px 16px", borderRadius: 12, border: `1px solid ${health.color}22` }}>
                                <div style={{ fontSize: 24, fontWeight: 800, color: health.color }}>{health.score}</div>
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: health.color, marginBottom: -2 }}>{health.status}</div>
                                    <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>Health Score</div>
                                </div>
                            </div>
                        );
                    })()}

                    <div style={{ width: 160, marginTop: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                            <span style={{ color: "#6b7280" }}>Priority</span>
                            <span style={{ color: getPriorityColor(client.priorityScore) }}>{client.priorityScore || 5}/10</span>
                        </div>
                        <div style={{ height: 6, background: "#f3f4f6", borderRadius: 3, overflow: "hidden" }}>
                            <div style={{ width: `${(client.priorityScore || 5) * 10}%`, height: "100%", background: getPriorityColor(client.priorityScore), borderRadius: 3 }} />
                        </div>
                    </div>
                    {client.accountManagerName && (
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 11, color: "#6b7280", fontWeight: 600 }}>Account Manager:</span>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#f3f4f6", padding: "2px 8px 2px 2px", borderRadius: 12 }}>
                                <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#3b82f6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700 }}>
                                    {getInitials(client.accountManagerName)}
                                </div>
                                <span style={{ fontSize: 11, fontWeight: 600, color: "#374151" }}>{client.accountManagerName}</span>
                            </div>
                        </div>
                    )}
                    <div style={{ display: "flex", gap: 12, fontSize: 12 }}>
                        {client.contractValue && <div style={{ color: "#374151", fontWeight: 600 }}>💰 ${(client.contractValue || 0).toLocaleString()} {client.retainerValue ? `(+ $${(client.retainerValue || 0).toLocaleString()}/mo)` : ''}</div>}
                        {client.followUpDate && (
                            <div style={{ color: (new Date(client.followUpDate) < new Date(new Date().setHours(0,0,0,0))) ? "#ef4444" : "#4b5563", fontWeight: (new Date(client.followUpDate) < new Date(new Date().setHours(0,0,0,0))) ? 700 : 500 }}>
                                📅 {client.followUpDate}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Grid Layout */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
                {/* Left Column */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {/* Health Breakdown Box */}
                    {(() => {
                        const health = calculateClientHealth(client, projects, invoices, approvals);
                        const clientProjects = projects.filter(p => p.clientId === client.id);
                        const clientInvoices = invoices.filter(i => i.clientId === client.id);
                        const clientApprovals = approvals.filter(a => a.clientId === client.id);
                        
                        const overdueInvoices = clientInvoices.filter(i => i.status === 'sent' && new Date(i.dueDate) < new Date()).length;
                        const delayedProjects = clientProjects.filter(p => p.deadline && new Date(p.deadline) < new Date() && p.progress < 100).length;
                        const rejectionCount = clientApprovals.filter(a => a.status === 'rejected').length;

                        return (
                            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Health Breakdown</div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                        <span style={{ color: "#6b7280" }}>Project Stability</span>
                                        <span style={{ fontWeight: 600, color: delayedProjects > 0 ? "#ef4444" : "#10b981" }}>{delayedProjects > 0 ? `⚠️ ${delayedProjects} Delayed` : "✅ On Track"}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                        <span style={{ color: "#6b7280" }}>Financial Status</span>
                                        <span style={{ fontWeight: 600, color: overdueInvoices > 0 ? "#ef4444" : "#10b981" }}>{overdueInvoices > 0 ? `🚨 ${overdueInvoices} Overdue` : "💳 Up to Date"}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                                        <span style={{ color: "#6b7280" }}>Approval Acceptance</span>
                                        <span style={{ fontWeight: 600, color: rejectionCount > 3 ? "#ef4444" : rejectionCount > 0 ? "#f59e0b" : "#10b981" }}>{rejectionCount > 0 ? `📝 ${rejectionCount} Rejections` : "✨ Clear"}</span>
                                    </div>
                                    <div style={{ height: 1, background: "#f3f4f6", margin: "4px 0" }} />
                                    <div style={{ fontSize: 11, color: "#94a3b8", fontStyle: "italic" }}>
                                        Score calculated from active projects, payment history, and approval feedback loops.
                                    </div>
                                </div>
                            </div>
                        );
                    })()}

                    {/* Contact Box */}
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Contact Information</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                                <span style={{ fontSize: 16 }}>👤</span>
                                <div>
                                    <div style={{ fontWeight: 700, color: "#111827", fontSize: 14 }}>{client.contactName || "No contact name"}</div>
                                    {client.contactRole && <div style={{ color: "#6b7280", marginTop: 2 }}>{client.contactRole}</div>}
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <span style={{ fontSize: 16 }}>📧</span>
                                <a href={`mailto:${client.email}`} style={{ color: "#3b82f6", textDecoration: "none", fontWeight: 500, wordBreak: "break-all" }}>{client.email || "No email"}</a>
                            </div>
                            {(client.phone || client.location || client.website || client.source) && <div style={{ height: 1, background: "#f3f4f6", margin: "4px 0" }} />}
                            {client.phone && (
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <span style={{ fontSize: 16 }}>📞</span>
                                    <a href={`tel:${client.phone}`} style={{ color: "#111827", textDecoration: "none" }}>{client.phone}</a>
                                </div>
                            )}
                            {client.location && (
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <span style={{ fontSize: 16 }}>📍</span>
                                    <span style={{ color: "#374151" }}>{client.location}</span>
                                </div>
                            )}
                            {client.website && (
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <span style={{ fontSize: 16 }}>🌐</span>
                                    <a href={client.website.startsWith('http') ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" style={{ color: "#3b82f6", textDecoration: "none", fontWeight: 500 }}>{client.website}</a>
                                </div>
                            )}
                            {client.source && (
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <span style={{ fontSize: 16 }}>📣</span>
                                    <span style={{ color: "#6b7280" }}>Source: <span style={{ color: "#374151", fontWeight: 500 }}>{client.source}</span></span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notes Box */}
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Notes</div>
                        {client.notes ? (
                            <div style={{ backgroundColor: "#f9fafb", border: "1px solid #f3f4f6", borderRadius: 6, padding: 16, color: "#374151", fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                                {client.notes}
                            </div>
                        ) : (
                            <div style={{ color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>No notes added.</div>
                        )}
                    </div>
                </div>

                {/* Right Column */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {/* Linked Projects */}
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", minHeight: 180 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase" }}>Linked Projects</div>
                            <button style={{ background: "none", border: "none", color: "#3b82f6", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>+ Link</button>
                        </div>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                            {loadingProjects ? (
                                <div style={{ color: "#9ca3af", fontSize: 13 }}>Loading...</div>
                            ) : linkedProjects.length === 0 ? (
                                <div style={{ color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>No projects linked yet</div>
                            ) : (
                                linkedProjects.map(p => (
                                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "#f9fafb", border: "1px solid #f3f4f6", borderRadius: 6 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{p.title}</div>
                                        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                            <span style={{ padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700, background: p.status === 'completed' ? '#dcfce7' : '#dbeafe', color: p.status === 'completed' ? '#166534' : '#1e40af' }}>{p.status || 'Active'}</span>
                                            {p.deadline && <span style={{ fontSize: 11, color: "#6b7280" }}>{new Date(p.deadline).toLocaleDateString()}</span>}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Activity Log */}
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", minHeight: 220 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Activity Log</div>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                            {loadingLogs ? (
                                <div style={{ color: "#9ca3af", fontSize: 13 }}>Loading...</div>
                            ) : activityLogs.length === 0 ? (
                                <div style={{ color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>No activity yet</div>
                            ) : (
                                activityLogs.map((log, i) => (
                                    <div key={i} style={{ display: "flex", gap: 12, fontSize: 12 }}>
                                        <div style={{ color: "#9ca3af", width: 40, fontFamily: "var(--font-mono)", fontSize: 10, paddingTop: 2 }}>{log.timestamp ? new Date(log.timestamp.toMillis ? log.timestamp.toMillis() : log.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Just now'}</div>
                                        <div>
                                            <div style={{ color: "#111827", fontWeight: 500 }}>{log.action}</div>
                                            <div style={{ color: "#6b7280", fontSize: 11 }}>by {log.by}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Communications Log Section */}
            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 24, marginBottom: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase" }}>Communications Log</div>
                        {comms.filter(c => c.status === "pending").length > 0 && (
                            <span style={{ background: "#ef4444", color: "white", borderRadius: 12, padding: "2px 8px", fontSize: 10, fontWeight: 800 }}>
                                {comms.filter(c => c.status === "pending").length} PENDING
                            </span>
                        )}
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                        <button 
                            onClick={() => { setLogType("call_summary"); setShowLogModal(true); }}
                            style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #2b9bdb", background: "white", color: "#2b9bdb", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                            📞 Log Call Summary
                        </button>
                        <button 
                            onClick={() => { setLogType("group_message"); setShowLogModal(true); }}
                            style={{ padding: "8px 16px", borderRadius: 6, border: "none", background: "#f3f4f6", color: "#4b5563", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                            💬 Log Message
                        </button>
                    </div>
                </div>

                {/* Filter Pills */}
                <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
                    {["All", "Pending", "Call Summaries", "Approvals"].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilterComm(f)}
                            style={{
                                padding: "6px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700, cursor: "pointer",
                                border: "1px solid",
                                borderColor: filterComm === f ? "#2b9bdb" : "#e5e7eb",
                                background: filterComm === f ? "#2b9bdb" : "white",
                                color: filterComm === f ? "white" : "#64748b"
                            }}
                        >
                            {f}
                        </button>
                    ))}
                </div>

                {/* Comms List */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {loadingComms ? (
                        <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", fontSize: 13 }}>Loading communications...</div>
                    ) : comms.length === 0 ? (
                        <div style={{ padding: 40, textAlign: "center", border: "1px dashed #e5e7eb", borderRadius: 8, color: "#9ca3af", fontSize: 13 }}>
                            No communication logs found for this client.
                        </div>
                    ) : (
                        comms
                        .filter(c => {
                            if (filterComm === "Pending") return c.status === "pending";
                            if (filterComm === "Call Summaries") return c.type === "call_summary";
                            if (filterComm === "Approvals") return c.type === "approval";
                            return true;
                        })
                        .map(comm => (
                            <div key={comm.id} style={{ 
                                padding: 16, border: "1px solid #f3f4f6", borderRadius: 8, background: comm.status === 'pending' ? '#fffbeb' : '#f9fafb',
                                display: "flex", justifyContent: "space-between", alignItems: "flex-start"
                            }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                                        <span style={{ 
                                            padding: "3px 8px", borderRadius: 4, fontSize: 10, fontWeight: 800, textTransform: "uppercase",
                                            background: comm.type === 'call_summary' ? '#dbeafe' : comm.type === 'group_message' ? '#dcfce7' : '#f3f4f6',
                                            color: comm.type === 'call_summary' ? '#1e40af' : comm.type === 'group_message' ? '#166534' : '#4b5563'
                                        }}>
                                            {comm.type.replace('_', ' ')}
                                        </span>
                                        <span style={{ fontSize: 11, color: "#94a3b8" }}>
                                            {comm.sentAt ? new Date(comm.sentAt.toMillis ? comm.sentAt.toMillis() : comm.sentAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                                        </span>
                                        <span style={{ fontSize: 11, color: "#64748b" }}>by {comm.sentBy}</span>
                                    </div>
                                    <div style={{ fontSize: 14, color: "#1e293b", fontWeight: 500, lineHeight: 1.5 }}>{comm.content}</div>
                                    {comm.actionItems && (
                                        <div style={{ marginTop: 10, padding: 10, background: "rgba(0,0,0,0.02)", borderRadius: 4, fontSize: 12 }}>
                                            <div style={{ fontWeight: 700, color: "#64748b", fontSize: 11, textTransform: "uppercase", marginBottom: 4 }}>Action Items:</div>
                                            <div style={{ color: "#475569", whiteSpace: "pre-wrap" }}>{comm.actionItems}</div>
                                            {comm.deadline && <div style={{ marginTop: 8, color: "#ef4444", fontWeight: 700, fontSize: 11 }}>📅 Deadline: {comm.deadline}</div>}
                                        </div>
                                    )}
                                    {comm.status === 'acknowledged' && (
                                        <div style={{ marginTop: 8, fontSize: 11, color: "#10b981", fontWeight: 600 }}>
                                            ✓ Acknowledged by {comm.acknowledgedBy} on {new Date(comm.acknowledgedAt.toMillis ? comm.acknowledgedAt.toMillis() : comm.acknowledgedAt).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                                <div style={{ marginLeft: 20 }}>
                                    {comm.status === 'pending' ? (
                                        <button 
                                            onClick={() => handleMarkAcknowledged(comm.id)}
                                            style={{ padding: "6px 12px", borderRadius: 6, border: "none", background: "#fef3c7", color: "#92400e", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                                        >
                                            🟡 Mark Acknowledged
                                        </button>
                                    ) : (
                                        <div style={{ padding: "6px 12px", borderRadius: 6, background: "#dcfce7", color: "#166534", fontSize: 11, fontWeight: 700 }}>
                                            ✅ Acknowledged
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Log Communication Modal */}
            {showLogModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
                    <div className="scale-in" style={{ background: "white", borderRadius: 12, width: "100%", maxWidth: 500, padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#111827" }}>
                                {logType === 'call_summary' ? 'Log Call Summary' : 'Log Message'}
                            </h3>
                            <button onClick={() => setShowLogModal(false)} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#9ca3af" }}>×</button>
                        </div>

                        <form onSubmit={handleLogSubmit}>
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#4b5563", marginBottom: 6 }}>
                                    {logType === 'call_summary' ? 'What was discussed?' : 'Message Content'}
                                </label>
                                <textarea 
                                    required
                                    style={{ width: "100%", padding: 12, border: "1px solid #d1d5db", borderRadius: 6, fontSize: 14, minHeight: 100, outline: "none", resize: "vertical" }}
                                    value={logForm.content}
                                    onChange={e => setLogForm({...logForm, content: e.target.value})}
                                    placeholder={logType === 'call_summary' ? "Summary of the conversation..." : "Enter message details..."}
                                />
                            </div>

                            {logType === 'call_summary' && (
                                <>
                                    <div style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#4b5563", marginBottom: 6 }}>Action Items (one per line)</label>
                                        <textarea 
                                            style={{ width: "100%", padding: 12, border: "1px solid #d1d5db", borderRadius: 6, fontSize: 14, minHeight: 80, outline: "none", resize: "vertical" }}
                                            value={logForm.actionItems}
                                            onChange={e => setLogForm({...logForm, actionItems: e.target.value})}
                                            placeholder="- Item 1&#10;- Item 2"
                                        />
                                    </div>
                                    <div style={{ marginBottom: 24 }}>
                                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#4b5563", marginBottom: 6 }}>Deadline Date</label>
                                        <input 
                                            type="date"
                                            style={{ width: "100%", padding: 10, border: "1px solid #d1d5db", borderRadius: 6, fontSize: 14, outline: "none" }}
                                            value={logForm.deadline}
                                            onChange={e => setLogForm({...logForm, deadline: e.target.value})}
                                        />
                                    </div>
                                </>
                            )}

                            <div style={{ display: "flex", gap: 12 }}>
                                <button 
                                    type="button" 
                                    onClick={() => setShowLogModal(false)}
                                    style={{ flex: 1, padding: "12px", borderRadius: 6, border: "1px solid #d1d5db", background: "white", color: "#4b5563", fontWeight: 700, cursor: "pointer" }}
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={isSavingLog}
                                    style={{ flex: 1, padding: "12px", borderRadius: 6, border: "none", background: "#2b9bdb", color: "white", fontWeight: 700, cursor: isSavingLog ? "not-allowed" : "pointer" }}
                                >
                                    {isSavingLog ? "Saving..." : "Save Log Entry"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Portal Access Box */}
            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 32, boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#111827", marginBottom: 24, display: "flex", alignItems: "center", gap: 8 }}>
                    <span>🔐</span> Portal Access
                </div>

                {!client.portalEnabled ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px", textAlign: "center", border: "1px dashed #d1d5db", borderRadius: 8, background: "#f9fafb" }}>
                        <div style={{ fontSize: 48, opacity: 0.3, marginBottom: 16 }}>🔒</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 8 }}>No portal access created yet</div>
                        <div style={{ fontSize: 13, color: "#6b7280", maxWidth: 300, marginBottom: 24 }}>Create login credentials so this client can view their projects and updates.</div>
                        
                        {!showPortalForm ? (
                            <button onClick={() => setShowPortalForm(true)} style={{ background: "#2b9bdb", color: "white", border: "none", padding: "10px 24px", borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: "pointer", boxShadow: "0 2px 4px rgba(43, 155, 219, 0.2)" }}>🔑 Create Portal Login</button>
                        ) : (
                            <form onSubmit={handleCreatePortal} style={{ width: "100%", maxWidth: 360, textAlign: "left", background: "white", padding: 24, borderRadius: 8, border: "1px solid #e5e7eb", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}>
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 6 }}>Login Email</label>
                                    <input type="email" required value={portalEmail} onChange={e=>setPortalEmail(e.target.value)} style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 13, outline: "none" }} />
                                </div>
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 6 }}>Password</label>
                                    <input type="text" required placeholder="Min 8 chars" value={portalPassword} onChange={e=>setPortalPassword(e.target.value)} style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 13, outline: "none" }} />
                                </div>
                                <div style={{ marginBottom: 24 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 6 }}>Confirm Password</label>
                                    <input type="text" required placeholder="Match password" value={portalPasswordConfirm} onChange={e=>setPortalPasswordConfirm(e.target.value)} style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 13, outline: "none" }} />
                                </div>
                                <div style={{ display: "flex", gap: 12 }}>
                                    <button type="button" onClick={() => setShowPortalForm(false)} style={{ flex: 1, padding: "10px", borderRadius: 6, border: "1px solid #d1d5db", background: "white", color: "#6b7280", fontWeight: 600, cursor: "pointer", fontSize: 13 }}>Cancel</button>
                                    <button type="submit" disabled={portalCreating} style={{ flex: 1, padding: "10px", borderRadius: 6, border: "none", background: "#10b981", color: "white", fontWeight: 600, cursor: portalCreating ? "not-allowed" : "pointer", fontSize: 13 }}>{portalCreating ? "Setting up..." : "✅ Create Access"}</button>
                                </div>
                            </form>
                        )}
                    </div>
                ) : (
                    <div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 24, marginBottom: 24 }}>
                            {/* Access Status */}
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 12 }}>Access Status</div>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                                    <span style={{ padding: "4px 10px", background: "#dcfce7", color: "#166534", borderRadius: 12, fontSize: 11, fontWeight: 800 }}>✅ PORTAL ACTIVE</span>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#6b7280" }}>Email:</span> <span style={{ fontWeight: 600, color: "#111827" }}>{client.portalEmail}</span></div>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#6b7280" }}>Created:</span> <span style={{ color: "#111827" }}>{client.portalCreatedAt ? new Date(client.portalCreatedAt).toLocaleDateString() : 'Unknown'}</span></div>
                                </div>
                            </div>
                            
                            {/* Access Controls */}
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 12 }}>Access Controls</div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                    <button onClick={handleResetPassword} style={{ padding: "10px 16px", borderRadius: 6, border: "1px solid #d1d5db", background: "white", color: "#374151", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                                        <span>🔄</span> Send Password Reset Email
                                    </button>
                                    <button onClick={handleRevokeAccess} style={{ padding: "10px 16px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#ef4444", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                                        <span>❌</span> Revoke Portal Access
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Client Login Link */}
                        <div style={{ background: "#f0f6fc", border: "1px solid #c3dff7", borderRadius: 8, padding: 24 }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: "#0c4a6e", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                                <span>🔗</span> Client Login Link
                            </div>
                            
                            <input type="text" readOnly value={portalLink} style={{ width: "100%", padding: "12px 16px", background: "white", border: "1px solid #bae6fd", borderRadius: 6, fontSize: 13, color: "#0369a1", marginBottom: 16, outline: "none", fontFamily: "var(--font-mono)" }} />
                            
                            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                                <button onClick={handleCopyLink} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #2b9bdb", background: "white", color: "#2b9bdb", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, minWidth: 120, justifyContent: "center" }}>
                                    {copyState === "link" ? "✅ Copied!" : "📋 Copy Link"}
                                </button>
                                <button onClick={() => window.open(`mailto:${client.email}?subject=Your QMEX Client Portal Access&body=${mailtoBody}`)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #34a853", background: "white", color: "#34a853", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                                    📧 Send via Email
                                </button>
                                <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #25d366", background: "white", color: "#25d366", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                                    💬 Send via WhatsApp
                                </button>
                            </div>

                            <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6, fontStyle: "italic" }}>
                                <span>ℹ️</span> Share password separately for security. Client will see their projects and updates only.
                            </div>

                            {/* Quick Credentials Card */}
                            <div style={{ marginTop: 24 }}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>📋 Quick Credentials Card</div>
                                <div style={{ background: "white", border: "1px solid #cbd5e1", borderRadius: 6, padding: 16, fontFamily: "var(--font-mono)", fontSize: 12, color: "#1e293b", position: "relative" }}>
                                    <div style={{ marginBottom: 4 }}>🏢 QMEX Portal Credentials</div>
                                    <div style={{ marginBottom: 4 }}>Company: {client.companyName || client.name}</div>
                                    <div style={{ marginBottom: 4 }}>Login:   {client.portalEmail}</div>
                                    <div>URL:     {portalLink}</div>
                                    <button onClick={handleCopyAll} style={{ position: "absolute", top: 12, right: 12, padding: "4px 10px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 4, fontSize: 11, fontWeight: 600, color: "#475569", cursor: "pointer" }}>
                                        {copyState === "all" ? "✓ Copied" : "Copy All"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
