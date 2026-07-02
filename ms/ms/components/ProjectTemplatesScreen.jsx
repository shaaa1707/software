import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

export default function ProjectTemplatesScreen() {
  const { isDark } = useApp();
  const { projectTemplates } = useData();
  const { 
    createTaskTemplate: onCreate, 
    updateTaskTemplate: onUpdate, 
    deleteTaskTemplate: onDelete 
  } = useActions();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const [isAdding, setIsAdding] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [newTemplate, setNewTemplate] = useState({ name: '', description: '', categories: '', tasks: [] });
  const [newTask, setNewTask] = useState({ title: '', priority: 'medium' });

  const handleSave = () => {
    if (!newTemplate.name) return alert("Template name is required");
    const data = {
      ...newTemplate,
      categories: typeof newTemplate.categories === 'string' ? newTemplate.categories.split(',').map(c => c.trim()).filter(c => c) : newTemplate.categories
    };
    if (editingTemplate) {
      onUpdate(editingTemplate.id, data);
    } else {
      onCreate(data);
    }
    closeModal();
  };

  const closeModal = () => {
    setIsAdding(false);
    setEditingTemplate(null);
    setNewTemplate({ name: '', description: '', categories: '', tasks: [] });
  };

  const addTask = () => {
    if (!newTask.title) return;
    setNewTemplate({ ...newTemplate, tasks: [...newTemplate.tasks, { ...newTask, id: Date.now() }] });
    setNewTask({ title: '', priority: 'medium' });
  };

  const removeTask = (taskId) => {
    setNewTemplate({ ...newTemplate, tasks: newTemplate.tasks.filter(t => t.id !== taskId) });
  };

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-0.05em', margin: 0, color: 'var(--text)' }}>Project Templates</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '15px' }}>Define standard structures for your repetitive project types</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
             <button 
                onClick={() => setIsAdding(true)}
                className="btn-premium"
                style={{ padding: '12px 24px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}
            >
                + Create Template
            </button>
            <button 
                onClick={onBack}
                className="btn-premium"
                style={{ padding: '12px 24px', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
            >
                Back
            </button>
        </div>
      </div>

      {/* Grid of Templates */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
        {(projectTemplates || []).length === 0 ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '100px', background: 'var(--glass)', borderRadius: '32px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
                <h3 style={{ color: 'var(--text)' }}>No templates defined</h3>
                <p style={{ color: 'var(--text-muted)' }}>Create templates to standardize your project workflows.</p>
            </div>
        ) : (
            (projectTemplates || []).map(tpl => (
                <div key={tpl.id} className="glass-card" style={{ padding: '24px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--glass)', display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>📦</div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button onClick={() => { setEditingTemplate(tpl); setNewTemplate({ ...tpl, categories: tpl.categories?.join(', ') || "" }); setIsAdding(true); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✏️</button>
                            <button onClick={() => { if(confirm("Delete template?")) onDelete(tpl.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>🗑️</button>
                        </div>
                    </div>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 800 }}>{tpl.name}</h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', flexGrow: 1, margin: '0 0 16px 0' }}>{tpl.description}</p>
                    
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                        {(tpl.categories || []).map((c, i) => (
                            <span key={i} style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>{c}</span>
                        ))}
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--accent)', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                        {(tpl.tasks || []).length} Standard Tasks
                    </div>
                </div>
            ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {isAdding && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
              <div className="glass-card" style={{ width: '100%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '32px', animation: 'scaleIn 0.3s ease-out' }}>
                  <div style={{ padding: '32px' }}>
                      <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 900 }}>{editingTemplate ? 'Edit Template' : 'Create Project Template'}</h2>
                      
                      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                          <div>
                              <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>TEMPLATE NAME</label>
                              <input 
                                value={newTemplate.name}
                                onChange={e => setNewTemplate({...newTemplate, name: e.target.value})}
                                placeholder="e.g., Logo Identity Design"
                                style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                              />
                          </div>

                          <div>
                              <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>DESCRIPTION</label>
                              <textarea 
                                value={newTemplate.description}
                                onChange={e => setNewTemplate({...newTemplate, description: e.target.value})}
                                placeholder="What is this project type about?"
                                style={{ width: '100%', height: '80px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none', resize: 'none' }}
                              />
                          </div>

                          <div>
                              <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>BUDGET CATEGORIES (Comma separated)</label>
                              <input 
                                value={newTemplate.categories}
                                onChange={e => setNewTemplate({...newTemplate, categories: e.target.value})}
                                placeholder="Production, Retainer, Talent, etc."
                                style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                              />
                          </div>

                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                              <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '16px' }}>STANDARD TASKS</label>
                              
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 60px', gap: '12px', marginBottom: '16px' }}>
                                <input 
                                    value={newTask.title}
                                    onChange={e => setNewTask({...newTask, title: e.target.value})}
                                    placeholder="Task title..."
                                    style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '10px 14px', color: 'var(--text)', outline: 'none' }}
                                />
                                <select 
                                    value={newTask.priority}
                                    onChange={e => setNewTask({...newTask, priority: e.target.value})}
                                    style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '10px', color: 'var(--text)', outline: 'none' }}
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                                <button onClick={addTask} style={{ background: 'var(--accent)', border: 'none', borderRadius: '12px', color: '#000', fontWeight: 900, fontSize: '20px' }}>+</button>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {newTemplate.tasks.map(task => (
                                      <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                              <span style={{ fontSize: '14px', fontWeight: 600 }}>{task.title}</span>
                                              <span style={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: task.priority === 'high' ? '#ff4d4d' : 'var(--text-muted)' }}>{task.priority}</span>
                                          </div>
                                          <button onClick={() => removeTask(task.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      </div>
                  </div>

                  <div style={{ padding: '24px 32px', background: 'rgba(255,255,255,0.02)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button onClick={closeModal} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                      <button 
                        onClick={handleSave}
                        className="btn-premium"
                        style={{ padding: '12px 32px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}
                      >
                        {editingTemplate ? 'Update Template' : 'Save Template'}
                      </button>
                  </div>
              </div>
          </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scaleIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        .btn-premium:hover {
            transform: translateY(-2px);
            filter: brightness(1.1);
        }
      `}</style>

    </div>
  );
}
