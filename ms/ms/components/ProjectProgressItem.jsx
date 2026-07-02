import React from 'react';

const ProjectProgressItem = React.memo(({ project, processedTasks, i, projectsLength }) => {
    const projectTasks = processedTasks.filter(t => t.projectId === project.id);
    const done = projectTasks.filter(t => t.status === 'completed' || t.status === 'Done').length;
    const pct = projectTasks.length > 0 ? Math.round((done / projectTasks.length) * 100) : 0;
    
    return (
        <div style={{ padding: "12px 0", borderBottom: i < projectsLength - 1 ? `1px solid #f3f4f6` : "none" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a2e" }}>{project.title}</div>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#2b9bdb" }}>{pct}%</span>
            </div>
            <div style={{ height: 6, background: "#f0f0f0", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ 
                    width: `${pct}%`, 
                    height: "100%", 
                    background: pct > 70 ? "#22c55e" : "#2b9bdb", 
                    borderRadius: 3,
                    transition: "width 0.5s ease-out" 
                }} />
            </div>
        </div>
    );
});

ProjectProgressItem.displayName = 'ProjectProgressItem';

export default ProjectProgressItem;
