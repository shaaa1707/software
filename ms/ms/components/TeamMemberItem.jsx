import React from 'react';

const TeamMemberItem = React.memo(({ employee, tasks }) => {
    const myTasks = tasks.filter(t => t.assignedTo?.includes(employee.id) && t.status !== 'completed' && t.status !== 'Done');
    
    return (
        <div style={{ 
            display: "flex", 
            alignItems: "center", 
            padding: "12px 0", 
            borderBottom: `1px solid #f3f4f6`, 
            gap: 12 
        }}>
            <div style={{ 
                width: 32, 
                height: 32, 
                borderRadius: "50%", 
                background: "#e2e8f0", 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                fontSize: 13,
                fontWeight: 600,
                color: "#475569"
            }}>
                {employee.avatar || employee.name?.slice(0, 1)}
            </div>
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a2e" }}>{employee.name}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>{employee.role}</div>
            </div>
            <div style={{ 
                fontSize: 11, 
                padding: "4px 10px", 
                background: "#f1f5f9", 
                borderRadius: 12, 
                fontWeight: 700,
                color: "#475569"
            }}>
                {myTasks.length} {myTasks.length === 1 ? 'task' : 'tasks'}
            </div>
        </div>
    );
});

TeamMemberItem.displayName = 'TeamMemberItem';

export default TeamMemberItem;
