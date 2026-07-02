import React, { useState, useMemo } from "react";
import { styles } from '../styles';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

const CATEGORIES = ["Camera", "Lens", "Lighting", "Audio", "Grip", "Storage", "Other"];
const STATUS_MAP = {
  available: { label: "Available", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)" },
  "in-use": { label: "In Use", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)" },
  maintenance: { label: "Maintenance", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.1)" },
  lost: { label: "Lost / Damaged", color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)" }
};

/* ═══════════════════════════════════════════
   MODAL: ADD EQUIPMENT
   ═══════════════════════════════════════════ */
function AddEquipmentModal({ onClose, onSave }) {
  const { isDark } = useApp();
  const [form, setForm] = useState({
    itemName: "",
    category: "Camera",
    serialNumber: "",
    value: "",
    status: "available",
    lastMaintained: new Date().toISOString().split('T')[0],
    assignedTo: null,
    history: []
  });

  const handleSubmit = () => {
    if (!form.itemName || !form.serialNumber) {
      alert("Please fill in mandatory fields (Item Name, Serial Number)");
      return;
    }
    onSave({ ...form, value: Number(form.value) || 0 });
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Add New Equipment</div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>
        
        <div style={{ padding: 24 }}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Item Name</label>
            <input style={styles.formInput} placeholder="e.g. Sony A7IV" value={form.itemName} onChange={e => setForm({...form, itemName: e.target.value})} />
          </div>

          <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Category</label>
              <select style={styles.formInput} value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Serial Number</label>
              <input style={styles.formInput} placeholder="S/N 12345..." value={form.serialNumber} onChange={e => setForm({...form, serialNumber: e.target.value})} />
            </div>
          </div>

          <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Value (Estimated)</label>
              <input type="number" style={styles.formInput} placeholder="e.g. 2500" value={form.value} onChange={e => setForm({...form, value: e.target.value})} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Last Maintained</label>
              <input type="date" style={styles.formInput} value={form.lastMaintained} onChange={e => setForm({...form, lastMaintained: e.target.value})} />
            </div>
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-premium" onClick={handleSubmit}>Register Item</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MODAL: EQUIPMENT DETAIL & CHECKOUT
   ═══════════════════════════════════════════ */
function EquipmentDetailModal({ item, onClose, onUpdate }) {
  const { isDark } = useApp();
  const { users } = useData();
  const [form, setForm] = useState({ ...item });
  const [checkoutTo, setCheckoutTo] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleUpdate = (updatedFields) => {
    const newForm = { ...form, ...updatedFields };
    setForm(newForm);
    onUpdate(newForm);
  };

  const handleCheckout = () => {
    if (!checkoutTo) return;
    const user = users.find(u => u.id === checkoutTo);
    const log = {
      action: "checkout",
      to: user.name,
      userId: user.id,
      date: new Date().toLocaleString(),
      timestamp: Date.now()
    };
    handleUpdate({
      status: "in-use",
      assignedTo: user.id,
      assignedToName: user.name,
      history: [log, ...(form.history || [])]
    });
    setCheckoutTo("");
  };

  const handleCheckin = () => {
    const log = {
      action: "checkin",
      from: form.assignedToName,
      date: new Date().toLocaleString(),
      timestamp: Date.now()
    };
    handleUpdate({
      status: "available",
      assignedTo: null,
      assignedToName: null,
      history: [log, ...(form.history || [])]
    });
  };

  const status = STATUS_MAP[form.status] || STATUS_MAP.available;

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, maxWidth: 650, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>⚙️</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{item.itemName}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{item.category} • S/N: {item.serialNumber}</div>
            </div>
          </div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>

        <div style={{ display: "flex", overflow: "hidden", height: "50vh" }}>
          {/* Left Panel: Info & Actions */}
          <div style={{ flex: 1, padding: 24, borderRight: "1px solid var(--border)", overflowY: "auto" }}>
             <div style={{ marginBottom: 24, padding: 16, background: "var(--surface-2)", borderRadius: 16, border: `1px solid ${status.color}33` }}>
                <div style={{ fontSize: 10, fontWeight: 900, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 8 }}>Current Status</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 12, height: 12, borderRadius: "50%", background: status.color }} />
                  <div style={{ fontSize: 16, fontWeight: 800, color: status.color }}>{status.label}</div>
                </div>
                {form.assignedToName && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>
                    Currently with: <span style={{ fontWeight: 700, color: "var(--text)" }}>{form.assignedToName}</span>
                  </div>
                )}
             </div>

             <div style={styles.formGroup}>
                <label style={styles.label}>Action Center</label>
                {form.status === "available" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", gap: 10 }}>
                      <select style={{ ...styles.formInput, flex: 1 }} value={checkoutTo} onChange={e => setCheckoutTo(e.target.value)}>
                        <option value="">-- Assign To --</option>
                        { (users || []).filter(u => u.role !== "client").map(u => <option key={u.id} value={u.id}>{u.name}</option>) }
                      </select>
                      <button className="btn-premium" style={{ whiteSpace: "nowrap" }} onClick={handleCheckout}>Check Out</button>
                    </div>
                    <button className="btn-secondary" style={{ color: "#f59e0b" }} onClick={() => handleUpdate({ status: "maintenance" })}>Send to Maintenance</button>
                  </div>
                ) : form.status === "in-use" ? (
                  <button className="btn-premium" style={{ width: "100%", background: "#10b981" }} onClick={handleCheckin}>Check Back In</button>
                ) : (
                  <button className="btn-premium" style={{ width: "100%" }} onClick={() => handleUpdate({ status: "available" })}>Mark Available</button>
                )}
             </div>

             <div style={styles.formGroup}>
                <label style={styles.label}>Maintenance</label>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>Last Serviced: {form.lastMaintained}</div>
                <button className="btn-secondary" style={{ fontSize: 11 }} onClick={() => handleUpdate({ lastMaintained: new Date().toISOString().split('T')[0] })}>Log New Service</button>
             </div>
          </div>

          {/* Right Panel: History Log */}
          <div style={{ flex: 1, padding: 24, background: "var(--surface-2)", overflowY: "auto" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 16, letterSpacing: 1 }}>Usage History</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(!form.history || form.history.length === 0) && <div style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "center", padding: 20 }}>No history records found.</div>}
              {form.history?.map((log, idx) => (
                <div key={log.timestamp ? `${log.timestamp}-${log.by || idx}` : idx} style={{ padding: 12, background: "var(--bg)", borderRadius: 12, border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 900, color: log.action === "checkout" ? "#3b82f6" : "#10b981", textTransform: "uppercase" }}>{log.action}</span>
                    <span style={{ fontSize: 9, color: "var(--text-muted)" }}>{log.date}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{log.action === "checkout" ? `To: ${log.to}` : `From: ${log.from}`}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
           {confirmDelete ? (
             <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
               <span style={{ fontSize: 12, color: "#ef4444", fontWeight: 700 }}>Sure? This cannot be undone.</span>
               <button
                 onClick={() => { setConfirmDelete(false); onUpdate(null); }}
                 style={{ background: "#ef4444", border: "none", color: "#fff", padding: "7px 16px", borderRadius: 8, fontWeight: 800, fontSize: 12, cursor: "pointer" }}
               >Yes, Delete</button>
               <button
                 onClick={() => setConfirmDelete(false)}
                 style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text-muted)", padding: "7px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer" }}
               >Cancel</button>
             </div>
           ) : (
             <button
               onClick={() => setConfirmDelete(true)}
               style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "8px 18px", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer" }}
             >
               🗑 Delete Item
             </button>
           )}
           <button className="btn-secondary" onClick={onClose}>Close Portal</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN SCREEN: INVENTORY
   ═══════════════════════════════════════════ */
export default function InventoryScreen() {
  const { isDark } = useApp();
  const { inventory, users } = useData();
  const { 
    createInventory: handleCreate, 
    updateInventory: handleUpdate, 
    deleteInventory: handleDelete 
  } = useActions();

  const [showAdd, setShowAdd] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [filterCat, setFilterCat] = useState("all");

  const filteredItems = useMemo(() => {
    return (inventory || []).filter(item => filterCat === "all" || item.category === filterCat);
  }, [inventory, filterCat]);

  const stats = [
    { label: "Total Asset Value", val: `₹${(inventory || []).reduce((sum, item) => sum + (item.value || 0), 0).toLocaleString()}`, icon: "💰" },
    { label: "Currently In Use", val: (inventory || []).filter(i => i.status === "in-use").length, icon: "🔥" },
    { label: "Available", val: (inventory || []).filter(i => i.status === "available").length, icon: "✅" },
    { label: "In Maintenance", val: (inventory || []).filter(i => i.status === "maintenance").length, icon: "🛠️" }
  ];

  return (
    <div style={{ padding: 40, maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <div style={styles.greetSub}>Assets & Equipment</div>
          <h2 style={{ ...styles.greetTitle, margin: "8px 0 0" }}>Production Kit</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 8 }}>Real-time gear tracking and checkout management.</p>
        </div>
        <button className="btn-premium" onClick={() => setShowAdd(true)}>+ Register Gear</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, marginBottom: 40 }}>
        {stats.map(s => (
          <div key={s.label} className="premium-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
               <span style={styles.statLabel}>{s.label}</span>
               <span style={{ fontSize: 20 }}>{s.icon}</span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, color: "var(--text)" }}>{s.val}</div>
          </div>
        ))}
      </div>

      <div className="glass" style={{ padding: 20, borderRadius: 20, marginBottom: 32, display: "flex", gap: 20, alignItems: "center", border: "1px solid var(--border)" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 800, color: "var(--accent)", letterSpacing: 1 }}>CATEGORY:</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {["all", ...CATEGORIES].map(cat => (
            <button 
              key={cat}
              onClick={() => setFilterCat(cat)}
              style={{
                padding: "8px 16px", borderRadius: 20, fontSize: 11, fontWeight: 800, cursor: "pointer",
                background: filterCat === cat ? "var(--accent-gradient)" : "var(--surface-2)",
                color: filterCat === cat ? "#fff" : "var(--text-muted)",
                border: "1px solid var(--border)", textTransform: "uppercase"
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
        {filteredItems.map(item => {
          const status = STATUS_MAP[item.status] || STATUS_MAP.available;
          const needsService = (new Date() - new Date(item.lastMaintained)) > 90 * 24 * 60 * 60 * 1000;

          return (
            <div 
              key={item.id} 
              className="premium-card card-hover" 
              style={{ padding: 24, cursor: "pointer", position: "relative", borderTop: `4px solid ${status.color}` }}
              onClick={() => setSelectedItem(item)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: "var(--text-muted)", letterSpacing: 1 }}>{item.category.toUpperCase()}</span>
                <span style={{ ...styles.statusPill, background: status.bg, color: status.color, fontSize: 9 }}>{status.label}</span>
              </div>

              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>{item.itemName}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 16 }}>S/N: {item.serialNumber}</div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
                {item.status === "in-use" ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ ...styles.avatar, width: 24, height: 24, fontSize: 10 }}>{item.assignedToName?.charAt(0) || "U"}</div>
                    <span style={{ fontSize: 11, fontWeight: 600 }}>{item.assignedToName}</span>
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Value: ₹{item.value?.toLocaleString()}</div>
                )}
                
                {needsService && (
                  <div style={{ fontSize: 10, background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", padding: "4px 8px", borderRadius: 4, fontWeight: 900 }}>
                    ⚠️ NEEDS SERVICE
                  </div>
                )}
              </div>

              {/* Delete button — always visible at bottom of card */}
              <button
                onClick={e => {
                  e.stopPropagation();
                  if (window.confirm(`Delete "${item.itemName}"? This cannot be undone.`)) {
                    handleDelete(String(item.id));
                  }
                }}
                style={{ marginTop: 14, width: "100%", padding: "7px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer" }}
              >
                🗑 Delete
              </button>

              {/* Visual QR Code Mockup */}
              <div style={{ position: "absolute", bottom: 20, right: 20, width: 30, height: 30, opacity: 0.1 }}>
                 <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
                    {[...Array(9)].map((_, i) => <div key={`grid-cell-${i}`} style={{ background: "var(--text)", width: "100%", height: "100%" }} />)}
                 </div>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <AddEquipmentModal 
          isDark={isDark}
          onClose={() => setShowAdd(false)} 
          onSave={(data) => { handleCreate(data); setShowAdd(false); }}
        />
      )}

      {selectedItem && (
        <EquipmentDetailModal 
          item={selectedItem} 
          users={users} 
          isDark={isDark}
          onClose={() => setSelectedItem(null)} 
          onUpdate={(data) => {
            if (!data) {
              handleDelete(String(selectedItem.id))
                .catch(err => alert("Delete failed: " + err.message));
            } else {
              handleUpdate(data);
            }
            setSelectedItem(null);
          }}
        />
      )}
    </div>
  );
}

// Inline Styles
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 7000, display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "5vh", backdropFilter: "blur(8px)", padding: 20 };
const modalContentStyle = { width: "100%", maxWidth: 540, borderRadius: 28, position: "relative", boxShadow: "var(--shadow-xl)", border: "1px solid var(--border)", display: "flex", flexDirection: "column" };
const modalHeaderStyle = { padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" };
const closeBtnStyle = { background: "none", border: "none", fontSize: 28, cursor: "pointer", color: "var(--text-muted)", lineHeight: 1 };
const infoBlockStyle = { display: "flex", flexDirection: "column", gap: 6 };
