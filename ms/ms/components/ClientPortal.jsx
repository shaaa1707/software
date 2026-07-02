import React from "react";

function statusBadge(status) {
    const map = {
        in_progress: { cls: "badge-yellow", label: "In Progress" },
        review: { cls: "badge-blue", label: "In Review" },
        planning: { cls: "badge-purple", label: "Planning" },
        completed: { cls: "badge-green", label: "Completed" },
        on_hold: { cls: "badge-red", label: "On Hold" },
    };
    const s = map[status] || map.planning;
    return <span className={`badge ${s.cls}`}><span className="badge-dot" />{s.label}</span>;
}

function priorityBadge(p) {
    const map = { high: "badge-red", medium: "badge-yellow", low: "badge-blue" };
    return <span className={`badge ${map[p] || "badge-blue"}`}>{p}</span>;
}

import { useApp } from "../context/AppContext";
import { useData } from "../context/DataContext";
import { useActions } from "../context/ActionsContext";

export default function ClientPortal() {
    const { currentUser, settings = {} } = useApp();
    const { projects, tasks = [], users = [], invoices = [], approvals = [] } = useData();
    const { updateInvoice: onUpdateInvoice, updateApproval: onUpdateApproval, handleLogout: onLogout } = useActions();
    const [activeTab, setActiveTab] = React.useState("overview");
    const clientProjects = projects.filter(p => p.clientId === currentUser.id || p.id === currentUser.projectId || (currentUser.projectTitle && p.title.toLowerCase() === currentUser.projectTitle.toLowerCase()));
    const brandName = settings?.companyName || "QMEX MANAGEMENT SUITE";
    const brandLogo = settings?.logo || "🛰️";

    return (
        <div className="client-layout">
            <div className="client-topbar">
                <div className="client-brand">
                    <div className="client-brand-icon" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {brandLogo?.startsWith("data:image") || brandLogo?.startsWith("http") ? (
                            <img src={brandLogo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                            brandLogo
                        )}
                    </div>
                    <div>
                        <div className="client-brand-name">{brandName}</div>
                        <div className="client-brand-badge">Client Portal</div>
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{currentUser.name}</div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase" }}>Client Account</div>
                    </div>
                    <button className="btn-ghost" style={{ padding: "6px 12px", borderRadius: 8, cursor: "pointer", border: "1px solid var(--border)", background: "transparent", color: "var(--text)" }} onClick={onLogout}>Sign Out</button>
                </div>
            </div>

            <div className="client-body">
                <div className="client-welcome">
                    <div className="client-welcome-title">Hello, {currentUser.name} 👋</div>
                    <div className="client-welcome-sub">Here is the latest status of your project</div>
                </div>

                <div style={{ display: "flex", gap: 32, borderBottom: "1px solid var(--border)", marginBottom: 32 }}>
                    <button 
                       onClick={() => setActiveTab("overview")}
                       style={{ background: "none", border: "none", padding: "0 0 12px 0", fontSize: 14, fontWeight: 700, cursor: "pointer", color: activeTab === "overview" ? "var(--accent)" : "var(--text-muted)", borderBottom: activeTab === "overview" ? "2px solid var(--accent)" : "2px solid transparent" }}
                    >Project Overview</button>
                    <button 
                       onClick={() => setActiveTab("invoices")}
                       style={{ background: "none", border: "none", padding: "0 0 12px 0", fontSize: 14, fontWeight: 700, cursor: "pointer", color: activeTab === "invoices" ? "var(--accent)" : "var(--text-muted)", borderBottom: activeTab === "invoices" ? "2px solid var(--accent)" : "2px solid transparent" }}
                    >Invoices</button>
                    <button 
                        onClick={() => setActiveTab("approvals")}
                        style={{ background: "none", border: "none", padding: "0 0 12px 0", fontSize: 14, fontWeight: 700, cursor: "pointer", color: activeTab === "approvals" ? "var(--accent)" : "var(--text-muted)", borderBottom: activeTab === "approvals" ? "2px solid var(--accent)" : "2px solid transparent" }}
                    >Approvals</button>
                </div>

                {activeTab === "overview" && (
                    clientProjects.length === 0 ? (
                        <div className="no-project">
                            <div className="no-project-icon">🛸</div>
                            <div className="no-project-title">No Project Assigned Yet</div>
                            <div className="no-project-sub">Your project hasn't been set up yet. Please contact your account manager.</div>
                        </div>
                    ) : (
                        clientProjects.map(project => {
                            const milestoneProgress = Math.round(((project.milestones || []).filter(m => m.status === "done").length / Math.max((project.milestones || []).length, 1)) * 100) || 0;
                            return (
                                <div key={project.id} style={{ marginBottom: 60 }}>
                                    <div className="project-hero">
                                        <div className="project-hero-glow" style={{ background: "var(--accent)" }} />
                                        <div className="project-hero-top">
                                            <div>
                                                <div className="project-hero-title">{project.title}</div>
                                                <div className="project-hero-id">{project.id} · Last updated: {project.lastUpdated}</div>
                                                {project.description && <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8, maxWidth: 520 }}>{project.description}</div>}
                                            </div>
                                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                                {statusBadge(project.status)}
                                                {priorityBadge(project.priority)}
                                            </div>
                                        </div>
                                        <div className="project-big-prog">
                                            <div className="project-big-prog-label"><span>Overall Progress</span><span style={{ color: "var(--accent-light)", fontWeight: 700 }}>{project.progress}%</span></div>
                                            <div className="project-big-prog-track"><div className="project-big-prog-fill" style={{ width: `${project.progress}%` }} /></div>
                                        </div>
                                        <div className="info-grid">
                                            {[
                                                ["Start Date", project.startDate || "—"],
                                                ["Deadline", project.deadline || "—"],
                                                ["Budget", project.budget || "—"],
                                                ["Milestones Done", `${(project.milestones || []).filter(m => m.status === "done").length} / ${(project.milestones || []).length}`],
                                                ["Team Size", `${(project.assignedEmployees || []).length} members`],
                                                ["Milestone Progress", `${milestoneProgress}%`],
                                            ].map(([k, v]) => (
                                                <div className="info-chip" key={k}><div className="info-chip-key">{k}</div><div className="info-chip-val">{v}</div></div>
                                            ))}
                                        </div>
                                    </div>

                                    {(project.milestones || []).length > 0 && (
                                        <div className="premium-card" style={{ padding: 24, animationDelay: "0.15s", marginBottom: 20 }}>
                                            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, marginBottom: 20 }}>Project Milestones</div>
                                            <div className="timeline">
                                                {(project.milestones || []).map((m, i) => (
                                                    <div className={`milestone milestone-${m.status}`} key={m.id} style={{ animationDelay: `${i * 0.07}s` }}>
                                                        <div className="milestone-dot" />
                                                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                                                            <div className="milestone-title">{m.title}</div>
                                                            <span className={`badge ${m.status === "done" ? "badge-green" : m.status === "active" ? "badge-yellow" : "badge-blue"}`}>
                                                                <span className="badge-dot" />{m.status === "done" ? "Complete" : m.status === "active" ? "In Progress" : "Upcoming"}
                                                            </span>
                                                        </div>
                                                        <div className="milestone-date">{m.date || "Date TBD"}</div>
                                                        {m.note && <div className="milestone-note">"{m.note}"</div>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="premium-card" style={{ padding: 24, animationDelay: "0.2s" }}>
                                        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, marginBottom: 20 }}>
                                            Team Activity & Tasks
                                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", fontWeight: 400, marginLeft: 10 }}>Live view of project tasks</span>
                                        </div>
                                        {(() => {
                                            const projectTasks = tasks.filter(t => t.projectId === project.id || (t.project || "").toLowerCase() === project.title.toLowerCase());
                                            if (projectTasks.length === 0) {
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 120, opacity: 0.6 }}>
                                                        <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                                                        <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>No tasks assigned yet</div>
                                                        <div style={{ fontSize: 13, color: "var(--text-muted)", textAlign: "center" }}>Our specialists will update tasks here soon.</div>
                                                    </div>
                                                );
                                            }
                                            return (
                                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                                    {projectTasks.map(t => {
                                                        const assignedUser = users.find(u => u.id === t.assignedTo);
                                                        return (
                                                            <div className="emp-report-card" key={t.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 16px" }}>
                                                                <div className="emp-av-sm" style={{ background: "rgba(0,0,0,0.05)", border: "1px solid var(--border)", color: "var(--text)" }}>📋</div>
                                                                <div className="emp-report-info" style={{ flex: 1 }}>
                                                                    <div className="emp-report-name" style={{ fontWeight: 700, fontSize: 14 }}>{t.title}</div>
                                                                    <div className="emp-report-role" style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 4 }}>{t.desc}</div>
                                                                </div>
                                                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                                                                    <span className={`badge ${t.status === 'done' ? 'badge-green' : t.status === 'in-progress' ? 'badge-blue' : 'badge-yellow'}`}>
                                                                        <span className="badge-dot" />{(t.status || "pending").toUpperCase()}
                                                                    </span>
                                                                    {assignedUser ? (
                                                                        <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600 }}>Assigned to: {assignedUser.name.split(' ')[0]}</div>
                                                                    ) : (
                                                                        <div style={{ fontSize: 10, color: "var(--text-muted)", fontStyle: "italic" }}>Unassigned</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>
                            );
                        })
                    )
                )}

                {activeTab === "invoices" && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
                        {(() => {
                            const clientInvoices = invoices.filter(inv => inv.clientId === currentUser.id && inv.status !== 'draft');
                            if (clientInvoices.length === 0) {
                                return (
                                    <div style={{ gridColumn: "1/-1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 200, opacity: 0.6 }}>
                                        <div style={{ fontSize: 32, marginBottom: 8 }}>🧾</div>
                                        <div style={{ fontWeight: 600, color: "var(--text)" }}>No Invoices</div>
                                        <div style={{ fontSize: 13, color: "var(--text-muted)", textAlign: "center" }}>You have no pending or past invoices.</div>
                                    </div>
                                );
                            }
                            return clientInvoices.map(inv => {
                                const isOverdue = inv.status === 'sent' && new Date(inv.dueDate) < new Date();
                                const displayStatus = isOverdue ? 'overdue' : inv.status;
                                const statusColors = {
                                    sent: { bg: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", label: "Pending" },
                                    paid: { bg: "rgba(16, 185, 129, 0.1)", color: "#10b981", label: "Paid" },
                                    overdue: { bg: "rgba(239, 68, 68, 0.1)", color: "#ef4444", label: "Overdue" }
                                };
                                const st = statusColors[displayStatus] || statusColors.sent;

                                return (
                                    <div key={inv.id} className="premium-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                            <div>
                                                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>{inv.invoiceNumber}</div>
                                                <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)" }}>₹{inv.total?.toLocaleString() || 0}</div>
                                            </div>
                                            <div style={{ padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 800, background: st.bg, color: st.color, textTransform: "uppercase" }}>
                                                {st.label}
                                            </div>
                                        </div>
                                        
                                        <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--text-muted)", background: "var(--surface-2)", padding: "12px 16px", borderRadius: 12 }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2, opacity: 0.7 }}>Issued</div>
                                                <div style={{ fontWeight: 600, color: "var(--text)" }}>{inv.issueDate}</div>
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2, opacity: 0.7 }}>Due</div>
                                                <div style={{ fontWeight: 600, color: isOverdue ? "#ef4444" : "var(--text)" }}>{inv.dueDate}</div>
                                            </div>
                                        </div>

                                        {inv.status === 'sent' && (
                                            <button 
                                                onClick={() => {
                                                    if(window.confirm("Confirm payment for this invoice?")) {
                                                        onUpdateInvoice && onUpdateInvoice(inv.id, { status: 'paid', paidAt: new Date().toISOString() });
                                                    }
                                                }}
                                                style={{ width: "100%", padding: "12px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 800, cursor: "pointer", marginTop: "auto" }}
                                            >
                                                Mark as Paid
                                            </button>
                                        )}
                                    </div>
                                );
                            });
                        })()}
                    </div>
                )}

                {activeTab === "approvals" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                        {(() => {
                            const clientApprovals = approvals.filter(a => a.clientId === currentUser.id);
                            if (clientApprovals.length === 0) {
                                return (
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 200, opacity: 0.6 }}>
                                        <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                                        <div style={{ fontWeight: 600, color: "var(--text)" }}>No Approval Requests</div>
                                        <div style={{ fontSize: 13, color: "var(--text-muted)", textAlign: "center" }}>You have no pending items to review.</div>
                                    </div>
                                );
                            }
                            return clientApprovals.map(appr => (
                                <div key={appr.id} className="premium-card" style={{ padding: 24 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                                        <div>
                                            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
                                                Action Required
                                            </div>
                                            <h3 style={{ fontSize: 20, margin: 0 }}>{appr.title}</h3>
                                            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Project: {projects.find(p => p.id === appr.projectId)?.title}</div>
                                        </div>
                                        <div style={{ 
                                            padding: "6px 12px", borderRadius: 12, fontSize: 11, fontWeight: 800,
                                            background: appr.status === 'approved' ? 'rgba(34, 197, 94, 0.1)' : appr.status === 'rejected' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                            color: appr.status === 'approved' ? '#22c55e' : appr.status === 'rejected' ? '#ef4444' : '#3b82f6',
                                            textTransform: "uppercase"
                                        }}>
                                            {appr.status}
                                        </div>
                                    </div>

                                    <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 24 }}>{appr.description}</p>
                                    
                                    {appr.fileUrl && (
                                        <a href={appr.fileUrl} target="_blank" rel="noreferrer" className="btn-premium" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", color: "var(--text)", textDecoration: "none", borderRadius: 12, fontSize: 13, fontWeight: 700, marginBottom: 24 }}>
                                            <span>🔗</span> View Deliverable
                                        </a>
                                    )}

                                    {appr.status === 'pending' && (
                                        <div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 20 }}>
                                            <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 12 }}>Your Feedback</label>
                                            <textarea 
                                                id={`feedback-${appr.id}`}
                                                placeholder="Provide feedback or notes here..."
                                                style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", minHeight: 80, marginBottom: 20 }}
                                            />
                                            <div style={{ display: "flex", gap: 12 }}>
                                                <button 
                                                    onClick={() => {
                                                        const feedback = document.getElementById(`feedback-${appr.id}`).value;
                                                        onUpdateApproval(appr.id, { status: 'approved', feedback });
                                                    }}
                                                    style={{ flex: 1, padding: 12, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 12, fontWeight: 800, cursor: "pointer" }}
                                                >Approve</button>
                                                <button 
                                                    onClick={() => {
                                                        const feedback = document.getElementById(`feedback-${appr.id}`).value;
                                                        if (!feedback) return alert("Please provide feedback for rejection.");
                                                        onUpdateApproval(appr.id, { status: 'rejected', feedback });
                                                    }}
                                                    style={{ flex: 1, padding: 12, background: "transparent", color: "#ef4444", border: "1px solid #ef4444", borderRadius: 12, fontWeight: 800, cursor: "pointer" }}
                                                >Request Changes</button>
                                            </div>
                                        </div>
                                    )}

                                    {appr.status !== 'pending' && appr.feedback && (
                                        <div style={{ background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 16, border: "1px solid var(--border)" }}>
                                            <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 4 }}>My Notes:</div>
                                            <div style={{ fontSize: 13, color: "var(--text)", fontStyle: "italic" }}>"{appr.feedback}"</div>
                                        </div>
                                    )}
                                </div>
                            ));
                        })()}
                    </div>
                )}
            </div>
        </div>
    );
}
