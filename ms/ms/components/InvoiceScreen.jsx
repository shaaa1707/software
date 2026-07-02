import React, { useState, useMemo } from "react";
import { styles } from '../styles';
import { useResponsive } from '../hooks/useResponsive';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

const STATUS_MAP = {
  draft: { label: "Draft", color: "#6b7280", bg: "rgba(107, 114, 128, 0.1)" },
  sent: { label: "Sent", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.1)" },
  paid: { label: "Paid", color: "#10b981", bg: "rgba(16, 185, 129, 0.1)" },
  overdue: { label: "Overdue", color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)" }
};

const modalOverlayStyle = {
  position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
  display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 1000, padding: 24
};

const modalContentStyle = {
  width: "100%", maxWidth: 800, borderRadius: 24,
  display: "flex", flexDirection: "column",
  maxHeight: "90vh", boxShadow: "0 24px 48px rgba(0,0,0,0.2)"
};

const modalHeaderStyle = {
  padding: "20px 24px", borderBottom: "1px solid var(--border)",
  display: "flex", justifyContent: "space-between", alignItems: "center"
};

const closeBtnStyle = {
  background: "none", border: "none", fontSize: 24, cursor: "pointer",
  color: "var(--text-muted)", width: 32, height: 32,
  display: "flex", alignItems: "center", justifyContent: "center",
  borderRadius: 8
};

