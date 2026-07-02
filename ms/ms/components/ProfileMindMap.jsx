import React, { useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';

const ROLE_COLORS = {
  owner: '#f59e0b',
  admin: '#8b5cf6',
  team_leader: '#3b82f6',
  employee: '#10b981',
  client: '#f43f5e',
};

const CX = 350, CY = 350;
const R1 = 120, R2 = 220, R3 = 300;

function polar(cx, cy, r, angle) {
  return {
    x: cx + r * Math.cos(angle - Math.PI / 2),
    y: cy + r * Math.sin(angle - Math.PI / 2),
  };
}

function placeNodes(items, r) {
  const total = items.length;
  return items.map((item, i) => {
    const angle = total === 1 ? 0 : (i / total) * 2 * Math.PI;
    const pos = polar(CX, CY, r, angle);
    return { ...item, ...pos };
  });
}

export default function ProfileMindMap({ profile }) {
  const navigate = useNavigate();
  const { users, tasks, projects, timeLogs, attendance } = useData();
  const svgRef = useRef(null);

  const { ring1, ring2, ring3 } = useMemo(() => {
    if (!profile) return { ring1: [], ring2: [], ring3: [] };

    const userTasks = tasks?.filter(t => t.assignedTo === profile.id) || [];
    const userProjects = projects?.filter(p =>
      p.teamIds?.includes(profile.id) || p.clientId === profile.id
    ) || [];
    const userTimeLogs = timeLogs?.filter(t => t.userId === profile.id) || [];
    const userAttendance = attendance?.filter(a => a.userId === profile.id) || [];

    // RING 1 — Direct relations
    const relations = [];

    // Manager: find who manages this user
    if (profile.role === 'employee' || profile.role === 'team_leader') {
      const manager = users?.find(u =>
        profile.role === 'employee'
          ? u.id === profile.teamLeaderId || u.id === profile.adminId
          : u.id === profile.adminId
      );
      if (manager) relations.push({
        id: manager.id, label: manager.name?.split(' ')[0] || 'Manager',
        sub: manager.role.replace('_', ' '), icon: '🛡',
        color: ROLE_COLORS[manager.role], userId: manager.id, type: 'profile'
      });
    }

    // Team: people reporting to this user
    if (profile.role === 'team_leader' || profile.role === 'admin') {
      const team = users?.filter(u =>
        profile.role === 'team_leader'
          ? u.teamLeaderId === profile.id
          : u.adminId === profile.id && u.id !== profile.id
      ).slice(0, 4) || [];
      team.forEach(m => relations.push({
        id: m.id, label: m.name?.split(' ')[0] || 'Member',
        sub: m.role.replace('_', ' '), icon: '👤',
        color: ROLE_COLORS[m.role], userId: m.id, type: 'profile'
      }));
    }

    // Clients linked to this admin
    if (profile.role === 'admin') {
      const clients = users?.filter(u =>
        u.role === 'client' && u.adminId === profile.id
      ).slice(0, 2) || [];
      clients.forEach(c => relations.push({
        id: c.id, label: c.name?.split(' ')[0] || 'Client',
        sub: 'client', icon: '🤝',
        color: ROLE_COLORS.client, userId: c.id, type: 'profile'
      }));
    }

    // Ensure at least 1 ring 1 node
    if (relations.length === 0) {
      relations.push({ id: 'org', label: 'Org', sub: 'organization', icon: '🏢', color: '#6366f1', type: 'none' });
    }

    // RING 2 — Entities
    const entities = [];

    if (userProjects.length > 0) {
      entities.push({
        id: 'projects', label: `${userProjects.length} Projects`,
        sub: 'active', icon: '📋', color: '#3b82f6', type: 'screen', screen: '/projects'
      });
    }

    const doneTasks = userTasks.filter(t => t.status === 'done').length;
    if (userTasks.length > 0) {
      entities.push({
        id: 'tasks', label: `${userTasks.length} Tasks`,
        sub: `${doneTasks} done`, icon: '✅', color: '#6366f1', type: 'screen', screen: '/tasks'
      });
    }

    if (profile.dept) {
      entities.push({
        id: 'dept', label: profile.dept,
        sub: 'department', icon: '🏢', color: '#f59e0b', type: 'none'
      });
    }

    if (userAttendance.length > 0) {
      const present = userAttendance.filter(a => a.status === 'present').length;
      const pct = Math.round((present / userAttendance.length) * 100);
      entities.push({
        id: 'attendance', label: `${pct}% Attend.`,
        sub: `${userAttendance.length} records`, icon: '📅', color: '#10b981', type: 'screen', screen: '/attendance'
      });
    }

    entities.push({
      id: 'comms', label: 'Messages',
      sub: 'comms', icon: '💬', color: '#f43f5e', type: 'screen', screen: '/comms'
    });

    // RING 3 — Stats
    const totalHours = userTimeLogs.reduce((s, t) => s + (t.hours || 0), 0);
    const stats = [];

    stats.push({
      id: 'hours', label: `${totalHours.toFixed(0)}h`,
      sub: 'logged', icon: '⏱', color: '#10b981', type: 'screen', screen: '/timelogs'
    });
    stats.push({
      id: 'tasks_done', label: `${doneTasks}`,
      sub: 'tasks done', icon: '🎯', color: '#3b82f6', type: 'none'
    });
    stats.push({
      id: 'reports', label: 'Reports',
      sub: 'submitted', icon: '📄', color: '#8b5cf6', type: 'screen', screen: '/tasks'
    });

    const joinDate = profile.joinDate ? new Date(profile.joinDate) : null;
    if (joinDate) {
      const days = Math.floor((Date.now() - joinDate.getTime()) / 86400000);
      stats.push({
        id: 'days', label: `${days}d`,
        sub: 'in org', icon: '🗓', color: '#f59e0b', type: 'none'
      });
    }

    return {
      ring1: placeNodes(relations, R1),
      ring2: placeNodes(entities, R2),
      ring3: placeNodes(stats, R3),
    };
  }, [profile, users, tasks, projects, timeLogs, attendance]);

  // Entrance animation
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.style.opacity = '0';
    svg.style.transform = 'scale(0.9)';
    setTimeout(() => {
      svg.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      svg.style.opacity = '1';
      svg.style.transform = 'scale(1)';
    }, 50);
  }, [profile?.id]);

  const handleNodeClick = (node) => {
    if (node.type === 'profile' && node.userId) {
      navigate(`/profile/${node.userId}`);
    } else if (node.type === 'screen' && node.screen) {
      navigate(node.screen);
    }
  };

  const renderNode = (node, ringColor, radius) => (
    <g key={node.id} onClick={() => handleNodeClick(node)} style={{ cursor: node.type !== 'none' ? 'pointer' : 'default' }}>
      <line
        x1={CX} y1={CY} x2={node.x} y2={node.y}
        stroke={ringColor + '44'} strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <circle
        cx={node.x} cy={node.y} r={radius === R1 ? 28 : radius === R2 ? 26 : 24}
        fill={node.color + '22'} stroke={node.color}
        strokeWidth="1.5"
        style={{ transition: 'r 0.2s' }}
      />
      <text x={node.x} y={node.y - 3} textAnchor="middle"
        style={{ fontSize: 14, userSelect: 'none' }}>
        {node.icon}
      </text>
      <text x={node.x} y={node.y + 14} textAnchor="middle"
        style={{ fontSize: 9, fill: node.color, fontWeight: 900, fontFamily: 'sans-serif', userSelect: 'none' }}>
        {node.label}
      </text>
      <text x={node.x} y={node.y + 44} textAnchor="middle"
        style={{ fontSize: 8, fill: 'var(--text-muted)', fontFamily: 'sans-serif', userSelect: 'none' }}>
        {node.sub}
      </text>
    </g>
  );

  if (!profile) return null;

  const centerColor = ROLE_COLORS[profile.role] || '#6366f1';

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 700 700"
      style={{ width: '100%', maxWidth: 560, display: 'block', margin: '0 auto' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Guide rings */}
      <circle cx={CX} cy={CY} r={R1} fill="none" stroke="var(--border)" strokeOpacity={0.6} strokeDasharray="4 4" />
      <circle cx={CX} cy={CY} r={R2} fill="none" stroke="var(--border)" strokeOpacity={0.6} strokeDasharray="4 4" />
      <circle cx={CX} cy={CY} r={R3} fill="none" stroke="var(--border)" strokeOpacity={0.6} strokeDasharray="4 4" />

      {/* Ring 3 nodes (back) */}
      {ring3.map(n => renderNode(n, 'var(--border)', R3))}
      {/* Ring 2 nodes */}
      {ring2.map(n => renderNode(n, 'var(--border)', R2))}
      {/* Ring 1 nodes */}
      {ring1.map(n => renderNode(n, 'var(--border)', R1))}

      {/* CENTER */}
      <circle cx={CX} cy={CY} r={52} fill={centerColor + '22'} stroke={centerColor} strokeWidth={2} />
      <text x={CX} y={CY - 8} textAnchor="middle"
        style={{ fontSize: 26, userSelect: 'none' }}>
        {profile.avatar || profile.name?.[0] || '👤'}
      </text>
      <text x={CX} y={CY + 14} textAnchor="middle"
        style={{ fontSize: 12, fill: centerColor, fontWeight: 900, fontFamily: 'sans-serif', userSelect: 'none' }}>
        {profile.name?.split(' ')[0]}
      </text>
      <text x={CX} y={CY + 30} textAnchor="middle"
        style={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'sans-serif', userSelect: 'none', textTransform: 'uppercase', letterSpacing: 1 }}>
        {profile.role?.replace('_', ' ')}
      </text>
    </svg>
  );
}
