import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import Modal from './Modal';
import CreateTaskModal from './CreateTaskModal';
import TaskDetailModal from './TaskDetailModal';

export default function CalendarScreen() {
  const { currentUser, isDark, taskTemplates } = useApp();
  const { tasks, users, reports, projects, leaves = [] } = useData();
  const { 
    updateTask: onUpdateTask, 
    updateTaskStatus: onUpdateTaskStatus, 
    submitReport: onSubmitReport, 
    createTask: onCreateTask 
  } = useActions();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const isAdmin = ['admin', 'owner'].includes(currentUser?.role);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayTasks, setSelectedDayTasks] = useState(null);
  const [showTaskDetail, setShowTaskDetail] = useState(null);
  const [showCreateFromDate, setShowCreateFromDate] = useState(null);
  const [filterUser, setFilterUser] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const isClient = currentUser?.role === "client";
  const clientProjects = isClient ? (projects || []).filter(p => p.clientId === currentUser?.id || p.id === currentUser?.projectId) : [];
  const isLeader = currentUser?.teamRole === "team_leader";
  const myTeamIds = isLeader ? (users || []).filter(u => u.teamLeaderId === currentUser?.id).map(u => u.id) : [];

  let accessibleTasks = isAdmin ? (tasks || []) : (tasks || []).filter(t => {
    if (isClient) return clientProjects.some(p => (p.title || "").toLowerCase() === (t.project || "").toLowerCase() || p.id === t.projectId);
    return t.assignedTo === currentUser?.id || myTeamIds.includes(t.assignedTo);
  });

  if (filterUser !== "all") accessibleTasks = accessibleTasks.filter(t => t.assignedTo === filterUser);
  if (filterStatus !== "all") accessibleTasks = accessibleTasks.filter(t => t.status === filterStatus);

  const assignableUsers = isAdmin ? (users || []).filter(u => u.role !== "client") : isLeader ? (users || []).filter(u => myTeamIds.includes(u.id) || u.id === currentUser?.id) : [currentUser];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

   const priorityColor = (p) => p === "high" ? "var(--error)" : p === "medium" ? "var(--warning)" : "var(--success)";
   const statusColor = (s) => s === 'done' ? "var(--success)" : s === 'in-progress' ? "var(--info)" : s === 'pending' ? "var(--warning)" : "var(--text-muted)";

  return (
    <div style={styles.tabContent} className="scale-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button>
          Operational Calendar
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} style={{ ...styles.addBtn, background: "var(--surface)", color: "var(--text)" }}>◀</button>
          <div style={{ fontSize: 18, fontWeight: 800, minWidth: 150, textAlign: "center" }}>{monthNames[month]} {year}</div>
          <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} style={{ ...styles.addBtn, background: "var(--surface)", color: "var(--text)" }}>▶</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        <select style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: 13, fontWeight: 700 }} value={filterUser} onChange={e => setFilterUser(e.target.value)}>
          <option value="all">All Employees</option>
          {assignableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: 13, fontWeight: 700 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
      </div>

      <div style={{ background: "var(--surface)", borderRadius: 24, padding: 24, border: "1px solid var(--border)", overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(100px, 1fr))", gap: 12, marginBottom: 16 }}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
            <div key={d} style={{ textAlign: "center", fontWeight: 800, fontSize: 13, color: "var(--text-muted)" }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(100px, 1fr))", gap: 12 }}>
          {days.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} style={{ height: 140, borderRadius: 16, background: "var(--surface-2)" }} />;

            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayTasks = accessibleTasks.filter(t => t.due === dateStr || t.assignDate === dateStr);
            const isToday = new Date().toISOString().split('T')[0] === dateStr;

            const leaveDay = leaves.find(l => {
              if (l.status !== "approved") return false;
              if (filterUser !== "all" && l.userId !== filterUser) return false;
              if (l.from && l.to) return dateStr >= l.from && dateStr <= l.to;
              else if (l.appliedOn) return dateStr === l.appliedOn;
              return false;
            });
            const isLeave = !!leaveDay;

            return (
              <div
                key={day}
                onClick={(e) => { if (e.target.closest("button")) return; if (dayTasks.length > 0) setSelectedDayTasks({ date: dateStr, tasks: dayTasks }); }}
                 style={{
                  height: 140, borderRadius: 16, padding: "10px 8px", display: "flex", flexDirection: "column", position: "relative",
                  background: isLeave ? "var(--info-bg)" : isToday ? "var(--accent-glow)" : "var(--surface-2)",
                  border: isLeave ? "1px solid var(--info)" : isToday ? "2px solid var(--accent)" : "1px solid var(--border)",
                  cursor: dayTasks.length > 0 ? "pointer" : "default"
                }}
                className={dayTasks.length > 0 ? "card-hover" : ""}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <button onClick={() => setShowCreateFromDate(dateStr)} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 16, cursor: "pointer" }} title="Add Entry">+</button>
                   <div style={{ fontSize: 14, fontWeight: 800, color: isToday ? "var(--accent)" : isLeave ? "var(--info)" : "var(--text)" }}>{day}</div>
                </div>
                {isLeave && <div style={{ fontSize: 9, fontWeight: 800, color: "var(--info)", textAlign: "right", marginBottom: 4 }}>ON LEAVE</div>}
                <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                  {dayTasks.slice(0, 3).map(t => {
                    const isDone = t.status === "done";
                    const col = isDone ? "var(--success)" : priorityColor(t.priority);
                    return (
                      <div key={t.id} style={{ fontSize: 10, padding: "6px 8px", borderRadius: 6, background: `${col}15`, color: col, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textDecoration: isDone ? "line-through" : "none" }}>
                        {t.title}
                      </div>
                    );
                  })}
                  {dayTasks.length > 3 && (
                     <button style={{ fontSize: 10, color: "var(--text)", background: "var(--surface-3)", fontWeight: 800, padding: "4px 0", borderRadius: 6, border: "none", cursor: "pointer", width: "100%" }} onClick={(e) => { e.stopPropagation(); setSelectedDayTasks({ date: dateStr, tasks: dayTasks }); }}>
                      +{dayTasks.length - 3} MORE
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedDayTasks && !showTaskDetail && (
        <Modal title={`Tasks Set for ${selectedDayTasks.date}`} onClose={() => setSelectedDayTasks(null)} isDark={isDark}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {selectedDayTasks.tasks.map(t => (
              <div key={t.id} style={{ ...styles.taskCard, cursor: "pointer" }} onClick={() => setShowTaskDetail(t)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ ...styles.taskTitle, textDecoration: t.status === "done" ? "line-through" : "none" }}>{t.title}</div>
                  <div style={{ ...styles.statusPill, background: `${statusColor(t.status)}15`, color: statusColor(t.status) }}>{(t.status || "").toUpperCase()}</div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>{t.desc}</div>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {showTaskDetail && (
        <TaskDetailModal
          task={showTaskDetail}
          users={users}
          reports={(reports || []).filter(r => r.taskId === showTaskDetail.id)}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onClose={() => setShowTaskDetail(null)}
          onUpdateStatus={onUpdateTaskStatus}
          onSubmitReport={onSubmitReport}
          isDark={isDark}
          onUpdateTask={onUpdateTask}
        />
      )}

      {showCreateFromDate && (
        <CreateTaskModal
          currentUser={currentUser}
          users={assignableUsers}
          projects={projects}
          taskTemplates={taskTemplates}
          onClose={() => setShowCreateFromDate(null)}
          onCreate={onCreateTask}
          isDark={isDark}
          prefillDate={showCreateFromDate}
        />
      )}
    </div>
  );
}
