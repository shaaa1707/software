import React from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

export default function MyTeamScreen() {
  const navigate = useNavigate();
  const { currentUser, isDark, settings } = useApp();
  const { users, tasks } = useData();
  const onBack = () => navigate(-1);
  const teamMembers = users.filter(u => u.teamLeaderId === currentUser.id);

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button>My Team Dashboard
        </div>
      </div>

      {teamMembers.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13, background: "var(--surface-2)", borderRadius: 12 }}>
          No team members assigned to you currently.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 100 }}>
          {teamMembers.map((member) => {
            const memberTasks = tasks.filter(t => t.assignedTo === member.id);
            const completedTasks = memberTasks.filter(t => t.status === "done");
            const progress = memberTasks.length > 0 ? Math.round((completedTasks.length / memberTasks.length) * 100) : 0;

            return (
              <div key={member.id} style={{ ...styles.statCard, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                  <div style={{ ...styles.avatar, width: 44, height: 44 }}>{member.avatar}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{member.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>{member.jobTitle || 'Team Member'}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 }}>Completion</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 100, height: 6, borderRadius: 3, background: "var(--surface)" }}>
                        <div style={{ width: `${progress}%`, height: "100%", borderRadius: 3, background: "var(--accent)" }} />
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800 }}>{progress}%</div>
                    </div>
                  </div>
                </div>

                {memberTasks.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Recent Tasks Timeline</div>
                    {memberTasks.slice(0, 3).map(task => (
                      <div key={task.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--surface)", borderRadius: 8 }}>
                        <div style={{ fontSize: 13 }}>{task.title}</div>
                        <div style={{ fontSize: 10, fontWeight: 800, padding: "4px 8px", borderRadius: 4, textTransform: "uppercase", color: task.status === "done" ? "#fff" : "var(--text)", background: task.status === "done" ? "var(--accent)" : "rgba(0,0,0,0.1)" }}>
                          {task.status.replace('-', ' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 12, fontStyle: "italic" }}>No active tasks assigned.</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
