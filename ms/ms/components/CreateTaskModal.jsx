import { useState, useMemo } from 'react';

export default function CreateTaskModal({ currentUser, users, projects = [], preselectedProjectId, onClose, onCreate, isDark, taskTemplates = [], prefillDate }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState('medium');
  const [due, setDue] = useState(prefillDate || '');
  const [projectId, setProjectId] = useState(preselectedProjectId || "");

  const sortedUsers = useMemo(() => {
    const userList = Array.isArray(users) ? users : [];
    if (!preselectedProjectId) return userList;
    return [...userList].sort((a, b) => {
      const aInP = a.assignedProjects?.includes(preselectedProjectId);
      const bInP = b.assignedProjects?.includes(preselectedProjectId);
      if (aInP && !bInP) return -1;
      if (!aInP && bInP) return 1;
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [users, preselectedProjectId]);

  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!title.trim()) newErrors.title = "Task title is required";
    if (title.trim().length > 200) newErrors.title = "Title must be under 200 characters";
    if (!assignedTo) newErrors.assignedTo = "Please assign this task to someone";
    if (!due) newErrors.due = "Due date is required";
    else {
      const today = new Date().toISOString().slice(0, 10);
      if (due < today) newErrors.due = "Due date cannot be in the past";
    }
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    setErrors({});

    const selectedProject = projects.find(p => p.id === projectId);

    onCreate({
      title: title.trim(),
      desc: desc.trim(),
      assignedTo,
      priority,
      due,
      projectId: projectId || null,
      project: selectedProject?.title || null,
    });
    onClose();
  };

  const modalBg = isDark ? '#1e1e1e' : '#ffffff';
  const textColor = isDark ? '#ffffff' : '#1a1a1a';
  const inputBg = isDark ? '#2d2d2d' : '#f5f5f5';
  const labelStyle = { display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '6px', color: isDark ? '#8b949e' : '#666', textTransform: 'uppercase', letterSpacing: '0.05em' };
  const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${isDark ? '#30363d' : '#e1e4e8'}`, background: inputBg, color: textColor, fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box' };
  const errStyle = { fontSize: '11px', color: '#ef4444', marginTop: '4px', fontWeight: 600 };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      backdropFilter: 'blur(4px)'
    }}>
      <div 
        role="dialog"
        aria-modal="true"
        aria-label="Create New Task"
        className="card-gradient" 
        style={{
          background: modalBg, color: textColor, padding: '32px', borderRadius: '16px',
          width: '100%', maxWidth: '440px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          border: `1px solid ${isDark ? '#30363d' : '#e1e4e8'}`
        }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Create New Task</h2>
          {preselectedProjectId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: isDark ? '#23863622' : '#23863611', color: '#238636', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>
              <span role="img" aria-label="lock">🔒</span> PROJECT LOCKED
            </div>
          )}
        </div>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={labelStyle}>Link to Project</label>
            {preselectedProjectId ? (
               <div style={{ ...inputStyle, background: isDark ? '#161b22' : '#f0f2f5', fontWeight: 600 }}>
                 {projects.find(p => p.id === preselectedProjectId)?.title || "Unknown Project"}
               </div>
            ) : (
              <select 
                value={projectId} 
                onChange={(e) => setProjectId(e.target.value)}
                style={inputStyle}
              >
                <option value="">— No Project —</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label style={labelStyle}>Task Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErrors(prev => ({ ...prev, title: undefined })); }}
              placeholder="What needs to be done?"
              required
              maxLength={120}
              aria-describedby={errors.title ? "title-error" : undefined}
              style={{ ...inputStyle, ...(errors.title ? { borderColor: '#ef4444' } : {}) }}
              list="task-templates"
            />
            <datalist id="task-templates">
              {taskTemplates.map(t => (
                <option key={t.id} value={t.title} />
              ))}
            </datalist>
            {errors.title && <div id="title-error" role="alert" style={errStyle}>{errors.title}</div>}
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea 
              value={desc} 
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Add more details..."
              rows="3"
              maxLength={2000}
              style={{ ...inputStyle, resize: 'none' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Assigned To</label>
              <select
                value={assignedTo}
                onChange={(e) => { setAssignedTo(e.target.value); setErrors(prev => ({ ...prev, assignedTo: undefined })); }}
                required
                style={{ ...inputStyle, ...(errors.assignedTo ? { borderColor: '#ef4444' } : {}) }}
              >
                <option value="">Select Assignee</option>
                {sortedUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {preselectedProjectId && u.assignedProjects?.includes(preselectedProjectId) ? `★ ${u.name}` : u.name}
                  </option>
                ))}
              </select>
              {errors.assignedTo && <div style={errStyle}>{errors.assignedTo}</div>}
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Priority</label>
              <select 
                value={priority} 
                onChange={(e) => setPriority(e.target.value)}
                style={inputStyle}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Due Date</label>
            <input
              type="date"
              value={due}
              onChange={(e) => { setDue(e.target.value); setErrors(prev => ({ ...prev, due: undefined })); }}
              required
              style={{ ...inputStyle, ...(errors.due ? { borderColor: '#ef4444' } : {}) }}
            />
            {errors.due && <div style={errStyle}>{errors.due}</div>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px', paddingTop: '20px', borderTop: `1px solid ${isDark ? '#30363d' : '#e1e4e8'}` }}>
            <button type="button" onClick={onClose} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: 'transparent', color: textColor, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>Cancel</button>
            <button type="submit" style={{ padding: '10px 24px', borderRadius: '8px', border: 'none', background: '#2f81f7', color: 'white', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem', boxShadow: '0 4px 12px rgba(47, 129, 247, 0.3)' }}>Create Task</button>
          </div>
        </form>
      </div>
    </div>
  );
}
