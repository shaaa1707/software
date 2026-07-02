import React, { useState, useMemo } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function EmployeeDetailScreen({ employee, onBack, onUpdateEmployee, onDeleteEmployee }) {
    const { currentUser } = useApp();
    const { tasks, employeeActivity } = useData();
    const { 
        updateUser, 
        logEmployeeActivity, 
        createEmployeeLogin, 
        sendResetPassword, 
        updateEmployeeAccess, 
        revokeEmployeeAccess,
        onUpdateTaskStatus
    } = useActions();

    const adminId = currentUser?.adminId || currentUser?.id;
    
    // UI state
    const [editMode, setEditMode] = useState(false);
    const [copyState, setCopyState] = useState("");

    // Form states for edit mode
    const [form, setForm] = useState({
        name: employee.name || employee.username || "",
        email: employee.email || "",
        phone: employee.phone || "",
        address: employee.address || "",
        dob: employee.dob || "",
        role: employee.role || "",
        dept: employee.dept || "",
        employmentType: employee.employmentType || "Full-time",
        joinDate: employee.joinDate || "",
        salary: employee.salary || "",
        notes: employee.notes || "",
        status: employee.status || "active"
    });
    const [showSalary, setShowSalary] = useState(false);

    // Portal state
    const [loginEmail, setLoginEmail] = useState(employee.loginEmail || employee.email || "");
    const [loginPassword, setLoginPassword] = useState("");
    const [loginPasswordConfirm, setLoginPasswordConfirm] = useState("");
    const [accessLevel, setAccessLevel] = useState(employee.accessLevel || "Editor");
    const [showPortalForm, setShowPortalForm] = useState(false);
    const [portalCreating, setPortalCreating] = useState(false);

    const assignedTasks = useMemo(() => {
        return tasks.filter(t => t.assignedTo === employee.id);
    }, [tasks, employee.id]);

    const activityLogs = useMemo(() => {
        return employeeActivity
            .filter(log => log.employeeId === employee.id)
            .sort((a,b) => {
                const getTime = (t) => t?.toMillis ? t.toMillis() : new Date(t || 0).getTime();
                return getTime(b.timestamp) - getTime(a.timestamp);
            })
            .slice(0, 10);
    }, [employeeActivity, employee.id]);

    const handleSaveProfile = async () => {
        try {
            await updateUser(employee.id, form);
            onUpdateEmployee({...employee, ...form});
            await logEmployeeActivity(employee.id, employee.name, "Employee details updated");
            
            if (form.email !== employee.email && employee.loginEnabled) {
                alert(`Note: The profile email was updated to ${form.email}, but the user's Login Email remains ${employee.loginEmail}. You must change the login email separately or recreate the account if you want them to match.`);
            }
            
            setEditMode(false);
        } catch (e) {
            alert("Error saving profile: " + e.message);
        }
    };

    const generatePassword = () => {
        const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$!';
        const generated = Array.from({length:10}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        setLoginPassword(generated);
        setLoginPasswordConfirm(generated);
    };

    const handleCreateLogin = async (e) => {
        e.preventDefault();
        if(!loginEmail || loginEmail.indexOf('@') === -1) return alert("Valid email required");
        if(loginPassword.length < 6) return alert("Password must be at least 6 chars");
        if(loginPassword !== loginPasswordConfirm) return alert("Passwords do not match");

        setPortalCreating(true);
        try {
            const empUid = await createEmployeeLogin(
                loginEmail, 
                loginPassword, 
                employee.id, 
                employee.name || employee.username, 
                employee.role || form.role || "", 
                employee.dept || form.dept || "", 
                accessLevel
            );

            const updatePayload = { 
                loginEnabled: true, 
                loginEmail, 
                loginUid: empUid,
                accessLevel: accessLevel,
                loginCreatedAt: new Date().toISOString() 
            };
            await updateUser(employee.id, updatePayload);
            onUpdateEmployee({...employee, ...updatePayload});

            await logEmployeeActivity(employee.id, employee.name, "Login credentials created");
            setShowPortalForm(false);
        } catch (err) {
            let msg = err.message;
            if (err.code === "auth/email-already-in-use") msg = "This email already has a login account.";
            if (err.code === "auth/weak-password") msg = "Password must be at least 6 characters.";
            if (err.code === "auth/invalid-email") msg = "Please enter a valid email.";
            alert(`Error creating login: ${msg}`);
        }
        setPortalCreating(false);
    };

    const handleResetPassword = async () => {
        if(!employee.loginEmail) return;
        if(window.confirm(`Send password reset email to ${employee.loginEmail}?`)) {
            try {
                await sendResetPassword(employee.loginEmail);
                alert(`Password reset email sent to ${employee.loginEmail}`);
                await logEmployeeActivity(employee.id, employee.name, "Password reset email sent");
            } catch (err) {
                alert("Error sending reset email: " + err.message);
            }
        }
    };

    const handleChangeAccessLevel = async (newLevel) => {
        if (!employee.loginEnabled) return;
        try {
            const updatePayload = { accessLevel: newLevel };
            await updateEmployeeAccess(employee.id, employee.loginUid, updatePayload);
            onUpdateEmployee({...employee, ...updatePayload});
            setAccessLevel(newLevel);
            await logEmployeeActivity(employee.id, employee.name, `Access level changed to ${newLevel}`);
        } catch (err) {
            alert("Error updating access level: " + err.message);
        }
    };

    const handleRevokeAccess = async () => {
        if(window.confirm("Are you sure? Employee will lose system access immediately.")) {
            try {
                await revokeEmployeeAccess(employee.id, employee.loginUid);
                onUpdateEmployee({...employee, loginEnabled: false});
                await logEmployeeActivity(employee.id, employee.name, "Login access revoked");
            } catch (err) {
                alert("Error revoking access: " + err.message);
            }
        }
    };

    const getInitials = (name) => (name || "E").split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase();
    const getColor = (str) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
        return `hsl(${Math.abs(hash) % 360}, 65%, 55%)`;
    };

    // Derived Metrics
    const completedTasks = assignedTasks.filter(t => t.status === "done" || t.status === "completed");
    const completionRate = assignedTasks.length > 0 ? (completedTasks.length / assignedTasks.length) * 100 : 0;
    const overdueTasks = assignedTasks.filter(t => t.deadline && new Date(t.deadline) < new Date(new Date().setHours(0,0,0,0)) && t.status !== "done" && t.status !== "completed");
    
    const daysActive = employee.joinDate ? Math.floor((new Date() - new Date(employee.joinDate)) / (1000 * 60 * 60 * 24)) : 0;

    const loginLink = `${window.location.origin}/#/login?employeePortal=true&hint=${encodeURIComponent(employee.loginEmail || "")}`;

    const handleCopyLink = () => {
        navigator.clipboard.writeText(loginLink);
        setCopyState("link");
        setTimeout(() => setCopyState(""), 2000);
    };

    const handleCopyCard = () => {
        const text = `QMEX Login — ${employee.name || employee.username}\nEmail: ${employee.loginEmail}\nRole: ${employee.role || 'Employee'}\nAccess: ${employee.accessLevel || 'Editor'}\nURL: ${loginLink}`;
        navigator.clipboard.writeText(text);
        setCopyState("card");
        setTimeout(() => setCopyState(""), 2000);
    };

    const getStatusColor = (status) => {
        if(status === 'active') return ['#dcfce7', '#166534'];
        if(status === 'remote') return ['#f3e8ff', '#7e22ce'];
        if(status === 'on-leave') return ['#fef3c7', '#d97706'];
        return ['#f3f4f6', '#4b5563'];
    };

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete ${employee.name || employee.username}? This action is permanent and will remove all associated user data from Firebase.`)) {
            onDeleteEmployee(employee.id);
        }
    };

    return (
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: 24 }}>
            {/* Top Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", color: "var(--text-muted)", fontSize: 14, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                    ← Back to Employees
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => editMode ? handleSaveProfile() : setEditMode(true)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #dde1e7", background: editMode ? "#0f172a" : "white", color: editMode ? "white" : "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                        {editMode ? "💾 Save Changes" : "✏️ Edit"}
                    </button>
                    {editMode && <button onClick={() => setEditMode(false)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #dde1e7", background: "white", color: "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>}
                    {!editMode && <button onClick={handleDelete} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#ef4444", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🗑️ Delete</button>}
                </div>
            </div>

            {/* Header Card */}
            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 10, padding: 24, marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", flexWrap: "wrap", gap: 24 }}>
                <div style={{ display: "flex", gap: 20, alignItems: "center", minWidth: 320 }}>
                    <div style={{ width: 80, height: 80, borderRadius: "50%", background: getColor(employee.name || employee.username || "Emp"), color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}>
                        {getInitials(employee.name || employee.username)}
                    </div>
                    <div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>{employee.name || employee.username || "Unknown"}</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            {employee.role && <span style={{ background: "#e8f4fd", padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, color: "#2b9bdb" }}>{employee.role}</span>}
                            {employee.dept && <span style={{ background: "#f3f4f6", padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, color: "#4b5563" }}>{employee.dept}</span>}
                            <span style={{ background: getStatusColor(employee.status)[0], color: getStatusColor(employee.status)[1], padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, border: `1px solid ${getStatusColor(employee.status)[0]}` }}>
                                {employee.status === 'active' ? '🟢 Active' : employee.status === 'remote' ? '🟣 Remote' : employee.status === 'on-leave' ? '🟡 On Leave' : '🔴 Inactive'}
                            </span>
                        </div>
                    </div>
                </div>
                
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <div style={{ background: "#f8fbff", borderRadius: 8, padding: "12px 20px", textAlign: "center", border: "1px solid #e5e7eb", minWidth: 100 }}>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "#2b9bdb" }}>{assignedTasks.length}</div>
                        <div style={{ fontSize: 11, color: "#999", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 }}>📋 Tasks</div>
                    </div>
                    <div style={{ background: "#f0fdf4", borderRadius: 8, padding: "12px 20px", textAlign: "center", border: "1px solid #dcfce7", minWidth: 100 }}>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "#16a34a" }}>{completedTasks.length}</div>
                        <div style={{ fontSize: 11, color: "#999", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 }}>✅ Completed</div>
                    </div>
                    <div style={{ background: "#f8fbff", borderRadius: 8, padding: "12px 20px", textAlign: "center", border: "1px solid #e5e7eb", minWidth: 100 }}>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "#2b9bdb", paddingTop: 4 }}>{employee.joinDate || "N/A"}</div>
                        <div style={{ fontSize: 11, color: "#999", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 }}>📅 Joined</div>
                    </div>
                    <div style={{ background: "#f8fbff", borderRadius: 8, padding: "12px 20px", textAlign: "center", border: "1px solid #e5e7eb", minWidth: 100 }}>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "#2b9bdb" }}>{daysActive}</div>
                        <div style={{ fontSize: 11, color: "#999", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 }}>⏱️ Days Active</div>
                    </div>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Personal Information</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: 13 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>👤</span>
                                {editMode ? <input type="text" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <div style={{ fontWeight: 600 }}>{employee.name || employee.username || "-"}</div>}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>📧</span>
                                {editMode ? <input type="email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <a href={`mailto:${employee.email}`}>{employee.email || "-"}</a>}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>📞</span>
                                {editMode ? <input type="tel" value={form.phone} onChange={e=>setForm({...form, phone: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <a href={`tel:${employee.phone}`}>{employee.phone || "-"}</a>}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>🏠</span>
                                {editMode ? <input type="text" value={form.address} onChange={e=>setForm({...form, address: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <span>{employee.address || "-"}</span>}
                            </div>
                        </div>
                    </div>

                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Work Details</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: 13 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>💼</span>
                                {editMode ? <input type="text" value={form.role} onChange={e=>setForm({...form, role: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <div style={{ fontWeight: 600 }}>{employee.role || "-"}</div>}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 8, alignItems: "center" }}>
                                <span>🏢</span>
                                {editMode ? <input type="text" value={form.dept} onChange={e=>setForm({...form, dept: e.target.value})} style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", width: "100%" }} /> : <span>{employee.dept || "-"}</span>}
                            </div>
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
                            <span>Assigned Tasks</span>
                            <span>{assignedTasks.length} Total</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: 400, overflowY: "auto" }}>
                            {assignedTasks.length === 0 ? (
                                <div style={{ color: "#9ca3af", fontStyle: "italic", fontSize: 13, textAlign: "center", padding: 20 }}>No tasks assigned</div>
                            ) : (
                                assignedTasks.map(t => {
                                    const isDone = t.status === "done" || t.status === "completed";
                                    return (
                                        <div key={t.id} style={{ padding: 12, background: isDone ? "#f9fafb" : "white", border: "1px solid #e5e7eb", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div style={{ fontSize: 13, fontWeight: 700 }}>{t.title}</div>
                                            {!isDone && <button onClick={() => onUpdateTaskStatus(t.id, "completed")} style={{ padding: "4px 10px", borderRadius: 6, background: "#10b981", color: "white", border: "none", fontSize: 11, cursor: "pointer" }}>Done</button>}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 20, marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, color: "#999", textTransform: "uppercase", marginBottom: 16 }}>Activity Log</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {activityLogs.length === 0 ? (
                        <div style={{ color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>No activity recorded yet</div>
                    ) : (
                        activityLogs.map((log, i) => (
                            <div key={i} style={{ display: "flex", gap: 12, fontSize: 13, alignItems: "center", padding: "8px 12px", background: i % 2 === 0 ? "#f8fafc" : "transparent", borderRadius: 6 }}>
                                <div style={{ color: "#94a3b8", width: 140, fontSize: 11 }}>{log.timestamp ? new Date(log.timestamp.toMillis ? log.timestamp.toMillis() : log.timestamp).toLocaleString() : 'Just now'}</div>
                                <div style={{ fontWeight: 500, flex: 1 }}>{log.action}</div>
                                <div style={{ color: "#64748b", fontSize: 12 }}>by {log.by}</div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 8, padding: 32 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#111827", marginBottom: 24 }}>🔐 System Login Access</div>
                {!employee.loginEnabled ? (
                    <div style={{ textAlign: "center", padding: 40, border: "1px dashed #d1d5db", borderRadius: 8 }}>
                        <button onClick={() => setShowPortalForm(true)} style={{ background: "#2b9bdb", color: "white", border: "none", padding: "10px 24px", borderRadius: 6, cursor: "pointer" }}>Create Login Access</button>
                        {showPortalForm && (
                            <form onSubmit={handleCreateLogin} style={{ marginTop: 20, textAlign: "left", maxWidth: 400, margin: "20px auto" }}>
                                <input type="email" placeholder="Login Email" required value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} style={{ width: "100%", padding: 10, marginBottom: 10, borderRadius: 6, border: "1px solid #cbd5e1" }} />
                                <input type="text" placeholder="Temporary Password" required value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} style={{ width: "100%", padding: 10, marginBottom: 10, borderRadius: 6, border: "1px solid #cbd5e1" }} />
                                <button type="submit" disabled={portalCreating} style={{ width: "100%", padding: 10, background: "#10b981", color: "white", border: "none", borderRadius: 6 }}>{portalCreating ? "Creating..." : "Save Credentials"}</button>
                            </form>
                        )}
                    </div>
                ) : (
                    <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                        <div style={{ flex: 1, minWidth: 250, background: "#f8fafc", padding: 20, borderRadius: 8 }}>
                            <div style={{ fontWeight: 700, marginBottom: 8 }}>Access Active</div>
                            <div style={{ fontSize: 13 }}>Email: {employee.loginEmail}</div>
                            <button onClick={handleResetPassword} style={{ marginTop: 12, padding: "8px 16px", background: "white", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 13, cursor: "pointer" }}>Reset Password</button>
                            <button onClick={handleRevokeAccess} style={{ marginTop: 12, marginLeft: 10, padding: "8px 16px", background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", borderRadius: 6, fontSize: 13, cursor: "pointer" }}>Revoke Access</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
