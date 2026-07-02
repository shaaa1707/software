import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function AnnouncementsScreen() {
  const { currentUser } = useApp();
  const { announcements = [] } = useData();
  const { createAnnouncement: onCreateAnnouncement } = useActions();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', text: '' });
  const [saving, setSaving] = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';

  const handleCreate = async () => {
    if (!form.title.trim() || !form.text.trim()) return;
    setSaving(true);
    await onCreateAnnouncement(form).catch(() => {});
    setForm({ title: '', text: '' });
    setShowCreate(false);
    setSaving(false);
  };

  return (
    <div style={{ padding: '32px', maxWidth: 860, margin: '0 auto', animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 900, letterSpacing: '-0.05em', margin: 0, color: 'var(--text)' }}>
            📢 Announcements
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 15 }}>
            Company-wide updates from administration.
          </p>
        </div>
        {isAdmin && (
          <button
            className="btn-premium"
            onClick={() => setShowCreate(true)}
            style={{
              padding: '12px 24px', background: 'var(--accent)', border: 'none',
              color: '#fff', borderRadius: 12, fontWeight: 800, cursor: 'pointer', fontSize: 14
            }}
          >
            + New Announcement
          </button>
        )}
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {announcements.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: 80, background: 'var(--glass)',
            borderRadius: 32, border: '1px solid var(--border)'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
            <h3 style={{ color: 'var(--text)', margin: 0 }}>No announcements yet</h3>
            <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
              {isAdmin ? 'Post the first announcement using the button above.' : 'Check back later for company updates.'}
            </p>
          </div>
        ) : (
          [...announcements].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(a => (
            <div
              key={a.id}
              style={{
                padding: '24px 28px', background: 'var(--surface)', borderRadius: 20,
                border: '1.5px solid var(--border)', transition: 'border-color 0.2s'
              }}
              onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{a.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap', marginLeft: 16 }}>
                  {new Date(a.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
              <div style={{ fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{a.text}</div>
              <div style={{ marginTop: 16, fontSize: 11, color: 'var(--accent)', fontWeight: 900, letterSpacing: 1 }}>
                POSTED BY: {a.by === 'admin' ? 'ADMINISTRATION' : a.by?.toUpperCase?.() || 'SYSTEM'}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(8px)', zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
          onClick={() => setShowCreate(false)}
        >
          <div
            style={{
              background: 'var(--bg)', borderRadius: 24, padding: 32, width: '100%', maxWidth: 520,
              border: '1.5px solid var(--border)', boxShadow: '0 32px 80px rgba(0,0,0,0.4)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ margin: '0 0 24px', fontWeight: 900, color: 'var(--text)', fontSize: 20 }}>
              📢 New Announcement
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  TITLE
                </label>
                <input
                  className="input-premium"
                  placeholder="e.g. Office Closed on Friday"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  style={{ width: '100%', padding: '12px 16px', fontSize: 15, fontWeight: 600, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  MESSAGE
                </label>
                <textarea
                  className="input-premium"
                  placeholder="Provide details to the team..."
                  value={form.text}
                  onChange={e => setForm({ ...form, text: e.target.value })}
                  rows={5}
                  style={{ width: '100%', padding: '12px 16px', fontSize: 15, resize: 'vertical', boxSizing: 'border-box' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button
                onClick={handleCreate}
                disabled={saving}
                style={{
                  flex: 1, padding: '14px 24px', background: 'var(--accent)', border: 'none',
                  borderRadius: 12, fontWeight: 800, color: '#fff', cursor: 'pointer', fontSize: 15
                }}
              >
                {saving ? 'Posting...' : '📤 Post Announcement'}
              </button>
              <button
                onClick={() => setShowCreate(false)}
                style={{
                  padding: '14px 20px', background: 'transparent', border: '1.5px solid var(--border)',
                  borderRadius: 12, fontWeight: 700, color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14
                }}
              >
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
      `}</style>
    </div>
  );
}
