import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../styles';
import { can } from '../utils/accessControl';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function SettingsScreen() {
  const { currentUser, isDark, settings, setSettings } = useApp();
  const { 
    updateSettings, clearServerData, createAdminAccount, createOwnerAccount 
  } = useActions();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';
  const currentAdminId = currentUser?.adminId || currentUser?.id;
  const [form, setForm] = useState(settings || {});
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });
  const [showOwnerModal, setShowOwnerModal] = useState(false);
  const [ownerForm, setOwnerForm] = useState({ companyName: '', name: '', email: '', password: '' });
  const [ownerSuccess, setOwnerSuccess] = useState('');

  const handleOpenPortal = () => {
    const portalData = {
      employees: (employees || []).slice(0, 200),
      tasks: (tasks || []).slice(0, 500),
      reports: (reports || []).slice(0, 100),
      projects: (projects || []).slice(0, 200),
      clients: (clients || []).slice(0, 200),
      finance: (finance || []).slice(0, 200),
      leaves: (leaves || []).slice(0, 200),
      adminId: currentAdminId
    };
    try {
      sessionStorage.setItem("qmex_portal_data", JSON.stringify(portalData));
      sessionStorage.setItem("qmex_portal_ts", Date.now().toString());
    } catch (e) {
      console.warn("sessionStorage full, retrying with minimal set", e);
      try {
        sessionStorage.setItem("qmex_portal_data", JSON.stringify({
          employees: (employees || []).slice(0, 50),
          tasks: (tasks || []).slice(0, 100),
          reports: [], projects: (projects || []).slice(0, 50),
          clients: (clients || []).slice(0, 50),
          finance: [], leaves: (leaves || []).slice(0, 50),
          adminId: currentAdminId
        }));
        sessionStorage.setItem("qmex_portal_ts", Date.now().toString());
      } catch (e2) {
        alert("Unable to open portal: storage quota exceeded. Please refresh and try again.");
        return;
      }
    }
    window.open("/portal.html", "_blank");
  };

  const handleCreateAdmin = async () => {
    if (!adminForm.name || !adminForm.email || !adminForm.password) return alert("Please fill all fields.");
    if (adminForm.password.length < 8) return alert("Password must be at least 8 characters.");
    
    setIsProcessing(true);
    try {
      await createAdminAccount(adminForm);
      alert('Admin created successfully! They can now log in.');
      setShowAdminModal(false);
      setAdminForm({ name: '', email: '', password: '' });
    } catch (err) {
      alert("Error creating admin: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateOwner = async () => {
    if (!ownerForm.companyName || !ownerForm.name || !ownerForm.email || !ownerForm.password)
      return alert('Please fill all fields.');
    if (ownerForm.password.length < 8)
      return alert('Password must be at least 8 characters.');
    setIsProcessing(true);
    try {
      await createOwnerAccount(ownerForm);
      setOwnerSuccess(`✅ Owner account ready! Email: ${ownerForm.email} — Log in with these credentials to access the Owner dashboard.`);
      setOwnerForm({ companyName: '', name: '', email: '', password: '' });
      setShowOwnerModal(false);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSheetJS = () => {
    return new Promise((resolve, reject) => {
      if (window.XLSX) return resolve(window.XLSX);
      const script = document.createElement('script');
      script.src = "https://cdn.sheetjs.com/xlsx-latest/package/dist/xlsx.full.min.js";
      script.onload = () => resolve(window.XLSX);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };

  const handleBackup = async () => {
    setIsProcessing(true);
    try {
      const XLSX = await loadSheetJS();
      const wb = XLSX.utils.book_new();
      
      const collectionsMap = {
        tasks, reports, finance, leaves, projects, 
        messages: [], announcements: [], inventory: [], tracker: [] // Placeholders if not in useData
      };

      Object.entries(collectionsMap).forEach(([name, data]) => {
        if (data && data.length > 0) {
          const ws = XLSX.utils.json_to_sheet(data);
          XLSX.utils.book_append_sheet(wb, ws, name);
        }
      });

      const dateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `QMEX_Backup_${dateStr}.xlsx`);
      
      await updateSettings({ ...settings, lastBackupDate: new Date().toISOString() });
      setBackupDownloaded(true);
      alert("Backup Downloaded Successfully!");
    } catch (e) { 
      alert("Backup failed: " + e.message); 
      console.error(e);
    }
    setIsProcessing(false);
  };

  const handleClear = async () => {
    if (!backupDownloaded) { alert("You MUST download a backup first."); return; }
    if (prompt("Type CONFIRM to proceed with clearing all data. This action cannot be undone.") !== "CONFIRM") return;
    setIsProcessing(true);
    try {
      await clearServerData();
      alert("Data cleared successfully.");
    } catch (e) { alert("Clear failed: " + e.message); }
    setIsProcessing(false);
  };

  const handleSave = async () => {
    setIsProcessing(true);
    try {
      await updateSettings(form);
      setSettings(form);
      alert("System Settings Updated Successfully!");
    } catch (err) { alert("Failed to save settings: " + err.message); }
    setIsProcessing(false);
  };

  if (!isAdmin) return null;

  return (
    <div style={styles.tabContent} className="fade-in">
      <div style={styles.screenHeader}>
        <div style={{ ...styles.screenTitle }}><button onClick={onBack} style={styles.inlineBackBtn}>←</button>System Settings</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="premium-card" style={{ padding: 32 }}>
          <div style={{ ...styles.sectionTitle, marginTop: 0 }}>Identity & Branding</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Platform Name</label>
              <input style={styles.formInput} value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>System Branding (Emoji or Uploaded Logo)</label>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
                <div style={{ width: 64, height: 64, borderRadius: 12, background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, border: "1px solid var(--border)", overflow: "hidden" }}>
                  {form.logo?.startsWith("data:image") ? <img src={form.logo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span>{form.logo}</span>}
                </div>
                <div style={{ flex: 1 }}>
                  <input type="text" style={{ ...styles.formInput, marginBottom: 8 }} placeholder="Emoji or Text emblem..." value={form.logo?.startsWith("data:image") ? "" : form.logo} onChange={e => setForm({ ...form, logo: e.target.value })} />
                  <input type="file" id="logo-upload" hidden accept="image/*" onChange={e => { const file = e.target.files[0]; if (file) { if (file.size > 2_000_000) { alert("Logo must be under 2MB. Please compress the image first."); return; } const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml']; if (!validTypes.includes(file.type)) { alert("Only PNG, JPG, GIF, WEBP, or SVG images are allowed."); return; } const reader = new FileReader(); reader.onload = (re) => setForm(p => ({ ...p, logo: re.target.result })); reader.readAsDataURL(file); } }} />
                  <button style={{ padding: "8px 16px", borderRadius: 8, background: "var(--accent)", color: "#fff", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer" }} onClick={() => document.getElementById("logo-upload").click()}>UPLOAD LOGO PHOTO</button>
                </div>
              </div>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Working Hours</label>
              <input style={styles.formInput} value={form.workingHours} onChange={e => setForm({ ...form, workingHours: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="premium-card" style={{ padding: 32 }}>
          <div style={{ ...styles.sectionTitle, marginTop: 0 }}>Localization & Tuning</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Global Currency Symbol</label>
              <input style={styles.formInput} value={form.currency} placeholder="e.g. ₹, $, €" onChange={e => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>System Timezone</label>
              <input style={styles.formInput} value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })} />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Accent Color</label>
              <input type="color" style={{ width: "100%", height: 42, cursor: "pointer", border: "none", padding: 0 }} value={form.accentColor} onChange={e => setForm({ ...form, accentColor: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="premium-card" style={{ padding: 32, gridColumn: "1 / -1" }}>
          <div style={{ ...styles.sectionTitle, marginTop: 0 }}>System Orchestration</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Cloud Sync Frequency</label>
              <select style={styles.formInput} value={form.cloudSync} onChange={e => setForm({ ...form, cloudSync: e.target.value })}>
                <option>Real-time</option><option>Hourly</option><option>Daily</option><option>Manual Only</option>
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>System Notifications</label>
              <select style={styles.formInput} value={form.notifications ? "enabled" : "disabled"} onChange={e => setForm({ ...form, notifications: e.target.value === "enabled" })}>
                <option value="enabled">Enabled</option><option value="disabled">Disabled</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="premium-card" style={{ padding: 32, marginTop: 24, border: "1px solid var(--error-hover)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: "4px", height: "100%", background: "var(--error)" }} />
        <div style={{ ...styles.sectionTitle, marginTop: 0 }}>Data Management (Backup & Clear)</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 24 }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 16 }}>
              Server storage must be cleared every 60 days. System users and credentials will NOT be deleted.
              <br /><strong>A full backup must be downloaded before clearing is allowed.</strong>
            </div>
            <div style={{ display: "flex", gap: 24, marginBottom: 24 }}>
              <div><div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>Last Backup</div><div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{settings.lastBackupDate?.split('T')[0] || "Never"}</div></div>
              <div><div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>Last Clear</div><div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{settings.lastClearDate?.split('T')[0] || "Never"}</div></div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 240 }}>
            <button className="btn-secondary" style={{ padding: "12px 16px", borderColor: "var(--info)", color: "var(--info)" }} onClick={handleOpenPortal}>🔍 Open Data Viewer Portal</button>
            <button className="btn-secondary" style={{ padding: "12px 16px", borderColor: "var(--accent)", color: "var(--accent)" }} onClick={handleBackup} disabled={isProcessing}>{isProcessing ? "Processing..." : "📥 Download Full Backup"}</button>
            <button className="btn-secondary" style={{ padding: "12px 16px", borderColor: "var(--error)", color: "var(--error)", opacity: backupDownloaded ? 1 : 0.5 }} onClick={handleClear} disabled={isProcessing || !backupDownloaded}>🗑️ Clear Server Data</button>
          </div>
        </div>
      </div>

      {['admin', 'owner'].includes(currentUser.role) && (
        <div className="premium-card" style={{ padding: 32, marginTop: 24 }}>
          <div style={{ ...styles.sectionTitle, marginTop: 0 }}>Admin Accounts</div>
          <div style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 24 }}>
            Create additional administrative accounts. New admins will have full system access.
          </div>
          <button className="btn-primary" style={{ width: "fit-content", padding: "12px 24px" }} onClick={() => setShowAdminModal(true)}>＋ Add New Admin</button>
        </div>
      )}

      {showAdminModal && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.8)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)" }}>
          <div className="premium-card scale-in" style={{ width: 400, padding: 32, border: "1px solid var(--border)" }}>
            <div style={styles.sectionTitle}>Add New Admin</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Full Name</label>
                <input style={styles.formInput} value={adminForm.name} onChange={e => setAdminForm({ ...adminForm, name: e.target.value })} placeholder="e.g. John Doe" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Email Address</label>
                <input style={styles.formInput} value={adminForm.email} onChange={e => setAdminForm({ ...adminForm, email: e.target.value })} placeholder="admin@qmex.in" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Password (Min. 8 chars)</label>
                <input type="password" style={styles.formInput} value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} placeholder="••••••••" />
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
                <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowAdminModal(false)}>Cancel</button>
                <button className="btn-primary" style={{ flex: 1 }} onClick={handleCreateAdmin} disabled={isProcessing}>{isProcessing ? "Creating..." : "Create Admin"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Owner Account Section ── */}
      {(currentUser?.role === 'owner' || !currentUser?.role) && (
        <div className="premium-card" style={{ padding: 32, marginTop: 24, border: '1px solid #f59e0b33' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 22 }}>👑</span>
            <div style={{ ...styles.sectionTitle, marginTop: 0, color: '#f59e0b' }}>Owner Account</div>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16, lineHeight: 1.6 }}>
            Owner accounts can manage <strong>multiple branches</strong>, create admins, view cross-branch analytics, and have god-mode access to all data.
          </div>
          {ownerSuccess && (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: '#10b98115', border: '1px solid #10b98133', color: '#10b981', fontSize: 13, marginBottom: 16 }}>
              {ownerSuccess}
            </div>
          )}
          <button className="btn-primary" style={{ width: 'fit-content', padding: '12px 24px', background: '#f59e0b', border: 'none' }} onClick={() => setShowOwnerModal(true)}>
            👑 Create Owner Account
          </button>
        </div>
      )}

      {showOwnerModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)' }}>
          <div className="premium-card scale-in" style={{ width: 420, padding: 32, border: '1px solid #f59e0b44' }}>
            <div style={{ ...styles.sectionTitle, color: '#f59e0b' }}>👑 Create Owner Account</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 20 }}>
              This creates a new owner-level account with multi-branch access.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Company Name</label>
                <input style={styles.formInput} value={ownerForm.companyName} onChange={e => setOwnerForm({ ...ownerForm, companyName: e.target.value })} placeholder="QMEX Digital Agency" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Owner Full Name</label>
                <input style={styles.formInput} value={ownerForm.name} onChange={e => setOwnerForm({ ...ownerForm, name: e.target.value })} placeholder="Vishnu Sharma" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Owner Email</label>
                <input style={styles.formInput} type="email" value={ownerForm.email} onChange={e => setOwnerForm({ ...ownerForm, email: e.target.value })} placeholder="owner@company.com" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Password (Min. 8 chars)</label>
                <input type="password" style={styles.formInput} value={ownerForm.password} onChange={e => setOwnerForm({ ...ownerForm, password: e.target.value })} placeholder="••••••••" />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowOwnerModal(false)}>Cancel</button>
                <button style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: '#f59e0b', color: '#fff', fontWeight: 800, cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: isProcessing ? 0.7 : 1 }} onClick={handleCreateOwner} disabled={isProcessing}>
                  {isProcessing ? 'Creating...' : '👑 Create Owner'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <button className="btn-primary" style={{ marginTop: 32, fontSize: 16, width: "100%", padding: 16 }} onClick={handleSave}>EXECUTE PREFERENCES</button>
    </div>
  );
}
