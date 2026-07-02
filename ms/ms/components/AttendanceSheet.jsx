import React, { useState, useMemo } from 'react';
import { styles } from '../styles';
import { useResponsive } from '../hooks/useResponsive';

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function AttendanceSheet() {
    const { currentUser, isDark } = useApp();
    const { users, attendanceRecords, leaves } = useData();
    const { markAttendance: onMarkAttendance } = useActions();
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';
    const [month, setMonth] = useState(new Date().getMonth());
    const layout = useResponsive();
    const [year, setYear] = useState(new Date().getFullYear());
    const [filterDept, setFilterDept] = useState("all");
    const [popover, setPopover] = useState(null); // { userId, date, x, y }

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    const departments = useMemo(() => {
        const depts = new Set(users.map(u => u.dept).filter(Boolean));
        return ["all", ...Array.from(depts)];
    }, [users]);

    const filteredUsers = isAdmin
      ? users.filter(u => u.role !== 'client' && (filterDept === "all" || u.dept === filterDept))
      : users.filter(u => u.id === currentUser?.id || u.uid === currentUser?.uid);

    const getStatus = (userId, day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const record = attendanceRecords.find(r => r.userId === userId && r.date === dateStr);
        if (record) return record;

        const dayOfWeek = new Date(year, month, day).getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) return { status: "weekend" }; // Sunday and Saturday

        return null;
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "present": return { background: "var(--success-bg)", color: "var(--success)" };
            case "absent": return { background: "var(--error-bg)", color: "var(--error)" };
            case "half-day": return { background: "var(--warning-bg)", color: "var(--warning)" };
            case "lop": return { background: "var(--info-bg)", color: "var(--info)" };
            case "on-leave": return { background: "var(--accent-light)", color: "var(--accent)" };
            case "holiday": return { background: "var(--surface-3)", color: "var(--text-muted)" };
            case "weekend": return { background: "transparent", color: "var(--text-muted)", fontStyle: "italic" };
            default: return { background: "var(--surface-2)", color: "var(--text-muted)" };
        }
    };

    const handleExportCSV = () => {
        const header = ["Employee", "Department", ...daysArray, "Present", "Absent", "Half-Day", "LOP", "On-Leave", "%"];
        const rows = filteredUsers.map(user => {
            let present = 0, absent = 0, half = 0, lop = 0, leaveCount = 0;
            const days = daysArray.map(day => {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const rec = attendanceRecords.find(r => r.userId === user.id && r.date === dateStr);
                const dayOfWeek = new Date(year, month, day).getDay();
                
                if (!rec) return (dayOfWeek === 0) ? "SUN" : "";
                
                if (rec.status === "present") present++;
                else if (rec.status === "absent") absent++;
                else if (rec.status === "half-day") half++;
                else if (rec.status === "lop") lop++;
                else if (rec.status === "on-leave") leaveCount++;
                
                return { present: "P", absent: "A", "half-day": "HD", lop: "LOP", "on-leave": "L", holiday: "H", weekend: "WK" }[rec.status] || "";
            });
            const totalMarked = present + absent + half + lop + leaveCount;
            const pct = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;
            return [user.name, user.dept || "N/A", ...days, present, absent, half, lop, leaveCount, pct + "%"];
        });

        const csvContent = [header, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `Attendance_${month + 1}_${year}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const prevMonth = () => {
        if (month === 0) { setMonth(11); setYear(year - 1); }
        else setMonth(month - 1);
    };
    const nextMonth = () => {
        if (month === 11) { setMonth(0); setYear(year + 1); }
        else setMonth(month + 1);
    };

    return (
        <div style={{ padding: layout.pagePadding, background: "var(--background)", minHeight: "100vh", color: "var(--text)" }}>
            <div style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: layout.isMobile ? "flex-start" : "center", 
                marginBottom: 24,
                flexDirection: layout.isMobile ? "column" : "row",
                gap: 16
            }}>
                <div style={{ display: "flex", gap: 16, alignItems: "center", width: layout.isMobile ? "100%" : "auto", justifyContent: layout.isMobile ? "space-between" : "flex-start" }}>
                    <button onClick={prevMonth} className="btn-premium" style={{ padding: "8px 12px" }}>←</button>
                    <h2 style={{ margin: 0, fontSize: layout.headingSize, textAlign: "center" }}>
                        {new Date(year, month).toLocaleString('default', { month: 'long' })} {year}
                    </h2>
                    <button onClick={nextMonth} className="btn-premium" style={{ padding: "8px 12px" }}>→</button>
                </div>

                <div style={{ display: "flex", gap: 12, width: layout.isMobile ? "100%" : "auto" }}>
                    <select 
                        value={filterDept} 
                        onChange={e => setFilterDept(e.target.value)}
                        className="input-premium"
                        style={{ padding: "8px 16px", borderRadius: 12, flex: 1 }}
                    >
                        {departments.map(d => <option key={d} value={d}>{d === 'all' ? 'All Departments' : d}</option>)}
                    </select>
                    <button onClick={handleExportCSV} className="btn-premium" style={{ padding: "8px 20px" }}>Export</button>
                </div>
            </div>

            <div style={{ display: "flex", gap: 16, marginBottom: 20, fontSize: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--success)" }}></div> Present</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--error)" }}></div> Absent</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--warning)" }}></div> Half-Day</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--accent)" }}></div> On Leave</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--info)" }}></div> LOP</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 12, height: 12, borderRadius: 3, border: "1px solid var(--border)", background: "var(--error-bg)", opacity: 0.5 }}></div> Sunday / Holiday</div>
            </div>

            <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
                    <thead>
                        <tr style={{ background: "var(--surface-2)" }}>
                            <th style={{ padding: 12, textAlign: "left", minWidth: 160, position: "sticky", left: 0, background: "var(--surface-2)", zIndex: 10, borderBottom: "1px solid var(--border)" }}>Employee</th>
                            {daysArray.map(d => {
                                const dayOfWeek = new Date(year, month, d).getDay();
                                const isWeekendDay = dayOfWeek === 0 || dayOfWeek === 6;
                                return (
                                    <th key={d} style={{ padding: 4, textAlign: "center", minWidth: 36, borderBottom: "1px solid var(--border)", background: isWeekendDay ? "rgba(239,68,68,0.15)" : undefined, color: isWeekendDay ? "#ef4444" : undefined }}>
                                        {d}{dayOfWeek === 0 ? <div style={{ fontSize: 7, fontWeight: 800 }}>SUN</div>
                                          : dayOfWeek === 6 ? <div style={{ fontSize: 7, fontWeight: 800 }}>SAT</div>
                                          : null}
                                    </th>
                                );
            })}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map(user => (
                            <tr key={user.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                <td style={{ padding: "8px 12px", position: "sticky", left: 0, background: "var(--surface)", zIndex: 10 }}>
                                    <div style={{ fontWeight: 600 }}>{user.name}</div>
                                    <div style={{ fontSize: 9, color: "var(--text-muted)" }}>{user.dept || "N/A"}</div>
                                </td>
                                {daysArray.map(day => {
                                    const rec = getStatus(user.id, day);
                                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                    const isWeekend = rec?.status === "weekend";
                                     const isWeekendDay = isWeekend;
                                    const isFuture = new Date(dateStr) > new Date();

                                     return (
                                         <td 
                                             key={day} 
                                             style={{ 
                                                 padding: 2, 
                                                 textAlign: "center", 
                                                 cursor: isAdmin && !isWeekend && !isFuture ? "pointer" : "default",
                                                 background: isWeekendDay ? "rgba(239,68,68,0.07)" : undefined
                                             }}
                                             onClick={(e) => {
                                                 if (isAdmin && !isWeekend && !isFuture) {
                                                     setPopover({ 
                                                         userId: user.id, 
                                                         date: dateStr, 
                                                         x: e.clientX, 
                                                         y: e.clientY 
                                                     });
                                                 }
                                             }}
                                         >
                                             <div style={{ 
                                                 width: 32, 
                                                 height: 32, 
                                                 margin: "0 auto", 
                                                 borderRadius: 6, 
                                                 display: "flex", 
                                                 alignItems: "center", 
                                                 justifyContent: "center",
                                                 ...getStatusStyle(rec?.status)
                                             }}>
                                                 {rec?.status === "weekend" ? "☀️" : 
                                                  rec?.status === "half-day" ? (rec.session === "morning" ? "AM" : "PM") :
                                                  rec?.status === "present" ? "P" : 
                                                  rec?.status === "absent" ? "A" : 
                                                  rec?.status === "lop" ? "LOP" : 
                                                  rec?.status === "on-leave" ? "L" : ""}
                                             </div>
                                         </td>
                                     );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {popover && (
                <>
                    <div 
                        style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 998 }} 
                        onClick={() => setPopover(null)} 
                    />
                    <div style={{ 
                        position: "fixed", 
                        top: Math.min(popover.y, window.innerHeight - 250), 
                        left: Math.min(popover.x, window.innerWidth - 200), 
                        zIndex: 999, 
                        background: "var(--surface)", 
                        border: "1px solid var(--border)", 
                        borderRadius: 12, 
                        boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                        padding: 8,
                        minWidth: 180
                    }}>
                        <div style={{ padding: "8px 12px", fontSize: 11, fontWeight: 700, borderBottom: "1px solid var(--border)", marginBottom: 4, color: "var(--text-muted)" }}>MARK ATTENDANCE</div>
                        {[
                            { label: "✅ Mark Present", status: "present" },
                            { label: "❌ Mark Absent", status: "absent" },
                            { label: "🌗 Half Day (AM)", status: "half-day", extras: { session: "morning" } },
                            { label: "🌗 Half Day (PM)", status: "half-day", extras: { session: "afternoon" } },
                            { label: "💸 Mark LOP", status: "lop" },
                            { label: "🏖️ On Leave", status: "on-leave" },
                        ].map(opt => (
                            <button 
                                key={opt.label}
                                onClick={() => {
                                    onMarkAttendance(popover.userId, popover.date, opt.status, opt.extras || {});
                                    setPopover(null);
                                }}
                                style={{ 
                                    width: "100%", 
                                    textAlign: "left", 
                                    padding: "8px 12px", 
                                    background: "none", 
                                    border: "none", 
                                    color: "var(--text)", 
                                    fontSize: 12, 
                                    cursor: "pointer",
                                    borderRadius: 6
                                }}
                                onMouseEnter={e => e.target.style.background = "var(--surface-2)"}
                                onMouseLeave={e => e.target.style.background = "none"}
                            >
                                {opt.label}
                            </button>
                        ))}
                        <button 
                            onClick={() => {
                                // Clear logic if needed, or just reset to empty state in DB
                                // For now, let's treat it as remove record
                                setPopover(null);
                            }}
                            style={{ width: "100%", textAlign: "left", padding: "8px 12px", background: "none", border: "none", color: "var(--error)", fontSize: 12, cursor: "pointer", borderTop: "1px solid var(--border)", marginTop: 4 }}
                        >
                            Reset / Clear
                        </button>
                    </div>
                </>
            )}

            <div style={{ marginTop: 40 }}>
                <h3 style={{ marginBottom: 16 }}>Monthly Summary</h3>
                <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid var(--border)", background: "var(--card-bg)" }}>
                    <table className="table-card-view" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: "var(--surface-2)" }}>
                                <th style={{ padding: '16px 20px', textAlign: "left" }}>Employee</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>Present</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>Absent</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>Half-Day</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>LOP</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>On-Leave</th>
                                <th style={{ padding: '16px 20px', textAlign: "center" }}>%</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map(user => {
                                let present = 0, absent = 0, half = 0, lop = 0, leaveCount = 0;
                                daysArray.forEach(day => {
                                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                    const rec = attendanceRecords.find(r => r.userId === user.id && r.date === dateStr);
                                    if (rec) {
                                        if (rec.status === "present") present++;
                                        else if (rec.status === "absent") absent++;
                                        else if (rec.status === "half-day") half++;
                                        else if (rec.status === "lop") lop++;
                                        else if (rec.status === "on-leave") leaveCount++;
                                    }
                                });
                                const totalMarked = present + absent + half + lop + leaveCount;
                                const pct = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;

                                return (
                                    <tr key={user.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                        <td data-label="Employee" style={{ padding: '16px 20px', fontWeight: 700, color: 'var(--text)' }}>{user.name}</td>
                                        <td data-label="Present" style={{ padding: '16px 20px', textAlign: "center" }}>{present}</td>
                                        <td data-label="Absent" style={{ padding: '16px 20px', textAlign: "center" }}>{absent}</td>
                                        <td data-label="Half-Day" style={{ padding: '16px 20px', textAlign: "center" }}>{half}</td>
                                        <td data-label="LOP" style={{ padding: '16px 20px', textAlign: "center" }}>{lop}</td>
                                        <td data-label="On-Leave" style={{ padding: '16px 20px', textAlign: "center" }}>{leaveCount}</td>
                                        <td data-label="Percentage" style={{ padding: '16px 20px', textAlign: "center" }}>
                                            <span style={{ 
                                                padding: "4px 12px", 
                                                borderRadius: 20, 
                                                fontSize: 12,
                                                background: pct > 80 ? "rgba(22, 101, 52, 0.2)" : pct > 50 ? "rgba(113, 63, 18, 0.2)" : "rgba(127, 29, 29, 0.2)",
                                                color: pct > 80 ? "#4ade80" : pct > 50 ? "#facc15" : "#f87171",
                                                fontWeight: 800
                                            }}>{pct}%</span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
