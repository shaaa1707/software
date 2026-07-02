import React, { useState, useMemo } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

const EMPTY_FORM = { type: "client_message", clientName: "", content: "", actionItems: "", deadline: "" };

export default function CommsScreen() {
    const { currentUser } = useApp();
    const { communications: comms } = useData();
    const { updateCommLog: updateCommunication, submitCommLog } = useActions();
    const navigate = useNavigate();

    const isPrivileged = currentUser?.role === 'owner' || currentUser?.role === 'admin';

    const [filter, setFilter] = useState("Pending");
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);

    const handleAcknowledge = async (comm) => {
        try {
            await updateCommunication(comm.id, {
                status: "acknowledged",
                acknowledgedBy: currentUser.name || currentUser.username
            });
        } catch (e) {
            alert("Failed to acknowledge");
        }
    };

    const handleApprove = async (comm) => {
        try {
            await updateCommunication(comm.id, {
                status: "pending",
                approvedBy: currentUser.name || currentUser.username,
                approvedAt: new Date().toISOString()
            });
        } catch (e) {
            alert("Failed to approve");
        }
    };

    const handleReject = async (comm) => {
        if (!window.confirm("Reject and remove this communication?")) return;
        try {
            await updateCommunication(comm.id, {
                status: "rejected",
                rejectedBy: currentUser.name || currentUser.username,
                rejectedAt: new Date().toISOString()
            });
        } catch (e) {
            alert("Failed to reject");
        }
    };

    const onNavigateToClient = (clientId) => {
        navigate('/clients', { state: { clientId } });
    };

    // Determine which tabs are visible
    const tabs = isPrivileged
        ? ["Pending", "Awaiting Approval", "Call Summaries", "All"]
        : ["Pending", "My Submissions", "Call Summaries", "All"];

    const filteredComms = useMemo(() => {
        return comms.filter(c => {
            if (filter === "Pending") return c.status === "pending";
            if (filter === "Call Summaries") return c.type === "call_summary" && c.status !== "pending_approval" && c.status !== "rejected";
            if (filter === "Awaiting Approval") return c.status === "pending_approval";
            if (filter === "My Submissions") return c.submittedById === currentUser?.id;
            // "All" — exclude rejected, exclude pending_approval for non-privileged
            if (!isPrivileged) return c.status !== "pending_approval" && c.status !== "rejected";
            return true;
        });
    }, [comms, filter, currentUser, isPrivileged]);

    const pendingApprovalCount = useMemo(() =>
        comms.filter(c => c.status === "pending_approval").length, [comms]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.clientName.trim() || !form.content.trim()) {
            alert("Client name and content are required.");
            return;
        }
        setSubmitting(true);
        try {
            const status = isPrivileged ? "pending" : "pending_approval";
            await submitCommLog({
                type: form.type,
                clientName: form.clientName.trim(),
                content: form.content.trim(),
                actionItems: form.actionItems.trim() || null,
                deadline: form.deadline || null,
                sentBy: currentUser?.name || currentUser?.username || "Unknown",
                submittedById: currentUser?.id,
                status,
            });
            setForm(EMPTY_FORM);
            setShowModal(false);
            if (!isPrivileged) {
                alert("✅ Your communication has been submitted and is awaiting admin approval.");
            }
        } catch (err) {
            alert("Failed to submit: " + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const inputStyle = {
        width: "100%", padding: "10px 14px", borderRadius: 8,
        border: "1px solid var(--border)", background: "var(--bg)",
        color: "var(--text)", fontSize: 14, outline: "none",
        boxSizing: "border-box"
    };
    const labelStyle = {
        fontSize: 12, fontWeight: 700, color: "var(--text-muted)",
        display: "block", marginBottom: 6
    };

    const getStatusBadge = (status) => {
        if (status === "pending_approval") return { label: "Awaiting Approval", bg: "#fef9c3", color: "#854d0e" };
        if (status === "acknowledged") return { label: "Acknowledged", bg: "#d1fae5", color: "#065f46" };
        if (status === "rejected") return { label: "Rejected", bg: "#fee2e2", color: "#991b1b" };
        return null;
    };

    return (
        <div style={{ padding: 24, maxWidth: 1000, margin: "0 auto" }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: "var(--text)" }}>Communications Hub</h2>
                    <p style={{ color: "var(--text-muted)", margin: "4px 0 0 0", fontSize: 14 }}>
                        {isPrivileged ? "Global overview of all client interactions and summaries" : "Submit and track your communications"}
                    </p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <button
                        onClick={() => setShowModal(true)}
                        style={{
                            padding: "9px 18px", borderRadius: 8, border: "none",
                            background: "linear-gradient(135deg, #3b82f6, #6366f1)",
                            color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer",
                            display: "flex", alignItems: "center", gap: 6,
                            boxShadow: "0 2px 8px rgba(99,102,241,0.35)"
                        }}
                    >
                        ✉️ New Communication
                    </button>
                    {isPrivileged && (
                        <button
                            onClick={() => {}}
                            style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                            title="Data updates automatically in real-time"
                        >
                            🔄 Refresh
                        </button>
                    )}
                </div>
            </div>

            {/* Approval notice banner for non-privileged */}
            {!isPrivileged && (
                <div style={{
                    padding: "12px 16px", borderRadius: 10, marginBottom: 20,
                    background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)",
                    fontSize: 13, color: "var(--text)", display: "flex", alignItems: "center", gap: 8
                }}>
                    <span style={{ fontSize: 16 }}>ℹ️</span>
                    <span>Your submissions will be reviewed by an admin before they are published.</span>
                </div>
            )}

            {/* Filter Bar */}
            <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
                {tabs.map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        style={{
                            padding: "8px 18px", borderRadius: 24, fontSize: 13, fontWeight: 700, cursor: "pointer",
                            transition: "all 0.2s", border: "1px solid", position: "relative",
                            borderColor: filter === f ? "#3b82f6" : "var(--border)",
                            background: filter === f ? "#3b82f6" : "var(--surface)",
                            color: filter === f ? "white" : "var(--text-muted)"
                        }}
                    >
                        {f}
                        {f === "Awaiting Approval" && pendingApprovalCount > 0 && (
                            <span style={{
                                position: "absolute", top: -6, right: -6,
                                background: "#ef4444", color: "white",
                                borderRadius: "50%", fontSize: 10, fontWeight: 800,
                                width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center"
                            }}>
                                {pendingApprovalCount}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* List */}
            {filteredComms.length === 0 ? (
                <div style={{ padding: 80, textAlign: "center", background: "var(--surface)", borderRadius: 16, border: "1px dashed var(--border)" }}>
                    <div style={{ fontSize: 40, marginBottom: 16 }}>
                        {filter === "Awaiting Approval" ? "🕐" : "✅"}
                    </div>
                    <div style={{ fontWeight: 700, color: "var(--text)" }}>
                        {filter === "Awaiting Approval" ? "No submissions awaiting approval." : `No ${filter.toLowerCase()} found.`}
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4 }}>
                        {filter === "Awaiting Approval" ? "All clear — nothing needs your review." : "All messages and call summaries are acknowledged."}
                    </div>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    {filteredComms.map(comm => {
                        const badge = getStatusBadge(comm.status);
                        const isAwaitingApproval = comm.status === "pending_approval";
                        return (
                            <div key={comm.id} style={{
                                background: "var(--surface)", border: `1px solid ${isAwaitingApproval ? "rgba(234,179,8,0.4)" : "var(--border)"}`,
                                borderRadius: 12, padding: 20,
                                boxShadow: isAwaitingApproval ? "0 2px 12px rgba(234,179,8,0.1)" : "0 2px 4px rgba(0,0,0,0.02)",
                                transition: "transform 0.2s"
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                                        <span style={{
                                            padding: "4px 10px", borderRadius: 6, fontSize: 10, fontWeight: 800, textTransform: "uppercase",
                                            background: comm.type === 'call_summary' ? '#dbeafe' : '#f1f5f9',
                                            color: comm.type === 'call_summary' ? '#1e40af' : '#475569'
                                        }}>
                                            {comm.type.replace('_', ' ')}
                                        </span>
                                        <div style={{ fontSize: 15, fontWeight: 800, color: "var(--text)" }}>{comm.clientName}</div>
                                        {badge && (
                                            <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 10, fontWeight: 800, background: badge.bg, color: badge.color }}>
                                                {badge.label}
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: 12, color: "var(--text-muted)", flexShrink: 0, marginLeft: 8 }}>
                                        {comm.sentAt ? new Date(comm.sentAt.toDate()).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                                    </div>
                                </div>

                                <div style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.6, marginBottom: comm.actionItems ? 12 : 16 }}>
                                    {comm.content}
                                </div>

                                {comm.actionItems && (
                                    <div style={{ marginBottom: 16, padding: "12px 16px", background: "rgba(0,0,0,0.03)", borderRadius: 8 }}>
                                        <div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase" }}>Action Items</div>
                                        <div style={{ fontSize: 13, color: "var(--text)", whiteSpace: "pre-wrap" }}>{comm.actionItems}</div>
                                        {comm.deadline && <div style={{ marginTop: 8, fontSize: 12, color: "var(--error)", fontWeight: 700 }}>📅 Deadline: {comm.deadline}</div>}
                                    </div>
                                )}

                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                        Submitted by <span style={{ fontWeight: 700, color: "var(--text)" }}>{comm.sentBy}</span>
                                    </div>
                                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                        {/* Admin approval controls */}
                                        {isPrivileged && isAwaitingApproval && (
                                            <>
                                                <button
                                                    onClick={() => handleApprove(comm)}
                                                    style={{ padding: "6px 14px", borderRadius: 6, border: "none", background: "#d1fae5", color: "#065f46", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                                                >
                                                    ✅ Approve
                                                </button>
                                                <button
                                                    onClick={() => handleReject(comm)}
                                                    style={{ padding: "6px 14px", borderRadius: 6, border: "none", background: "#fee2e2", color: "#991b1b", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                                                >
                                                    ✕ Reject
                                                </button>
                                            </>
                                        )}
                                        {/* Acknowledge button for live entries */}
                                        {comm.status === 'pending' && isPrivileged && (
                                            <button
                                                onClick={() => handleAcknowledge(comm)}
                                                style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "#fef3c7", color: "#92400e", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                                            >
                                                🟡 Mark Acknowledged
                                            </button>
                                        )}
                                        {comm.status === 'acknowledged' && (
                                            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#10b981", fontWeight: 700 }}>
                                                <span>✅</span> Acknowledged
                                            </div>
                                        )}
                                        {comm.status === 'rejected' && (
                                            <div style={{ fontSize: 12, color: "#ef4444", fontWeight: 700 }}>✕ Rejected</div>
                                        )}
                                        {/* For non-privileged, pending_approval just shows status pill */}
                                        {!isPrivileged && isAwaitingApproval && (
                                            <div style={{ fontSize: 12, color: "#854d0e", fontWeight: 700 }}>⏳ Pending Review</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* New Communication Modal */}
            {showModal && (
                <div
                    onClick={() => setShowModal(false)}
                    style={{
                        position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        zIndex: 9999, backdropFilter: "blur(4px)"
                    }}
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        style={{
                            background: "var(--surface)", borderRadius: 16, padding: 32,
                            width: "100%", maxWidth: 540, boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
                            border: "1px solid var(--border)", maxHeight: "90vh", overflowY: "auto"
                        }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "var(--text)" }}>New Communication</h3>
                                <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "var(--text-muted)" }}>
                                    {isPrivileged
                                        ? "Log a client interaction or call summary"
                                        : "Submit for admin review before publishing"}
                                </p>
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 }}>✕</button>
                        </div>

                        {/* Approval notice inside modal for employees/clients */}
                        {!isPrivileged && (
                            <div style={{
                                padding: "10px 14px", borderRadius: 8, marginBottom: 20,
                                background: "rgba(234,179,8,0.1)", border: "1px solid rgba(234,179,8,0.3)",
                                fontSize: 12, color: "#92400e", fontWeight: 600
                            }}>
                                ⏳ Your communication will be sent to admin for approval before it goes live.
                            </div>
                        )}

                        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                            <div>
                                <label style={labelStyle}>Type</label>
                                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} style={inputStyle}>
                                    <option value="client_message">Client Message</option>
                                    <option value="call_summary">Call Summary</option>
                                </select>
                            </div>

                            <div>
                                <label style={labelStyle}>Client Name *</label>
                                <input
                                    type="text" placeholder="e.g. Acme Corp"
                                    value={form.clientName}
                                    onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))}
                                    style={inputStyle} required
                                />
                            </div>

                            <div>
                                <label style={labelStyle}>Content *</label>
                                <textarea
                                    rows={4} placeholder="Describe what was discussed or the message content..."
                                    value={form.content}
                                    onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                                    style={{ ...inputStyle, resize: "vertical", minHeight: 90, fontFamily: "inherit" }}
                                    required
                                />
                            </div>

                            <div>
                                <label style={labelStyle}>Action Items <span style={{ fontWeight: 400, opacity: 0.6 }}>(optional)</span></label>
                                <textarea
                                    rows={2} placeholder="List follow-up actions or next steps..."
                                    value={form.actionItems}
                                    onChange={e => setForm(f => ({ ...f, actionItems: e.target.value }))}
                                    style={{ ...inputStyle, resize: "vertical", minHeight: 60, fontFamily: "inherit" }}
                                />
                            </div>

                            <div>
                                <label style={labelStyle}>Deadline <span style={{ fontWeight: 400, opacity: 0.6 }}>(optional)</span></label>
                                <input
                                    type="date" value={form.deadline}
                                    onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                                    style={inputStyle}
                                />
                            </div>

                            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 4 }}>
                                <button
                                    type="button"
                                    onClick={() => { setShowModal(false); setForm(EMPTY_FORM); }}
                                    style={{ padding: "10px 20px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit" disabled={submitting}
                                    style={{
                                        padding: "10px 24px", borderRadius: 8, border: "none",
                                        background: submitting ? "#a5b4fc" : "linear-gradient(135deg, #3b82f6, #6366f1)",
                                        color: "white", fontSize: 14, fontWeight: 700,
                                        cursor: submitting ? "not-allowed" : "pointer",
                                        boxShadow: submitting ? "none" : "0 2px 8px rgba(99,102,241,0.35)"
                                    }}
                                >
                                    {submitting ? "Submitting..." : isPrivileged ? "Publish" : "Submit for Approval"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
