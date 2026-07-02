import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { getAccess } from '../utils/accessControl';

// ─── BRANCH HEALTH SCORE ALGORITHM ───────────────────────────────────────────
// 0–100 score based on 5 weighted factors
function computeHealthScore({ branch, branchTasks = [], branchProjects = [], branchInvoices = [], branchUsers = [] }) {
  let score = 0;

  // +30 pts: active projects with progress > 50%
  const activeProjects = branchProjects.filter(p => p.status !== 'completed' && p.status !== 'cancelled');
  const healthyProjects = activeProjects.filter(p => (p.progress || 0) > 50);
  if (activeProjects.length > 0) {
    score += Math.round(30 * (healthyProjects.length / activeProjects.length));
  } else {
    score += 15; // no projects is neutral
  }

  // +20 pts: tasks completed this week / total tasks
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const recentCompleted = branchTasks.filter(t =>
    t.status === 'done' && t.updatedAt && t.updatedAt >= oneWeekAgo
  ).length;
  const totalTasks = branchTasks.length;
  if (totalTasks > 0) {
    score += Math.min(20, Math.round(20 * (recentCompleted / Math.max(totalTasks, 1))));
  } else {
    score += 10;
  }

  // +20 pts: no overdue invoices
  const today = new Date().toISOString().split('T')[0];
  const overdueInvoices = branchInvoices.filter(inv =>
    inv.status !== 'paid' && inv.dueDate && inv.dueDate < today
  );
  if (overdueInvoices.length === 0) {
    score += 20;
  } else {
    score += Math.max(0, 20 - overdueInvoices.length * 4);
  }

  // +20 pts: employee count (branch is staffed)
  const employeeCount = branchUsers.filter(u => ['employee', 'team_leader'].includes(u.role)).length;
  if (employeeCount >= 5) score += 20;
  else if (employeeCount >= 2) score += 12;
  else if (employeeCount >= 1) score += 6;

  // +10 pts: branch recently active (has data)
  const hasActivity = branchTasks.length > 0 || branchProjects.length > 0;
  if (hasActivity) score += 10;

  return Math.min(100, Math.max(0, score));
}

function getHealthColor(score) {
  if (score > 70) return '#10b981';
  if (score > 40) return '#f59e0b';
  return '#ef4444';
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, icon, color = '#6366f1', sub }) {
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16,
      padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{
          width: 32, height: 32, borderRadius: 10, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 16, background: color + '18',
        }}>{icon}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--text)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

