import { useState } from 'react';

export default function TaskDetailModal({ task, users, reports, currentUser, isAdmin, onClose, onUpdateStatus, onSubmitReport, isDark }) {
  const [reportText, setReportText] = useState('');
  
  if (!task) return null;

  const taskReports = reports ? reports.filter(r => r.taskId === task.id) : [];
  const assignee = users.find(u => u.id === task.assignedTo);
  const assigner = users.find(u => u.id === task.assignedBy);

  const handleSubmitReport = (e) => {
    e.preventDefault();
    if (!reportText.trim()) return;
    onSubmitReport(task.id, reportText);
    setReportText('');
  };

  const modalBg = isDark ? '#1e1e1e' : '#ffffff';
  const textColor = isDark ? '#ffffff' : '#1a1a1a';
  const subTextColor = isDark ? '#a0a0a0' : '#666666';
  const inputBg = isDark ? '#2d2d2d' : '#f5f5f5';
  const borderColor = isDark ? '#333' : '#eee';

  const statusColors = {
    'pending': '#f0883e',
    'in-progress': '#2f81f7',
    'done': '#3fb950'
  };

  return (
    <div 
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        padding: '16px'
      }}
      onKeyDown={e => e.key === 'Escape' && onClose()}
    >
      <div 
        role="dialog"
        aria-modal="true"
        aria-label="Task Details"
        style={{
          background: modalBg, color: textColor, padding: '24px', borderRadius: '12px',
          width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
        }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <span style={{ 
              fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '4px',
              background: statusColors[task.status] + '22', color: statusColors[task.status]
            }}>
              {task.status}
            </span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginTop: '8px' }}>{task.title}</h2>
          </div>
          <button aria-label="Close task details" onClick={onClose} style={{ background: 'transparent', border: 'none', color: textColor, fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px', paddingBottom: '24px', borderBottom: `1px solid ${borderColor}` }}>
          <div>
            <p style={{ fontSize: '0.875rem', color: subTextColor }}>Assignee</p>
            <p style={{ fontWeight: '600' }}>{assignee?.name || 'Unknown'}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: subTextColor }}>Assigned By</p>
            <p style={{ fontWeight: '600' }}>{assigner?.name || 'Admin'}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: subTextColor }}>Priority</p>
            <p style={{ fontWeight: '600', textTransform: 'capitalize' }}>{task.priority}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: subTextColor }}>Due Date</p>
            <p style={{ fontWeight: '600' }}>{task.due}</p>
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '8px' }}>Description</h3>
          <p style={{ color: isDark ? '#ddd' : '#444', lineHeight: '1.6' }}>{task.desc || 'No description provided.'}</p>
        </div>

        {(currentUser.id === task.assignedTo || isAdmin) && (
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '8px' }}>Update Status</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['pending', 'in-progress', 'done'].map(s => (
                <button 
                  key={s}
                  onClick={() => onUpdateStatus(task.id, s)}
                  style={{
                    padding: '6px 12px', borderRadius: '6px', border: task.status === s ? `1px solid ${statusColors[s]}` : `1px solid ${borderColor}`,
                    background: task.status === s ? statusColors[s] + '11' : 'transparent',
                    color: task.status === s ? statusColors[s] : subTextColor,
                    fontWeight: task.status === s ? '600' : '400',
                    cursor: 'pointer', textTransform: 'capitalize'
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '12px' }}>Activity Log</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            {taskReports.length > 0 ? taskReports.map(r => (
              <div key={r.id} style={{ padding: '12px', borderRadius: '8px', background: inputBg }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>{users.find(u => u.id === r.userId)?.name || 'User'}</span>
                  <span style={{ fontSize: '0.75rem', color: subTextColor }}>{r.createdAt}</span>
                </div>
                <p style={{ fontSize: '0.875rem', lineHeight: '1.4' }}>{r.text}</p>
              </div>
            )) : (
              <p style={{ fontSize: '0.875rem', color: subTextColor, textAlign: 'center', padding: '12px' }}>No reports submitted yet.</p>
            )}
          </div>

          <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <textarea 
              value={reportText} 
              onChange={(e) => setReportText(e.target.value)}
              placeholder="Add a report or update..."
              rows="2"
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: inputBg, color: textColor, resize: 'none' }}
            />
            <button type="submit" style={{ 
              alignSelf: 'flex-end', padding: '8px 16px', borderRadius: '6px', border: 'none', 
              background: '#2f81f7', color: 'white', fontWeight: '600', cursor: 'pointer' 
            }}>
              Submit Report
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
