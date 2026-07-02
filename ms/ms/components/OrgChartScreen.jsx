import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { FiChevronRight, FiChevronDown, FiPrinter, FiSearch, FiMinimize2, FiMaximize2 } from 'react-icons/fi';

const ROLE_COLORS = { owner:'#f59e0b', admin:'#8b5cf6', team_leader:'#3b82f6', employee:'#10b981', client:'#f43f5e' };

export default function OrgChartScreen() {
  const { currentUser, isDark } = useApp();
  const { users } = useData();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, management, staff, clients
  const [expandedNodes, setExpandedNodes] = useState(new Set(['root']));

  const toggleNode = (id) => {
    const next = new Set(expandedNodes);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedNodes(next);
  };

  // ── BUILD HIERARCHY TREE ──────────────────────────────────────────────────
  const tree = useMemo(() => {
    // Owner is always currentUser — use them as root even if users array
    // only contains branch-scoped data (admins have adminId=self, so they
    // won't appear in an adminId-scoped query from the owner's context).
    const owner = currentUser?.role === 'owner'
      ? currentUser
      : users.find(u => u.role === 'owner');

    // Combine currentUser's own doc with the queried users so the owner
    // always appears as root even before ownerId-based querying is live.
    const allUsers = currentUser && !users.find(u => u.id === currentUser.id)
      ? [currentUser, ...users]
      : users;

    if (!owner || allUsers.length === 0) {
      // Fallback: if no users loaded yet but we know currentUser is owner,
      // show a minimal tree so the screen never gets stuck.
      if (currentUser?.role === 'owner') {
        return { ...currentUser, children: [] };
      }
      return null;
    }

    const buildNode = (u) => {
      const children = [];

      if (u.role === 'admin') {
        const leaders = allUsers.filter(v => v.adminId === u.id && v.role === 'team_leader');
        leaders.forEach(l => children.push(buildNode(l)));

        const directEmps = allUsers.filter(v => v.adminId === u.id && v.role === 'employee' && !v.teamLeaderId);
        directEmps.forEach(e => children.push(buildNode(e)));

        if (filter === 'all' || filter === 'clients') {
          const clients = allUsers.filter(v => v.adminId === u.id && v.role === 'client');
          clients.forEach(c => children.push({ ...c, children: [] }));
        }
      }

      if (u.role === 'team_leader') {
        const members = allUsers.filter(v => v.teamLeaderId === u.id);
        members.forEach(m => children.push(buildNode(m)));
      }

      return { ...u, children };
    };

    // Admins: either linked by ownerId (if field exists) or by adminId chain
    const rootChildren = allUsers.filter(u =>
      u.role === 'admin' && (
        u.ownerId === owner.id ||
        u.hiredBy === owner.id ||
        u.adminId === u.id  // self-admin = top-level branch admin
      )
    );

    return { ...owner, children: rootChildren.map(buildNode) };
  }, [users, currentUser, filter]);

  // Handle Printing
  const handlePrint = () => {
    window.print();
  };

  const renderNode = (node, level = 0) => {
    const isExpanded = expandedNodes.has(node.id) || node.role === 'owner';
    const hasChildren = node.children && node.children.length > 0;
    const matchesSearch = !search || node.name?.toLowerCase().includes(search.toLowerCase()) || node.dept?.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch && !hasChildren) return null;

    return (
      <div key={node.id} style={{ marginLeft: level * 24, borderLeft: level > 0 ? '1px solid var(--border)' : 'none' }}>
        <div 
          style={{ 
            display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', borderRadius: 12, 
            background: matchesSearch ? 'var(--surface)' : 'transparent', 
            border: matchesSearch ? '1px solid var(--border)' : '1px solid transparent',
            marginBottom: 4, cursor: 'pointer', transition: 'all 0.2s',
            opacity: matchesSearch ? 1 : 0.5
          }}
          onClick={() => navigate(`/profile/${node.id}`)}
        >
          {hasChildren ? (
            <div onClick={(e) => { e.stopPropagation(); toggleNode(node.id); }} style={{ color: 'var(--text-muted)', display: 'flex' }}>
              {isExpanded ? <FiChevronDown /> : <FiChevronRight />}
            </div>
          ) : <div style={{ width: 16 }} />}

          <div style={{ 
            width: 32, height: 32, borderRadius: '50%', background: ROLE_COLORS[node.role] + '22', 
            color: ROLE_COLORS[node.role], display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 900, border: `1px solid ${ROLE_COLORS[node.role]}44`
          }}>
            {node.avatar || node.name?.[0]}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>{node.name}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginTop: -2 }}>
              {node.dept ? `${node.dept} · ` : ''}{node.role.replace('_', ' ')}
            </div>
          </div>
        </div>

        {isExpanded && hasChildren && (
          <div style={{ paddingBottom: 8 }}>
            {node.children.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>Organization Chart</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
            Full hierarchy overview — {users?.length || 0} members across all branches
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={handlePrint} className="btn-premium" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <FiPrinter /> Print PDF
          </button>
          <button onClick={() => setExpandedNodes(new Set(['root']))} style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
             Collapse All
          </button>
        </div>
      </div>

      <div className="glass" style={{ padding: 24, borderRadius: 24, marginBottom: 32, display: 'flex', gap: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <FiSearch style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search by name or department..." 
            className="input-premium"
            style={{ width: '100%', paddingLeft: 44 }}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', background: 'var(--bg)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
          {['all', 'management', 'clients'].map(f => (
            <button 
              key={f}
              onClick={() => setFilter(f)}
              style={{ 
                padding: '8px 16px', borderRadius: 8, border: 'none', 
                background: filter === f ? 'var(--surface)' : 'transparent',
                color: filter === f ? 'var(--text)' : 'var(--text-muted)',
                fontWeight: 700, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize'
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="glass" style={{ padding: 40, borderRadius: 32, minHeight: 600 }}>
        {tree ? renderNode(tree) : (
          <div style={{ textAlign: 'center', padding: 100, color: 'var(--text-muted)' }}>
            Initialising organization data...
          </div>
        )}
      </div>

      <style>{`
        @media print {
          .glass { background: white !important; border: none !important; color: black !important; }
          button, .input-premium { display: none !important; }
          body { background: white !important; }
        }
      `}</style>
    </div>
  );
}
