import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from 'recharts';

/* ── CHARTS COLORS ── */
const COLORS = ['#2b9bdb', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

/* ── HELPERS ── */
const sameMonth = (d1, monthLabel) => {
    if (!d1) return false;
    const d = d1.toDate ? d1.toDate() : new Date(d1);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[d.getMonth()] === monthLabel;
};

const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumSignificantDigits: 3
    }).format(val);
};

/* ── MAIN COMPONENT ── */
export default function AnalyticsScreen() {
    const { currentAdminId, isDark } = useApp();
    const { 
        tasks, projects, reports, onboarding: onboardings, 
        users, shoots,
        contentCalendar: posts
    } = useData();

    // Re-mapping for local logic compatibility
    const data = useMemo(() => {
        const clients = (users || []).filter(u => u.role === 'client');
        const internalEmployees = (users || []).filter(u => u.role === 'user');
        return {
            tasks: tasks || [],
            projects: projects || [],
            clients,
            employees: internalEmployees,
            posts: posts || [],
            shoots: shoots || [],
            reports: reports || [],
            onboardings: onboardings || []
        };
    }, [tasks, projects, users, posts, shoots, reports, onboardings]);


    const [range, setRange] = useState("month");
    const navigate = useNavigate();
    const onBack = () => navigate(-1);

    const loading = false; // Data is synced via context

    // 2. Filter logic
    const filteredData = useMemo(() => {
        const now = new Date();
        const getStart = () => {
            const d = new Date(now);
            if (range === "today") return d.setHours(0,0,0,0);
            if (range === "week") return d.setDate(d.getDate() - 7);
            if (range === "month") return d.setDate(1);
            if (range === "quarter") return d.setMonth(d.getMonth() - 3);
            if (range === "year") return d.setFullYear(d.getFullYear() - 1);
            return 0;
        };
        const start = getStart();

        const filter = (items, dateField = "createdAt") => {
            return (items || []).filter(item => {
                const ts = item[dateField];
                if (!ts) return false;
                const d = ts.toDate ? ts.toDate() : new Date(ts);
                return d >= start;
            });
        };

        return {
            tasks: filter(data.tasks),
            projects: filter(data.projects),
            clients: filter(data.clients),
            employees: data.employees, // employees are usually static
            posts: filter(data.posts, "publishedAt"),
            shoots: filter(data.shoots, "date"),
            reports: filter(data.reports),
            onboardings: filter(data.onboardings)
        };
    }, [data, range]);

    // 3. KPI Calculations
    const kpis = useMemo(() => {
        const t = filteredData.tasks;
        const done = t.filter(x => x.status === "Done" || x.status === "completed").length;
        const total = t.length || 1;
        
        const c = filteredData.clients;
        const activeClients = c.length;

        const rev = c.reduce((acc, curr) => acc + (curr.retainerValue || 0), 0);
        
        const p = filteredData.posts;
        const published = p.filter(x => x.status === "Published").length;
        const missed = p.filter(x => x.status === "Missed").length;

        const e = filteredData.employees;
        const avgScore = e.length ? Math.round(e.reduce((acc, curr) => acc + (curr.performanceScore || 0), 0) / e.length) : 0;

        return {
            totalTasks: t.length,
            completionRate: Math.round((done / total) * 100),
            activeClients,
            monthlyRevenue: rev,
            postsPublished: published,
            missedPosts: missed,
            teamScore: avgScore
        };
    }, [filteredData]);

    // 4. Chart Data Preparation
    const donutData = useMemo(() => {
        const t = filteredData.tasks;
        return [
            { name: "Completed", value: t.filter(x => x.status === "Done" || x.status === "completed").length, color: "#22c55e" },
            { name: "In Progress", value: t.filter(x => x.status === "In Progress" || x.status === "ongoing").length, color: "#2b9bdb" },
            { name: "Pending", value: t.filter(x => x.status === "Not Started" || x.status === "pending").length, color: "#f59e0b" },
            { name: "Overdue", value: t.filter(x => (x.status !== "Done" && x.status !== "completed") && (x.deadline && new Date(x.deadline) < new Date())).length, color: "#ef4444" }
        ].filter(d => d.value > 0);
    }, [filteredData]);

    const financialData = useMemo(() => {
        const months = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
        return months.map(m => {
            const rev = data.clients.filter(c => sameMonth(c.onboardedAt, m)).reduce((acc, c) => acc + (c.retainerValue || 0), 0);
            const pipe = data.onboardings.filter(o => sameMonth(o.createdAt, m)).reduce((acc, o) => acc + (o.dealValue || 0), 0);
            return { month: m, revenue: rev / 1000, pipeline: pipe / 1000 };
        });
    }, [data]);

    const clientHealthData = useMemo(() => {
        return data.clients
            .sort((a, b) => (b.healthScore || 50) - (a.healthScore || 50))
            .slice(0, 8)
            .map(c => ({
                name: c.companyName?.slice(0, 12) || "Unknown",
                score: c.healthScore || 50,
                fill: (c.healthScore || 50) >= 80 ? "#22c55e" : (c.healthScore || 50) >= 60 ? "#f59e0b" : "#ef4444"
            }));
    }, [data]);

    const teamPerfData = useMemo(() => {
        return data.employees.slice(0, 6).map(emp => {
            const empTasks = data.tasks.filter(t => t.assignedTo === emp.id);
            const done = empTasks.filter(t => t.status === "Done" || t.status === "completed").length;
            const completion = empTasks.length ? Math.round((done / empTasks.length) * 100) : 0;
            return {
                name: emp.name?.split(" ")[0] || "Emp",
                completion,
                score: emp.performanceScore || 50
            };
        });
    }, [data]);

    // 5. Export Logic
    const exportReport = () => {
        const sections = [
            "=== QMEX ANALYTICS REPORT ===",
            `Period: ${range.toUpperCase()} | Generated: ${new Date().toLocaleDateString()}`,
            "",
            "--- SUMMARY KPIs ---",
            `Total Tasks: ${kpis.totalTasks}`,
            `Completion Rate: ${kpis.completionRate}%`,
            `Active Clients: ${kpis.activeClients}`,
            `Monthly Revenue: $${kpis.monthlyRevenue}`,
            `Posts Published: ${kpis.postsPublished}`,
            `Team Score: ${kpis.teamScore}%`,
            "",
            "--- CLIENT HEALTH ---",
            "Client,Score",
            ...data.clients.map(c => `${c.companyName},${c.healthScore || 0}%`)
        ].join("\n");

        const blob = new Blob([sections], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `QMEX-Analytics-${range}-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
    };

    if (loading) {
        return (
            <div style={{ padding: 40, background: "#f4f6f9", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 24 }}>
                <div style={{ height: 60, background: "#e0e0e0", borderRadius: 8, animation: "pulse 1.5s infinite" }} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16 }}>
                    {[1, 2, 3, 4, 5, 6].map(i => <div key={i} style={{ height: 100, background: "#e0e0e0", borderRadius: 8, animation: "pulse 1.5s infinite" }} />)}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                    <div style={{ height: 300, background: "#e0e0e0", borderRadius: 8, animation: "pulse 1.5s infinite" }} />
                    <div style={{ height: 300, background: "#e0e0e0", borderRadius: 8, animation: "pulse 1.5s infinite" }} />
                </div>
            </div>
        );
    }

    return (
        <div style={{ background: "var(--bg)", padding: 24, minHeight: "100vh", fontFamily: "Inter, sans-serif" }}>
            
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--text)", margin: 0 }}>Insight Analytics</h1>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>Real-time performance metrics across all operations</p>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ display: "flex", background: "var(--surface)", padding: 4, borderRadius: 24, border: "1px solid var(--border)" }}>
                        {["today", "week", "month", "year"].map(r => (
                            <button 
                                key={r}
                                onClick={() => setRange(r)}
                                style={{
                                    padding: "6px 16px",
                                    borderRadius: 20,
                                    border: "none",
                                    cursor: "pointer",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    background: range === r ? "var(--accent)" : "transparent",
                                    color: range === r ? "white" : "var(--text-muted)",
                                    transition: "0.2s"
                                }}
                            >
                                {r.charAt(0).toUpperCase() + r.slice(1)}
                            </button>
                        ))}
                    </div>
                    <button onClick={exportReport} style={{ background: "#1a3c5e", color: "white", padding: "10px 20px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                        ↓ Export Report
                    </button>
                    <button onClick={onBack} style={{ background: "white", border: "1px solid #e2e8f0", padding: "10px 16px", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>Back</button>
                </div>
            </div>

            {/* KPI Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16, marginBottom: 32 }}>
                {[
                    { lbl: "Total Tasks", val: kpis.totalTasks, icon: "📋", color: "#dbeafe" },
                    { lbl: "Comp. Rate", val: `${kpis.completionRate}%`, icon: "✅", color: "#dcfce7" },
                    { lbl: "Active Clients", val: kpis.activeClients, icon: "👥", color: "#f3e8ff" },
                    { lbl: "Mthly Rev", val: `$${(kpis.monthlyRevenue / 1000).toFixed(1)}K`, icon: "💰", color: "#fef9c3" },
                    { lbl: "Published", val: kpis.postsPublished, icon: "📱", color: "#fce7f3" },
                    { lbl: "Team Score", val: `${kpis.teamScore}%`, icon: "⭐", color: "#fff7ed" }
                ].map((k, i) => (
                    <div key={i} style={{ background: "var(--surface)", padding: 20, borderRadius: 12, border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                        <div style={{ width: 36, height: 36, background: k.color, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, marginBottom: 12 }}>{k.icon}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)" }}>{k.val}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 }}>{k.lbl}</div>
                    </div>
                ))}
            </div>

            {/* Charts Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 24, marginBottom: 24 }}>
                
                {/* Task Distribution */}
                <div style={{ background: "var(--surface)", borderRadius: 16, padding: 24, border: "1px solid var(--border)" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", marginBottom: 24, color: "var(--text)" }}>Task Distribution</h3>
                    <div style={{ height: 250, position: "relative" }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={donutData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                    {donutData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", textAlign: "center" }}>
                            <div style={{ fontSize: 28, fontWeight: 800 }}>{kpis.totalTasks}</div>
                            <div style={{ fontSize: 11, color: "#64748b" }}>Tasks</div>
                        </div>
                    </div>
                    <div style={{ marginTop: 16, display: "flex", justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
                        {donutData.map((d, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                                <div style={{ width: 8, height: 8, borderRadius: "50%", background: d.color }} />
                                <span style={{ color: "#64748b" }}>{d.name} ({d.value})</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Financial Flow ($K) */}
                <div style={{ background: "var(--surface)", borderRadius: 16, padding: 24, border: "1px solid var(--border)" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", marginBottom: 24, color: "var(--text)" }}>Financial Flow ($K)</h3>
                    <div style={{ height: 280 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={financialData}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#2b9bdb" stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor="#2b9bdb" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                                <Tooltip />
                                <Area type="monotone" dataKey="revenue" stroke="#2b9bdb" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                                <Area type="monotone" dataKey="pipeline" stroke="#22c55e" strokeWidth={3} fillOpacity={0} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                
                {/* Client Health */}
                <div style={{ background: "var(--surface)", borderRadius: 16, padding: 24, border: "1px solid var(--border)" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", marginBottom: 24, color: "var(--text)" }}>Client Health Overview</h3>
                    <div style={{ height: 240 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={clientHealthData} layout="vertical">
                                <XAxis type="number" domain={[0, 100]} hide />
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#1e293b", fontWeight: 600 }} width={100} />
                                <Tooltip />
                                <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={12} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Team Performance */}
                <div style={{ background: "var(--surface)", borderRadius: 16, padding: 24, border: "1px solid var(--border)" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", marginBottom: 24, color: "var(--text)" }}>Team Productivity (Score vs Comp%)</h3>
                    <div style={{ height: 240 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={teamPerfData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Legend iconType="circle" />
                                <Bar dataKey="completion" name="Comp %" fill="#2b9bdb" radius={[4, 4, 0, 0]} barSize={16} />
                                <Bar dataKey="score" name="Perf Score" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={16} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>

            {/* Bottom Funnel / Top Lists */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24, marginTop: 24 }}>
                <div style={{ background: "var(--surface)", padding: 24, borderRadius: 16, border: "1px solid var(--border)" }}>
                    <h4 style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: 16 }}>Top Clients</h4>
                    {data.clients.slice(0, 5).map((c, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{c.companyName}</span>
                            <span style={{ fontSize: 12, color: "#22c55e", fontWeight: 700 }}>{c.healthScore || 0}%</span>
                        </div>
                    ))}
                </div>
                <div style={{ background: "var(--surface)", padding: 24, borderRadius: 16, border: "1px solid var(--border)" }}>
                    <h4 style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 16 }}>Top Performers</h4>
                    {data.employees.slice(0, 5).map((e, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{e.name}</span>
                            <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 700 }}>{e.performanceScore || 0}</span>
                        </div>
                    ))}
                </div>
                <div style={{ background: "var(--surface)", padding: 24, borderRadius: 16, border: "1px solid var(--border)" }}>
                    <h4 style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 16 }}>Pipeline Funnel</h4>
                    {["Leads", "In Negotiation", "Closing", "Active"].map((step, i) => (
                        <div key={i} style={{ marginBottom: 16 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                                <span>{step}</span>
                                <span style={{ fontWeight: 700 }}>{Math.floor(Math.random() * 20) + 5}</span>
                            </div>
                            <div style={{ height: 6, background: "#f1f5f9", borderRadius: 3 }}>
                                <div style={{ width: `${100 - (i * 20)}%`, height: "100%", background: i === 3 ? "#22c55e" : "#2b9bdb", borderRadius: 3 }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.5; }
                    100% { opacity: 1; }
                }
            `}</style>
        </div>
    );
}
