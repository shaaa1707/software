import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

const TRIGGERS = [
  { id: 'TASK_OVERDUE', label: 'Task Overdue', icon: '⏰', description: 'Triggers when a task passes its deadline' },
  { id: 'INVOICE_OVERDUE', label: 'Invoice Overdue', icon: '💰', description: 'Triggers when an invoice passes its due date' },
  { id: 'PROJECT_DELAYED', label: 'Project Delayed', icon: '📉', description: 'Triggers when a project is past deadline and not 100%' },
];

const ACTIONS = [
  { id: 'SEND_NOTIFICATION', label: 'Send System Notification', icon: '🔔' },
  { id: 'CREATE_TASK', label: 'Create Follow-up Task', icon: '📋' },
];

export default function AutomationsScreen() {
  const { isDark } = useApp();
  const { automations } = useData();
  const { createAutomation: onCreate, updateAutomation: onUpdate, deleteAutomation: onDelete } = useActions();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const [isAdding, setIsAdding] = useState(false);
  const [newRule, setNewRule] = useState({ name: '', trigger: 'TASK_OVERDUE', action: 'SEND_NOTIFICATION', enabled: true, actionConfig: { message: '', taskTitle: '' } });

  const handleCreate = () => {
    if (!newRule.name) return alert('Please enter a rule name');
    onCreate(newRule);
    setIsAdding(false);
    setNewRule({ name: '', trigger: 'TASK_OVERDUE', action: 'SEND_NOTIFICATION', enabled: true, actionConfig: { message: '', taskTitle: '' } });
  };

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-0.05em', margin: 0, color: 'var(--text)' }}>Workflow Automations</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '15px' }}>Automate repetitive tasks and alerts with custom rules</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
             <button 
                onClick={() => setIsAdding(true)}
                className="btn-premium"
                style={{ padding: '12px 24px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}
            >
                + New Automation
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

      {/* Stats Quick View */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        <div className="glass-card" style={{ padding: '24px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--glass)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>Active Rules</div>
            <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--accent)', marginTop: '8px' }}>
                {(automations || []).filter(a => a.enabled).length}
            </div>
        </div>
        <div className="glass-card" style={{ padding: '24px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--glass)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>Total Executions</div>
            <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--text)', marginTop: '8px' }}>
                --
            </div>
        </div>
      </div>

      {/* Rule List */}
      <div style={{ display: 'grid', gap: '16px' }}>
        {(automations || []).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px', background: 'rgba(255,255,255,0.02)', borderRadius: '32px', border: '2px dashed var(--border)' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚡</div>
                <h3 style={{ margin: 0, color: 'var(--text)' }}>No automations yet</h3>
                <p style={{ color: 'var(--text-muted)' }}>Create your first rule to start saving time.</p>
            </div>
        ) : (
            (automations || []).map(rule => (
                <div key={rule.id} className="glass-card" style={{ 
                    padding: '24px', borderRadius: '24px', border: '1px solid var(--border)', 
                    background: rule.enabled ? 'var(--glass)' : 'rgba(255,255,255,0.02)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    transition: 'all 0.3s ease'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ 
                            width: '56px', height: '56px', borderRadius: '18px', 
                            background: rule.enabled ? 'var(--accent-gradient)' : 'var(--border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '24px', boxShadow: rule.enabled ? '0 8px 20px rgba(0, 255, 224, 0.2)' : 'none'
                        }}>
                             {TRIGGERS.find(t => t.id === rule.trigger)?.icon || '⚡'}
                        </div>
                        <div>
                            <div style={{ fontSize: '18px', fontWeight: 800, color: rule.enabled ? 'var(--text)' : 'var(--text-muted)' }}>{rule.name}</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>When <b>{TRIGGERS.find(t => t.id === rule.trigger)?.label}</b></span>
                                <span style={{ opacity: 0.5 }}>→</span>
                                <span><b>{ACTIONS.find(a => a.id === rule.action)?.label}</b></span>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: rule.enabled ? 'var(--accent)' : 'var(--text-muted)' }}>{rule.enabled ? 'ACTIVE' : 'DISABLED'}</span>
                            <button 
                                onClick={() => onUpdate(rule.id, { enabled: !rule.enabled })}
                                style={{ 
                                    width: '44px', height: '24px', borderRadius: '12px', border: 'none',
                                    background: rule.enabled ? 'var(--accent)' : 'var(--border)',
                                    position: 'relative', cursor: 'pointer', transition: 'all 0.3s'
                                }}
                            >
                                <div style={{ 
                                    width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
                                    position: 'absolute', top: '3px', left: rule.enabled ? '23px' : '3px',
                                    transition: 'all 0.3s', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                                }} />
                            </button>
                        </div>
                        <button 
                            onClick={() => { if(confirm('Delete automation?')) onDelete(rule.id) }}
                            style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', opacity: 0.5 }}
                        >🗑️</button>
                    </div>
                </div>
            ))
        )}
      </div>

      {/* Add Modal */}
      {isAdding && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
              <div className="glass-card" style={{ width: '100%', maxWidth: '600px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '32px', overflow: 'hidden', animation: 'scaleIn 0.3s ease-out' }}>
                  <div style={{ padding: '32px' }}>
                      <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 900 }}>Create New Rule</h2>
                      <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Define a trigger and action to automate your workflow.</p>
                      
                      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                          <div>
                              <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>RULE NAME</label>
                              <input 
                                value={newRule.name}
                                onChange={e => setNewRule({...newRule, name: e.target.value})}
                                placeholder="e.g. Overdue Alert"
                                style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                              />
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>WHEN THIS HAPPENS</label>
                                <select 
                                    value={newRule.trigger}
                                    onChange={e => setNewRule({...newRule, trigger: e.target.value})}
                                    style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                                >
                                    {TRIGGERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>DO THIS ACTION</label>
                                <select 
                                    value={newRule.action}
                                    onChange={e => setNewRule({...newRule, action: e.target.value})}
                                    style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                                >
                                    {ACTIONS.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                                </select>
                            </div>
                          </div>

                          {newRule.action === 'SEND_NOTIFICATION' && (
                              <div>
                                <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>NOTIFICATION MESSAGE</label>
                                <textarea 
                                    value={newRule.actionConfig.message}
                                    onChange={e => setNewRule({...newRule, actionConfig: {...newRule.actionConfig, message: e.target.value}})}
                                    placeholder="Enter message text..."
                                    style={{ width: '100%', height: '100px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none', resize: 'none' }}
                                />
                              </div>
                          )}

                          {newRule.action === 'CREATE_TASK' && (
                              <div>
                                <label style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>TASK TITLE</label>
                                <input 
                                    value={newRule.actionConfig.taskTitle}
                                    onChange={e => setNewRule({...newRule, actionConfig: {...newRule.actionConfig, taskTitle: e.target.value}})}
                                    placeholder="e.g. Review overdue items"
                                    style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', color: 'var(--text)', outline: 'none' }}
                                />
                              </div>
                          )}
                      </div>
                  </div>

                  <div style={{ padding: '24px 32px', background: 'rgba(255,255,255,0.02)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button onClick={() => setIsAdding(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                      <button 
                        onClick={handleCreate}
                        className="btn-premium"
                        style={{ padding: '12px 32px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}
                      >
                        Create Rule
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
