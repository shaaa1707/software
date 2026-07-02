import React, { useState, useEffect, useMemo } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

/* ── ICONS & STYLES ── */
// ... (rest of the file constants)
const ICONS = {
    dl: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>,
    refresh: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>,
    search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" x2="16.65" y1="21" y2="16.65"></line></svg>,
    desktop: "🖥️",
    mobile: "📱",
    tablet: "💻",
    empty: <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
};

/* ── LIVE COUNTER ── */
const LiveDuration = ({ loginAt }) => {
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        if (!loginAt) return;
        const start = loginAt.toMillis ? loginAt.toMillis() : new Date(loginAt).getTime();
        setElapsed(Math.floor((Date.now() - start) / 60000));
        
        const timer = setInterval(() => {
            setElapsed(Math.floor((Date.now() - start) / 60000));
        }, 10000); // update every 10s
        return () => clearInterval(timer);
    }, [loginAt]);

    const h = Math.floor(elapsed / 60);
    const m = elapsed % 60;
    return <span>{h > 0 ? `${h}h ` : ""}{m}m</span>;
};

/* ── HELPER FORMATTERS ── */
const formatTime = (ts) => {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatMinutes = (totalMins) => {
    if (!totalMins) return "0m";
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

/* ── MAIN COMPONENT ── */
export default function EmployeeLoginTracker() {
    const { currentUser } = useApp();
    const { loginRecords: sessions } = useData();
    const { updateTrackerSession } = useActions();
    const navigate = useNavigate();
    const onExit = () => navigate(-1);
    const currentAdminId = currentUser?.adminId || currentUser?.id;

    const [filter, setFilter] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [now, setNow] = useState(Date.now());
    const [expandedRow, setExpandedRow] = useState(null);

    // Heartbeat clock for UI evaluating "Away"
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 60000); // tick every minute
        return () => clearInterval(t);
    }, []);

    // 2. Data Enhancement
    const enrichedSessions = useMemo(() => {
        return (sessions || []).map(s => {
            let derivedStatus = s.status;
            
            if (s.status === "Online" && s.lastSeenAt) {
                const lastSeen = s.lastSeenAt.toMillis ? s.lastSeenAt.toMillis() : new Date(s.lastSeenAt).getTime();
                const minsSinceSeen = (now - lastSeen) / 60000;
                
                if (minsSinceSeen > 30) {
                    derivedStatus = "Logged Out";
                } else if (minsSinceSeen > 10) {
                    derivedStatus = "Away";
                }
            }
            return { ...s, derivedStatus };
        });
    }, [sessions, now]);

    // 3. Side-Effect: Auto Logout Stale Sessions
    useEffect(() => {
        const staleSessions = enrichedSessions.filter(s => s.status === "Online" && s.derivedStatus === "Logged Out");
        if (staleSessions.length > 0 && currentAdminId) {
            staleSessions.forEach(s => {
                const loginAtMs = s.currentLoginAt?.toMillis ? s.currentLoginAt.toMillis() : Date.now();
                const duration = Math.round((Date.now() - loginAtMs) / 60000);
                
                updateTrackerSession(currentAdminId, s.id, {
                    status: "Logged Out",
                    lastLogoutAt: new Date().toISOString(), // Use local ISO instead of serverTimestamp for simple refactor
                    lastSeenAt: new Date().toISOString(),
                    totalTimeToday: (s.totalTimeToday || 0) + duration,
                    currentLoginAt: null,
                    sessionHistory: [
                        ...(s.sessionHistory || []), // Note: using local array instead of arrayUnion for simplicity if needed, but arrayUnion is better
                        {
                            loginAt: s.currentLoginAt || new Date().toISOString(),
                            logoutAt: new Date().toISOString(),
                            duration,
                            device: s.currentDevice || "Unknown"
                        }
                    ]
                }).catch(console.error);
            });
        }
    }, [enrichedSessions, currentAdminId, updateTrackerSession]);

    // 3. Filtering & Sorting
    const filteredData = useMemo(() => {
        let f = enrichedSessions;
        if (filter !== "All") f = f.filter(s => s.derivedStatus === filter);
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            f = f.filter(s => s.employeeName.toLowerCase().includes(q) || s.department.toLowerCase().includes(q));
        }
        // sort by online -> away -> logged out, then by name
        f.sort((a, b) => {
            const rank = { "Online": 1, "Away": 2, "Logged Out": 3 };
            if (rank[a.derivedStatus] !== rank[b.derivedStatus]) return rank[a.derivedStatus] - rank[b.derivedStatus];
            return a.employeeName.localeCompare(b.employeeName);
        });
        return f;
    }, [enrichedSessions, filter, searchQuery]);

    // 4. Export CSV
    const exportCSV = () => {
        const headers = "Name,Department,Status,Login Time,Duration Today,Sessions Today,Device\n";
        const rows = filteredData.map(s => 
            `"${s.employeeName}","${s.department}","${s.derivedStatus}",` +
            `"${formatTime(s.currentLoginAt)}",` +
            `"${formatMinutes(s.totalTimeToday)}",` +
            `"${s.totalSessionsToday}","${s.currentDevice}"`
        ).join("\n");
        
        const blob = new Blob([headers + rows], { type: "text/csv" });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement("a");
        a.href = url;
        a.download = `tracker-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
    };

    // Derived Stats
    const onlineCount = enrichedSessions.filter(s => s.derivedStatus === "Online").length;
    const todayCount = enrichedSessions.filter(s => s.totalSessionsToday > 0).length;
    const awayCount = enrichedSessions.filter(s => s.derivedStatus === "Away").length;
    const offlineCount = enrichedSessions.filter(s => s.derivedStatus === "Logged Out").length;
    
    // Avg session overall
    const sumDurations = enrichedSessions.reduce((acc, s) => acc + (s.totalTimeToday || 0), 0);
    const sumSessions = enrichedSessions.reduce((acc, s) => acc + (s.totalSessionsToday || 0), 0);
    const avgMins = sumSessions > 0 ? Math.round(sumDurations / sumSessions) : 0;

    return (
        <div style={{ background: "var(--bg)", padding: 24, minHeight: "100vh", fontFamily: "var(--font-body)", color: "var(--text)" }}>
            
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div>
                        <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", margin: 0, fontFamily: "var(--font-display)" }}>Live Tracker</h1>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Real-time employee session monitoring</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 8px" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--success)", animation: "pulse 2s infinite" }} />
                        <style>{`@keyframes pulse { 0% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.4); opacity: 0.8; } 100% { transform: scale(1); opacity: 1; } }`}</style>
                        <span style={{ fontSize: 11, color: "var(--success)", fontWeight: 600 }}>Live</span>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                    <button onClick={exportCSV} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "white", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "0.2s" }} onMouseOver={e=>e.target.style.filter="brightness(1.1)"} onMouseOut={e=>e.target.style.filter="none"}>
                        {ICONS.dl} Export
                    </button>
                    <button onClick={() => window.location.reload()} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", transition: "0.2s" }} onMouseOver={e=>e.target.style.background="var(--surface-2)"} onMouseOut={e=>e.target.style.background="var(--surface)"}>
                        {ICONS.refresh}
                    </button>
                    <button onClick={onExit} style={{ marginLeft: 8, display: "flex", alignItems: "center", background: "var(--surface)", color: "var(--text-muted)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                        Close
                    </button>
                </div>
            </div>

            {/* Stats Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 24 }}>
                {[
                    { val: onlineCount, lbl: "Online Now", bg: "rgba(16, 185, 129, 0.15)", icon: "🟢", color: "var(--success)" },
                    { val: todayCount, lbl: "Logged In Today", bg: "rgba(99, 102, 241, 0.15)", icon: "📅", color: "var(--accent)" },
                    { val: awayCount, lbl: "Away / Break", bg: "rgba(245, 158, 11, 0.15)", icon: "🌙", color: "var(--warning)" },
                    { val: offlineCount, lbl: "Logged Out", bg: "rgba(239, 68, 68, 0.15)", icon: "🔴", color: "var(--error)" },
                    { val: formatMinutes(avgMins), lbl: "Avg Session", bg: "var(--surface-2)", icon: "⏱️", color: "var(--text-muted)" }
                ].map((s, i) => (
                    <div key={i} className="premium-card" style={{ background: "var(--surface)", borderRadius: 12, padding: "16px 20px", border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: s.bg, display: "flex", alignItems: "center", justifyItems: "center", fontSize: 18, color: s.color, justifyContent: "center", flexShrink: 0 }}>
                            {s.icon}
                        </div>
                        <div>
                            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)", lineHeight: 1, marginBottom: 4, fontFamily: "var(--font-display)" }}>{s.val}</div>
                            <div style={{ fontSize: 10, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", fontWeight: 700 }}>{s.lbl}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter + Search Row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div style={{ display: "flex", gap: 8 }}>
                    {["All", "Online", "Away", "Logged Out"].map(f => (
                        <button 
                            key={f}
                            onClick={() => setFilter(f)}
                            style={{ 
                                padding: "7px 18px", fontSize: 12, fontWeight: 700, borderRadius: 24, cursor: "pointer", transition: "0.2s",
                                background: filter === f ? "var(--accent)" : "var(--surface)",
                                border: filter === f ? "1px solid var(--accent)" : "1px solid var(--border)",
                                color: filter === f ? "white" : "var(--text-muted)"
                            }}
                        >
                            {f === "Online" ? "● Online" : f === "Away" ? "🌙 Away" : f === "Logged Out" ? "○ Logged Out" : "All"}
                        </button>
                    ))}
                </div>
                <div style={{ position: "relative" }}>
                    <div style={{ position: "absolute", left: 12, top: 9, color: "var(--text-muted)" }}>{ICONS.search}</div>
                    <input 
                        type="text" 
                        placeholder="Search employee..." 
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ width: 260, border: "1px solid var(--border)", borderRadius: 10, padding: "8px 12px 8px 38px", fontSize: 13, background: "var(--surface)", color: "var(--text)", outline: "none" }}
                    />
                </div>
            </div>

            {/* Employee Table */}
            <div style={{ background: "var(--surface)", borderRadius: 16, border: "1px solid var(--border)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
                {/* Header */}
                <div style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)", padding: "12px 24px", display: "grid", gridTemplateColumns: "2.5fr 1.2fr 1.2fr 1.2fr 1.2fr 1.2fr 1fr", gap: 16 }}>
                    {["EMPLOYEE", "DEPARTMENT", "STATUS", "LOGIN TIME", "DURATION", "DEVICE", "ACTION"].map(h => (
                        <div key={h} style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1.5, textTransform: "uppercase" }}>{h}</div>
                    ))}
                </div>

                {/* Rows */}
                {filteredData.length === 0 ? (
                    <div style={{ padding: 80, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                        <div style={{ opacity: 0.5 }}>{ICONS.empty}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginTop: 16 }}>No sessions found</div>
                        <div style={{ fontSize: 13, marginTop: 6, opacity: 0.7 }}>Employees will appear here when they log in today.</div>
                    </div>
                ) : (
                    filteredData.map(s => {
                        const isOnlineOrAway = s.derivedStatus === "Online" || s.derivedStatus === "Away";
                        const isExpanded = expandedRow === s.id;
                        
                        return (
                            <React.Fragment key={s.id}>
                                <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "2.5fr 1.2fr 1.2fr 1.2fr 1.2fr 1.2fr 1fr", gap: 16, alignItems: "center", transition: "background 0.2s", background: isExpanded ? "var(--surface-2)" : "transparent", cursor: "pointer" }} onClick={() => setExpandedRow(isExpanded ? null : s.id)} onMouseOver={e=>e.currentTarget.style.background="var(--surface-2)"} onMouseOut={e=>!isExpanded && (e.currentTarget.style.background="transparent")}>
                                    
                                    {/* EMPLOYEE */}
                                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                        <div style={{ position: "relative", width: 38, height: 38, borderRadius: "50%", background: s.avatarColor || "var(--accent)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, flexShrink: 0, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                                            {(s.employeeName || "U").split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                            <div style={{ position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderRadius: "50%", border: "2px solid var(--surface)", background: s.derivedStatus === "Online" ? "var(--success)" : s.derivedStatus === "Away" ? "var(--warning)" : "var(--text-muted)" }} />
                                        </div>
                                        <div style={{ overflow: "hidden" }}>
                                            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{s.employeeName}</div>
                                        </div>
                                    </div>

                                    {/* DEPARTMENT */}
                                    <div>
                                        <span style={{ background: "var(--surface-3)", color: "var(--text)", borderRadius: 8, padding: "4px 10px", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>
                                            {s.department || "General"}
                                        </span>
                                    </div>

                                    {/* STATUS */}
                                    <div>
                                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 20, fontSize: 11, fontWeight: 800, background: s.derivedStatus === "Online" ? "rgba(16, 185, 129, 0.15)" : s.derivedStatus === "Away" ? "rgba(245, 158, 11, 0.15)" : "var(--surface-3)", color: s.derivedStatus === "Online" ? "var(--success)" : s.derivedStatus === "Away" ? "var(--warning)" : "var(--text-muted)" }}>
                                            {s.derivedStatus === "Online" ? "● Online" : s.derivedStatus === "Away" ? "🌙 Away" : "○ Logged Out"}
                                        </span>
                                    </div>

                                    {/* LOGIN TIME */}
                                    <div>
                                        {isOnlineOrAway ? (
                                            <>
                                                <div style={{ fontSize: 13, color: "var(--text)", fontWeight: 600 }}>{formatTime(s.currentLoginAt)}</div>
                                            </>
                                        ) : (
                                            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Last: {formatTime(s.lastLogoutAt)}</div>
                                        )}
                                    </div>

                                    {/* DURATION */}
                                    <div>
                                        {isOnlineOrAway ? (
                                            <div style={{ fontSize: 13, fontWeight: 800, color: "var(--accent)" }}><LiveDuration loginAt={s.currentLoginAt} /></div>
                                        ) : (
                                            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-muted)" }}>—</div>
                                        )}
                                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>Today: {formatMinutes(s.totalTimeToday)}</div>
                                    </div>

                                    {/* DEVICE */}
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-muted)" }}>
                                        <span style={{ fontSize: 16 }}>{ICONS[(s.currentDevice || "browser").toLowerCase()] || "🖥️"}</span>
                                        <span style={{ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{s.currentBrowser || "Browser"}</span>
                                    </div>

                                    {/* ACTION */}
                                    <div>
                                        <button onClick={(e) => { e.stopPropagation(); setExpandedRow(isExpanded ? null : s.id); }} style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 14px", fontSize: 11, color: "var(--accent)", cursor: "pointer", fontWeight: 700, transition: "0.2s" }} onMouseOver={e=>{e.target.style.background="var(--accent)"; e.target.style.color="white"}} onMouseOut={e=>{e.target.style.background="transparent"; e.target.style.color="var(--accent)"}}>
                                            {isExpanded ? "Close" : "History"}
                                        </button>
                                    </div>
                                </div>

                                {/* DRAWER: Session History */}
                                {isExpanded && (
                                    <div style={{ background: "var(--surface-2)", padding: "20px 24px 20px 72px", borderBottom: "2px solid var(--border)", display: "flex", flexDirection: "column", gap: 16, animation: "slideDown 0.25s ease-out forwards" }}>
                                        <style>{`@keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
                                        
                                        <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text)", letterSpacing: 0.5 }}>Session History — Today</div>
                                        
                                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                            {isOnlineOrAway && (
                                                <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, color: "var(--text)" }}>
                                                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--success)", boxShadow: "0 0 8px var(--success)" }} />
                                                    <span style={{ fontWeight: 700 }}>{formatTime(s.currentLoginAt)} → actively connected</span>
                                                    <span style={{ color: "var(--border-strong)" }}>|</span>
                                                    <span style={{ color: "var(--text-muted)" }}>{s.currentBrowser} - {s.currentDevice}</span>
                                                </div>
                                            )}
                                            
                                            {(s.sessionHistory || []).slice().reverse().map((hist, idx) => (
                                                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, color: "var(--text-muted)" }}>
                                                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--border-strong)" }} />
                                                    <span>{formatTime(hist.loginAt)} → {formatTime(hist.logoutAt)}</span>
                                                    <span style={{ color: "var(--border-strong)" }}>|</span>
                                                    <span style={{ fontWeight: 700, color: "var(--text)" }}>Duration: {formatMinutes(hist.duration)}</span>
                                                    <span style={{ color: "var(--border-strong)" }}>|</span>
                                                    <span>{hist.device || "Browser"}</span>
                                                </div>
                                            ))}
                                            
                                            {!isOnlineOrAway && (!s.sessionHistory || s.sessionHistory.length === 0) && (
                                                <div style={{ fontSize: 13, color: "var(--text-muted)", fontStyle: "italic" }}>No prior sessions recorded today.</div>
                                            )}
                                        </div>

                                        <div style={{ marginTop: 8, paddingTop: 16, borderTop: "1px dashed var(--border-strong)", fontSize: 12, color: "var(--text)", fontWeight: 700 }}>
                                            Total logged today: <span style={{ color: "var(--accent)" }}>{s.totalSessionsToday} sessions</span> | <span style={{ color: "var(--accent)" }}>{formatMinutes(s.totalTimeToday)} logged</span>
                                        </div>
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })
                )}
            </div>
            
        </div>
    );
}