function CreateInvoiceModal({ onClose, onSave }) {
  const { isDark, settings } = useApp();
  const { clients, projects, invoices } = useData();
  const [form, setForm] = useState({
    clientId: "",
    projectId: "",
    issueDate: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0], // 14 days default
    notes: "",
    tax: 0,
  });

  const [lineItems, setLineItems] = useState([
    { id: Date.now(), description: "", quantity: 1, unitPrice: 0, total: 0 }
  ]);

  // Calculations
  const subtotal = lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const taxAmount = (subtotal * form.tax) / 100;
  const grandTotal = subtotal + taxAmount;

  // Auto-increment Inv number
  const newInvNum = useMemo(() => {
    let max = 0;
    (invoices || []).forEach(inv => {
      const parts = inv.invoiceNumber?.split("-");
      if (parts && parts.length === 2) {
        const num = parseInt(parts[1], 10);
        if (num > max) max = num;
      }
    });
    return `INV-${String(max + 1).padStart(3, "0")}`;
  }, [invoices]);

  const handleUpdateItem = (id, field, value) => {
    setLineItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: value };
      if (field === 'quantity' || field === 'unitPrice') {
        const qty = field === 'quantity' ? Number(value) : Number(item.quantity);
        const price = field === 'unitPrice' ? Number(value) : Number(item.unitPrice);
        updated.total = qty * price;
      }
      return updated;
    }));
  };

  const handleAddItem = () => {
    setLineItems([...lineItems, { id: Date.now(), description: "", quantity: 1, unitPrice: 0, total: 0 }]);
  };

  const handleRemoveItem = (id) => {
    setLineItems(prev => prev.filter(item => item.id !== id));
  };

  const handleSubmit = (status) => {
    if (!form.clientId || !form.issueDate || !form.dueDate) {
      alert("Please select a client, issue date, and due date.");
      return;
    }
    if (lineItems.length === 0 || !lineItems[0].description) {
      alert("Please add at least one line item with a description.");
      return;
    }

    const client = (clients || []).find(c => c.id === form.clientId);
    const invoiceData = {
      ...form,
      clientName: client?.name || "Unknown Client",
      invoiceNumber: newInvNum,
      status: status,
      lineItems,
      subtotal,
      taxAmount,
      total: grandTotal,
      paidAt: null
    };

    onSave(invoiceData);
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...modalContentStyle, background: isDark ? "#111b21" : "#fff" }} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Create Invoice <span style={{ color: "var(--text-muted)", fontSize: 16 }}>#{newInvNum}</span></div>
          <button onClick={onClose} style={closeBtnStyle}>×</button>
        </div>
        
        <div style={{ padding: 24, overflowY: "auto", display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <div style={{ ...styles.formGroup, flex: 1, marginBottom: 0 }}>
              <label style={styles.label}>Client*</label>
              <select style={styles.formInput} value={form.clientId} onChange={e => setForm({...form, clientId: e.target.value})}>
                <option value="">-- Select Client --</option>
                {(clients || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ ...styles.formGroup, flex: 1, marginBottom: 0 }}>
              <label style={styles.label}>Link to Project (Optional)</label>
              <select style={styles.formInput} value={form.projectId} onChange={e => setForm({...form, projectId: e.target.value})}>
                <option value="">-- None --</option>
                {(projects || []).filter(p => p.clientId === form.clientId || !form.clientId).map(p => 
                  <option key={p.id} value={p.id}>{p.title}</option>
                )}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: 16 }}>
            <div style={{ ...styles.formGroup, flex: 1, marginBottom: 0 }}>
              <label style={styles.label}>Issue Date*</label>
              <input type="date" style={styles.formInput} value={form.issueDate} onChange={e => setForm({...form, issueDate: e.target.value})} />
            </div>
            <div style={{ ...styles.formGroup, flex: 1, marginBottom: 0 }}>
              <label style={styles.label}>Due Date*</label>
              <input type="date" style={styles.formInput} value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})} />
            </div>
          </div>

          <div>
            <label style={{ ...styles.label, marginBottom: 12, display: "block" }}>Line Items</label>
            <div style={{ border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "3fr 1fr 1.5fr 1.5fr 40px", gap: 8, padding: "12px 16px", background: "var(--surface-2)", fontSize: 12, fontWeight: 800, color: "var(--text-muted)", letterSpacing: 1 }}>
                <div>DESCRIPTION</div>
                <div>QTY</div>
                <div>PRICE</div>
                <div>TOTAL</div>
                <div></div>
              </div>
              {lineItems.map((item, idx) => (
                <div key={item.id} style={{ display: "grid", gridTemplateColumns: "3fr 1fr 1.5fr 1.5fr 40px", gap: 8, padding: 12, borderTop: "1px solid var(--border)", alignItems: "center" }}>
                  <input style={{ ...styles.formInput, padding: "8px 12px", fontSize: 13 }} placeholder="Item description" value={item.description} onChange={e => handleUpdateItem(item.id, 'description', e.target.value)} />
                  <input type="number" style={{ ...styles.formInput, padding: "8px 12px", fontSize: 13 }} value={item.quantity} onChange={e => handleUpdateItem(item.id, 'quantity', e.target.value)} min="1" />
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 12, top: 10, color: "var(--text-muted)", fontSize: 13 }}>{settings?.currency || "₹"}</span>
                    <input type="number" style={{ ...styles.formInput, padding: "8px 12px 8px 24px", fontSize: 13 }} value={item.unitPrice} onChange={e => handleUpdateItem(item.id, 'unitPrice', e.target.value)} min="0" />
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{settings?.currency || "₹"}{item.total.toLocaleString()}</div>
                  <button onClick={() => handleRemoveItem(item.id)} style={{ background: "none", border: "none", color: "var(--error)", cursor: "pointer", fontSize: 18, opacity: lineItems.length > 1 ? 1 : 0.3 }} disabled={lineItems.length <= 1}>×</button>
                </div>
              ))}
            </div>
            <button onClick={handleAddItem} style={{ marginTop: 12, background: "none", border: "1px dashed var(--border)", borderRadius: 8, padding: "8px 16px", color: "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              <span>+ Add Line Item</span>
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 24, padding: "16px 24px", background: "var(--surface-2)", borderRadius: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 250 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                <span style={{ fontWeight: 600 }}>{settings?.currency || "₹"}{subtotal.toLocaleString()}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14 }}>
                <span style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 8 }}>
                  Tax
                  <div style={{ position: "relative", width: 60 }}>
                    <input type="number" style={{ ...styles.formInput, padding: "4px 8px 4px 4px", fontSize: 12, height: 28, textAlign: "right", paddingRight: 20 }} value={form.tax} onChange={e => setForm({...form, tax: Number(e.target.value)})} min="0" max="100" />
                    <span style={{ position: "absolute", right: 6, top: 5, fontSize: 11, color: "var(--text-muted)" }}>%</span>
                  </div>
                </span>
                <span style={{ fontWeight: 600 }}>{settings?.currency || "₹"}{taxAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              <div style={{ height: 1, background: "var(--border)" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, color: "var(--accent)" }}>
                <span>Total</span>
                <span>{settings?.currency || "₹"}{grandTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Notes / Terms (Optional)</label>
            <textarea style={{ ...styles.formInput, height: 80, resize: "none", fontSize: 13 }} placeholder="Thank you for your business!" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </div>

        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button className="btn-secondary" onClick={() => handleSubmit('draft')}>Save as Draft</button>
          <button className="btn-premium" onClick={() => handleSubmit('sent')}>Send to Client</button>
        </div>
      </div>
    </div>
  );
}


