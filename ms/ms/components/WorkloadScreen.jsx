import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';

export default function WorkloadScreen() {
  const { isDark } = useApp();
  const { users, tasks } = useData();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const employees = useMemo(() => users.filter(u => u.role === 'user'), [users]);

  const workloadData = useMemo(() => {
    return employees.map(emp => {
      // Filter active tasks (excluding done/completed)
      const activeTasks = tasks.filter(t => 
        t.assignedTo === emp.id && 
        !['Done', 'completed', 'cancelled'].includes(t.status)
      );

      // Weighting logic: High=8h, Medium=4h, Low=2h
      const totalHours = activeTasks.reduce((acc, t) => {
        const priority = (t.priority || 'medium').toLowerCase();
        const weight = priority === 'high' ? 8 : priority === 'medium' ? 4 : 2;
        return acc + weight;
      }, 0);

      const capacity = 40; // Standard 40h week
      const usagePct = Math.min(Math.round((totalHours / capacity) * 100), 150);
      
      let statusColor = '#3b82f6'; // Blue (Healthy)
      if (usagePct > 100) statusColor = '#ef4444'; // Red (Overloaded)
      else if (usagePct > 75) statusColor = '#f59e0b'; // Orange (Approaching Limit)

      return {
        ...emp,
        activeTasks: activeTasks.length,
        totalHours,
        usagePct,
        statusColor,
        taskBreakdown: {
          high: activeTasks.filter(t => t.priority?.toLowerCase() === 'high').length,
          medium: activeTasks.filter(t => t.priority?.toLowerCase() === 'medium' || !t.priority).length,
          low: activeTasks.filter(t => t.priority?.toLowerCase() === 'low').length,
        }
      };
    });
  }, [employees, tasks]);

  const stats = useMemo(() => {
    const totalUsage = workloadData.reduce((acc, d) => acc + d.usagePct, 0);
    const avgUsage = workloadData.length ? Math.round(totalUsage / workloadData.length) : 0;
    const overloaded = workloadData.filter(d => d.usagePct > 100).length;
    return { avgUsage, overloaded };
  }, [workloadData]);

  return (
    <div style={{ padding: '32px', maxWidth: 1200, margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.04em', margin: 0, color: 'var(--text)' }}>Team Workload</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '14px', fontWeight: 500 }}>Capacity management and resource allocation overview</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={onBack}
            className="btn-premium"
            style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'none' }}
          >
            Back
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        <div className="glass card-hover" style={{ padding: '28px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px' }}>Avg. Team Capacity</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '36px', fontWeight: 800, color: stats.avgUsage > 90 ? '#ef4444' : 'var(--text)' }}>{stats.avgUsage}%</span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>utilized</span>
          </div>
          <div style={{ height: '6px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', marginTop: '16px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(stats.avgUsage, 100)}%`, height: '100%', background: stats.avgUsage > 90 ? '#ef4444' : 'var(--accent-gradient)', borderRadius: '3px', transition: 'width 1s ease-in-out' }} />
          </div>
        </div>

        <div className="glass card-hover" style={{ padding: '28px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px' }}>Resource Warnings</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '36px', fontWeight: 800, color: stats.overloaded > 0 ? '#ef4444' : '#22c55e' }}>{stats.overloaded}</span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>members overloaded</span>
          </div>
          <div style={{ marginTop: '16px', fontSize: '13px', color: stats.overloaded > 0 ? '#f87171' : '#4ade80', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
             {stats.overloaded > 0 ? '⚠️ Action required to balance load' : '✅ Team capacity within healthy limits'}
          </div>
        </div>
      </div>

      {/* Grid of Team Members */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '24px' }}>
        {workloadData.map(emp => (
          <div key={emp.id} className="premium-card card-hover" style={{ padding: '24px', borderRadius: '24px', background: 'var(--surface)', border: '1px solid var(--border)', transition: 'transform 0.3s ease' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
              <div style={{ 
                width: '56px', height: '56px', borderRadius: '16px', 
                background: emp.color || 'var(--accent)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '20px', color: '#fff', fontWeight: 800,
                boxShadow: `0 8px 16px ${emp.color || 'var(--accent)'}33`
              }}>
                {emp.avatar}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text)' }}>{emp.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>{emp.jobTitle || emp.dept}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '20px', fontWeight: 800, color: emp.statusColor }}>{emp.usagePct}%</div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Usage</div>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '12px', fontWeight: 700 }}>
                <span style={{ color: 'var(--text-muted)' }}>LOAD: {emp.totalHours}H / 40H</span>
                <span style={{ color: emp.statusColor }}>{emp.usagePct > 100 ? 'OVERLOADED' : emp.usagePct > 75 ? 'CAUTION' : 'STABLE'}</span>
              </div>
              <div style={{ height: '8px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ 
                  width: `${Math.min(emp.usagePct, 100)}%`, 
                  height: '100%', 
                  background: emp.statusColor, 
                  borderRadius: '4px',
                  transition: 'width 1s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid var(--border)', flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text)' }}>{emp.activeTasks}</div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginTop: '2px' }}>Total Tasks</div>
              </div>
              <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.1)', flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#ef4444' }}>{emp.taskBreakdown.high}</div>
                <div style={{ fontSize: '10px', color: '#ef4444', textTransform: 'uppercase', fontWeight: 700, marginTop: '2px' }}>High Pri</div>
              </div>
              <div style={{ padding: '8px 12px', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.2)', flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#f59e0b' }}>{emp.taskBreakdown.medium}</div>
                <div style={{ fontSize: '10px', color: '#f59e0b', textTransform: 'uppercase', fontWeight: 700, marginTop: '2px' }}>Medium</div>
              </div>
            </div>

          </div>
        ))}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

    </div>
  );
}
