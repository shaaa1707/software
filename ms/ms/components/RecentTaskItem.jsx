import React from 'react';

const RecentTaskItem = React.memo(({ task, now, border }) => {
    const isOverdue = task.deadline && new Date(task.deadline) < now && task.status !== 'completed' && task.status !== 'Done';
    
    return (
        <div style={{ 
            display: "flex", 
            alignItems: "center", 
            padding: "12px 0", 
            borderBottom: `1px solid #f3f4f6`, 
            gap: 12,
            transition: "background 0.2s"
        }}>
            <div style={{
                width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                background: task.status === 'completed' || task.status === 'Done' ? "#22c55e" : isOverdue ? "#ef4444" : "#f59e0b"
            }} />
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a2e" }}>{task.title}</div>
                <div style={{ fontSize: 11, color: isOverdue ? "#ef4444" : "#888" }}>
                    {isOverdue ? "⚠️ Overdue" : task.deadline ? `Due: ${task.deadline}` : "No deadline"}
                </div>
            </div>
            <span style={{
                padding: "2px 8px", borderRadius: 99, fontSize: 10, fontWeight: 700,
                background: task.priority === 'Critical' ? "#fef2f2" : task.priority === 'High' ? "#fff7ed" : "#f0fdf4",
                color: task.priority === 'Critical' ? "#ef4444" : task.priority === 'High' ? "#f59e0b" : "#22c55e"
            }}>{task.priority || 'Normal'}</span>
        </div>
    );
});

RecentTaskItem.displayName = 'RecentTaskItem';

export default RecentTaskItem;
