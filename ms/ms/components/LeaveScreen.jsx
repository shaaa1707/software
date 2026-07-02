import React, { useState, useMemo } from 'react';
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

export default function LeaveScreen() {
    const { currentUser, isDark } = useApp();
    const { leaves } = useData();
    const { approveLeave, rejectLeave, requestLeave, markLeaveAsLOP } = useActions();
    const navigate = useNavigate();
    const onBack = () => navigate(-1);
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';
    const [activeTab, setActiveTab] = useState(isAdmin ? "all_requests" : "my_leaves");
    const [formType, setFormType] = useState("full-day"); // full-day, half-day, permission
    const [approving, setApproving] = useState(false);
    
    // Form States
    const [leaveType, setLeaveType] = useState("sick");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [singleDate, setSingleDate] = useState("");
    const [session, setSession] = useState("morning");
    const [fromTime, setFromTime] = useState("");
    const [toTime, setToTime] = useState("");
    const [reason, setReason] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const myLeaves = useMemo(() => (leaves || []).filter(l => l.userId === currentUser?.id), [leaves, currentUser]);
    const pendingCount = useMemo(() => (leaves || []).filter(l => l.status === "pending").length, [leaves]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!reason) return alert("Reason is required");
        setIsSubmitting(true);
        try {
            const leaveId = "lv_" + Date.now();
            const newLeave = {
                id: leaveId,
                userId: currentUser.id,
                userName: currentUser.name,
                status: "pending",
                type: formType === "permission" ? "permission" : leaveType,
                leaveCategory: formType,
                reason,
                from: formType === "full-day" ? startDate : singleDate,
                to: formType === "full-day" ? endDate : singleDate,
                halfDaySession: formType === "half-day" ? session : null,
                permissionFrom: formType === "permission" ? fromTime : null,
                permissionTo: formType === "permission" ? toTime : null,
            };
            
            await requestLeave(newLeave);

            alert("Request submitted successfully!");
            setReason("");
            setActiveTab("my_leaves");
        } catch (err) {
            console.error(err);
            alert("Failed to submit request: " + err.message);
        }
        setIsSubmitting(false);
    };

    const getStatusBadge = (status, lopFlag) => {
        if (lopFlag) return <span style={{ padding: "4px 8px", borderRadius: 6, background: "var(--surface-3)", color: "var(--text-muted)", fontSize: 10, fontWeight: 700 }}>LOP</span>;
        switch (status) {
            case "approved": return <span style={{ padding: "4px 8px", borderRadius: 6, background: "var(--success-bg)", color: "var(--success)", fontSize: 10, fontWeight: 700 }}>APPROVED</span>;
            case "rejected": return <span style={{ padding: "4px 8px", borderRadius: 6, background: "var(--error-bg)", color: "var(--error)", fontSize: 10, fontWeight: 700 }}>REJECTED</span>;
            default: return <span style={{ padding: "4px 8px", borderRadius: 6, background: "var(--warning-bg)", color: "var(--warning)", fontSize: 10, fontWeight: 700 }}>PENDING</span>;
        }
    };

    return (
        <div style={{ padding: 24, background: "var(--background)", minHeight: "100vh", color: "var(--text)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h2 style={{ margin: 0 }}>Leave Management</h2>
                    <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 14 }}>Apply for leaves and track status</p>
                </div>
                <button onClick={onBack} className="btn-premium" style={{ padding: "10px 20px" }}>Back to System</button>
            </div>

            <div style={{ display: "flex", gap: 12, marginBottom: 24, borderBottom: "1px solid var(--border)", paddingBottom: 0 }}>
                {!isAdmin && (
                    <button 
                        onClick={() => setActiveTab("my_leaves")}
                        style={{ padding: "12px 16px", background: "none", border: "none", borderBottom: activeTab === "my_leaves" ? "2px solid var(--accent)" : "none", color: activeTab === "my_leaves" ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontWeight: 600 }}
                    >
                        My Leaves
                    </button>
                )}
                {!isAdmin && (
                    <button 
                        onClick={() => setActiveTab("apply")}
                        style={{ padding: "12px 16px", background: "none", border: "none", borderBottom: activeTab === "apply" ? "2px solid var(--accent)" : "none", color: activeTab === "apply" ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontWeight: 600 }}
                    >
                        Apply Leave
                    </button>
                )}
                {isAdmin && (
                    <button 
                        onClick={() => setActiveTab("all_requests")}
                        style={{ padding: "12px 16px", background: "none", border: "none", borderBottom: activeTab === "all_requests" ? "2px solid var(--accent)" : "none", color: activeTab === "all_requests" ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontWeight: 600 }}
                    >
                        All Requests {pendingCount > 0 && <span style={{ marginLeft: 6, background: "var(--accent)", color: "#fff", padding: "2px 6px", borderRadius: 10, fontSize: 10 }}>{pendingCount}</span>}
                    </button>
                )}
                {isAdmin && (
                    <button 
                        onClick={() => setActiveTab("permissions")}
                        style={{ padding: "12px 16px", background: "none", border: "none", borderBottom: activeTab === "permissions" ? "2px solid var(--accent)" : "none", color: activeTab === "permissions" ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontWeight: 600 }}
                    >
                        Permissions
                    </button>
                )}
            </div>

            {activeTab === "my_leaves" && (
                <div>
                    <div className="premium-card" style={{ padding: 20, marginBottom: 24, background: "var(--surface)", display: "flex", gap: 32 }}>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>SICK LEAVE</div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>{currentUser?.leaveBalance?.sick || 0} / 6</div>
                        </div>
                        <div style={{ width: 1, background: "var(--border)" }}></div>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>CASUAL LEAVE</div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>{currentUser?.leaveBalance?.casual || 0} / 6</div>
                        </div>
                        <div style={{ width: 1, background: "var(--border)" }}></div>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>ANNUAL LEAVE</div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>{currentUser?.leaveBalance?.annual || 0} / 12</div>
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
                        {myLeaves.length === 0 ? (
                            <p style={{ color: "var(--text-muted)" }}>No leave requests found.</p>
                        ) : myLeaves.map(l => (
                            <div key={l.id} className="premium-card" style={{ padding: 16, background: "var(--surface)" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                                    <span style={{ fontSize: 10, fontWeight: 800, color: "var(--accent)", textTransform: "uppercase" }}>{l.type} • {l.leaveCategory}</span>
                                    {getStatusBadge(l.status, l.lopFlag)}
                                </div>
                                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                                    {l.from} {l.to !== l.from && ` to ${l.to}`}
                                </div>
                                {l.leaveCategory === "permission" && (
                                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                                        🕒 {l.permissionFrom} - {l.permissionTo}
                                    </div>
                                )}
                                <div style={{ fontSize: 13, marginTop: 12, lineClamp: 2, overflow: "hidden" }}>{l.reason}</div>
                                {l.lopFlag && (
                                    <div style={{ marginTop: 12, color: "var(--error)", fontSize: 11, fontWeight: 600 }}>
                                        ⚠️ This leave was marked as LOP by admin.
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === "apply" && (
                <div style={{ maxWidth: 600 }}>
                    <form onSubmit={handleSubmit} className="premium-card" style={{ padding: 24, background: "var(--surface)" }}>
                        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
                            {["full-day", "half-day", "permission"].map(t => (
                                <button 
                                    key={t}
                                    type="button"
                                    onClick={() => setFormType(t)}
                                    style={{ flex: 1, padding: "10px", borderRadius: 8, border: "1px solid var(--border)", background: formType === t ? "var(--accent)" : "none", color: formType === t ? "#fff" : "var(--text)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                                >
                                    {t.replace("-", " ").toUpperCase()}
                                </button>
                            ))}
                        </div>

                        {formType !== "permission" && (
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>LEAVE TYPE</label>
                                <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }}>
                                    <option value="sick">Sick Leave</option>
                                    <option value="casual">Casual Leave</option>
                                    <option value="annual">Annual Leave</option>
                                </select>
                            </div>
                        )}

                        {formType === "full-day" ? (
                            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>FROM DATE</label>
                                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }} required />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>TO DATE</label>
                                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }} required />
                                </div>
                            </div>
                        ) : (
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>DATE</label>
                                <input type="date" value={singleDate} onChange={e => setSingleDate(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }} required />
                            </div>
                        )}

                        {formType === "half-day" && (
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>SESSION</label>
                                <div style={{ display: "flex", gap: 12 }}>
                                    <button type="button" onClick={() => setSession("morning")} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid var(--border)", background: session === "morning" ? "var(--surface-2)" : "none", color: "var(--text)" }}>Morning</button>
                                    <button type="button" onClick={() => setSession("afternoon")} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid var(--border)", background: session === "afternoon" ? "var(--surface-2)" : "none", color: "var(--text)" }}>Afternoon</button>
                                </div>
                            </div>
                        )}

                        {formType === "permission" && (
                            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>FROM TIME</label>
                                    <input type="time" value={fromTime} onChange={e => setFromTime(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }} required />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>TO TIME</label>
                                    <input type="time" value={toTime} onChange={e => setToTime(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12 }} required />
                                </div>
                            </div>
                        )}

                        <div style={{ marginBottom: 24 }}>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>REASON</label>
                            <textarea value={reason} onChange={e => setReason(e.target.value)} className="input-premium" style={{ width: "100%", padding: 12, minHeight: 100 }} placeholder="Explain your reason..." required />
                        </div>

                        <button type="submit" className="btn-premium" style={{ width: "100%", padding: 14, fontWeight: 800 }} disabled={isSubmitting}>
                            {isSubmitting ? "SUBMITTING..." : "SUBMIT REQUEST →"}
                        </button>
                    </form>
                </div>
            )}

            {activeTab === "all_requests" && (
                <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface)" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: "var(--surface-2)" }}>
                                <th style={{ padding: 16, textAlign: "left" }}>Employee</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Type</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Dates</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Reason</th>
                                <th style={{ padding: 16, textAlign: "center" }}>Status</th>
                                <th style={{ padding: 16, textAlign: "center" }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(leaves || []).filter(l => l.leaveCategory !== "permission").map(l => (
                                <tr key={l.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                    <td style={{ padding: 16 }}>
                                        <div style={{ fontWeight: 600 }}>{l.userName}</div>
                                    </td>
                                    <td style={{ padding: 16 }}>
                                        <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", background: "var(--surface-2)", borderRadius: 4, textTransform: "uppercase" }}>{l.type}</span>
                                    </td>
                                    <td style={{ padding: 16 }}>
                                        <div style={{ fontSize: 12 }}>{l.from} {l.to !== l.from && ` to ${l.to}`}</div>
                                        {l.leaveCategory === "half-day" && <div style={{ fontSize: 10, color: "var(--accent)" }}>{l.halfDaySession?.toUpperCase()} SESSION</div>}
                                    </td>
                                    <td style={{ padding: 16 }}>
                                        <div style={{ maxWidth: 250, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={l.reason}>{l.reason}</div>
                                    </td>
                                    <td style={{ padding: 16, textAlign: "center" }}>
                                        {getStatusBadge(l.status, l.lopFlag)}
                                    </td>
                                    <td style={{ padding: 16, textAlign: "center" }}>
                                        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                                            {l.status === "pending" ? (
                                                <>
                                                    <button onClick={async () => { setApproving(true); try { await approveLeave(l.id); } finally { setApproving(false); } }} disabled={approving} className="btn-premium" style={{ padding: "6px 12px", fontSize: 11, background: "var(--success)", opacity: approving ? 0.6 : 1 }}>{approving ? 'Approving...' : 'Approve'}</button>
                                                    <button onClick={() => rejectLeave(l.id)} className="btn-premium" style={{ padding: "6px 12px", fontSize: 11, background: "var(--error)" }}>Reject</button>
                                                </>
                                            ) : l.status === "approved" && !l.lopFlag && (
                                                <button onClick={() => markLeaveAsLOP(l.id)} className="btn-premium" style={{ padding: "6px 12px", fontSize: 11, background: "var(--surface-3)" }}>Mark LOP</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === "permissions" && (
                <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface)" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: "var(--surface-2)" }}>
                                <th style={{ padding: 16, textAlign: "left" }}>Employee</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Date</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Time</th>
                                <th style={{ padding: 16, textAlign: "left" }}>Reason</th>
                                <th style={{ padding: 16, textAlign: "center" }}>Status</th>
                                <th style={{ padding: 16, textAlign: "center" }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(leaves || []).filter(l => l.leaveCategory === "permission").map(l => (
                                <tr key={l.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                    <td style={{ padding: 16 }}>{l.userName}</td>
                                    <td style={{ padding: 16 }}>{l.from}</td>
                                    <td style={{ padding: 16 }}>{l.permissionFrom} - {l.permissionTo}</td>
                                    <td style={{ padding: 16 }}>{l.reason}</td>
                                    <td style={{ padding: 16, textAlign: "center" }}>{getStatusBadge(l.status)}</td>
                                    <td style={{ padding: 16, textAlign: "center" }}>
                                        {l.status === "pending" && (
                                            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                                                <button onClick={() => approveLeave(l.id)} className="btn-premium" style={{ padding: "6px 12px", fontSize: 11, background: "var(--success)" }}>Approve</button>
                                                <button onClick={() => rejectLeave(l.id)} className="btn-premium" style={{ padding: "6px 12px", fontSize: 11, background: "var(--error)" }}>Deny</button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
