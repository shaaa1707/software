import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import Modal from './Modal';
import EmployeeDetailScreen from './EmployeeDetailScreen';
import { can } from '../utils/accessControl';

function PayrollCalculator({ user, isDark, settings }) {
  const [baseSalary, setBaseSalary] = useState("");
  const [attendance, setAttendance] = useState("");
  const [performance, setPerformance] = useState("");
  const [result, setResult] = useState(null);

  React.useEffect(() => {
    if (user) {
      setBaseSalary(user.salary?.toString() || "");
      setAttendance(user.attendance?.toString() || "");
      setPerformance(user.performance?.toString() || "0");
      setResult(null);
    }
  }, [user]);

  const currency = settings?.currency || "₹";
  const TAX_PERCENT = 10;
  const PF_PERCENT = 5;
  const ESI_PERCENT = 1;

  const calculateSalary = () => {
    const base = parseFloat(baseSalary) || 0;
    const att = parseFloat(attendance) || 0;
    const perf = parseFloat(performance) || 0;

    if (!base) { alert("Please enter a base salary"); return; }

    const attendanceFactor = att / 100;
    const performanceFactor = perf / 100;
    const grossSalary = base * attendanceFactor * (perf > 0 ? performanceFactor : 1);

    let bonus = 0;
    if (perf >= 90) bonus = grossSalary * 0.15;
    else if (perf >= 75) bonus = grossSalary * 0.10;
    else if (perf >= 60) bonus = grossSalary * 0.05;

    const tax = grossSalary * (TAX_PERCENT / 100);
    const pf = grossSalary * (PF_PERCENT / 100);
    const esi = grossSalary * (ESI_PERCENT / 100);
    const attendancePenalty = att < 75 ? grossSalary * 0.05 : 0;
    const totalDeductions = tax + pf + esi + attendancePenalty;
    const netSalary = grossSalary + bonus - totalDeductions;

    setResult({ grossSalary, bonus, tax, pf, esi, attendancePenalty, totalDeductions, netSalary });
  };

  return (
    <div style={{ ...styles.statCard, background: isDark ? "#111b21" : "#fff", border: isDark ? "1px solid #222d34" : "1px solid #f1f5f9", marginTop: 32, padding: 32 }}>
      <div style={{ ...styles.sectionTitle, color: isDark ? "#94a3b8" : "#64748b", marginTop: 0 }}>Payroll Management System</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <div>
          <label style={styles.label}>Base Salary ({currency})</label>
          <input type="number" style={{ ...styles.formInput, background: isDark ? "#202c33" : "#f1f5f9", color: isDark ? "#f1f5f9" : "#1e293b" }} value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} />
        </div>
        <div>
          <label style={styles.label}>Attendance %</label>
          <input type="number" style={{ ...styles.formInput, background: isDark ? "#202c33" : "#f1f5f9", color: isDark ? "#f1f5f9" : "#1e293b" }} value={attendance} onChange={(e) => setAttendance(e.target.value)} />
        </div>
        <div>
          <label style={styles.label}>Performance %</label>
          <input type="number" style={{ ...styles.formInput, background: isDark ? "#202c33" : "#f1f5f9", color: isDark ? "#f1f5f9" : "#1e293b" }} value={performance} onChange={(e) => setPerformance(e.target.value)} />
        </div>
      </div>
      <button style={{ ...styles.submitBtn, marginTop: 20, width: "100%", background: "var(--accent)" }} onClick={calculateSalary}>Calculate Salary</button>
      {result && (
        <div style={{ marginTop: 24, padding: "24px", borderRadius: "12px", background: isDark ? "#202c33" : "#f9f9f9", textAlign: "left", fontSize: 14 }}>
          <h3 style={{ margin: "0 0 16px 0", color: isDark ? "#fff" : "#000" }}>Payslip</h3>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: isDark ? "#e9edef" : "#333" }}><span>Gross Salary:</span> <strong>{currency}{result.grossSalary.toFixed(2)}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#10b981" }}><span>Bonus:</span> <strong>+{currency}{result.bonus.toFixed(2)}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#ef4444" }}><span>Tax (10%):</span> <strong>-{currency}{result.tax.toFixed(2)}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#ef4444" }}><span>PF (5%):</span> <strong>-{currency}{result.pf.toFixed(2)}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#ef4444" }}><span>ESI (1%):</span> <strong>-{currency}{result.esi.toFixed(2)}</strong></div>
          {result.attendancePenalty > 0 && <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#ef4444" }}><span>Attendance Penalty:</span> <strong>-{currency}{result.attendancePenalty.toFixed(2)}</strong></div>}
          <hr style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#ddd", margin: "16px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: isDark ? "#94a3b8" : "#555" }}><span>Total Deductions:</span> <strong>{currency}{result.totalDeductions.toFixed(2)}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 900, color: isDark ? "#fff" : "#000", marginTop: 12 }}>
            <span>Net Salary:</span> <span style={{ color: "#3b82f6" }}>{currency}{result.netSalary.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function EmployeeManagementScreen() {
  const { currentUser, isDark, settings } = useApp();
  const { users, tasks, reports, loginRecords } = useData();
  const { 
    createUser: onCreateUser, 
    updateUser: onUpdateUser, 
    deleteUser: onDeleteUser,
    createMagicLink
  } = useActions();

  const [isProcessing, setIsProcessing] = useState(false);

  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const initialForm = { name: "", username: "", password: "", dept: "", empId: "", email: "", role: "user", teamRole: "team_member", teamLeaderId: "", salary: "", attendance: 100 };
  const [form, setForm] = useState(initialForm);
  // RBAC-aware employee filter
  // Owner/Admin: see all non-client, non-owner staff
  // Team Leader: sees only own team
  // Employee/Client: shouldn't be on this screen but show empty
  const employees = useMemo(() => {
    const role = currentUser?.role;
    if (!['owner', 'admin', 'team_leader'].includes(role)) return [];
    return users.filter(u => {
      if (u.role === 'client' || u.role === 'owner') return false;
      if (u.id === currentUser?.id) return false;
      // Team leader sees only own team
      if (role === 'team_leader') return u.teamLeaderId === currentUser?.id;
      return true;
    });
  }, [users, currentUser]);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterDept, setFilterDept] = useState("All");
  const [filterRole, setFilterRole] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [isDeptView, setIsDeptView] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [currentScreen, setCurrentScreen] = useState("employees");
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const uniqueDepts = ["All", ...new Set(employees.map(u => u.dept).filter(Boolean))];

  const filteredEmployees = employees.filter(e => {
    let matchSearch = true;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      matchSearch = (e.name?.toLowerCase().includes(q) || e.dept?.toLowerCase().includes(q));
    }
    let matchDept = filterDept === "All" || e.dept === filterDept;
    let matchRole = filterRole === "All" || (filterRole === "Team Leader" ? e.teamRole === "team_leader" : e.teamRole === "team_member");
    let matchStatus = filterStatus === "All" || e.status === filterStatus.toLowerCase();
    return matchSearch && matchDept && matchRole && matchStatus;
  });

  const getRelativeTime = (isoString) => {
    if (!isoString) return "Never";
    const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const getRecentActivity = (empId) => {
    const userLogins = loginRecords?.filter(r => r.userId === empId && r.loginTime) || [];
    userLogins.sort((a, b) => new Date(b.loginTime) - new Date(a.loginTime));
    const lastSeen = getRelativeTime(userLogins[0]?.loginTime);
    const weekCount = tasks?.filter(t =>
      t.assignedTo === empId && t.status === "done"
    ).length || 0;
    return { lastSeen, weekCount };
  };

  const handleStatusCycle = async (e, emp) => {
    e.stopPropagation();
    const cycle = { active: "remote", remote: "on-leave", "on-leave": "inactive", inactive: "active" };
    const nextStatus = cycle[emp.status || "active"] || "active";
    await onUpdateUser(emp.id, { status: nextStatus });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active": return "#10b981";
      case "remote": return "#eab308";
      case "on-leave": return "#f97316";
      case "inactive": return "#64748b";
      default: return "#10b981";
    }
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Dept", "Role", "Email", "Salary", "Attendance%", "Performance%", "Status"];
    const rows = employees.map(e => [e.name, e.dept, e.teamRole === "team_leader" ? "Team Leader" : "Team Member", e.email, e.salary || 0, e.attendance || 0, e.performance || 0, e.status || "active"]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.href = encodedUri;
    link.download = "employees_export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderEmployeeCard = (e) => {
    const { lastSeen, weekCount } = getRecentActivity(e.id);
    const isExpanded = expandedId === e.id;
    const empReports = reports?.filter(r => r.type === "general" && r.userId === e.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3) || [];

    return (
      <div
        key={e.id}
        className="premium-card card-hover"
        style={{ padding: 24, position: "relative", cursor: "pointer" }}
        onClick={() => { setSelectedEmployee(e); setCurrentScreen("employeeDetail"); }}
      >
        <div onClick={(ev) => handleStatusCycle(ev, e)} title={`Status: ${e.status || 'active'} (click to change)`}
          style={{ position: "absolute", top: 16, right: 16, width: 14, height: 14, borderRadius: "50%", background: getStatusColor(e.status), border: "2px solid var(--surface)", cursor: "pointer", zIndex: 2 }} />
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <div style={{ ...styles.avatar, width: 64, height: 64, fontSize: 20, background: e.color || 'var(--accent)', borderRadius: "var(--radius-lg)" }}>{e.avatar}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text)" }}>{e.name}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{e.jobTitle || e.dept}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
              <span className={`badge ${e.teamRole === 'team_leader' ? 'badge-admin' : 'badge-primary'}`}>{e.teamRole === 'team_leader' ? 'TEAM LEADER' : 'MEMBER'}</span>
            </div>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", padding: 8 }} onClick={(ev) => { ev.stopPropagation(); setExpandedId(isExpanded ? null : e.id); }}>{isExpanded ? "▲" : "▼"}</div>
        </div>
        <div style={{ marginTop: 16, padding: "8px 12px", background: "var(--surface-2)", borderRadius: 8, fontSize: 11, color: "var(--text-muted)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span><span style={{ color: "var(--text)" }}>Last seen:</span> {lastSeen}</span>
          <span><span style={{ color: "var(--text)" }}>{weekCount}</span> tasks this week</span>
        </div>
        {isExpanded && (
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px dashed var(--border)" }} onClick={(ev) => ev.stopPropagation()}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12, marginBottom: 20 }}>
              <div><span style={{ color: "var(--text-muted)" }}>Email:</span> <br />{e.email || "N/A"}</div>
              <div><span style={{ color: "var(--text-muted)" }}>Phone:</span> <br />{e.phone || "N/A"}</div>
              <div><span style={{ color: "var(--text-muted)" }}>Emp ID:</span> <br />{e.empId || e.id.substring(0, 8)}</div>
              <div><span style={{ color: "var(--text-muted)" }}>Joined:</span> <br />{e.createdAt?.split('T')[0] || "Unknown"}</div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
                <span>Performance Score</span>
                <span style={{ color: "var(--accent)" }}>{e.performance || 0}%</span>
              </div>
              <div style={{ width: "100%", height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: `${e.performance || 0}%`, height: "100%", background: "var(--accent)", borderRadius: 3 }} />
              </div>
            </div>
            {empReports.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase" }}>Recent Reports</div>
                {empReports.map(r => (
                  <div key={r.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ color: "var(--text)", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: 180 }}>{r.title}</span>
                    <span style={{ color: "var(--text-muted)" }}>{r.createdAt?.split(',')[0]}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: 12 }}>
              <button style={{ flex: 1, padding: "10px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: "var(--radius-md)", fontSize: 12, fontWeight: 700, cursor: "pointer" }} onClick={(ev) => { ev.stopPropagation(); navigate('/chat'); }}>💬 Message</button>
              <button style={{ padding: "10px", background: "rgba(99, 102, 241, 0.1)", border: "1px solid rgba(99, 102, 241, 0.3)", borderRadius: "var(--radius-md)", color: "#818cf8", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                onClick={async (ev) => {
                  ev.stopPropagation();
                  const url = await createMagicLink(e.email, e.password || e.tempPassword || "Qmex@2024!", e.id);
                  await navigator.clipboard.writeText(url);
                  alert("Magic Login Link copied to clipboard!\nExpiring in 24 hours.");
                }}>🔗 Magic Link</button>
              <button style={{ padding: "10px", background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", color: "var(--text)", fontSize: 12, fontWeight: 700, cursor: "pointer" }} onClick={(ev) => { ev.stopPropagation(); startEdit(e); }}>✏️</button>
              <button style={{ padding: "10px", background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.1)", borderRadius: "var(--radius-md)", color: "var(--error)", fontSize: 12, fontWeight: 700, cursor: "pointer" }} onClick={(ev) => { ev.stopPropagation(); handleDelete(e.id); }}>🗑️</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleSave = async () => {
    if (!form.username || !form.password || !form.name || !form.email) {
      alert("Please fill all required fields: Name, Email, Username, and Password.");
      return;
    }
    const initials = (form.name || "").split(" ").map(n => n[0] || "").join("").slice(0, 2).toUpperCase();
    setIsProcessing(true);
    try {
      // Resolve RBAC role: Use the explicitly selected role from the form
      const resolvedRole = form.role; 
      const resolvedTeamRole = form.teamRole === 'team_leader' ? 'team_leader' : 'team_member';
      const userData = {
        ...form,
        avatar: initials,
        role: resolvedRole,
        teamRole: resolvedTeamRole,
        branchId: form.branchId || currentUser?.branchId || currentUser?.id,
        branchName: form.branchName || currentUser?.branchName || '',
        ownerId: form.ownerId || currentUser?.ownerId || currentUser?.id,
        adminId: form.adminId || currentUser?.adminId || currentUser?.id,
      };
      if (editingUser) {
        await onUpdateUser(editingUser.id, { ...userData });
        setEditingUser(null);
      } else {
        await onCreateUser({ ...userData, performance: 0, status: "active", color: "#38bdf8" });
      }
      setForm(initialForm);
      setShowCreate(false);
      alert(editingUser ? "Employee updated successfully!" : "Employee recruited successfully!");
    } catch (err) {
      console.error(err);
      alert("Action failed: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const startEdit = (u) => { setEditingUser(u); setForm({ ...u }); setShowCreate(true); };
  const handleDelete = (id) => { onDeleteUser(id); setSelectedEmployee(null); };

  if (currentScreen === "employeeDetail" && selectedEmployee) {
    return <EmployeeDetailScreen
      employee={selectedEmployee}
      onBack={() => { setCurrentScreen("employees"); setSelectedEmployee(null); }}
      currentUser={{ adminId: selectedEmployee.adminId, ...selectedEmployee.currentUserConfig || { email: "admin", name: "Administrator" } }}
      onUpdateEmployee={(updated) => { setSelectedEmployee(prev => ({ ...prev, ...updated })); onUpdateUser(updated.id, updated); }}
      onDeleteEmployee={handleDelete}
    />;
  }

  return (
    <div style={styles.tabContent} className="scale-in">
      <div style={styles.screenHeader}>
        <div style={styles.screenTitle}>
          <button onClick={onBack} style={styles.inlineBackBtn}>←</button>
          <span>Strategic Human Capital</span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn-secondary" style={{ padding: "10px 22px", fontWeight: 700, fontSize: 13 }} onClick={handleExportCSV}>📥 Export List</button>
          <button className="btn-premium" style={{ padding: "10px 22px", fontWeight: 700, fontSize: 13 }} onClick={() => { setShowCreate(true); setEditingUser(null); setForm(initialForm); }}>+ Recruit Member</button>
        </div>
      </div>

      <div className="glass" style={{ padding: 20, borderRadius: 20, marginBottom: 32, display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap", border: "1px solid var(--border)" }}>
        <input type="text" className="input-premium" placeholder="Search name or dept..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <select className="input-premium" value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ flex: 1, minWidth: 150 }}>
          {uniqueDepts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input-premium" value={filterRole} onChange={e => setFilterRole(e.target.value)} style={{ flex: 1, minWidth: 150 }}>
          <option value="All">All Roles</option>
          <option value="Team Leader">Team Leader</option>
          <option value="Team Member">Team Member</option>
        </select>
        <select className="input-premium" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ flex: 1, minWidth: 150 }}>
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Remote">Remote</option>
          <option value="On-Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: "auto" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>{filteredEmployees.length} found</span>
          <button className="btn-secondary" onClick={() => setIsDeptView(!isDeptView)}>{isDeptView ? "🏢 Dept View" : "🔲 Grid View"}</button>
        </div>
      </div>

      {showCreate && (
        <Modal title={editingUser ? "PROTOCOL: MEMBER UPDATE" : "PROTOCOL: NEW RECRUIT"} onClose={() => setShowCreate(false)} isDark={isDark}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-group"><label style={styles.label}>FULL NAME</label><input style={styles.formInput} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label style={styles.label}>EMAIL ADDRESS</label><input style={styles.formInput} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div className="form-group"><label style={styles.label}>USERNAME</label><input style={styles.formInput} value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} /></div>
            <div className="form-group"><label style={styles.label}>PASSWORD</label><input style={styles.formInput} type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div>
            <div className="form-group"><label style={styles.label}>SALARY ({settings?.currency || "₹"})</label><input style={styles.formInput} type="number" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} /></div>
            <div className="form-group"><label style={styles.label}>DEPARTMENT</label><input style={styles.formInput} value={form.dept} onChange={e => setForm({ ...form, dept: e.target.value })} /></div>
            {/* RBAC Role Selection */}
            <div className="form-group">
              <label style={styles.label}>ROLE</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { val: 'employee',    label: '👤 Employee',    color: '#10b981' },
                  { val: 'team_leader', label: '🎯 Team Leader', color: '#8b5cf6' },
                  ...(currentUser?.role === 'owner' ? [
                    { val: 'admin', label: '👑 Admin', color: '#f59e0b' },
                    { val: 'owner', label: '🔱 Owner', color: '#fbbf24' }
                  ] : []),
                ].map(opt => (
                  <button key={opt.val} type="button" onClick={() => setForm({ ...form, role: opt.val })}
                    style={{
                      flex: 1, padding: '10px 8px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12,
                      border: `2px solid ${form.role === opt.val ? opt.color : 'var(--border)'}`,
                      background: form.role === opt.val ? opt.color + '18' : 'var(--surface-2)',
                      color: form.role === opt.val ? opt.color : 'var(--text-muted)',
                    }}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label style={styles.label}>TEAM ROLE (Legacy)</label>
              <select style={styles.formInput} value={form.teamRole} onChange={e => setForm({ ...form, teamRole: e.target.value, teamLeaderId: e.target.value === "team_leader" ? "" : form.teamLeaderId })}>
                <option value="team_member">Team Member</option>
                <option value="team_leader">Team Leader</option>
              </select>
            </div>
            {form.teamRole === "team_member" && (
              <div className="form-group">
                <label style={styles.label}>ASSIGN TEAM LEADER</label>
                <select style={styles.formInput} value={form.teamLeaderId} onChange={e => setForm({ ...form, teamLeaderId: e.target.value })}>
                  <option value="">-- Select Team Leader --</option>
                  {users.filter(u => u.teamRole === "team_leader").map(leader => (<option key={leader.id} value={leader.id}>{leader.name} ({leader.dept})</option>))}
                </select>
              </div>
            )}
          </div>
          <button className="btn-primary" style={{ marginTop: 24, width: "100%", padding: 16 }} onClick={handleSave}>EXECUTE CHANGES</button>
        </Modal>
      )}

      {selectedUser && (
        <Modal title="Employee Profile" onClose={() => setSelectedUser(null)} isDark={isDark}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ ...styles.avatar, width: 80, height: 80, margin: "0 auto 16px", fontSize: 28, background: "linear-gradient(135deg, #38bdf8, #38bdf8)" }}>{selectedUser.avatar}</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{selectedUser.name}</div>
            <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 700, marginTop: 4 }}>{selectedUser.email}</div>
          </div>
          <div style={{ marginBottom: 32 }}><PayrollCalculator user={selectedUser} isDark={isDark} settings={settings} /></div>
          <div style={{ display: "flex", gap: 12 }}>
            <button style={{ ...styles.submitBtn, background: "var(--success)" }} onClick={() => { setSelectedUser(null); startEdit(selectedUser); }}>Edit Employee</button>
            <button style={{ ...styles.submitBtn, background: "var(--error)" }} onClick={() => handleDelete(selectedUser?.id)}>Delete Employee</button>
          </div>
        </Modal>
      )}

      {filteredEmployees.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 24px", color: "var(--text-muted)" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>👥</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>No employees found</div>
          <div style={{ fontSize: 14 }}>Try adjusting filters or recruit a new member</div>
        </div>
      ) : isDeptView ? (
        <div>
          {uniqueDepts.filter(d => d !== "All").map(dept => {
            const deptEmps = filteredEmployees.filter(e => e.dept === dept);
            if (deptEmps.length === 0) return null;
            const avgPerf = Math.round(deptEmps.reduce((s, e) => s + (e.performance || 0), 0) / deptEmps.length) || 0;
            return (
              <div key={dept} style={{ marginBottom: 40 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{dept}</div>
                  <div className="badge badge-primary">{deptEmps.length} Members</div>
                  <div className="badge badge-success">Avg Perf: {avgPerf}%</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
                  {deptEmps.map(e => renderEmployeeCard(e))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {filteredEmployees.map(e => renderEmployeeCard(e))}
        </div>
      )}
      <div style={{ height: 80 }}></div>
    </div>
  );
}