// ─── OWNER DASHBOARD ──────────────────────────────────────────────────────────
export default function OwnerDashboard() {
  const { currentUser, isDark } = useApp();
  const { branches = [], users = [], tasks = [], projects = [], invoices = [] } = useData();
  const { switchBranch: onSwitchBranch } = useActions();
  const navigate = useNavigate();
  const [editingBranch, setEditingBranch] = useState(null);

  const activeBranches = useMemo(() => branches.filter(b => b.isActive !== false), [branches]);

  // ── Global KPIs ──
  const globalStats = useMemo(() => {
    const totalEmployees = users.filter(u => ['employee', 'team_leader', 'admin'].includes(u.role)).length;
    const totalClients   = users.filter(u => u.role === 'client').length;
    const activeProjects = projects.filter(p => p.status !== 'completed' && p.status !== 'cancelled').length;
    const now            = new Date();
    const firstOfMonth   = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthRevenue   = invoices
      .filter(inv => inv.status === 'paid' && inv.createdAt >= firstOfMonth)
      .reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
    const today          = now.toISOString().split('T')[0];
    const overdueCount   = invoices.filter(inv =>
      inv.status !== 'paid' && inv.dueDate && inv.dueDate < today
    ).length;
    const openTasks      = tasks.filter(t => t.status !== 'done' && t.status !== 'completed').length;
    return { totalEmployees, totalClients, activeProjects, monthRevenue, overdueCount, openTasks };
  }, [users, projects, invoices, tasks]);

  // ── Per-branch data for cards ──
  const branchData = useMemo(() => {
    return activeBranches.map(branch => {
      const branchUsers     = users.filter(u => u.branchId === branch.id || u.adminId === branch.adminId);
      const branchTasks     = tasks.filter(t => t.branchId === branch.id || t.adminId === branch.adminId);
      const branchProjects  = projects.filter(p => p.branchId === branch.id || p.adminId === branch.adminId);
      const branchInvoices  = invoices.filter(i => i.branchId === branch.id || i.adminId === branch.adminId);
      const branchEmployees = branchUsers.filter(u => ['employee', 'team_leader'].includes(u.role));
      const branchClients   = branchUsers.filter(u => u.role === 'client');
      const branchActiveTasks = branchTasks.filter(t => t.status !== 'done').length;
      const firstOfMonth    = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const branchRevenue   = branchInvoices
        .filter(i => i.status === 'paid' && i.createdAt >= firstOfMonth)
        .reduce((s, i) => s + (Number(i.total) || 0), 0);
      const healthScore     = computeHealthScore({ branch, branchTasks, branchProjects, branchInvoices, branchUsers });
      return { branch, branchUsers, branchEmployees, branchClients, branchTasks, branchProjects, branchActiveTasks, branchRevenue, healthScore };
    });
  }, [activeBranches, users, tasks, projects, invoices]);

  // ── Revenue by branch (bar chart) ──
  const revenueByBranchData = useMemo(() =>
    branchData.map(d => ({
      name: d.branch.code || d.branch.name.slice(0, 6),
      revenue: d.branchRevenue,
      color: d.branch.color || '#6366f1',
    })),
  [branchData]);

  // ── Employee distribution pie ──
  const empDistData = useMemo(() =>
    branchData.map(d => ({
      name: d.branch.name,
      value: d.branchEmployees.length,
      color: d.branch.color || '#6366f1',
    })).filter(d => d.value > 0),
  [branchData]);

  // ── Recent activity across all branches ──
  const recentActivity = useMemo(() => {
    const all = [
      ...tasks.map(t => ({ type: 'Task', text: t.title || t.name, time: t.createdAt || '', icon: '✅' })),
      ...projects.map(p => ({ type: 'Project', text: p.name || p.title, time: p.createdAt || '', icon: '📁' })),
      ...invoices.map(i => ({ type: 'Invoice', text: i.clientName || i.invoiceNumber, time: i.createdAt || '', icon: '💰' })),
    ];
    return all
      .filter(a => a.time)
      .sort((a, b) => b.time.localeCompare(a.time))
      .slice(0, 20);
  }, [tasks, projects, invoices]);

  const kpiColor = getAccess(currentUser).color;

  return (
    <div style={{ padding: '24px', maxWidth: 1400, margin: '0 auto' }}>

      {/* ─── HEADER ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: kpiColor, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4 }}>
            👑 Owner Dashboard
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--text)' }}>
            {getGreeting()}, {currentUser?.name?.split(' ')[0] || 'Boss'} 👑
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            You're overseeing {activeBranches.length} {activeBranches.length === 1 ? 'branch' : 'branches'} across your organization.
          </div>
        </div>
        <button
          onClick={() => navigate('/branches')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
            background: kpiColor, color: '#fff', border: 'none', borderRadius: 12,
            fontWeight: 700, fontSize: 13, cursor: 'pointer',
          }}>
          + New Branch
        </button>
      </div>

      {/* ─── GLOBAL KPI BAR ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 12,
        marginBottom: 28,
      }}>
        <KpiCard label="Total Employees" value={globalStats.totalEmployees} icon="👥" color="#6366f1" />
        <KpiCard label="Total Clients"   value={globalStats.totalClients}   icon="🏢" color="#3b82f6" />
        <KpiCard label="Active Projects" value={globalStats.activeProjects} icon="📁" color="#8b5cf6" />
        <KpiCard
          label="Revenue (This Month)"
          value={'₹' + globalStats.monthRevenue.toLocaleString('en-IN')}
          icon="💰"
          color="#10b981"
        />
        <KpiCard
          label="Overdue Invoices"
          value={globalStats.overdueCount}
          icon="⚠️"
          color={globalStats.overdueCount > 0 ? '#ef4444' : '#10b981'}
          sub={globalStats.overdueCount > 0 ? 'Needs attention' : 'All clear'}
        />
        <KpiCard label="Open Tasks" value={globalStats.openTasks} icon="✅" color="#f59e0b" />
      </div>

      {/* ─── BRANCH CARDS GRID ─── */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', marginBottom: 16 }}>
          🌐 All Branches
        </div>

        {activeBranches.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '60px 20px',
            background: 'var(--surface)', borderRadius: 20,
            border: '2px dashed var(--border)',
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🏢</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>No branches yet</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6, marginBottom: 20 }}>
              Create your first branch to start managing your organization.
            </div>
            <button
              onClick={() => navigate('/branches')}
              style={{
                padding: '10px 24px', background: kpiColor, color: '#fff',
                border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer',
              }}>
              + Create Branch
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 16,
          }}>
            {branchData.map(({ branch, branchEmployees, branchClients, branchActiveTasks, branchRevenue, healthScore }) => (
              <div
                key={branch.id}
                onClick={() => { onSwitchBranch(branch.id); navigate('/dashboard'); }}
                style={{
                  background: 'var(--surface)',
                  border: `2px solid ${branch.color || '#6366f1'}33`,
                  borderLeft: `4px solid ${branch.color || '#6366f1'}`,
                  borderRadius: 20, padding: 20, cursor: 'pointer',
                  transition: 'all .2s', userSelect: 'none',
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                {/* Branch Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 10, fontWeight: 900, color: branch.color || '#6366f1',
                      textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3,
                    }}>
                      {branch.code || '—'} • {branch.location || 'No location'}
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--text)', lineHeight: 1.2 }}>
                      {branch.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                      Admin: {branch.adminName || 'Not set'}
                    </div>
                  </div>
                  <div style={{
                    width: 44, height: 44, borderRadius: 14, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 22,
                    background: (branch.color || '#6366f1') + '15', flexShrink: 0, marginLeft: 12,
                  }}>
                    {branch.logo || '🏢'}
                  </div>
                </div>

                {/* Stats Mini-Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 14 }}>
                  {[
                    { label: 'Employees',    val: branchEmployees.length, icon: '👥' },
                    { label: 'Clients',      val: branchClients.length,   icon: '🏢' },
                    { label: 'Active Tasks', val: branchActiveTasks,      icon: '✅' },
                    { label: 'Revenue',      val: '₹' + (branchRevenue >= 1000
                      ? (branchRevenue / 1000).toFixed(1) + 'k'
                      : branchRevenue), icon: '💰' },
                  ].map(stat => (
                    <div key={stat.label} style={{
                      background: 'var(--surface-2)', borderRadius: 10, padding: '8px 10px',
                    }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{stat.icon} {stat.label}</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>{stat.val}</div>
                    </div>
                  ))}
                </div>

                {/* Health Bar */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    <span>Branch Health</span>
                    <span style={{ fontWeight: 800, color: getHealthColor(healthScore) }}>{healthScore}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 3, width: healthScore + '%',
                      background: getHealthColor(healthScore), transition: 'width .6s ease',
                    }} />
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={e => { e.stopPropagation(); onSwitchBranch(branch.id); navigate('/dashboard'); }}
                    style={{
                      flex: 1, padding: '8px', background: branch.color || '#6366f1',
                      color: '#fff', border: 'none', borderRadius: 10,
                      fontWeight: 700, fontSize: 12, cursor: 'pointer',
                    }}>
                    Enter Branch →
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); navigate('/branches'); }}
                    style={{
                      padding: '8px 12px', background: 'var(--surface-2)',
                      border: '1px solid var(--border)', borderRadius: 10,
                      cursor: 'pointer', fontSize: 14,
                    }}>
                    ⚙
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── CROSS-BRANCH ANALYTICS ─── */}
      {activeBranches.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, marginTop: 28 }}>

          {/* Revenue Bar Chart */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 16 }}>
              💰 Revenue by Branch (This Month)
            </div>
            {revenueByBranchData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenueByBranchData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
                    formatter={v => ['₹' + v.toLocaleString('en-IN'), 'Revenue']}
                  />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                    {revenueByBranchData.map((d, i) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                No revenue data yet
              </div>
            )}
          </div>

          {/* Employee Distribution Pie */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 16 }}>
              👥 Employee Distribution
            </div>
            {empDistData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={empDistData} cx="50%" cy="50%" outerRadius={70}
                    dataKey="value" nameKey="name" label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {empDistData.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
                    formatter={v => [v + ' employees', '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                No employee data yet
              </div>
            )}
          </div>

          {/* Recent Activity Feed */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20,
            gridColumn: activeBranches.length > 1 ? 'span 1' : '1 / -1',
          }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 16 }}>
              🕐 Recent Activity (All Branches)
            </div>
            {recentActivity.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                No activity yet
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto' }}>
                {recentActivity.map((a, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', background: 'var(--surface-2)', borderRadius: 10,
                  }}>
                    <span style={{ fontSize: 16 }}>{a.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {a.text}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
                        {a.type} • {a.time ? new Date(a.time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
