import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';

const ResourceCalendarScreen = () => {
  const { isDark } = useApp();
  const { users, tasks, projects, leaves } = useData();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [filterProject, setFilterProject] = useState('all');

  // Generate days for the current view (Month)
  const days = useMemo(() => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const result = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      result.push(new Date(d));
    }
    return result;
  }, [currentDate]);

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  // Process data for the grid
  const resourceData = useMemo(() => {
    // Only show employees/users, but maybe admins too? Let's show all for planning.
    return users.map(user => {
      // Tasks where this user is in assignedTo
      const userTasks = tasks.filter(t => t.assignedTo?.includes(user.id) && (filterProject === 'all' || t.projectId === filterProject));
      // Approved leaves
      const userLeaves = (leaves || []).filter(l => l.userId === user.id && l.status === 'approved');
      
      return {
        ...user,
        tasks: userTasks,
        leaves: userLeaves
      };
    });
  }, [users, tasks, leaves, filterProject]);

  const isWeekend = (date) => {
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  const isToday = (date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.5s ease-out' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.04em', margin: 0, color: 'var(--text)' }}>Resource Planner</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '14px' }}>Timeline view of team capacity and availability</p>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select 
            value={filterProject} 
            onChange={(e) => setFilterProject(e.target.value)}
            style={{ ...styles.input, width: 220, marginBottom: 0, background: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <option value="all">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>

          <div style={{ display: 'flex', background: 'var(--surface)', borderRadius: 12, padding: 4, border: '1px solid var(--border)', alignItems: 'center' }}>
            <button onClick={prevMonth} className="btn-premium" style={{ background: 'none', border: 'none', color: 'var(--text)', padding: '8px 12px', cursor: 'pointer', boxShadow: 'none' }}>◀</button>
            <div style={{ padding: '0 16px', fontWeight: 800, minWidth: 160, textAlign: 'center', fontSize: 14 }}>{monthName}</div>
            <button onClick={nextMonth} className="btn-premium" style={{ background: 'none', border: 'none', color: 'var(--text)', padding: '8px 12px', cursor: 'pointer', boxShadow: 'none' }}>▶</button>
          </div>

          <button onClick={onBack} className="btn-premium" style={{ padding: '8px 24px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}>
             Dashboard
          </button>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'var(--accent)' }} /> Tasks
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'rgba(255,255,255,0.05)', border: '1px dashed var(--border)' }} /> Leave
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'var(--error)' }} /> Conflicts
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="premium-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ overflow: 'auto', flex: 1 }} className="hide-scrollbar">
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface-2)' }}>
              <tr>
                <th style={{ width: 220, padding: 16, textAlign: 'left', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', position: 'sticky', left: 0, background: 'var(--surface-2)', zIndex: 11 }}>Team Member</th>
                {days.map(day => (
                  <th key={day.toISOString()} style={{ 
                    padding: '12px 0', 
                    textAlign: 'center', 
                    fontSize: 12, 
                    borderBottom: '1px solid var(--border)',
                    borderLeft: '1px solid var(--border)',
                    background: isToday(day) ? 'rgba(var(--accent-rgb), 0.05)' : 'transparent',
                    color: isWeekend(day) ? 'var(--text-muted)' : 'var(--text)'
                  }}>
                    <div style={{ fontWeight: 800, color: isToday(day) ? 'var(--accent)' : 'inherit' }}>{day.getDate()}</div>
                    <div style={{ fontSize: 9, opacity: 0.5, fontWeight: 700, textTransform: 'uppercase' }}>{day.toLocaleString('default', { weekday: 'short' })}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resourceData.map(resource => (
                <tr key={resource.id}>
                  <td style={{ 
                    padding: '12px 16px', 
                    borderBottom: '1px solid var(--border)', 
                    borderRight: '1px solid var(--border)',
                    position: 'sticky',
                    left: 0,
                    background: 'var(--surface)',
                    zIndex: 2,
                    boxShadow: '4px 0 10px -5px rgba(0,0,0,0.1)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ 
                        width: '36px', height: '36px', borderRadius: '10px', 
                        background: resource.role === 'admin' ? 'var(--accent-gradient)' : 'var(--surface-2)', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center', 
                        color: resource.role === 'admin' ? '#000' : 'var(--text)', 
                        fontSize: '14px', fontWeight: 800, border: '1px solid var(--border)' 
                      }}>
                        {resource.avatar || resource.name.charAt(0)}
                      </div>
                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{resource.name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{resource.role}</div>
                      </div>
                    </div>
                  </td>
                  {days.map(day => {
                    const dateStr = day.toISOString().split('T')[0];
                    const activeTasks = resource.tasks.filter(t => (t.deadline || t.due) === dateStr);
                    const onLeave = resource.leaves.some(l => dateStr >= l.from && dateStr <= l.to);
                    const isHoliday = isWeekend(day);
                    
                    return (
                      <td key={day.toISOString()} style={{ 
                        padding: 4, 
                        height: 70,
                        borderBottom: '1px solid var(--border)',
                        borderLeft: '1px solid var(--border)',
                        background: onLeave ? 'repeating-linear-gradient(45deg, rgba(255,255,255,0.02), rgba(255,255,255,0.02) 10px, rgba(255,255,255,0.05) 10px, rgba(255,255,255,0.05) 20px)' : isHoliday ? 'rgba(0,0,0,0.02)' : 'transparent',
                        position: 'relative',
                        verticalAlign: 'top'
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {activeTasks.map(task => (
                            <div 
                              key={task.id} 
                              title={`${task.title} | ${onLeave ? 'CONFLICT: User is on leave' : ''}`}
                              style={{ 
                                padding: '4px 8px', 
                                background: onLeave ? 'var(--error)' : 'var(--accent-gradient)', 
                                borderRadius: 6, 
                                fontSize: 9, 
                                color: onLeave ? '#fff' : '#000', 
                                fontWeight: 800,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                                border: onLeave ? 'none' : '1px solid rgba(0,0,0,0.1)'
                              }}
                            >
                              {onLeave && '⚠️ '}{task.title}
                            </div>
                          ))}
                          {activeTasks.length > 1 && !onLeave && (
                            <div style={{ fontSize: 8, color: 'var(--warning)', fontWeight: 900, textAlign: 'center', background: 'rgba(245, 158, 11, 0.1)', borderRadius: 4, padding: '2px 0' }}>
                              OVERLAP
                            </div>
                          )}
                        </div>
                        {onLeave && activeTasks.length === 0 && (
                          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', opacity: 0.5 }}>
                            LEAVE
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .premium-card {
           box-shadow: var(--shadow-xl) !important;
        }
        .hide-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .hide-scrollbar::-webkit-scrollbar-track {
          background: rgba(var(--surface-rgb), 0.1);
        }
        .hide-scrollbar::-webkit-scrollbar-thumb {
          background: var(--border);
          border-radius: 10px;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default ResourceCalendarScreen;
