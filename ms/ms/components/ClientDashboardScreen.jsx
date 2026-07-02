import React, { useState } from "react";
import { auth } from '../firebase';
import { styles } from '../styles';

export default function ClientDashboardScreen({ currentUser, projects, tasks, comments, users }) {
    const [activeTab, setActiveTab] = useState("overview");

    // Scope data specifically to this client
    const clientProjects = projects.filter(p => p.clientId === currentUser.id);
    const clientTasks = tasks.filter(t => clientProjects.some(cp => cp.id === t.projectId || (!t.projectId && t.project?.toLowerCase() === cp.title?.toLowerCase())));

    // Calc simple stats
    const activeProjects = clientProjects.filter(p => p.status !== "Completed").length;
    const completedTasks = clientTasks.filter(t => t.status === "done").length;
    const pendingTasks = clientTasks.filter(t => t.status !== "done").length;

    const handleLogout = () => {
        auth.signOut();
    };

    return (
        <div style={{ display: "flex", height: "100vh", background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-sans)" }}>
            
            {/* Sidebar Menu */}
            <div style={{ width: 280, background: "var(--surface)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "24px", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 40, height: 40, background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 18 }}>
                            Q
                        </div>
                        <div>
                            <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: "-0.5px" }}>Client Portal</div>
                            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{currentUser.companyName || "Welcome"}</div>
                        </div>
                    </div>
                </div>

                <div style={{ flex: 1, padding: "24px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
                    <button 
                        onClick={() => setActiveTab("overview")}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 10, border: "none", background: activeTab === "overview" ? "rgba(59,130,246,0.1)" : "transparent", color: activeTab === "overview" ? "#3b82f6" : "var(--text-muted)", cursor: "pointer", fontWeight: 600, fontSize: 14, textAlign: "left", transition: "all 0.2s" }}>
                        <span style={{ fontSize: 18 }}>📊</span> Overview
                    </button>
                    <button 
                        onClick={() => setActiveTab("projects")}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 10, border: "none", background: activeTab === "projects" ? "rgba(59,130,246,0.1)" : "transparent", color: activeTab === "projects" ? "#3b82f6" : "var(--text-muted)", cursor: "pointer", fontWeight: 600, fontSize: 14, textAlign: "left", transition: "all 0.2s" }}>
                        <span style={{ fontSize: 18 }}>📁</span> Projects ({clientProjects.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab("tasks")}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 10, border: "none", background: activeTab === "tasks" ? "rgba(59,130,246,0.1)" : "transparent", color: activeTab === "tasks" ? "#3b82f6" : "var(--text-muted)", cursor: "pointer", fontWeight: 600, fontSize: 14, textAlign: "left", transition: "all 0.2s" }}>
                        <span style={{ fontSize: 18 }}>✅</span> Tasks
                    </button>
                </div>

                <div style={{ padding: 24, borderTop: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--surface-core)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "var(--text-muted)", border: "1px solid var(--border)" }}>
                            {currentUser.contactName ? currentUser.contactName.charAt(0).toUpperCase() : "C"}
                        </div>
                        <div style={{ overflow: "hidden" }}>
                            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{currentUser.contactName || currentUser.email}</div>
                            <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{currentUser.email}</div>
                        </div>
                    </div>
                    <button onClick={handleLogout} style={{ width: "100%", padding: "10px", background: "transparent", border: "1px solid rgba(239, 68, 68, 0.2)", color: "#ef4444", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13, transition: "background 0.2s" }} onMouseOver={e => e.target.style.background = 'rgba(239, 68, 68, 0.1)'} onMouseOut={e => e.target.style.background = 'transparent'}>
                        Log Out
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, overflowY: "auto", padding: "40px 60px" }}>
                
                {/* Topbar Greeting */}
                <div style={{ marginBottom: 40 }}>
                    <h1 style={{ fontSize: 32, fontWeight: 800, margin: "0 0 8px 0", letterSpacing: "-1px" }}>Hello, {currentUser.contactName?.split(' ')[0] || "Client"}</h1>
                    <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 15 }}>Here is the latest status on your projects and tasks.</p>
                </div>

                {activeTab === "overview" && (
                    <div style={{ animation: "fade-in 0.3s" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, marginBottom: 40 }}>
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 4px 6px rgba(0,0,0,0.02)" }}>
                                <div style={{ width: 40, height: 40, background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>📁</div>
                                <div>
                                    <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text)", lineHeight: 1 }}>{activeProjects}</div>
                                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6, fontWeight: 500 }}>Active Projects</div>
                                </div>
                            </div>
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 4px 6px rgba(0,0,0,0.02)" }}>
                                <div style={{ width: 40, height: 40, background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>⏳</div>
                                <div>
                                    <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text)", lineHeight: 1 }}>{pendingTasks}</div>
                                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6, fontWeight: 500 }}>Pending Tasks</div>
                                </div>
                            </div>
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 4px 6px rgba(0,0,0,0.02)" }}>
                                <div style={{ width: 40, height: 40, background: "rgba(16, 185, 129, 0.1)", color: "#10b981", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>✅</div>
                                <div>
                                    <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text)", lineHeight: 1 }}>{completedTasks}</div>
                                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6, fontWeight: 500 }}>Completed Tasks</div>
                                </div>
                            </div>
                        </div>

                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Recent Project Activity</h2>
                        {clientProjects.length === 0 ? (
                            <div style={{ padding: 40, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 16, color: "var(--text-muted)" }}>
                                No active projects found.
                            </div>
                        ) : (
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
                                {clientProjects.slice(0, 5).map((p, i) => (
                                    <div key={p.id} style={{ padding: "20px 24px", borderBottom: i === Math.min(clientProjects.length, 5) - 1 ? "none" : "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{p.title}</div>
                                            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{p.type || "Project"} • Start: {p.startDate || "TBD"}</div>
                                        </div>
                                        <div style={{ padding: "4px 12px", background: p.status === "Completed" ? "rgba(16, 185, 129, 0.1)" : "rgba(59, 130, 246, 0.1)", color: p.status === "Completed" ? "#10b981" : "#3b82f6", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                                            {p.status || "In Progress"}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "projects" && (
                    <div style={{ animation: "fade-in 0.3s" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 24 }}>
                            {clientProjects.length === 0 ? (
                                <div style={{ padding: 40, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 16, color: "var(--text-muted)", gridColumn: "1 / -1" }}>
                                    No active projects found.
                                </div>
                            ) : clientProjects.map(p => {
                                const pTasks = clientTasks.filter(t => t.projectId === p.id || (!t.projectId && t.project?.toLowerCase() === p.title?.toLowerCase()));
                                const pDone = pTasks.filter(t => t.status === "done").length;
                                const pPct = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;
                                
                                return (
                                    <div key={p.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", transition: "transform 0.2s, box-shadow 0.2s" }} onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.1)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                                            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>{p.title}</h3>
                                            <span style={{ padding: "4px 10px", background: p.status === "Completed" ? "rgba(16, 185, 129, 0.1)" : "rgba(59, 130, 246, 0.1)", color: p.status === "Completed" ? "#10b981" : "#3b82f6", borderRadius: 20, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
                                                {p.status || "In Progress"}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 24, flex: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                            {p.description || "No description provided."}
                                        </div>
                                        
                                        <div style={{ marginBottom: 16 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}>
                                                <span>Task Progress</span>
                                                <span>{pDone} / {pTasks.length} ({pPct}%)</span>
                                            </div>
                                            <div style={{ height: 6, background: "var(--surface-core)", borderRadius: 3, overflow: "hidden" }}>
                                                <div style={{ height: "100%", width: `${pPct}%`, background: pPct === 100 ? "#10b981" : "#3b82f6", borderRadius: 3, transition: "width 0.5s ease" }} />
                                            </div>
                                        </div>

                                        <div style={{ display: "flex", gap: 16, borderTop: "1px solid var(--border)", paddingTop: 16, fontSize: 12, color: "var(--text-muted)" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                <span>📅</span> {p.deadline ? `Due: ${p.deadline}` : "No deadline"}
                                            </div>
                                            {p.type && (
                                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                    <span>🏷️</span> {p.type}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {activeTab === "tasks" && (
                    <div style={{ animation: "fade-in 0.3s" }}>
                        {clientTasks.length === 0 ? (
                            <div style={{ padding: 40, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 16, color: "var(--text-muted)" }}>
                                No tasks found across any projects.
                            </div>
                        ) : (
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                    <thead style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)" }}>
                                        <tr>
                                            <th style={{ textAlign: "left", padding: "16px 20px", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Task</th>
                                            <th style={{ textAlign: "left", padding: "16px 20px", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Project</th>
                                            <th style={{ textAlign: "left", padding: "16px 20px", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Due Date</th>
                                            <th style={{ textAlign: "left", padding: "16px 20px", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {clientTasks.sort((a,b) => (a.status === 'done' ? 1 : -1)).map(t => (
                                            <tr key={t.id} style={{ borderBottom: "1px solid var(--border)", opacity: t.status === 'done' ? 0.6 : 1 }}>
                                                <td style={{ padding: "16px 20px", fontWeight: 600, fontSize: 14 }}>
                                                    {t.text}
                                                </td>
                                                <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--text-muted)" }}>
                                                    <span style={{ background: "var(--surface-core)", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)" }}>
                                                        {t.project || "General"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: "16px 20px", fontSize: 13, color: t.due && new Date(t.due) < new Date() && t.status !== 'done' ? "#ef4444" : "var(--text-muted)" }}>
                                                    {t.due || "—"}
                                                </td>
                                                <td style={{ padding: "16px 20px" }}>
                                                    <span style={{ 
                                                        padding: "4px 10px", 
                                                        borderRadius: 20, 
                                                        fontSize: 11, 
                                                        fontWeight: 700,
                                                        background: t.status === 'done' ? "rgba(16, 185, 129, 0.1)" : t.status === 'in-progress' ? "rgba(59, 130, 246, 0.1)" : "rgba(245, 158, 11, 0.1)",
                                                        color: t.status === 'done' ? "#10b981" : t.status === 'in-progress' ? "#3b82f6" : "#f59e0b",
                                                        border: `1px solid ${t.status === 'done' ? "rgba(16, 185, 129, 0.2)" : t.status === 'in-progress' ? "rgba(59, 130, 246, 0.2)" : "rgba(245, 158, 11, 0.2)"}`
                                                    }}>
                                                        {t.status === 'done' ? 'Completed' : t.status === 'in-progress' ? 'In Progress' : 'Pending'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

            </div>
        </div>
    );
}
