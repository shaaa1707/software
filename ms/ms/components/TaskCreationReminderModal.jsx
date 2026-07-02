import React from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import Modal from './Modal';

export default function TaskCreationReminderModal() {
  const { lastCreatedTask: task, setLastCreatedTask, isDark } = useApp();
  const { users } = useData();
  const onClose = () => setLastCreatedTask(null);
  if (!task) return null;
  const assignee = users.find(u => u.id === task.assignedTo)?.name || "Team Member";

  const handleCopyCard = () => {
    const cardText = `
*QMEX WORKFLOW: TASK ISSUED*
--------------------------
📌 *TASK:* ${task.title.toUpperCase()}
👤 *ASSIGNEE:* ${assignee}
📅 *DEADLINE:* ${task.due || "N/A"}
⚡ *STATUS:* ${task.status.toUpperCase()}
--------------------------
📝 *INSTRUCTIONS:*
${task.desc}
--------------------------
✅ *ACTION:* Please confirm receipt.
    `.trim();

    navigator.clipboard.writeText(cardText);
    alert("Task Card copied to clipboard! You can now paste it in WhatsApp or Slack.");
    onClose();
  };

  return (
    <Modal title="Task Locked & Tracked" onClose={onClose} isDark={isDark}>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: isDark ? "#fff" : "#1e293b" }}>Protocol Initiated Successfully</div>
        <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8 }}>The task has been securely logged and indexed in the Task Tracker system.</div>
      </div>

      <div style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", borderRadius: 16, padding: 20, marginBottom: 24, border: "1px solid var(--border)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>Current Assignment</span>
          <span style={{ fontSize: 11, fontWeight: 800, color: "var(--accent)", textTransform: "uppercase" }}>Locked</span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{task.title}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Assignee: {assignee}</div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <button 
          onClick={handleCopyCard}
          className="btn-premium" 
          style={{ flex: 1, padding: "14px", borderRadius: 14, fontWeight: 800 }}
        >
          COPY TASK CARD
        </button>
        <button 
          onClick={onClose}
          className="btn-secondary" 
          style={{ padding: "14px 24px", borderRadius: 14, fontWeight: 800 }}
        >
          DONE
        </button>
      </div>
    </Modal>
  );
}
