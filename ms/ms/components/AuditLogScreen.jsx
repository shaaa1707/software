import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNotifications } from '../context/NotificationsContext';
import { useNavigate } from 'react-router-dom';

export default function AuditLogScreen() {
  const { currentUser, isDark } = useApp();
  const { auditLogs, users } = useData();
  const { logAction: onLogAction } = useNotifications();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterModule, setFilterModule] = useState('all');
  const [filterUser, setFilterUser] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ action: 'Note', module: 'System', details: '' });
  const [saving, setSaving] = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';

  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      if (searchTerm && !log.details?.toLowerCase().includes(searchTerm.toLowerCase()) && !log.action?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterModule !== 'all' && log.module !== filterModule) return false;
      if (filterUser !== 'all' && log.userId !== filterUser) return false;
      return true;
    });
  }, [auditLogs, searchTerm, filterModule, filterUser]);

  const modules = [...new Set(auditLogs.map(l => l.module))];
  const admins = users.filter(u => u.role === 'admin' || (u.role === 'user' && auditLogs.some(l => l.userId === u.id)));

  const getModuleIcon = (m) => {
    switch(m) {
      case 'Tasks': return '📋';
      case 'Projects': return '📁';
      case 'Finance': return '💰';
      case 'Documents': return '📄';
      case 'Templates': return '📦';
      case 'Automations': return '⚡';
      case 'Security': return '🔒';
      case 'System': return '⚙️';
      case 'HR': return '🧑‍💼';
      default: return '🔍';
    }
  };

  const handleCreate = async () => {
    if (!form.details.trim()) return;
    setSaving(true);
    await onLogAction?.(form.action, form.module, form.details, 'manual').catch(() => {});
    setForm({ action: 'Note', module: 'System', details: '' });
    setShowCreate(false);
    setSaving(false);
  };

  const ACTION_TYPES = ['Note', 'Created', 'Updated', 'Deleted', 'Approved', 'Rejected', 'Resolved', 'Escalated', 'Security Alert'];
  const MODULE_OPTS = ['System', 'Tasks', 'Projects', 'Finance', 'HR', 'Documents', 'Automations', 'Security', 'Templates'];

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-0.05em', margin: 0, color: 'var(--text)' }}>Global Audit Trail</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '15px' }}>Absolute transparency for all administrative and system actions</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {isAdmin && (
            <button
              onClick={() => setShowCreate(true)}
              className="btn-premium"
              style={{ padding: '12px 20px', background: 'var(--accent)', border: 'none', color: '#fff', borderRadius: 12, fontWeight: 800, cursor: 'pointer', fontSize: 14 }}
            >
              + Log Event
            </button>
          )}
          <button
            onClick={onBack}
            className="btn-premium"
            style={{ padding: '12px 24px', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
          >
            Back
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass" style={{ padding: '24px', borderRadius: '24px', marginBottom: '32px', display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', border: '1px solid var(--border)' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>SEARCH LOGS</label>
          <input
            type="text"
            placeholder="Search action or details..."
            className="input-premium"
            style={{ width: '100%', padding: '10px 16px', fontSize: '13px' }}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={{ width: '180px' }}>
          <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>MODULE</label>
          <select
            className="input-premium"
            style={{ width: '100%', padding: '10px', fontSize: '13px' }}
            value={filterModule}
            onChange={e => setFilterModule(e.target.value)}
          >
            <option value="all">All Modules</option>
            {modules.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div style={{ width: '180px' }}>
          <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>USER</label>
          <select
            className="input-premium"
            style={{ width: '100%', padding: '10px', fontSize: '13px' }}
            value={filterUser}
            onChange={e => setFilterUser(e.target.value)}
          >
            <option value="all">All Users</option>
            {admins.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600, alignSelf: 'flex-end', paddingBottom: 2 }}>
          {filteredLogs.length} entries
        </div>
      </div>

      {/* Timeline */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredLogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '100px', background: 'var(--glass)', borderRadius: '32px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <h3 style={{ color: 'var(--text)' }}>No audit logs found</h3>
            <p style={{ color: 'var(--text-muted)' }}>Administrative actions will appear here once they occur.</p>
          </div>
        ) : (
          filteredLogs.map(log => (
            <div
              key={log.id}
              style={{ display: 'flex', gap: '20px', padding: '16px 24px', background: 'var(--glass)', borderRadius: '16px', border: '1px solid var(--border)', alignItems: 'center', transition: 'border-color 0.2s', cursor: 'default' }}
              onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ fontSize: '24px', width: '40px', textAlign: 'center' }}>{getModuleIcon(log.module)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginRight: '8px' }}>{log.action}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>{log.details}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>{new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
                <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>by</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text)' }}>{log.userName || 'System'}</span>
                  <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--border)' }}></span>
                  <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>{log.module}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Manual Log Modal */}
      {showCreate && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setShowCreate(false)}
        >
          <div
            style={{ background: 'var(--bg)', borderRadius: 24, padding: 32, width: '100%', maxWidth: 480, border: '1.5px solid var(--border)', boxShadow: '0 32px 80px rgba(0,0,0,0.4)' }}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ margin: '0 0 24px', fontWeight: 900, color: 'var(--text)', fontSize: 20 }}>📝 Log Manual Event</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>ACTION TYPE</label>
                  <select className="input-premium" value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} style={{ width: '100%', padding: '10px 12px', fontSize: 14 }}>
                    {ACTION_TYPES.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>MODULE</label>
                  <select className="input-premium" value={form.module} onChange={e => setForm({ ...form, module: e.target.value })} style={{ width: '100%', padding: '10px 12px', fontSize: 14 }}>
                    {MODULE_OPTS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>DETAILS</label>
                <textarea
                  className="input-premium"
                  placeholder="Describe the action or event in detail..."
                  value={form.details}
                  onChange={e => setForm({ ...form, details: e.target.value })}
                  rows={4}
                  style={{ width: '100%', padding: '12px 16px', fontSize: 14, resize: 'vertical', boxSizing: 'border-box' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button onClick={handleCreate} disabled={saving} style={{ flex: 1, padding: '14px 24px', background: 'var(--accent)', border: 'none', borderRadius: 12, fontWeight: 800, color: '#fff', cursor: 'pointer', fontSize: 15 }}>
                {saving ? 'Saving...' : '📌 Save to Audit Log'}
              </button>
              <button onClick={() => setShowCreate(false)} style={{ padding: '14px 20px', background: 'transparent', border: '1.5px solid var(--border)', borderRadius: 12, fontWeight: 700, color: 'var(--text-muted)', cursor: 'pointer' }}>
                Cancel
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
        .glass:hover { border-color: var(--accent) !important; }
      `}</style>
    </div>
  );
}
