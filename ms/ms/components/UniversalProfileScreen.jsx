import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import ProfileMindMap from './ProfileMindMap';

const ROLE_COLORS = {
  owner: '#f59e0b', admin: '#8b5cf6', team_leader: '#3b82f6',
  employee: '#10b981', client: '#f43f5e',
};

const TABS = ['Activity', 'Tasks', 'Projects', 'Time Logs', 'Reports', 'Documents'];

export default function UniversalProfileScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, isDark } = useApp();
  const { users, tasks, projects, timeLogs, reports } = useData();
  const { updateUser } = useActions();
  const [activeTab, setActiveTab] = useState('Activity');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  const profile = useMemo(() =>
    users?.find(u => u.id === id) || (currentUser?.id === id ? currentUser : null),
    [users, id, currentUser]
  );

  if (!profile) return (
    <div style={{ padding: 80, textAlign: 'center', color: 'var(--text-muted)' }}>
      Loading profile...
    </div>
  );

  const roleColor = ROLE_COLORS[profile.role] || '#6366f1';
  const canEdit = currentUser?.role === 'owner' ||
    currentUser?.role === 'admin' ||
    currentUser?.id === profile.id;

  const profileTasks = tasks?.filter(t => t.assignedTo === profile.id) || [];
  const profileProjects = projects?.filter(p =>
    p.teamIds?.includes(profile.id) || p.clientId === profile.id
  ) || [];
  const profileTimeLogs = timeLogs?.filter(t => t.userId === profile.id) || [];
  const profileReports = reports?.filter(r => r.submittedBy === profile.id) || [];

  const handleSave = async () => {
    await updateUser(profile.id, editForm);
    setEditing(false);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'Tasks':
        return (
          <div>
            {profileTasks.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No tasks assigned.</p>
              : profileTasks.map(t => (
                <div key={t.id} className="glass" style={{
                  padding: '12px 16px', borderRadius: 12, marginBottom: 8,
                  display: 'flex', justifyContent: 'space-between',
                  background: 'var(--surface)', border: '1px solid var(--border)'
                }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{t.title}</span>
                  <span style={{
                    fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 8,
                    background: t.status === 'done' ? '#10b98122' : '#f59e0b22',
                    color: t.status === 'done' ? '#10b981' : '#f59e0b',
                  }}>{t.status}</span>
                </div>
              ))
            }
          </div>
        );
      case 'Projects':
        return (
          <div>
            {profileProjects.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No projects linked.</p>
              : profileProjects.map(p => (
                <div key={p.id} className="glass" style={{
                  padding: '12px 16px', borderRadius: 12, marginBottom: 8,
                  display: 'flex', justifyContent: 'space-between',
                  background: 'var(--surface)', border: '1px solid var(--border)'
                }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{p.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.status}</span>
                </div>
              ))
            }
          </div>
        );
      case 'Time Logs':
        return (
          <div>
            {profileTimeLogs.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No time logs recorded.</p>
              : profileTimeLogs.slice(0, 10).map(t => (
                <div key={t.id} className="glass" style={{
                  padding: '12px 16px', borderRadius: 12, marginBottom: 8,
                  display: 'flex', justifyContent: 'space-between',
                  background: 'var(--surface)', border: '1px solid var(--border)'
                }}>
                  <span style={{ fontSize: 14, color: 'var(--text)' }}>{t.date}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#10b981' }}>{t.hours}h</span>
                </div>
              ))
            }
          </div>
        );
      case 'Reports':
        return (
          <div>
            {profileReports.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No reports submitted.</p>
              : profileReports.slice(0, 10).map(r => (
                <div key={r.id} className="glass" style={{
                  padding: '12px 16px', borderRadius: 12, marginBottom: 8,
                  background: 'var(--surface)', border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{r.text?.slice(0, 80)}...</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{r.createdAt}</div>
                </div>
              ))
            }
          </div>
        );
      default: // Activity
        return (
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            <p>Recent activity for {profile.name} will appear here.</p>
          </div>
        );
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      {/* HEADER BAND */}
      <div className="glass" style={{ borderRadius: 24, padding: 32, marginBottom: 24, background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: roleColor + '22', border: `3px solid ${roleColor}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 900, color: roleColor, flexShrink: 0,
          }}>
            {profile.avatar || profile.name?.[0]}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--text)' }}>{profile.name}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
              <span style={{
                background: roleColor + '22', color: roleColor,
                fontSize: 11, fontWeight: 800, padding: '4px 14px',
                borderRadius: 100, border: `1px solid ${roleColor}44`,
                textTransform: 'uppercase',
              }}>
                {profile.role?.replace('_', ' ')}
              </span>
              {profile.dept && (
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                  {profile.dept}
                </span>
              )}
              <span style={{
                background: '#10b98122', color: '#10b981',
                fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 100,
              }}>● Active</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => navigate(-1)}
              style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border)',
                background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13 }}
            >
              ← Back
            </button>
            {canEdit && !editing && (
              <button
                className="btn-premium"
                onClick={() => { setEditing(true); setEditForm({ bio: profile.bio, dept: profile.dept, phone: profile.phone }); }}
                style={{ padding: '10px 20px' }}
              >
                ✏ Edit
              </button>
            )}
            {editing && (
              <>
                <button onClick={handleSave} className="btn-premium" style={{ padding: '10px 20px' }}>
                  ✓ Save
                </button>
                <button onClick={() => setEditing(false)} style={{
                  padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border)',
                  background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13,
                }}>
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* BODY — 2 COLUMNS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 2fr) minmax(300px, 3fr)', gap: 24, marginBottom: 24 }}>
        {/* LEFT — Info */}
        <div className="glass" style={{ borderRadius: 24, padding: 28, background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase',
            letterSpacing: 1, color: 'var(--text-muted)', marginBottom: 16 }}>
            Contact Info
          </div>
          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input className="input-premium" placeholder="Phone" value={editForm.phone || ''}
                onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} style={{ color: 'var(--text)', background: 'var(--bg)' }} />
              <input className="input-premium" placeholder="Department" value={editForm.dept || ''}
                onChange={e => setEditForm(f => ({ ...f, dept: e.target.value }))} style={{ color: 'var(--text)', background: 'var(--bg)' }} />
              <textarea className="input-premium" placeholder="Bio" rows={4}
                value={editForm.bio || ''}
                onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
                style={{ resize: 'none', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
          ) : (
            <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 2.4 }}>
              {profile.email && <div>📧 {profile.email}</div>}
              {profile.phone && <div>📱 {profile.phone}</div>}
              {profile.joinDate && <div>📅 Joined {new Date(profile.joinDate).toLocaleDateString()}</div>}
              {profile.bio && (
                <div style={{ marginTop: 16, lineHeight: 1.6, color: 'var(--text)', fontSize: 13 }}>
                  {profile.bio}
                </div>
              )}
            </div>
          )}

          {profile.skills?.length > 0 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase',
                letterSpacing: 1, color: 'var(--text-muted)', margin: '24px 0 12px' }}>
                Skills
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {profile.skills.map((s, i) => (
                  <span key={i} style={{
                    background: 'var(--accent-soft, #6366f122)', color: '#6366f1',
                    fontSize: 11, fontWeight: 700, padding: '4px 10px',
                    borderRadius: 8, border: '1px solid #6366f133',
                  }}>{s}</span>
                ))}
              </div>
            </>
          )}

          {/* Quick stats */}
          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ background: 'var(--bg)', borderRadius: 12, padding: '14px', border: '1px solid var(--border)', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#3b82f6' }}>{profileTasks.length}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Tasks</div>
            </div>
            <div style={{ background: 'var(--bg)', borderRadius: 12, padding: '14px', border: '1px solid var(--border)', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#10b981' }}>{profileProjects.length}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Projects</div>
            </div>
          </div>
        </div>

        {/* RIGHT — Mind Map */}
        <div className="glass" style={{ borderRadius: 24, padding: 28, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          border: '1px solid var(--border)',
          background: 'radial-gradient(ellipse at 50% 50%, var(--surface-2), var(--surface))' }}>
          <ProfileMindMap profile={profile} />
        </div>
      </div>

      {/* TABS */}
      <div className="glass" style={{ borderRadius: 24, overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div style={{ borderBottom: '1px solid var(--border)', display: 'flex', overflow: 'auto' }}>
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: '14px 20px', fontSize: 13, fontWeight: 800, border: 'none', cursor: 'pointer',
              background: 'transparent', whiteSpace: 'nowrap',
              color: activeTab === tab ? 'var(--text)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '2px solid #6366f1' : '2px solid transparent',
            }}>
              {tab}
            </button>
          ))}
        </div>
        <div style={{ padding: 24 }}>
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
