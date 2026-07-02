import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';

export default function PerformanceScreen() {
  const { isDark } = useApp();
  const { users, tasks } = useData();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);

  const employees = (users || []).filter(u => u.role === "user");

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle, color: isDark ? "#f1f5f9" : "#1e293b" }}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button> Efficiency Overview
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24, paddingBottom: 100 }}>
        {employees.map(user => {
          const userTasks = (tasks || []).filter(t => t.assignedTo === user.id);
          const completedTasksArr = userTasks.filter(t => t.status === "done");
          const completedCount = completedTasksArr.length;
          const assignedCount = userTasks.length;

          let totalAllocatedMins = 0;
          let totalSpentMins = 0;
          completedTasksArr.forEach(t => {
            totalAllocatedMins += (t.allocatedTime || 1) * 60;
            const spentSecs = Math.floor((t.totalTimeSpent || 0) / 1000);
            totalSpentMins += (spentSecs / 60);
          });

          let timeEfficiencyScore = 100;
          if (totalAllocatedMins > 0) {
            const ratio = totalAllocatedMins / Math.max(totalSpentMins, 1);
            timeEfficiencyScore = Math.min(ratio * 100, 150);
          } else if (completedCount === 0 && assignedCount > 0) {
            timeEfficiencyScore = 0;
          }

          const attendancePercent = parseFloat(user.attendance) || 0;
          const taskScore = assignedCount > 0 ? Math.min((completedCount / assignedCount) * 100, 120) : 0;
          const reportScore = 85;

          const finalScore = attendancePercent * 0.2 + taskScore * 0.3 + timeEfficiencyScore * 0.3 + reportScore * 0.2;
          let level = finalScore >= 90 ? "Excellent" : finalScore >= 75 ? "Good" : finalScore >= 60 ? "Average" : "Needs Improvement";
          let levelColor = finalScore >= 90 ? "var(--success)" : finalScore >= 75 ? "var(--info)" : finalScore >= 60 ? "var(--warning)" : "var(--error)";

          return (
            <div key={user.id} className="premium-card card-hover" style={{ padding: 24, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 4, background: levelColor }} />
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
                <div style={{ ...styles.avatar, width: 48, height: 48, fontSize: 18, background: user.color || "var(--accent)" }}>{user.avatar || "👤"}</div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>{user.dept || "Team Member"}</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
                <div style={{ background: "var(--surface-2)", padding: "14px 12px", borderRadius: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>Task Acc.</div>
                  <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>{taskScore.toFixed(0)}%</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 4 }}>{completedCount}/{assignedCount} Done</div>
                </div>
                <div style={{ background: "var(--surface-2)", padding: "14px 12px", borderRadius: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>Time Eff.</div>
                  <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>{(totalAllocatedMins === 0 && totalSpentMins === 0) ? "N/A" : timeEfficiencyScore.toFixed(0) + "%"}</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 4 }}>{totalSpentMins > 0 ? (totalSpentMins / 60).toFixed(1) + "h spent" : "No clock data"}</div>
                </div>
              </div>
              <div style={{ background: "var(--surface-2)", padding: "20px", borderRadius: 16, textAlign: "center" }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.5, color: "var(--text-muted)", marginBottom: 8 }}>OVERALL INDEX</div>
                <div style={{ fontSize: 40, fontWeight: 900, color: levelColor, lineHeight: 1 }}>{finalScore.toFixed(1)}%</div>
                <div style={{ display: "inline-block", marginTop: 12, padding: "6px 16px", background: `${levelColor}20`, color: levelColor, borderRadius: 20, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1 }}>{level}</div>
              </div>
            </div>
          );
        })}
        {employees.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: 60, color: "var(--text-muted)", background: "var(--surface-2)", borderRadius: 24, fontWeight: 600 }}>
            No employees found in the system.
          </div>
        )}
      </div>
    </div>
  );
}
