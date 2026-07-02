import React, { memo } from 'react';
import { useNavigate } from 'react-router-dom';

const ProjectCard = memo(({ 
    project, 
    index, 
    layout, 
    tasks = [], 
    users = [], 
    finance = [], 
    onEdit, 
    onDelete 
}) => {
    const navigate = useNavigate();
    const today = new Date().toISOString().split('T')[0];
    
    const projectTitle = project.title || "Untitled Project";
    const budgetValue = typeof project.budget === 'string' ? Number(project.budget.replace(/[^0-9.-]+/g,"")) : (project.budget || 0);
    const budgetStr = project.budget ? (typeof project.budget === 'number' ? `$${project.budget.toLocaleString()}` : project.budget) : "$0";
    const manualProgress = project.progress || 0;

    // Calculate Actuals
    const projectExpenses = finance.filter(f => f.type === 'expense' && (f.projectId === project.id || (f.projectName && f.projectName.toLowerCase() === project.title?.toLowerCase())));
    const totalSpent = projectExpenses.reduce((sum, f) => sum + f.amount, 0);
    const budgetUsagePct = budgetValue > 0 ? Math.round((totalSpent / budgetValue) * 100) : 0;
    const isOverBudget = totalSpent > budgetValue && budgetValue > 0;
    
    // Client
    const clientUser = users.find(u => u.id === project.clientId);
    const clientName = clientUser ? (clientUser.companyName || clientUser.name) : (project.clientName || "Unknown Client");
    
    // Tasks logic
    const projectTasks = (tasks || []).filter(t => t.project?.toLowerCase() === project.title?.toLowerCase() || t.projectId === project.id);
    const doneTasksCount = projectTasks.filter(t => t.status === "done").length;
    const taskProgressPct = projectTasks.length > 0 ? Math.round((doneTasksCount / projectTasks.length) * 100) : 0;
    const displayProgress = projectTasks.length > 0 ? taskProgressPct : manualProgress;

    const overdueTasks = projectTasks.filter(t => t.status !== "done" && t.due && t.due < today);
    const hasOverdue = overdueTasks.length > 0;
    
    // Health Indicator
    let healthColor = "#10b981"; 
    if (hasOverdue) {
        healthColor = overdueTasks.length > projectTasks.length / 2 ? "#ef4444" : "#f59e0b";
    } else if (project.startDate && new Date(today) - new Date(project.startDate) > 7 * 86400000 && displayProgress === 0) {
        healthColor = "#ef4444";
    }

    // Team avatars
    const teamUsers = users.filter(u => 
        projectTasks.some(t => t.assignedTo === u.id) || 
        project.assignedEmployees?.some(ae => ae.userId === u.id || ae.id === u.id)
    ).slice(0, 4);
    const extraTeam = Math.max(0, (project.assignedEmployees?.length || 0) + new Set(projectTasks.map(t=>t.assignedTo).filter(Boolean)).size - 4);

    return (
        <div className="premium-card scale-in" style={{ 
            padding: 24, borderRadius: 16, display: "flex", flexDirection: "column", gap: 16, 
            background: "var(--surface)", border: "1px solid var(--border)", 
            boxShadow: "var(--shadow-md)", animationDelay: `${index * 0.05}s`, position: "relative" 
        }}>
            <div style={{ position: "absolute", top: 16, right: 16, width: 12, height: 12, borderRadius: "50%", background: healthColor, border: "2px solid var(--surface)", zIndex: 2 }} title={healthColor === "#10b981" ? "On Track" : healthColor === "#f59e0b" ? "Needs Attention" : "At Risk"} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: 16, alignItems: "center", flex: 1 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(0,0,0,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🚀</div>
                    <div style={{ flex: 1, paddingRight: 20 }}>
                        <div style={{ fontWeight: 800, fontSize: 16, fontFamily: "var(--font-display)", color: "var(--text)" }}>{projectTitle}</div>
                        <div style={{ fontSize: 11, color: "var(--accent)", fontWeight: 700, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                            <span>🤝</span> {clientName}
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                    <button style={{ padding: "6px 10px", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6, cursor: "pointer", fontSize: 12, color: "var(--text)", fontWeight: 500 }} onClick={() => onEdit(project)}>Edit</button>
                    <button style={{ padding: "6px 10px", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6, cursor: "pointer", fontSize: 12, color: "var(--text)" }} onClick={() => { if (window.confirm('Delete project?')) onDelete(project.id, project.clientId) }}>✕</button>
                </div>
            </div>

            {hasOverdue && (
                <div style={{ background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", fontSize: 10, fontWeight: 800, padding: "4px 8px", borderRadius: 6, display: "inline-block", width: "fit-content", border: "1px solid rgba(239, 68, 68, 0.2)" }}>
                    ⚠️ {overdueTasks.length} OVERDUE TASKS
                </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ color: "var(--text-muted)" }}>Budget</span>
                    <span style={{ color: "#10b981", fontWeight: 600 }}>{budgetStr}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                    <span style={{ color: "var(--text-muted)" }}>Actuals</span>
                    <span style={{ color: isOverBudget ? "var(--error)" : "var(--text)", fontWeight: 700 }}>${totalSpent.toLocaleString()}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flex: 1, marginLeft: 32 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", width: "100%", color: "var(--text-muted)" }}>
                        <span>Efficiency</span>
                        <span style={{ color: isOverBudget ? "var(--error)" : "#10b981", fontWeight: 600 }}>{budgetUsagePct}% spent</span>
                    </div>
                    <div style={{ width: "100%", height: 6, background: "rgba(0,0,0,0.1)", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ width: `${Math.min(budgetUsagePct, 100)}%`, height: "100%", background: isOverBudget ? "var(--error)" : "#10b981", borderRadius: 3, transition: "width 0.5s ease" }} />
                    </div>
                    {projectTasks.length > 0 && (
                        <div style={{ fontSize: 10, alignSelf: "flex-start", marginTop: 2 }}>{doneTasksCount} / {projectTasks.length} tasks done</div>
                    )}
                </div>
            </div>

            {isOverBudget && (
                <div style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--error)", fontSize: 11, fontWeight: 900, padding: "8px 12px", borderRadius: 12, border: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>🚨</span> BUDGET EXCEEDED BY ${(totalSpent - budgetValue).toLocaleString()}
                </div>
            )}

            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                <span style={{ fontWeight: 700 }}>Started:</span> {project.startDate || "N/A"} | <span style={{ fontWeight: 700 }}>Due:</span> {project.deadline || "N/A"}
            </div>

            <div style={{ height: 0, borderTop: "1px dashed var(--border)", opacity: 0.6, margin: "4px 0" }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                    {teamUsers.length > 0 ? (
                        <div style={{ display: "flex", alignItems: "center" }}>
                            {teamUsers.map((tu, idx) => (
                                <div key={tu.id} style={{ 
                                    width: 28, height: 28, borderRadius: "50%", background: tu.color || "var(--accent)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700,
                                    border: "2px solid var(--surface)", marginLeft: idx > 0 ? -10 : 0, zIndex: 10 - idx
                                }} title={tu.name}>
                                    {tu.avatar || tu.name[0]}
                                </div>
                            ))}
                            {extraTeam > 0 && (
                                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--surface-2)", color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, border: "2px solid var(--border)", marginLeft: -10, zIndex: 5 }}>
                                    +{extraTeam}
                                </div>
                            )}
                        </div>
                    ) : (
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Unassigned</span>
                    )}
                </div>
                <button
                    onClick={() => navigate(`/projects/${project.id}`)}
                    style={{ background: "var(--accent-gradient)", color: "#fff", border: "none", borderRadius: 12, padding: "8px 16px", fontSize: 11, fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 10px rgba(99, 102, 241, 0.3)" }}
                >
                    VIEW DASHBOARD
                </button>
            </div>
        </div>
    );
});

export default ProjectCard;