export default function InvoiceScreen() {
  const { isDark, settings } = useApp();
  const { invoices, clients, projects, invoiceLimit, setInvoiceLimit } = useData();
  const { 
    createInvoice: onCreateInvoice, 
    updateInvoice: onUpdateInvoice
  } = useActions();

  const loadMoreInvoices = () => setInvoiceLimit(prev => prev + 50);
  const [showCreate, setShowCreate] = useState(false);
  const layout = useResponsive();
  const [filter, setFilter] = useState('all'); // all, draft, sent, paid, overdue
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const pdfRef = React.useRef();

  const handleGeneratePDF = async (inv) => {
    setSelectedInvoice(inv);
    await new Promise(r => setTimeout(r, 300));
    const canvas = await html2canvas(pdfRef.current, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`${inv.invoiceNumber}.pdf`);
    setSelectedInvoice(null);
  };

  const today = new Date().toISOString().split("T")[0];

  const processedInvoices = useMemo(() => {
    return (invoices || []).map(inv => {
      // Auto-detect overdue for UI
      if (inv.status === 'sent' && inv.dueDate < today) {
        return { ...inv, uiStatus: 'overdue' };
      }
      return { ...inv, uiStatus: inv.status };
    }).sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate));
  }, [invoices, today]);

  const filtered = processedInvoices.filter(inv => filter === 'all' || inv.uiStatus === filter);

  const handleMarkPaid = async (inv) => {
    if (window.confirm(`Mark invoice ${inv.invoiceNumber} as paid?`)) {
      await onUpdateInvoice(inv.id, { 
        status: 'paid', 
        paidAt: new Date().toISOString() 
      });
    }
  };

  return (
    <div style={{ animation: "fade-in 0.3s ease", padding: layout.pagePadding, paddingBottom: 60 }}>
      {/* Header */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: layout.isMobile ? "flex-start" : "flex-end", 
        marginBottom: 32,
        flexDirection: layout.isMobile ? "column" : "row",
        gap: 16
      }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 }}>Finance & Billing</div>
          <h1 style={{ fontSize: layout.headingSize, fontWeight: 900, margin: 0, color: "var(--text)", letterSpacing: "-0.5px" }}>Invoices</h1>
        </div>
        <button className="btn-premium" onClick={() => setShowCreate(true)} style={{ width: layout.isMobile ? "100%" : "auto" }}>
          + New Invoice
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, overflowX: "auto", paddingBottom: 8 }}>
        {['all', 'draft', 'sent', 'paid', 'overdue'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: "8px 16px", borderRadius: 20, fontSize: 13, fontWeight: 700, cursor: "pointer",
              textTransform: "capitalize", whiteSpace: "nowrap", border: "none",
              color: filter === f ? "#ffffff" : "var(--text-muted)",
              background: filter === f ? "var(--text)" : "var(--surface-2)",
              transition: "all 0.2s"
            }}
          >
            {f} {f !== 'all' && `(${processedInvoices.filter(i => i.uiStatus === f).length})`}
          </button>
        ))}
      </div>

      {/* Invoice List */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${layout.isMobile ? 1 : layout.isTablet ? 2 : 3}, 1fr)`, gap: layout.cardGap }}>
        {filtered.length === 0 ? (
           <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "60px 20px", color: "var(--text-muted)", background: "var(--surface-2)", borderRadius: 16 }}>
             <p style={{ fontSize: 16, fontWeight: 600, opacity: 0.6 }}>No invoices found in this view.</p>
           </div>
        ) : filtered.map(inv => {
          const st = STATUS_MAP[inv.uiStatus] || STATUS_MAP.draft;
          return (
            <div key={inv.id} className="card-hover" style={{ 
              background: "var(--surface)", 
              borderRadius: 16, 
              padding: 20, 
              border: `1px solid ${inv.uiStatus === 'overdue' ? 'rgba(239, 68, 68, 0.4)' : 'var(--border)'}`,
              display: "flex", flexDirection: "column", gap: 16,
              position: "relative"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-muted)", marginBottom: 4 }}>{inv.invoiceNumber}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text)" }}>{inv.clientName}</div>
                </div>
                <div style={{ 
                   padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 800,
                   background: st.bg, color: st.color, textTransform: "uppercase"
                }}>
                  {st.label}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text)", marginBottom: 4 }}>
                  {settings?.currency || "₹"}{inv.total?.toLocaleString() || 0}
                </div>
                <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--text-muted)" }}>
                  <div>Issues: {inv.issueDate}</div>
                  <div style={{ color: inv.uiStatus === 'overdue' ? '#ef4444' : 'inherit', fontWeight: inv.uiStatus === 'overdue' ? 700 : 400 }}>
                    Due: {inv.dueDate}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: "auto", borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                {(inv.status === 'draft' || inv.status === 'sent') && (
                  <button 
                    onClick={() => handleMarkPaid(inv)}
                    style={{ background: "transparent", border: "1px solid #10b981", color: "#10b981", padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                  >
                    Mark as Paid
                  </button>
                )}
                {inv.status === 'draft' && (
                  <button 
                    onClick={() => onUpdateInvoice(inv.id, { status: 'sent' })}
                    style={{ background: "#3b82f6", border: "none", color: "#fff", padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                  >
                    Send to Client
                  </button>
                )}
                <button
                  onClick={() => handleGeneratePDF(inv)}
                  style={{ background: "var(--surface-2)", border: "none", color: "var(--text)", padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                >
                  📄 Download PDF
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {(invoices || []).length >= (invoiceLimit || 50) && (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 32, marginBottom: 40 }}>
          <button 
            onClick={loadMoreInvoices}
            className="btn-secondary"
            style={{ padding: "10px 32px", fontWeight: 800, borderRadius: 12 }}
          >
            Load 50 More Invoices
          </button>
        </div>
      )}

      {showCreate && (
        <CreateInvoiceModal
          clients={clients}
          projects={projects}
          invoices={invoices}
          isDark={isDark}
          settings={settings}
          onClose={() => setShowCreate(false)}
          onSave={(invData) => {
            onCreateInvoice(invData);
            setShowCreate(false);
          }}
        />
      )}

      {selectedInvoice && (
        <div ref={pdfRef} style={{ position: "fixed", left: "-9999px", top: 0, width: 794, padding: 60, background: "#fff", color: "#111", fontFamily: "Arial, sans-serif" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 40 }}>
            <div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#6366f1" }}>QMEX</div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>Digital Marketing Agency</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>INVOICE</div>
              <div style={{ fontSize: 14, color: "#6b7280" }}>{selectedInvoice.invoiceNumber}</div>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 4, textTransform: "uppercase" }}>Bill To</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{selectedInvoice.clientName}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, color: "#6b7280" }}>Issue Date: <strong style={{ color: "#111" }}>{selectedInvoice.issueDate}</strong></div>
              <div style={{ fontSize: 13, color: "#6b7280" }}>Due Date: <strong style={{ color: "#111" }}>{selectedInvoice.dueDate}</strong></div>
            </div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
            <thead>
              <tr style={{ background: "#f3f4f6" }}>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, fontWeight: 700, color: "#374151" }}>Description</th>
                <th style={{ textAlign: "center", padding: "10px 12px", fontSize: 12, fontWeight: 700, color: "#374151" }}>Qty</th>
                <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, fontWeight: 700, color: "#374151" }}>Unit Price</th>
                <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, fontWeight: 700, color: "#374151" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {selectedInvoice.lineItems?.map((item, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "10px 12px", fontSize: 13 }}>{item.description}</td>
                  <td style={{ padding: "10px 12px", fontSize: 13, textAlign: "center" }}>{item.quantity}</td>
                  <td style={{ padding: "10px 12px", fontSize: 13, textAlign: "right" }}>₹{Number(item.unitPrice).toLocaleString()}</td>
                  <td style={{ padding: "10px 12px", fontSize: 13, textAlign: "right", fontWeight: 600 }}>₹{Number(item.total).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <div style={{ width: 260 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, color: "#6b7280" }}>
                <span>Subtotal</span><span>₹{Number(selectedInvoice.subtotal || 0).toLocaleString()}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, color: "#6b7280" }}>
                <span>Tax</span><span>₹{Number(selectedInvoice.taxAmount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", fontSize: 17, fontWeight: 800, borderTop: "2px solid #111", marginTop: 4 }}>
                <span>Total</span><span style={{ color: "#6366f1" }}>₹{Number(selectedInvoice.total || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
          {selectedInvoice.notes && (
            <div style={{ marginTop: 32, padding: 16, background: "#f9fafb", borderRadius: 8, fontSize: 13, color: "#374151" }}>
              <strong>Notes:</strong> {selectedInvoice.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
