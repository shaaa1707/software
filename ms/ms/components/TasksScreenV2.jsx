import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { safeMarkdown } from '../utils/sanitize';
import CreateTaskModal from './CreateTaskModal';
import TaskDetailModal from './TaskDetailModal';
import { summarizeTasks } from '../aiService';
import { filterTasksForUser } from '../utils/accessControl';
import TaskCard from './TaskCard';

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useResponsive } from '../hooks/useResponsive';
import { useDevice } from '../hooks/useDevice';

export default function TasksScreenV2() {
  const { currentUser, isDark } = useApp();
  const { 
    tasks, projects, taskTemplates, users, reports, timeLogs, 
    taskLimit, setTaskLimit
  } = useData();
  const { 
    createTask: onCreateTask, onUpdateTaskStatus, submitReport: onSubmitReport, 
    onUpdateTask, onCreateTimeLog, onUpdateTimeLog, deleteTask: onDeleteTask, 
  } = useActions();

  const loadMoreTasks = () => setTaskLimit(prev => prev + 50);

  const device = useDevice(); // Assuming useDevice is available or I should import it
  const layout = useResponsive();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const location = useLocation();
  const [showCreate, setShowCreate] = useState(location.state?.showCreate || false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filter, setFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all-time");
  const [activeTimerId, setActiveTimerId] = useState(() => currentUser ? localStorage.getItem('activeTimerId_' + currentUser.id) : null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);


  if (!currentUser) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>Loading user data...</div>;

  const isAdmin = ['admin', 'owner'].includes(currentUser?.role);
  const isLeader = currentUser?.role === "team_leader" || currentUser?.teamRole === "team_leader";
  const myTeamIds = isLeader ? (users || []).filter(u => u.teamLeaderId === currentUser?.id).map(u => u.id) : [];
  const canAssign = isAdmin || isLeader;

  // Use RBAC engine for task visibility
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const accessibleTasks = useMemo(() =>
    filterTasksForUser(tasks, currentUser, users),
  [tasks, currentUser, users]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const today = new Date(todayStr);
  const tomorrowDate = new Date(today);
  tomorrowDate.setDate(today.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().slice(0, 10);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const inRange = (dueStr, from, to) => {
    if (!dueStr) return false;
    const d = new Date(dueStr);
    return d >= from && d <= to;
  };

  const applyTimeFilter = (taskList) => {
    switch (timeFilter) {
      case "today": return taskList.filter(t => t.due === todayStr);
      case "tomorrow": return taskList.filter(t => t.due === tomorrowStr);
      case "this-week": return taskList.filter(t => inRange(t.due, weekStart, weekEnd));
      case "this-month": return taskList.filter(t => inRange(t.due, monthStart, monthEnd));
      case "overdue": return taskList.filter(t => t.status !== "done" && t.due && t.due < todayStr);
      default: return taskList;
    }
  };

  const statusFiltered = (accessibleTasks || []).filter(t => filter === "all" ? true : t.status === filter);
  const filtered = applyTimeFilter(statusFiltered);

  const counts = {
    "all-time": (accessibleTasks || []).length,
    "today": (accessibleTasks || []).filter(t => t.due === todayStr).length,
    "tomorrow": (accessibleTasks || []).filter(t => t.due === tomorrowStr).length,
    "this-week": (accessibleTasks || []).filter(t => inRange(t.due, weekStart, weekEnd)).length,
    "this-month": (accessibleTasks || []).filter(t => inRange(t.due, monthStart, monthEnd)).length,
    "overdue": (accessibleTasks || []).filter(t => t.status !== "done" && t.due && t.due < todayStr).length,
  };
  const statusCounts = {
    "all": (statusFiltered || []).length,
    "pending": applyTimeFilter((accessibleTasks || []).filter(t => t.status === "pending")).length,
    "in-progress": applyTimeFilter((accessibleTasks || []).filter(t => t.status === "in-progress")).length,
    "done": applyTimeFilter((accessibleTasks || []).filter(t => t.status === "done")).length,
  };

  const assignableUsers = isAdmin
    ? (users || []).filter(u => !['client', 'owner'].includes(u.role) && u.id !== currentUser?.id)
    : isLeader
      ? (users || []).filter(u => u.teamLeaderId === currentUser?.id || u.adminId === currentUser?.id)
      : [];

  const handleSummarizeTasks = async () => {
    if (filtered.length === 0) return;
    setIsSummarizing(true);
    setAiSummary(null);
    try {
      const summary = await summarizeTasks(filtered, users);
      setAiSummary(summary);
    } catch (err) {
      console.error("AI Summarize error", err);
      setAiSummary("Error generating summary. " + err.message);
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div style={styles.tabContent}>
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}><button onClick={onBack} style={styles.inlineBackBtn}>←</button>{isAdmin || isLeader ? "Team Tasks" : "My Work"}</div>
        {canAssign && <button style={styles.addBtn} onClick={() => setShowCreate(true)}>+ New Entry</button>}
      </div>

      <div style={{ marginBottom: 10, display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, flexWrap: "nowrap" }}>
        {[
          { id: "all-time", label: "📋 All", accent: "var(--accent)" },
          { id: "today", label: "☀️ Today", accent: "var(--success)" },
          { id: "tomorrow", label: "🌅 Tomorrow", accent: "var(--info)" },
          { id: "this-week", label: "📅 This Week", accent: "var(--warning)" },
          { id: "this-month", label: "🗓️ This Month", accent: "var(--accent-light)" },
          { id: "overdue", label: "⚠️ Overdue", accent: "var(--error)" },
        ].map(({ id, label, accent }) => {
          const cnt = counts[id];
          const isActive = timeFilter === id;
          return (
            <button key={id} onClick={() => setTimeFilter(id)} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "9px 16px", borderRadius: 24, border: "none", cursor: "pointer",
              fontWeight: 800, fontSize: 12, whiteSpace: "nowrap",
              background: isActive ? accent : "var(--surface)",
              color: isActive ? "#fff" : "var(--text-muted)",
              boxShadow: isActive ? `0 4px 14px ${accent}55` : "none",
              transition: "all 0.18s", flexShrink: 0,
            }}>
              {label}
              {cnt > 0 && <span style={{ background: isActive ? "rgba(255,255,255,0.3)" : (id === "overdue" && cnt > 0 ? "#ef4444" : accent), color: "#fff", borderRadius: 10, fontSize: 10, fontWeight: 900, padding: "1px 7px", minWidth: 20, textAlign: "center" }}>{cnt}</span>}
            </button>
          );
        })}
      </div>

      <div style={{ marginBottom: 20, display: "flex", gap: 12, overflowX: "auto", paddingBottom: 2, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 8 }}>
          {["all", "pending", "in-progress", "done"].map(f => {
            const cnt = statusCounts[f === "all" ? "all" : f];
            const isActive = filter === f;
            const statusColors = { pending: "var(--warning)", "in-progress": "var(--info)", done: "var(--success)", all: "var(--accent)" };
            const col = statusColors[f] || "var(--accent)";
            return (
              <button key={f} onClick={() => setFilter(f)} style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 16px", borderRadius: 12, border: isActive ? "none" : "1px solid var(--border)",
                cursor: "pointer", fontWeight: 800, fontSize: 11,
                background: isActive ? col : "transparent",
                color: isActive ? "#fff" : "var(--text-muted)",
                textTransform: "uppercase", transition: "all 0.15s", flexShrink: 0,
              }}>
                {f === "all" ? "All Status" : f.replace("-", " ")}
                {cnt > 0 && <span style={{ background: isActive ? "rgba(255,255,255,0.3)" : col, color: "#fff", borderRadius: 8, fontSize: 10, fontWeight: 900, padding: "1px 6px" }}>{cnt}</span>}
              </button>
            );
          })}
        </div>
        {(isAdmin || isLeader) && (
          <div style={{ marginLeft: "auto" }}>
            <button onClick={handleSummarizeTasks} disabled={isSummarizing || filtered.length === 0} style={{
              padding: "8px 16px", borderRadius: 12,
              background: filtered.length === 0 ? "var(--surface)" : "linear-gradient(135deg, #00ffe0, #6adfff)",
              color: filtered.length === 0 ? "var(--text-muted)" : "#0f172a",
              border: "none", fontSize: 12, fontWeight: 800, cursor: filtered.length === 0 ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 8
            }}>
              <span style={{ fontSize: 16 }}>✨</span> {isSummarizing ? "Analyzing Tasks..." : "AI Summarize Tasks"}
            </button>
          </div>
        )}
      </div>

      {aiSummary && (
        <div className="premium-card scale-in" style={{ padding: 24, marginBottom: 24, border: "1px solid rgba(0, 255, 224, 0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 24 }}>✨</span>
              <h4 style={{ margin: 0, fontSize: 18 }}>AI Task Summary</h4>
            </div>
            <button onClick={() => setAiSummary(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 24, cursor: "pointer" }}>&times;</button>
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 12 }}>
            {aiSummary.split('\n').filter(line => line.trim() !== "").map((line, i) => (
              <div key={i} style={{ display: "flex", gap: 8 }}>
                <span style={{ color: "var(--accent)", fontSize: 18, lineHeight: 1 }}>•</span>
                <span dangerouslySetInnerHTML={{ __html: safeMarkdown(line) }} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${layout?.isMobile ? 1 : layout?.isTablet ? 2 : 3}, 1fr)`, gap: layout?.cardGap || 24, paddingBottom: 24 }}>
        {filtered.map(t => (
          <TaskCard 
            key={t.id}
            task={t}
            assignedUser={users.find(u => u.id === t.assignedTo)}
            activeLog={(timeLogs || []).find(l => l.taskId === t.id && l.userId === currentUser?.id && l.isRunning)}
            isAdmin={isAdmin}
            onDelete={onDeleteTask}
            onSelect={setSelectedTask}
            currentUser={currentUser}
          />
        ))}
      </div>

      {tasks.length >= (taskLimit || 50) && (
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 100 }}>
          <button 
            onClick={loadMoreTasks}
            style={{
              padding: "10px 24px",
              borderRadius: 12,
              background: "var(--surface)",
              color: "var(--text)",
              border: "1px solid var(--border)",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-2)"}
            onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface)"}
          >
            Load 50 More Tasks
          </button>
        </div>
      )}

      {showCreate && <CreateTaskModal currentUser={currentUser} users={assignableUsers} projects={projects} taskTemplates={taskTemplates} onClose={() => setShowCreate(false)} onCreate={onCreateTask} isDark={isDark} />}
      {selectedTask && <TaskDetailModal task={selectedTask} users={users} reports={(reports || []).filter(r => r.taskId === selectedTask.id)} currentUser={currentUser} isAdmin={isAdmin} onClose={() => setSelectedTask(null)} onUpdateStatus={onUpdateTaskStatus} onSubmitReport={onSubmitReport} isDark={isDark} onUpdateTask={onUpdateTask} timeLogs={timeLogs || []} onCreateTimeLog={onCreateTimeLog} onUpdateTimeLog={onUpdateTimeLog} onDeleteTask={onDeleteTask} />}
    </div>
  );
}
