import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { FiSearch } from 'react-icons/fi';

const ROLE_COLORS = {
  owner: '#f59e0b', admin: '#8b5cf6', team_leader: '#3b82f6',
  employee: '#10b981', client: '#f43f5e',
};
const ROLES = ['all', 'owner', 'admin', 'team_leader', 'employee', 'client'];

export default function PeopleDirectoryScreen() {
  const { currentUser } = useApp();
  const { users } = useData();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const allUsers = useMemo(() => {
    if (!users) return [];
    const base = currentUser && !users.find(u => u.id === currentUser.id)
      ? [currentUser, ...users] : users;
    return base
      .filter(u => roleFilter === 'all' || u.role === roleFilter)
      .filter(u => !search ||
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.dept?.toLowerCase().includes(search.toLowerCase())
      );
  }, [users, currentUser, search, roleFilter]);

  return (
    <div style={{ padding: 32, maxWidth: 1400, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>People Directory</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
            {allUsers.length} {roleFilter === 'all' ? 'members' : roleFilter.replace('_', ' ') + 's'} found
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass" style={{ padding: 20, borderRadius: 20, marginBottom: 24, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <FiSearch style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search by name, email, or department..."
            className="input-premium"
            style={{ width: '100%', paddingLeft: 42 }}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', background: 'var(--bg)', padding: 4, borderRadius: 12, border: '1px solid var(--border)', flexWrap: 'wrap' }}>
          {ROLES.map(r => (
            <button key={r} onClick={() => setRoleFilter(r)} style={{
              padding: '7px 14px', borderRadius: 8, border: 'none',
              background: roleFilter === r ? 'var(--surface)' : 'transparent',
              color: roleFilter === r
                ? (r === 'all' ? 'var(--text)' : ROLE_COLORS[r])
                : 'var(--text-muted)',
              fontWeight: 700, fontSize: 12, cursor: 'pointer', textTransform: 'capitalize',
              transition: 'all 0.2s',
            }}>
              {r.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {allUsers.map(user => {
          const color = ROLE_COLORS[user.role] || '#6366f1';
          return (
            <div
              key={user.id}
              className="glass"
              onClick={() => navigate(`/profile/${user.id}`)}
              style={{
                borderRadius: 20, padding: 24, cursor: 'pointer',
                border: '1px solid var(--border)',
                transition: 'border-color 0.2s, transform 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = color + '66'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: color + '22', border: `2px solid ${color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, fontWeight: 900, color, flexShrink: 0,
                }}>
                  {user.avatar || user.name?.[0]}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800 }}>{user.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{user.email}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  background: color + '22', color,
                  fontSize: 10, fontWeight: 800, padding: '3px 10px',
                  borderRadius: 100, textTransform: 'uppercase', letterSpacing: 0.5,
                }}>
                  {user.role?.replace('_', ' ')}
                </span>
                {user.dept && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user.dept}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {allUsers.length === 0 && (
        <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-muted)' }}>
          No members found matching your search.
        </div>
      )}
    </div>
  );
}
