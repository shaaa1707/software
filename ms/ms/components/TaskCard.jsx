import React, { memo } from 'react';
import { styles } from '../styles';

const statusColorMap = {
  'pending': "var(--warning)",
  'in-progress': "var(--info)",
  'qc-pending': "var(--accent-light)",
  'qc-passed': "var(--success)",
  'sent-to-client': "var(--accent)",
  'approved': "var(--success)",
  'done': "var(--success)"
};

const getStatusColor = (s) => statusColorMap[s] || "var(--text-muted)";

const TaskCard = memo(({ 
  task, 
  assignedUser, 
  activeLog, 
  isAdmin, 
  onDelete, 
  onSelect, 
  currentUser 
}) => {
  const color = getStatusColor(task.status);

  return (
    <div style={{ ...styles.taskCard, position: "relative", overflow: "hidden" }}>
      {activeLog && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "var(--success)" }} />}
      
      {isAdmin && (
        <button 
          onClick={(e) => { 
            e.stopPropagation(); 
            if (window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) { 
              onDelete(task.id); 
            } 
          }}
          style={{ 
            position: "absolute", top: 10, right: 10, 
            background: "var(--error-bg)", border: "1px solid var(--error)", 
            color: "var(--error)", borderRadius: 8, width: 28, height: 28, 
            display: "flex", alignItems: "center", justifyContent: "center", 
            fontSize: 14, cursor: "pointer", zIndex: 2 
          }}
          title="Delete task"
        >
          🗑️
        </button>
      )}

      <div onClick={() => onSelect(task)} style={{ cursor: "pointer" }}>
        {task.project && (
          <div style={{ fontSize: 10, fontWeight: 900, color: "var(--accent)", letterSpacing: 1, marginBottom: 8 }}>
            {task.project.toUpperCase()}
          </div>
        )}
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, paddingRight: isAdmin ? 32 : 0 }}>
          <div style={styles.taskTitle}>{task.title}</div>
          <div style={{ ...styles.statusPill, background: `${color}15`, color: color }}>
            {(task.status || "").toUpperCase()}
          </div>
        </div>

        <div style={{ ...styles.taskDesc, color: "var(--text-muted)" }}>{task.desc}</div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ ...styles.avatar, width: 24, height: 24 }}>
              {assignedUser?.avatar || (assignedUser?.name || "U")[0]}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>
              {assignedUser?.name?.split(" ")[0] || "Unassigned"}
            </div>
          </div>
          
          <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
            {activeLog && <span style={{ fontSize: 12, color: "var(--success)", fontWeight: 800, marginRight: 8 }}>● ⏱️</span>}
            <span style={{ fontSize: 14 }}>📅</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>{task.due}</span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default TaskCard;
