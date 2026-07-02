import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useResponsive } from '../hooks/useResponsive';
import { styles } from '../styles';
import { filterProjectsForUser } from '../utils/accessControl';
import CreateProjectModal from './CreateProjectModal';
import EditProjectModal from './EditProjectModal';
import ProjectCard from './ProjectCard';

function uid() { return "x" + Math.random().toString(36).slice(2, 9); }

const avatarGradients = [
    "linear-gradient(135deg,#a06aff,#00ffe0)",
    "linear-gradient(135deg,#ff6eb4,#a06aff)",
    "linear-gradient(135deg,#ffe566,#ff6eb4)",
    "linear-gradient(135deg,#00ffe0,#ff6eb4)",
    "linear-gradient(135deg,#6adfff,#a06aff)",
];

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

function progColor(pct) {
    if (pct >= 80) return "linear-gradient(90deg,#00e5c0,#6adfff)";
    if (pct >= 50) return "linear-gradient(90deg,#7c6fff,#00e5c0)";
    if (pct >= 25) return "linear-gradient(90deg,#ffc947,#ff6b9d)";
    return "linear-gradient(90deg,#ff5e5e,#ffc947)";
}


import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function ProjectsScreen() {
    const { currentUser } = useApp();
    const { projects, users, tasks, finance, projectTemplates } = useData();
    const { 
        createProject: onCreateProject, 
        updateProject: onUpdateProject, 
        deleteProject: onDeleteProject 
    } = useActions();
    const navigate = useNavigate();
    const layout = useResponsive();
    const [showCreate, setShowCreate] = useState(false);
    const [editProject, setEditProject] = useState(null);

    const [dateRange, setDateRange] = useState({ from: "", to: "" });
    const [filterStatus, setFilterStatus] = useState("all");
    const [filterClient, setFilterClient] = useState("all");
    const [searchTitle, setSearchTitle] = useState("");

    const clients = (users || []).filter(u => u.role === "client");

    // RBAC: filter projects by role
    const visibleProjects = useMemo(() =>
      filterProjectsForUser(projects || [], currentUser),
    [projects, currentUser]);

    const filteredProjects = useMemo(() => {
        return (visibleProjects || []).filter(p => {
            // Check title
            if (searchTitle && !p.title?.toLowerCase().includes(searchTitle.toLowerCase())) return false;
            // Check status
            if (filterStatus !== "all" && p.status !== filterStatus) return false;
            // Check client
            if (filterClient !== "all" && p.clientId !== filterClient) return false;

            // Check date range
            if (dateRange.from || dateRange.to) {
                if (!p.startDate) return false;
                const pTs = Date.parse(p.startDate);
                const fromTs = dateRange.from ? Date.parse(dateRange.from) : -Infinity;
                const toTs = dateRange.to ? Date.parse(dateRange.to) : Infinity;
                if (isNaN(pTs)) return true;
                if (pTs < fromTs || pTs > toTs) return false;
            }

            return true;
        });
    }, [visibleProjects, dateRange, filterStatus, filterClient, searchTitle]);

    const stats = [
        { icon: "📁", val: (projects || []).length, lbl: "Total Projects", color: "var(--accent)" },
        { icon: "⚡", val: (projects || []).filter(p => p.status === "in_progress").length, lbl: "In Progress", color: "var(--warning)" },
        { icon: "✅", val: (projects || []).filter(p => p.status === "completed").length, lbl: "Completed", color: "var(--success)" },
        { icon: "👥", val: clients.length, lbl: "Active Clients", color: "var(--accent-light)" },
    ];

    function handleCreateProject(newProject) {
        onCreateProject(newProject);
        setShowCreate(false);
    }

    return (
        <div style={{ padding: layout.pagePadding, background: "var(--bg)", minHeight: "100vh" }}>
            <div style={{ ...styles.responsivePageHeader, flexDirection: layout.isMobile ? "column" : "row", alignItems: layout.isMobile ? "flex-start" : "center", gap: 16 }}>
                <div>
                    <h1 style={{ fontSize: layout.headingSize, fontWeight: 900, color: "var(--text)" }}>Projects Portfolio</h1>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>Manage and track your active projects here.</p>
                </div>
                <button className="btn-premium" onClick={() => setShowCreate(true)} style={{ padding: "12px 24px" }}>+ New Project</button>
            </div>

            {/* Quick Stats Grid */}
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${layout.statsCols}, 1fr)`, gap: layout.cardGap, marginBottom: 24 }}>
                {stats.map((stat, i) => (
                    <div key={i} className="glass" style={{ padding: 20, borderRadius: 16, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 16 }}>
                        <div style={{ fontSize: 24, background: stat.color, width: 48, height: 48, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.8 }}>{stat.icon}</div>
                        <div>
                            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)" }}>{stat.val}</div>
                            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{stat.lbl}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24, background: "var(--surface)", padding: 16, borderRadius: 16, border: "1px solid var(--border)" }}>
                <input 
                    type="text" 
                    className="input-premium" 
                    placeholder="Search title..." 
                    style={{ padding: "8px 12px", fontSize: 13, width: layout.isMobile ? "100%" : 180 }} 
                    value={searchTitle} 
                    onChange={e => setSearchTitle(e.target.value)} 
                />

                <select 
                    className="input-premium" 
                    style={{ padding: "8px 16px", fontSize: 13, appearance: "none", width: layout.isMobile ? "100%" : "auto" }}
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                >
                    <option value="all">All Statuses</option>
                    <option value="planning">Planning</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="completed">Completed</option>
                    <option value="on_hold">On Hold</option>
                </select>

                <select 
                    className="input-premium" 
                    style={{ padding: "8px 16px", fontSize: 13, appearance: "none", width: layout.isMobile ? "100%" : "auto" }}
                    value={filterClient}
                    onChange={e => setFilterClient(e.target.value)}
                >
                    <option value="all">All Clients</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>

                <div style={{ display: "flex", gap: 8, alignItems: "center", borderLeft: layout.isMobile ? "none" : "1px solid var(--border)", paddingLeft: layout.isMobile ? 0 : 12, marginTop: layout.isMobile ? 8 : 0, width: layout.isMobile ? "100%" : "auto" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>DATE</div>
                    <input type="date" className="input-premium" style={{ padding: "6px 10px", fontSize: 12, width: layout.isMobile ? "50%" : 130 }} value={dateRange.from} onChange={e => setDateRange(p => ({ ...p, from: e.target.value }))} />
                    <span style={{ color: "var(--text-muted)", fontSize: 12 }}>-</span>
                    <input type="date" className="input-premium" style={{ padding: "6px 10px", fontSize: 12, width: layout.isMobile ? "50%" : 130 }} value={dateRange.to} onChange={e => setDateRange(p => ({ ...p, to: e.target.value }))} />
                </div>
                
                {(dateRange.from || dateRange.to || filterStatus !== "all" || filterClient !== "all" || searchTitle) && (
                    <button style={{ background: "none", border: "none", color: "var(--error)", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }} onClick={() => { setDateRange({ from: "", to: "" }); setFilterStatus("all"); setFilterClient("all"); setSearchTitle(""); }}>Clear</button>
                )}
            </div>

            {filteredProjects.length === 0 ? (
                <div className="empty-box" style={{ padding: "60px 20px", textAlign: "center", background: "var(--surface)", borderRadius: 16, border: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 48, opacity: 0.5, marginBottom: 16 }}>📂</div>
                    <div style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                        {projects.length > 0 ? "No projects match your filters." : "No projects yet. Create one!"}
                    </div>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${layout.isMobile ? 1 : layout.isTablet ? 2 : 3}, 1fr)`, gap: layout.cardGap }}>
                    {filteredProjects.map((p, i) => (
                        <ProjectCard 
                            key={p.id}
                            project={p}
                            index={i}
                            layout={layout}
                            tasks={tasks}
                            users={users}
                            finance={finance}
                            onEdit={setEditProject}
                            onDelete={onDeleteProject}
                        />
                    ))}
                </div>
            )}

            {showCreate && <CreateProjectModal clients={clients} users={users} projectTemplates={projectTemplates} onSave={handleCreateProject} onClose={() => setShowCreate(false)} />}
            {editProject && <EditProjectModal project={editProject} users={users} onSave={(updated) => { onUpdateProject(updated); setEditProject(null); }} onClose={() => setEditProject(null)} />}
        </div>
    );
}
