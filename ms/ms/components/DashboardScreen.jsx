import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useResponsive } from '../hooks/useResponsive';
import { calculateClientHealth } from '../utils';
import StatCard from './StatCard';
import RecentTaskItem from './RecentTaskItem';
import ProjectProgressItem from './ProjectProgressItem';
import ClientHealthItem from './ClientHealthItem';
import TeamMemberItem from './TeamMemberItem';

/* ── HELPERS ── */
const getAvatarColor = (name) => {
    const colors = ["#2b9bdb", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) hash = (name || "").charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

export default function DashboardScreen() {
    const { currentUser, isDark, settings } = useApp();
    const { 
        tasks, users, projects, finance, invoices, approvals, 
        announcements, reports, messages, loginRecords 
    } = useData();
    const navigate = useNavigate();
    const layout = useResponsive();

    const todayStr = new Date().toISOString().split("T")[0];
    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

    // RBAC check
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';

    // Filter data based on role
    const userId = currentUser?.id;
    const processedTasks = isAdmin ? tasks : tasks.filter(t => t.assignedTo === userId);
    const processedProjects = isAdmin ? projects : projects.filter(p => processedTasks.some(t => t.projectId === p.id) || p.leadId === userId);

    // Client users
    const clients = users.filter(u => u.role === 'client');
    const employees = users.filter(u => u.role !== 'client' && u.role !== 'admin' && u.role !== 'owner');

    // Derived metrics
    const derived = useMemo(() => {
        const todayTasks = processedTasks.filter(t => {
            if (!t.deadline) return false;
            const d = typeof t.deadline === 'string' ? t.deadline : (t.deadline.toDate ? t.deadline.toDate().toISOString() : new Date(t.deadline).toISOString());
            return d.split("T")[0] === todayStr;
        });
        const overdueTasks = processedTasks.filter(t => {
            if (!t.deadline || t.status === "Done" || t.status === "completed") return false;
            try {
                const d = t.deadline.toDate ? t.deadline.toDate() : new Date(t.deadline);
                return d < now;
            } catch { return false; }
        });
        const completedTasks = processedTasks.filter(t => t.status === 'Done' || t.status === 'completed');
        const completionRate = Math.round((completedTasks.length / (processedTasks.length || 1)) * 100);

        const activeProjects = processedProjects.filter(p => p.status !== 'completed');

        const totalIncome = finance.filter(f => f.type === 'income').reduce((acc, f) => acc + Number(f.amount || 0), 0);
        const totalExpense = finance.filter(f => f.type === 'expense').reduce((acc, f) => acc + Number(f.amount || 0), 0);

        const clientHealths = clients.map(c => ({
            ...c,
            health: calculateClientHealth(c, projects, invoices, approvals)
        }));
        const avgHealth = clientHealths.length > 0
            ? Math.round(clientHealths.reduce((acc, c) => acc + c.health.score, 0) / clientHealths.length)
            : 100;

        const currency = settings?.currency || '₹';

        return {
            todayTasks, overdueTasks, completedTasks, completionRate,
            activeProjects, totalIncome, totalExpense, clientHealths, avgHealth, currency
        };
    }, [processedTasks, processedProjects, finance, invoices, approvals, clients, settings, todayStr, now]);

    const bg = 'var(--bg)';
    const white = 'var(--surface)';
    const border = 'var(--border)';

    const kpis = [
        { lbl: "Open Tasks", val: processedTasks.filter(t => t.status !== 'completed' && t.status !== 'Done').length, sub: `${derived.overdueTasks.length} overdue`, icon: "📋", c: "#dbeafe", subC: derived.overdueTasks.length > 0 ? "#ef4444" : "#22c55e", link: "/tasks" },
        { lbl: "Completion", val: `${derived.completionRate}%`, sub: `${derived.completedTasks.length} / ${processedTasks.length} tasks`, icon: "✅", c: "#dcfce7", link: "/analytics" },
        { lbl: "Active Projects", val: derived.activeProjects.length, sub: `${processedProjects.length} total`, icon: "🚀", c: "#f3e8ff", link: "/projects" },
        { lbl: "Clients", val: clients.length, sub: `Avg Health: ${derived.avgHealth}%`, icon: "👥", c: "#fef9c3", subC: derived.avgHealth < 60 ? "#ef4444" : "#22c55e", link: "/clients", adminOnly: true },
        { lbl: "Net Revenue", val: `${derived.currency}${((derived.totalIncome - derived.totalExpense) / 1000).toFixed(1)}K`, sub: `Income: ${derived.currency}${(derived.totalIncome / 1000).toFixed(1)}K`, icon: "💰", c: "#fff7ed", link: "/finance", adminOnly: true },
    ];

    return (
        <div style={{ background: bg, padding: layout.pagePadding, minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div>
                    <div style={{ fontSize: layout.labelSize, color: "#2b9bdb", fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </div>
                    <h1 style={{ fontSize: layout.headingSize, fontWeight: 900, color: "var(--text)", marginTop: 4 }}>{greeting}, {currentUser?.name || 'Admin'} 👋</h1>
                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                        {derived.overdueTasks.length > 0 ? (
                            <span>⚠️ You have <b style={{ color: 'var(--error)' }}>{derived.overdueTasks.length} overdue tasks</b> — take action now.</span>
                        ) : (
                            <span>✅ All tasks are on track. Great work!</span>
                        )}
                    </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                    {[
                        { label: "+ Task", path: "/tasks" },
                        { label: "+ Project", path: "/projects", adminOnly: true },
                        { label: "+ Client", path: "/clients", adminOnly: true },
                    ].filter(btn => !btn.adminOnly || isAdmin).map((btn, i) => (
                        <button key={i} onClick={() => navigate(btn.path)} style={{
                            background: "var(--surface-2)", border: `1px solid ${border}`, borderRadius: 8,
                            padding: "8px 14px", fontSize: 12, fontWeight: 600, color: "var(--text)", cursor: "pointer"
                        }}>{btn.label}</button>
                    ))}
                </div>
            </div>

            {/* KPI Cards */}
            <div style={{ 
                display: "grid", 
                gridTemplateColumns: `repeat(${layout.statsCols}, 1fr)`, 
                gap: layout.cardGap, 
                marginBottom: layout.sectionGap 
            }}>
                {kpis.filter(k => !k.adminOnly || isAdmin).map((k, i) => (
                    <StatCard 
                        key={i}
                        icon={k.icon}
                        val={k.val}
                        lbl={k.lbl}
                        sub={k.sub}
                        subC={k.subC}
                        color={k.c}
                        onClick={() => navigate(k.link)}
                    />
                ))}
            </div>

            {/* Overdue Alert */}
            {derived.overdueTasks.length > 0 && (
                <div style={{
                    background: "linear-gradient(90deg, #7f1d1d, #991b1b)", borderRadius: 10,
                    padding: "12px 20px", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 16 }}>🚨</span>
                        <span style={{ color: "white", fontSize: 13, fontWeight: 700 }}>
                            {derived.overdueTasks.length} overdue task(s) need immediate attention
                        </span>
                    </div>
                    <button onClick={() => navigate('/tasks')} style={{
                        background: "rgba(255,255,255,0.2)", border: "none", color: "white",
                        fontSize: 12, padding: "6px 14px", borderRadius: 6, cursor: "pointer", fontWeight: 600
                    }}>View Tasks →</button>
                </div>
            )}

            <div style={{ 
                display: "grid", 
                gridTemplateColumns: layout.isMobile ? "1fr" : layout.isTablet ? "1fr" : "1.4fr 1fr", 
                gap: layout.cardGap, 
                marginBottom: 20 
            }}>
                {/* Recent Tasks */}
                <div style={{ background: white, borderRadius: 12, padding: 20, border: `1px solid ${border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", textTransform: "uppercase", letterSpacing: 0.5 }}>📋 Recent Tasks</h3>
                        <button onClick={() => navigate('/tasks')} style={{ fontSize: 12, color: "var(--accent)", border: "none", background: "transparent", cursor: "pointer", fontWeight: 600 }}>View All →</button>
                    </div>
                    {processedTasks.slice(0, 6).map((t, i) => (
                        <RecentTaskItem key={t.id || i} task={t} now={now} border={border} />
                    ))}
                    {processedTasks.length === 0 && <div style={{ textAlign: "center", padding: 30, color: "#9ca3af" }}>No tasks yet</div>}
                </div>

                {/* Active Projects */}
                <div style={{ background: white, borderRadius: 12, padding: 20, border: `1px solid ${border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ fontSize: 13, fontWeight: 700 }}>🚀 Projects</h3>
                        <button onClick={() => navigate('/projects')} style={{ fontSize: 12, color: "#2b9bdb", border: "none", background: "transparent", cursor: "pointer", fontWeight: 600 }}>View All →</button>
                    </div>
                    {processedProjects.slice(0, 5).map((p, i) => (
                        <ProjectProgressItem 
                            key={p.id || i} 
                            project={p} 
                            processedTasks={processedTasks} 
                            i={i} 
                            projectsLength={Math.min(processedProjects.length, 5)} 
                        />
                    ))}
                    {processedProjects.length === 0 && <div style={{ textAlign: "center", padding: 30, color: "#9ca3af" }}>No projects yet</div>}
                </div>
            </div>

            <div style={{ 
                display: "grid", 
                gridTemplateColumns: layout.isMobile ? "1fr" : layout.isTablet ? "1fr" : "1fr 1fr", 
                gap: layout.cardGap 
            }}>
                {/* Client Health */}
                {isAdmin && (
                    <div style={{ background: white, borderRadius: 12, padding: 20, border: `1px solid ${border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                            <h3 style={{ fontSize: 13, fontWeight: 700 }}>👥 Client Health</h3>
                            <button onClick={() => navigate('/clients')} style={{ fontSize: 12, color: "#2b9bdb", border: "none", background: "transparent", cursor: "pointer", fontWeight: 600 }}>View All →</button>
                        </div>
                        {derived.clientHealths.slice(0, 6).map((c, i) => (
                            <ClientHealthItem key={c.id || i} client={c} getAvatarColor={getAvatarColor} />
                        ))}
                        {clients.length === 0 && <div style={{ textAlign: "center", padding: 30, color: "#9ca3af" }}>No clients yet</div>}
                    </div>
                )}

                {/* Team */}
                {isAdmin && (
                    <div style={{ background: white, borderRadius: 12, padding: 20, border: `1px solid ${border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                            <h3 style={{ fontSize: 13, fontWeight: 700 }}>👤 Team</h3>
                            <button onClick={() => navigate('/users')} style={{ fontSize: 12, color: "#2b9bdb", border: "none", background: "transparent", cursor: "pointer", fontWeight: 600 }}>View All →</button>
                        </div>
                        {employees.slice(0, 7).map((e, i) => (
                            <TeamMemberItem key={e.id || i} employee={e} tasks={tasks} />
                        ))}
                        {employees.length === 0 && <div style={{ textAlign: "center", padding: 30, color: "#9ca3af" }}>No team members yet</div>}
                    </div>
                )}
            </div>

            {/* Announcements */}
            {announcements.length > 0 && (
                <div style={{ background: "linear-gradient(135deg, #1a3c5e 0%, #0f2744 100%)", borderRadius: 12, padding: 20, marginTop: 20, color: "white" }}>
                    <h3 style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 }}>📢 Latest Announcements</h3>
                    {announcements.slice(-3).reverse().map((a, i) => (
                        <div key={i} style={{ padding: "10px 0", borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.1)" : "none" }}>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{a.title}</div>
                            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>{a.text || a.body}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
