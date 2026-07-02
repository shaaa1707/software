import React, { useState, useEffect } from 'react';
import { styles } from '../styles';
import { safeMarkdown } from '../utils/sanitize';
import Modal from './Modal';
import { summarizeDailyReports } from '../aiService';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

export default function GeneralReportsScreen() {
  const { currentUser, isDark } = useApp();
  const { reports, users, tasks } = useData();
  const { onSubmitGeneralReport, updateGeneralReport } = useActions();
  const isAdmin = ['admin', 'owner'].includes(currentUser?.role);
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  
  const [title, setTitle] = useState("");
  const [completedTasks, setCompletedTasks] = useState([]);
  const [workDone, setWorkDone] = useState("");
  const [projectsCompleted, setProjectsCompleted] = useState("");
  const [planTomorrow, setPlanTomorrow] = useState("");
  const [detailedReport, setDetailedReport] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [yesterdaysPlan, setYesterdaysPlan] = useState("");
  const [taskFilterDate, setTaskFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [customTaskInput, setCustomTaskInput] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterMember, setFilterMember] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [adminCommentInput, setAdminCommentInput] = useState("");

  useEffect(() => {
    if (!isAdmin && currentUser) {
      const myReports = (reports || []).filter(r => r.type === "general" && r.userId === currentUser.id && r.createdAt).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      if (myReports.length > 0 && myReports[0].planTomorrow) setYesterdaysPlan(myReports[0].planTomorrow);
    }
  }, [currentUser, isAdmin, reports]);

  const myAssignedTasksRaw = (tasks || []).filter(t => t.assignedTo?.includes(currentUser?.id));
  const myAssignedTasks = myAssignedTasksRaw.filter(t => {
    if (!taskFilterDate) return true;
    return t.due === taskFilterDate || t.assignDate === taskFilterDate;
  });

  const toggleTask = (taskIdOrString) => { 
    setCompletedTasks(prev => prev.includes(taskIdOrString) ? prev.filter(id => id !== taskIdOrString) : [...prev, taskIdOrString]); 
  };
  
  const handleAddCustomTask = () => { 
    if (customTaskInput.trim()) { 
      if (!completedTasks.includes(customTaskInput.trim())) toggleTask(customTaskInput.trim()); 
      setCustomTaskInput(""); 
    } 
  };

  const rawReports = isAdmin ? (reports || []).filter(r => r.type === "general") : (reports || []).filter(r => r.type === "general" && r.userId === currentUser?.id);
  const generalReports = rawReports.filter(r => {
    let matchDate = true, matchMember = true, matchSearch = true;
    if (searchQuery) { const q = searchQuery.toLowerCase(); matchSearch = (r.title?.toLowerCase().includes(q) || r.workDone?.toLowerCase().includes(q)); }
    if (filterDate) { try { const d = new Date(r.createdAt); if (!isNaN(d)) matchDate = d.toISOString().slice(0, 10) === filterDate; } catch (e) { matchDate = false; } }
    if (filterMember) matchMember = r.userId === filterMember;
    return matchDate && matchMember && matchSearch;
  });

  const handleSummarize = async () => {
    if (generalReports.length === 0) return;
    setIsSummarizing(true); setAiSummary(null);
    try { const summary = await summarizeDailyReports(generalReports, users, tasks); setAiSummary(summary); }
    catch (err) { setAiSummary("Error generating summary. " + err.message); }
    finally { setIsSummarizing(false); }
  };

  const handleSubmit = async () => {
    if (!title) return;
    try {
      await onSubmitGeneralReport({
        title,
        completedTasks,
        workDone,
        projectsCompleted: Number(projectsCompleted) || 0,
        planTomorrow,
        detailedReport,
        userId: currentUser?.id,
        userName: currentUser?.name,
        type: "general"
      });
      setTitle(""); setCompletedTasks([]); setCustomTaskInput(""); setWorkDone(""); setProjectsCompleted(""); setPlanTomorrow(""); setDetailedReport("");
      alert("Report submitted successfully!");
    } catch (err) {
      alert("Failed to submit report: " + err.message);
    }
  };

  const calculateStreak = (userId) => {
    const userReports = reports.filter(r => r.type === "general" && r.userId === userId && r.createdAt).map(r => new Date(r.createdAt).toISOString().split('T')[0]);
    const uniqueDates = [...new Set(userReports)].sort((a, b) => new Date(b) - new Date(a));
    if (uniqueDates.length === 0) return 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    let startIndex = uniqueDates.indexOf(todayStr);
    if (startIndex === -1) { startIndex = uniqueDates.indexOf(yesterdayStr); if (startIndex === -1) return 0; }
    let streak = 0, currentCheckDateStr = uniqueDates[startIndex];
    for (let i = startIndex; i < uniqueDates.length; i++) {
      if (uniqueDates[i] === currentCheckDateStr) { streak++; const prev = new Date(currentCheckDateStr); prev.setDate(prev.getDate() - 1); currentCheckDateStr = prev.toISOString().split('T')[0]; } else break;
    }
    return streak;
  };

  const activeEmployees = users.filter(u => u.role !== 'client');
  const todayStrForStats = new Date().toISOString().split('T')[0];
  const submittedTodayUsers = new Set();
  const weekAgoTs = Date.now() - 7 * 86400000;
  let totalThisWeek = 0;
  if (isAdmin) { 
    reports.forEach(r => { 
      if (r.type !== "general" || !r.createdAt) return; 
      try { 
        const d = new Date(r.createdAt); 
        if (d.toISOString().split('T')[0] === todayStrForStats) submittedTodayUsers.add(r.userId); 
        if (d.getTime() >= weekAgoTs) totalThisWeek++; 
      } catch (e) { } 
    }); 
  }
  const notSubmittedEmployees = activeEmployees.filter(e => !submittedTodayUsers.has(e.id));

  const handleSaveAdminComment = async () => {
    if (!selectedReport || !adminCommentInput.trim()) return;
    try {
      await updateGeneralReport(selectedReport.id, { 
        adminComment: adminCommentInput.trim(), 
        adminCommentAt: new Date().toISOString() 
      });
      setSelectedReport({ ...selectedReport, adminComment: adminCommentInput.trim(), adminCommentAt: new Date().toISOString() });
      setAdminCommentInput("");
    } catch (err) { alert("Failed to save comment."); }
  };

  return (
    <div style={styles.tabContent} className="scale-in">
      {isAdmin && (
        <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
          <div className="premium-card" style={{ flex: 1, minWidth: 200, padding: 24, background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent)", letterSpacing: 1, marginBottom: 8 }}>SUBMITTED TODAY</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "var(--text)" }}>{submittedTodayUsers.size} <span style={{ fontSize: 16, color: "var(--text-muted)", fontWeight: 600 }}>/ {activeEmployees.length}</span></div>
          </div>
          <div className="premium-card" style={{ flex: 1, minWidth: 200, padding: 24, background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--error)", letterSpacing: 1, marginBottom: 8 }}>NOT SUBMITTED</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "var(--text)" }}>{notSubmittedEmployees.length}</div>
          </div>
          <div className="premium-card" style={{ flex: 1, minWidth: 200, padding: 24, background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--success)", letterSpacing: 1, marginBottom: 8 }}>TOTAL THIS WEEK</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "var(--text)" }}>{totalThisWeek}</div>
          </div>
        </div>
      )}

      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}><button onClick={onBack} style={styles.inlineBackBtn}>←</button>{isAdmin ? "Daily Reports View" : "Submit Daily Report"}</div>
      </div>

      {!isAdmin && (
        <div style={{ ...styles.statCard, marginBottom: 32, padding: 32 }}>
          <div style={{ ...styles.sectionTitle, marginTop: 0 }}>Create Deployment Log</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-group"><label style={styles.label}>Report Title</label><input style={styles.formInput} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. End of Shift Report" /></div>
            {yesterdaysPlan && (
              <div style={{ marginBottom: 20, padding: 16, background: "var(--surface-2)", borderRadius: 12, borderLeft: "4px solid var(--accent)" }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent)", letterSpacing: 1, marginBottom: 4 }}>YESTERDAY'S PLAN</div>
                <div style={{ fontSize: 13, fontStyle: "italic", whiteSpace: "pre-wrap" }}>"{yesterdaysPlan}"</div>
              </div>
            )}
            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={{ ...styles.label, marginBottom: 0 }}>1. Tasks Addressed Today</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input type="date" className="input-premium" style={{ padding: "4px 8px", fontSize: 12, width: 130 }} value={taskFilterDate} onChange={e => setTaskFilterDate(e.target.value)} />
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {myAssignedTasks.length === 0 && <span style={{ fontSize: 13, color: "var(--text-muted)" }}>No matching tasks for this date.</span>}
                {myAssignedTasks.map(t => (
                  <button key={t.id} onClick={() => toggleTask(t.id)} style={{ padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, border: "1px solid", background: completedTasks.includes(t.id) ? "var(--accent)" : "transparent", color: completedTasks.includes(t.id) ? "#000" : "var(--text-muted)", borderColor: completedTasks.includes(t.id) ? "var(--accent)" : "var(--border)", cursor: "pointer" }}>{t.title}</button>
                ))}
                {completedTasks.filter(ct => !myAssignedTasks.some(mt => mt.id === ct)).map(custom => (
                  <button key={custom} onClick={() => toggleTask(custom)} style={{ padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, border: "1px solid", background: "var(--accent)", color: "#000", borderColor: "var(--accent)", cursor: "pointer" }}>{custom} (Ad-hoc)</button>
                ))}
              </div>
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <input type="text" className="input-premium" style={{ flex: 1, padding: "8px 12px", fontSize: 13, borderRadius: 8 }} placeholder="Or manually type an unlisted task..." value={customTaskInput} onChange={e => setCustomTaskInput(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddCustomTask()} />
                <button onClick={handleAddCustomTask} style={{ padding: "8px 16px", borderRadius: 8, background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Add</button>
              </div>
            </div>
            <div className="form-group"><label style={styles.label}>2. Work Done / Accomplishments</label><textarea style={{ ...styles.formInput, height: 80, resize: "none" }} value={workDone} onChange={e => setWorkDone(e.target.value)} placeholder="Describe the manual work completed..." /></div>
            <div className="form-group"><label style={styles.label}>3. No. of Projects Completed Today</label><input type="number" style={styles.formInput} value={projectsCompleted} onChange={e => setProjectsCompleted(e.target.value)} placeholder="0" /></div>
            <div className="form-group"><label style={styles.label}>4. Plan for Tomorrow</label><textarea style={{ ...styles.formInput, height: 80, resize: "none" }} value={planTomorrow} onChange={e => setPlanTomorrow(e.target.value)} placeholder="Outline next steps..." /></div>
            <div className="form-group"><label style={styles.label}>5. Detailed Report</label><textarea style={{ ...styles.formInput, height: 120, resize: "none" }} value={detailedReport} onChange={e => setDetailedReport(e.target.value)} placeholder="Detailed assessment of progress, blockers, or metrics..." /></div>
            <button className="btn-primary" style={{ marginTop: 16, width: "100%", padding: 16 }} onClick={handleSubmit}>Submit Report</button>
          </div>
        </div>
      )}

      <div className="glass" style={{ padding: 20, borderRadius: 20, marginBottom: 32, display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap", border: "1px solid var(--border)" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 800, color: "var(--accent)", letterSpacing: 1 }}>FILTER REPORTS:</div>
        <input type="text" className="input-premium" placeholder="Search report..." style={{ padding: "8px 12px", fontSize: 13, width: 150 }} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>DATE</label>
          <input type="date" className="input-premium" style={{ padding: "8px 12px", fontSize: 12, width: 150 }} value={filterDate} onChange={e => setFilterDate(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>MEMBER</label>
          <select className="input-premium" style={{ padding: "8px 12px", fontSize: 12, width: 180 }} value={filterMember} onChange={e => setFilterMember(e.target.value)}>
            <option value="">All Members</option>
            {users.filter(u => u.role !== "client").map(u => (<option key={u.id} value={u.id}>{u.name}</option>))}
          </select>
        </div>
        {(filterDate || filterMember || searchQuery) && <button style={{ background: "none", border: "none", color: "var(--error)", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }} onClick={() => { setFilterDate(""); setFilterMember(""); setSearchQuery(""); }}>Clear Filters</button>}
        {isAdmin && (
          <div style={{ marginLeft: "auto" }}>
            <button onClick={handleSummarize} disabled={isSummarizing || generalReports.length === 0} style={{ padding: "10px 20px", borderRadius: 12, background: generalReports.length === 0 ? "var(--surface)" : "linear-gradient(135deg, #a06aff, #ff6eb4)", color: generalReports.length === 0 ? "var(--text-muted)" : "#fff", border: "none", fontSize: 13, fontWeight: 800, cursor: generalReports.length === 0 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16 }}>✨</span> {isSummarizing ? "Analyzing Reports..." : "AI Summarize Today"}
            </button>
          </div>
        )}
      </div>

      {aiSummary && (
        <div className="premium-card scale-in" style={{ padding: 24, marginBottom: 32, border: "1px solid rgba(160, 106, 255, 0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ fontSize: 24 }}>✨</span><h4 style={{ margin: 0, fontSize: 18 }}>AI Executive Summary</h4></div>
            <button onClick={() => setAiSummary(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 24, cursor: "pointer" }}>&times;</button>
          </div>
          <div style={{ fontSize: 15, lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 12 }}>
            {aiSummary.split('\n').filter(line => line.trim() !== "").map((line, i) => (
              <div key={i} style={{ display: "flex", gap: 8 }}>
                <span style={{ color: "var(--accent)", fontSize: 18, lineHeight: 1 }}>•</span>
                <span dangerouslySetInnerHTML={{ __html: safeMarkdown(line) }} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div style={{ ...styles.sectionTitle }}>Previous Logs ({generalReports.length})</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {generalReports.length === 0 && <div style={{ color: "var(--text-muted)", fontWeight: 600 }}>No reports match your filters.</div>}
          {generalReports.map(r => {
            const u = users.find(user => user.id === r.userId);
            return (
              <div key={r.id} onClick={() => setSelectedReport(r)} className="premium-card card-hover" style={{ padding: 24, cursor: "pointer", position: "relative" }}>
                {isAdmin && calculateStreak(u?.id) > 0 && (
                  <div style={{ position: "absolute", top: 16, right: 16, background: "var(--warning-alpha)", color: "var(--warning)", border: "1px solid var(--warning-alpha)", borderRadius: 12, padding: "4px 8px", fontSize: 10, fontWeight: 800 }}>
                    🔥 {calculateStreak(u?.id)} Day Streak
                  </div>
                )}
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>{r.title}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ ...styles.avatar, width: 28, height: 28, fontSize: 12 }}>{u?.avatar}</div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{u?.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>{u?.dept}</div>
                </div>
                <div style={{ marginTop: 12, fontSize: 11, color: "var(--text)", opacity: 0.8 }}>
                  <span style={{ color: "var(--accent)" }}>{r.completedTasks?.length || 0} tasks</span> • {r.workDone?.split(' ').filter(n => n.trim()).length || 0} words • {r.createdAt?.split(', ')[1] || r.createdAt}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedReport && (
        <Modal title={selectedReport.title} onClose={() => setSelectedReport(null)} isDark={isDark}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24, paddingBottom: 24, borderBottom: "1px solid var(--border)" }}>
            {(() => { const u = users.find(user => user.id === selectedReport.userId); return (<><div style={{ ...styles.avatar, width: 40, height: 40, fontSize: 18 }}>{u?.avatar}</div><div><div style={{ fontSize: 16, fontWeight: 800 }}>{u?.name}</div><div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700 }}>{selectedReport.createdAt} • {u?.dept}</div></div></>); })()}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {selectedReport.completedTasks?.length > 0 && (<div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 16 }}><div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent)", marginBottom: 12, letterSpacing: 1 }}>1. TASKS ADDRESSED</div><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{selectedReport.completedTasks.map(idOrString => { const t = tasks.find(tsk => tsk.id === idOrString); return <span key={idOrString} style={{ padding: "4px 10px", borderRadius: 12, background: "var(--surface)", fontSize: 12, fontWeight: 600 }}>{t ? t.title : idOrString}</span>; })}</div></div>)}
            <div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 16 }}><div style={{ fontSize: 11, fontWeight: 800, color: "var(--success)", marginBottom: 8, letterSpacing: 1 }}>2. WORK DONE</div><div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedReport.workDone || "N/A"}</div></div>
            <div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}><div style={{ fontSize: 11, fontWeight: 800, color: "var(--info)", letterSpacing: 1 }}>3. PROJECTS COMPLETED</div><div style={{ fontSize: 24, fontWeight: 900 }}>{selectedReport.projectsCompleted || "0"}</div></div>
            <div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 16 }}><div style={{ fontSize: 11, fontWeight: 800, color: "var(--warning)", marginBottom: 8, letterSpacing: 1 }}>4. PLAN FOR TOMORROW</div><div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedReport.planTomorrow || "N/A"}</div></div>
            <div style={{ background: "var(--surface-2)", padding: 20, borderRadius: 16, border: "1px solid var(--border)" }}><div style={{ fontSize: 11, fontWeight: 800, color: "var(--error)", marginBottom: 8, letterSpacing: 1 }}>5. DETAILED REPORT</div><div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedReport.detailedReport || "N/A"}</div></div>
            {selectedReport.adminComment && (<div style={{ background: "rgba(16, 185, 129, 0.05)", padding: 20, borderRadius: 16, border: "1px solid rgba(16, 185, 129, 0.2)" }}><div style={{ fontSize: 11, fontWeight: 800, color: "#10b981", marginBottom: 8, letterSpacing: 1 }}>✅ ADMIN COMMENT</div><div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedReport.adminComment}</div></div>)}
            {isAdmin && !selectedReport.adminComment && (<div style={{ marginTop: 12 }}><div style={{ fontSize: 11, fontWeight: 800, marginBottom: 8, letterSpacing: 1 }}>ADD COMMENT (ADMIN)</div><textarea style={{ ...styles.formInput, height: 80, resize: "none" }} value={adminCommentInput} onChange={e => setAdminCommentInput(e.target.value)} placeholder="Leave feedback or a rating here..." /><button className="btn-primary" style={{ marginTop: 12, padding: "10px 20px", fontSize: 13 }} onClick={handleSaveAdminComment}>Save Comment</button></div>)}
          </div>
        </Modal>
      )}
    </div>
  );
}
