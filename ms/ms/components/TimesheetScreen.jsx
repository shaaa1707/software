import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

export default function TimesheetScreen() {
    const { isDark } = useApp();
    const { timeLogs = [], users = [], projects = [], tasks = [] } = useData();
    const [selectedUser, setSelectedUser] = useState("all");
    const [selectedProject, setSelectedProject] = useState("all");
    const [dateRange, setDateRange] = useState("week"); // week, month, all

    const filteredLogs = useMemo(() => {
        let logs = [...timeLogs];
        
        // Filter by user
        if (selectedUser !== "all") {
            logs = logs.filter(l => l.userId === selectedUser);
        }
        
        // Filter by project
        if (selectedProject !== "all") {
            logs = logs.filter(l => l.projectId === selectedProject);
        }
        
        // Filter by date range
        const now = new Date();
        const past = new Date();
        if (dateRange === "week") {
            past.setDate(now.getDate() - 7);
            logs = logs.filter(l => new Date(l.endTime || l.startTime) >= past);
        } else if (dateRange === "month") {
            past.setMonth(now.getMonth() - 1);
            logs = logs.filter(l => new Date(l.endTime || l.startTime) >= past);
        }

        // Sort by newest first
        return logs.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
    }, [timeLogs, selectedUser, selectedProject, dateRange]);

    // Employee Chart Data
    const chartData = useMemo(() => {
        const userMap = {};
        filteredLogs.forEach(log => {
            if (!log.duration) return; // Skip currently running logs
            const u = users.find(x => x.id === log.userId) || { name: "Unknown" };
            const name = u.name.split(" ")[0];
            userMap[name] = (userMap[name] || 0) + (log.duration / 60); // Convert min to hours
        });
        return Object.keys(userMap).map(k => ({ name: k, hours: Number(userMap[k].toFixed(1)) })).sort((a, b) => b.hours - a.hours);
    }, [filteredLogs, users]);

    // Project Summary Logic
    const projectSummaries = useMemo(() => {
        const pMap = {};
        projects.forEach(p => {
            pMap[p.id] = { ...p, loggedMin: 0 };
        });

        filteredLogs.forEach(log => {
            if (log.projectId && pMap[log.projectId] && log.duration) {
                pMap[log.projectId].loggedMin += log.duration;
            }
        });

        return Object.values(pMap).filter(p => p.loggedMin > 0).map(p => ({
            ...p,
            loggedHours: Number((p.loggedMin / 60).toFixed(1)),
            budgetHours: p.estimatedHours || 0 // Assuming projects have estimatedHours field in future
        })).sort((a, b) => b.loggedHours - a.loggedHours);
    }, [filteredLogs, projects]);

    const formatDuration = (minutes) => {
        if (!minutes) return "Running...";
        const h = Math.floor(minutes / 60);
        const m = Math.floor(minutes % 60);
        return `${h}h ${m}m`;
    };

    const formatDate = (isoString) => {
        if (!isoString) return "---";
        const d = new Date(isoString);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div style={{ padding: "32px", maxWidth: 1200, margin: "0 auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 8px 0" }}>Timesheets</h1>
                    <div style={{ color: "var(--text-muted)" }}>Monitor team hours and project budgets.</div>
                </div>
                
                <div style={{ display: "flex", gap: 12 }}>
                    <select className="q-input" value={dateRange} onChange={e => setDateRange(e.target.value)} style={{ padding: "8px 16px", height: "auto" }}>
                        <option value="week">Past 7 Days</option>
                        <option value="month">Past 30 Days</option>
                        <option value="all">All Time</option>
                    </select>

                    <select className="q-input" value={selectedUser} onChange={e => setSelectedUser(e.target.value)} style={{ padding: "8px 16px", height: "auto" }}>
                        <option value="all">All Employees</option>
                        {users.filter(u => u.role !== 'client').map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                    </select>

                    <select className="q-input" value={selectedProject} onChange={e => setSelectedProject(e.target.value)} style={{ padding: "8px 16px", height: "auto" }}>
                        <option value="all">All Projects</option>
                        {projects.map(p => (
                            <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 32 }}>
                {/* Chart Card */}
                <div className="premium-card" style={{ padding: 24 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Top Contributors (Hours)</div>
                    {chartData.length > 0 ? (
                        <div style={{ height: 250 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                                    <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip 
                                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                        contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)" }}
                                    />
                                    <Bar dataKey="hours" fill="var(--accent)" radius={[4, 4, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div style={{ height: 250, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontStyle: "italic" }}>
                            No logged hours for the selected filters.
                        </div>
                    )}
                </div>

                {/* Project Budgets Card */}
                <div className="premium-card" style={{ padding: 24, display: "flex", flexDirection: "column" }}>
                    <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Project Time Tracking</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", flex: 1, paddingRight: 8 }}>
                        {projectSummaries.length > 0 ? projectSummaries.map(p => {
                            // Example logic assuming project has budgetHours, if not, it just shows logged
                            const pct = p.budgetHours ? Math.min((p.loggedHours / p.budgetHours) * 100, 100) : 0;
                            const barColor = pct > 95 ? "var(--error)" : pct > 80 ? "var(--warning)" : "var(--success)";
                            return (
                                <div key={p.id}>
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.title}</div>
                                        <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 600 }}>
                                            {p.loggedHours}h {p.budgetHours > 0 ? `/ ${p.budgetHours}h` : ''}
                                        </div>
                                    </div>
                                    {p.budgetHours > 0 && (
                                        <div style={{ height: 6, background: "rgba(0,0,0,0.1)", borderRadius: 4, overflow: "hidden" }}>
                                            <div style={{ height: "100%", width: `${pct}%`, background: barColor, borderRadius: 4, transition: "width 0.3s" }} />
                                        </div>
                                    )}
                                </div>
                            );
                        }) : (
                             <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontStyle: "italic" }}>
                                No project time logged.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* List View */}
            <div className="premium-card" style={{ padding: "0" }}>
                <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                   <div style={{ fontSize: 16, fontWeight: 700 }}>Exportable Log</div>
                </div>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                        <thead>
                            <tr style={{ background: "var(--surface-2)", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, color: "var(--text-muted)" }}>
                                <th style={{ padding: "16px 24px", fontWeight: 700 }}>Employee</th>
                                <th style={{ padding: "16px 24px", fontWeight: 700 }}>Date/Time</th>
                                <th style={{ padding: "16px 24px", fontWeight: 700 }}>Task</th>
                                <th style={{ padding: "16px 24px", fontWeight: 700 }}>Project</th>
                                <th style={{ padding: "16px 24px", fontWeight: 700 }}>Duration</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
                                        No time logs found.
                                    </td>
                                </tr>
                            ) : (
                                filteredLogs.map(log => {
                                    const user = users.find(u => u.id === log.userId);
                                    const task = tasks.find(t => t.id === log.taskId);
                                    const proj = projects.find(p => p.id === log.projectId);
                                    
                                    return (
                                        <tr key={log.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                            <td style={{ padding: "16px 24px" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                    <div className="emp-av-sm" style={{ background: user ? generateColor(user.name) : "#555" }}>
                                                        {user?.name?.charAt(0) || "?"}
                                                    </div>
                                                    <span style={{ fontWeight: 600 }}>{user?.name || "Unknown"}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: "16px 24px", color: "var(--text-muted)", fontSize: 14 }}>
                                                {formatDate(log.startTime)}
                                            </td>
                                            <td style={{ padding: "16px 24px", fontWeight: 600 }}>
                                                {task?.title || <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Deleted Task ({log.taskId})</span>}
                                            </td>
                                            <td style={{ padding: "16px 24px", color: "var(--text-muted)", fontSize: 14 }}>
                                                {proj?.title || "---"}
                                            </td>
                                            <td style={{ padding: "16px 24px" }}>
                                                <span className={`badge ${log.isRunning ? 'badge-blue' : 'badge-green'}`} style={{ display: "inline-block" }}>
                                                    {log.isRunning && <span className="badge-dot" style={{ animation: "pulse 1.5s infinite" }}/>}
                                                    {formatDuration(log.duration)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
        </div>
    );
}

// Quick helper missing from App.jsx import context
const generateColor = (name) => {
    const colors = ["var(--accent)", "var(--success)", "var(--warning)", "var(--info)", "var(--accent-light)"];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};
