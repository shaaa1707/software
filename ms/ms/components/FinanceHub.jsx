import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, LineChart, Line } from 'recharts';
import { useResponsive } from '../hooks/useResponsive';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNotifications } from '../context/NotificationsContext';
import { 
  FiHome, FiUsers, FiClipboard, FiCheckCircle, FiBarChart2, FiCalendar, FiBox, FiMessageSquare, FiLogOut, FiMoon, FiSun, FiSearch, FiBell, FiSettings, FiLayout, FiPlus, FiMenu, FiX,
  FiBriefcase, FiCamera, FiTrendingUp, FiCpu, FiFileText, FiShield, FiZap, FiGitBranch, FiClock, FiDollarSign, FiAward, FiMic, FiBook, FiUserPlus, FiDatabase, FiPieChart, FiUserCheck, FiTarget, FiSmartphone, FiGlobe, FiShare2, FiStar, FiFilter, FiDownload, FiEye, FiTrash2, FiEdit3, FiCheck, FiAlertCircle
} from 'react-icons/fi';

// ==========================================
// PART 1 — GLOBAL UTILITIES & CONSTANTS
// ==========================================
const fmt = (n) => `₹${Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—';
const today = () => new Date().toLocaleDateString('en-CA'); 

const INVOICE_STATUS = {
  draft:     { label: 'Draft',     color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
  sent:      { label: 'Sent',      color: '#3b82f6', bg: 'rgba(59,130,246,0.12)'  },
  paid:      { label: 'Paid',      color: '#10b981', bg: 'rgba(16,185,129,0.12)'  },
  overdue:   { label: 'Overdue',   color: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
  cancelled: { label: 'Cancelled', color: '#9ca3af', bg: 'rgba(156,163,175,0.12)' },
  partial:   { label: 'Partial',   color: '#f59e0b', bg: 'rgba(245,158,11,0.12)'  },
};

const EXPENSE_CATEGORIES = [
  'Office Supplies', 'Software & SaaS', 'Travel & Transport', 
  'Meals & Entertainment', 'Utilities', 'Marketing', 'Payroll', 'Other'
];

const EXPENSE_STATUS = {
  pending: { label: 'Pending', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  approved: { label: 'Approved', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  reimbursed: { label: 'Reimbursed', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  rejected: { label: 'Rejected', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' }
};

const nextDocNum = (items, prefix, field='invoiceNumber') => {
  let max = 0;
  items.forEach(i => { 
    const val = i[field] || '';
    const n = parseInt(val.split('-').pop(), 10); 
    if(!isNaN(n) && n > max) max = n; 
  });
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
};

const isInRange = (date, from, to) => {
  if (!date) return false;
  const d = new Date(date);
  if (from && d < new Date(from)) return false;
  if (to && d > new Date(to)) return false;
  return true;
};

const getDateRange = (preset) => {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'week') {
    const start = new Date(now.setDate(now.getDate() - now.getDay())).toISOString().split('T')[0];
    return { from: start, to: today };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    return { from: start, to: today };
  }
  if (preset === 'year') {
    const start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
    return { from: start, to: today };
  }
  return { from: '', to: '' };
};

// This object represents the default state for an invoice, likely used in an InvoiceForm component.
// It has been placed here as a constant, as the original request's placement was syntactically incorrect.
const DEFAULT_INVOICE_STATE = {
  issueDate: today(), 
  dueDate: new Date(Date.now() + 30*86400000).toISOString().split('T')[0],
  paymentTerms: 'Net 30', 
  lineItems: [{ id: Date.now().toString(), description: '', hsn: '', quantity: 1, unitPrice: 0, discountPct: 0, unit: 'pcs' }],
  taxMode: 'none', 
  gstType: 'intrastate', 
  cgstRate: 9, 
  sgstRate: 9, 
  igstRate: 18, 
  paidAmount: 0, // Initialized paidAmount
  paymentHistory: [],
  discountType: 'flat', 
  discountValue: 0, 
  notes: '', 
  customerGST: '', 
  placeOfSupply: '', 
  reverseCharge: false
};

const calcTotals = (lineItems, taxMode, cgstRate, sgstRate, igstRate, discType, discVal) => {
  const subtotal = lineItems.reduce((acc, item) => {
    const itemTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0);
    const itemDisc = itemTotal * ((parseFloat(item.discountPct) || 0) / 100);
    return acc + (itemTotal - itemDisc);
  }, 0);

  const discountAmount = discType === 'pct' ? subtotal * ((parseFloat(discVal) || 0) / 100) : (parseFloat(discVal) || 0);
  const taxableAmount = subtotal - discountAmount;

  let cgstAmount = 0, sgstAmount = 0, igstAmount = 0;
  if (taxMode === 'gst') {
    cgstAmount = taxableAmount * ((parseFloat(cgstRate) || 0) / 100);
    sgstAmount = taxableAmount * ((parseFloat(sgstRate) || 0) / 100);
    igstAmount = taxableAmount * ((parseFloat(igstRate) || 0) / 100);
  }

  const grandTotal = taxableAmount + cgstAmount + sgstAmount + igstAmount;
  return { subtotal, discountAmount, taxableAmount, cgstAmount, sgstAmount, igstAmount, grandTotal };
};

const amountToWords = (n) => {
  if (!n) return 'Zero';
  // Simplified version
  return `INR ${fmt(n).replace('₹','')}`;
};

const getEffectiveStatus = (inv) => {
  if (['paid','cancelled'].includes(inv.status)) return inv.status;
  if (inv.status === 'partial') return 'partial';
  if (inv.dueDate && new Date(inv.dueDate) < new Date()) return 'overdue';
  return inv.status;
};

const getUrgency = (inv) => {
  if (['paid','cancelled'].includes(inv.status)) return null;
  if (!inv.dueDate) return null;
  const days = Math.floor((new Date(inv.dueDate) - new Date(today())) / 86400000);
  if (days < 0) return { level:'critical', text:`${Math.abs(days)}d overdue` };
  if (days <= 3) return { level:'warning', text:`Due in ${days}d` };
  return null;
};

const INDIAN_STATES = ["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];

const DEFAULT_PDF_SETTINGS = {
  template: 'modern',
  accentColor: '#6366f1',
  companyGST: '',
  companyPhone: '',
  companyEmail: '',
  companyWebsite: '',
  showBankDetails: true,
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  accountHolder: '',
  showTerms: true,
  termsAndConditions: '1. Payment is due within 30 days.\n2. Please include invoice number on your check.',
  footerNote: 'Thank you for your business!',
  showSignature: true,
  signatureLabel: 'Authorized Signatory',
  logo: null
};


// ==========================================
// PART 2 — REUSABLE UI COMPONENTS
// ==========================================

class FinanceErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, background: 'var(--surface)', color: 'var(--error)', borderRadius: 24, border: '1.5px solid var(--border)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>⚠️</div>
          <h2 style={{ marginBottom: 12, fontWeight: 900 }}>Module Error</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Something went wrong while rendering this section.</p>
          <pre style={{ fontSize: 11, opacity: 0.7, background: 'rgba(0,0,0,0.1)', padding: 12, borderRadius: 10, overflowX: 'auto', textAlign: 'left' }}>{this.state.error?.toString()}</pre>
          <button onClick={() => window.location.reload()} className="fh-btn fh-btn-primary" style={{ margin: '20px auto' }}>Reload App</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function StatusBadge({ statusMap, status }) {
  const s = statusMap[status] || { label: status, color: '#6b7280', bg: 'rgba(107,114,128,0.1)' };
  return (
    <span style={{ 
      padding: '4px 10px', borderRadius: 20, fontSize: 11, 
      fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5,
      color: s.color, background: s.bg 
    }}>{s.label}</span>
  );
}

function SummaryBar({ items }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
      {items.map((item, i) => (
        <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '16px 20px' }}>
          <div style={{ fontSize: 11, fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>{item.label}</div>
          <div style={{ fontSize: 24, fontWeight: '900', color: item.color || 'var(--text)' }}>{item.value}</div>
          {item.sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{item.sub}</div>}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 24px', background: 'var(--surface)', borderRadius: 24, border: '1px dashed var(--border)' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
      <div style={{ fontSize: 18, fontWeight: '900', marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>{subtitle}</div>
      {action && <button onClick={action.onClick} className="fh-btn fh-btn-primary" style={{ margin: '0 auto' }}>{action.label}</button>}
    </div>
  );
}

function Drawer({ open, onClose, title, children, width = 600 }) {
  if (!open) return null;
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, backdropFilter: 'blur(4px)' }} />
      <div style={{ 
        position: 'fixed', top: 0, right: 0, width: '100%', maxWidth: width, height: '100vh', 
        background: 'var(--bg)', zIndex: 1001, overflowY: 'auto', boxShadow: 'var(--shadow-xl)', 
        display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.3s ease',
        padding: '16px' // Responsive padding for mobile
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: '900' }}>{title}</div>
          <button onClick={onClose} style={{ background: 'var(--surface-2)', border: 'none', borderRadius: 10, cursor: 'pointer', padding: 8 }}>✕</button>
        </div>
        <div style={{ flex: 1, padding: 24 }}>{children}</div>
      </div>
    </>
  );
}

function Modal({ open, onClose, title, children, width = 600 }) {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
       <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }} />
       <div className="scale-in" style={{ 
         position: 'relative', background: 'var(--card-bg)', borderRadius: 24, width: '90%', maxWidth: width, maxHeight: '90vh', 
         overflowY: 'auto', boxShadow: 'var(--shadow-xl)', border: '1.5px solid var(--modal-border)'
       }}>
          {title && (
            <div style={{ padding: '20px 24px', borderBottom: '1.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: '900' }}>{title}</div>
              <button onClick={onClose} style={{ background: 'var(--surface-2)', border: 'none', borderRadius: 10, cursor: 'pointer', padding: 8 }}>✕</button>
            </div>
          )}
          <div style={{ padding: 24 }}>{children}</div>
       </div>
    </div>
  );
}

const inputStyle = { background: 'var(--surface)', border: '1.5px solid var(--border)', borderRadius: 10, padding: '10px 14px', color: 'var(--text)', fontSize: 14, width: '100%', outline: 'none' };
const labelStyle = { fontSize: 12, fontWeight: '800', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, display: 'block' };

function DateRangeFilter({ preset, onPresetChange, customFrom, customTo, onCustomChange, layout }) {
  const presets = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
    { id: 'year', label: 'Year' },
    { id: 'custom', label: 'Custom' },
    { id: 'all', label: 'All' }
  ];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
        {presets.map(p => (
          <button key={p.id} onClick={() => onPresetChange(p.id)} style={{
            padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
            background: preset === p.id ? 'var(--accent)' : 'transparent',
            color: preset === p.id ? '#fff' : 'var(--text-muted)'
          }}>{p.label}</button>
        ))}
      </div>
      {preset === 'custom' && (
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <input type="date" className="fh-input" value={customFrom} onChange={e=>onCustomChange('from', e.target.value)} style={{ width: 140 }} />
          <span style={{ color:'var(--text-muted)' }}>→</span>
          <input type="date" className="fh-input" value={customTo} onChange={e=>onCustomChange('to', e.target.value)} style={{ width: 140 }} />
        </div>
      )}
    </div>
  );
}

function TaxToggle({ taxMode, onChange }) {
  return (
    <div style={{ display: 'flex', background: 'var(--surface-2)', padding: 4, borderRadius: 10, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button onClick={() => onChange('none')} style={{ padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 11, fontWeight: 800, background: taxMode === 'none' ? 'var(--bg)' : 'transparent', color: taxMode === 'none' ? 'var(--text)' : 'var(--text-muted)' }}>No Tax</button>
      <button onClick={() => onChange('gst')} style={{ padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 11, fontWeight: 800, background: taxMode === 'gst' ? 'var(--bg)' : 'transparent', color: taxMode === 'gst' ? 'var(--text)' : 'var(--text-muted)' }}>GST</button>
    </div>
  );
}

function LineItemsTable({ items, onChange, onAdd, onRemove }) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: 16, border: '1.5px solid var(--border)', background: 'var(--surface)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: 'var(--surface-2)', textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5 }}>
            <th style={{ padding: 12, textAlign: 'left', color: 'var(--text-muted)' }}>Description</th>
            <th style={{ padding: 12, textAlign: 'center', width: 100, color: 'var(--text-muted)' }}>HSN</th>
            <th style={{ padding: 12, textAlign: 'center', width: 80, color: 'var(--text-muted)' }}>Qty</th>
            <th style={{ padding: 12, textAlign: 'right', width: 120, color: 'var(--text-muted)' }}>Rate</th>
            <th style={{ padding: 12, textAlign: 'center', width: 80, color: 'var(--text-muted)' }}>Disc%</th>
            <th style={{ padding: 12, textAlign: 'right', width: 120, color: 'var(--text-muted)' }}>Total</th>
            <th style={{ padding: 12, textAlign: 'center', width: 50 }}></th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => {
            const rowTotal = Number(item.quantity || 0) * Number(item.unitPrice || 0) * (1 - (Number(item.discountPct || 0) / 100));
            return (
              <tr key={item.id} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: 8 }}><input className="fh-input" value={item.description} onChange={e=>onChange(item.id, 'description', e.target.value)} placeholder="Item description..." /></td>
                <td style={{ padding: 8 }}><input className="fh-input" value={item.hsn} onChange={e=>onChange(item.id, 'hsn', e.target.value)} style={{ textAlign: 'center' }} /></td>
                <td style={{ padding: 8 }}><input className="fh-input" type="number" value={item.quantity} onChange={e=>onChange(item.id, 'quantity', e.target.value)} style={{ textAlign: 'center' }} /></td>
                <td style={{ padding: 8 }}><input className="fh-input" type="number" value={item.unitPrice} onChange={e=>onChange(item.id, 'unitPrice', e.target.value)} style={{ textAlign: 'right' }} /></td>
                <td style={{ padding: 8 }}><input className="fh-input" type="number" value={item.discountPct} onChange={e=>onChange(item.id, 'discountPct', e.target.value)} style={{ textAlign: 'center' }} /></td>
                <td style={{ padding: 12, textAlign: 'right', fontWeight: 800 }}>{fmt(rowTotal)}</td>
                <td style={{ padding: 8 }}><button onClick={() => onRemove(item.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>✕</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button onClick={onAdd} style={{ width: '100%', padding: 12, background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 800, cursor: 'pointer', borderTop: '1px dashed var(--border)' }}>+ Add Item</button>
    </div>
  );
}

function TotalsBlock({ totals, taxMode, gstType, cgstRate, sgstRate, igstRate }) {
  const row = (label, val, color) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 14 }}>
      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
      <span style={{ fontWeight: 800, color }}>{val}</span>
    </div>
  );
  return (
    <div style={{ background: 'var(--surface)', padding: 24, borderRadius: 20, border: '1.5px solid var(--border)' }}>
      {row('Subtotal', fmt(totals.subtotal))}
      {totals.discountAmount > 0 && row('Discount', `-${fmt(totals.discountAmount)}`, '#ef4444')}
      {taxMode === 'gst' && (
        <div style={{ margin: '8px 0', padding: '8px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
          {gstType === 'intrastate' ? (
            <>
              {row(`CGST (${cgstRate}%)`, fmt(totals.cgstAmount))}
              {row(`SGST (${sgstRate}%)`, fmt(totals.sgstAmount))}
            </>
          ) : (
            row(`IGST (${igstRate}%)`, fmt(totals.igstAmount))
          )}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '2px solid var(--accent)' }}>
        <span style={{ fontSize: 18, fontWeight: 900 }}>Total Amount</span>
        <span style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)' }}>{fmt(totals.grandTotal)}</span>
      </div>
    </div>
  );
}

function InvoiceForm({ invoice, clients, projects, onSave, onDelete, onClose, currentUser, addToast, nextNum, handlePreviewAndDownload, pdfLoading, settings }) {
  const [form, setForm] = useState(invoice || { ...DEFAULT_INVOICE_STATE, invoiceNumber: nextNum() });
  const [loading, setLoading] = useState(false);

  const totals = useMemo(() => calcTotals(form.lineItems, form.taxMode, form.cgstRate, form.sgstRate, form.igstRate, form.discountType, form.discountValue), [form]);

  const handleSave = async (status) => {
    if (!form.clientId) return addToast('Select a client', 'error');
    if (!form.invoiceNumber || form.invoiceNumber.trim() === '') {
      return addToast('Please enter an invoice number.', 'error');
    }
    if (!form.lineItems || form.lineItems.length === 0) {
      return addToast('Please add at least one line item.', 'error');
    }
    const hasInvalidAmount = form.lineItems.some(
      item => isNaN(parseFloat(item.unitPrice)) || parseFloat(item.unitPrice) < 0 ||
              isNaN(parseFloat(item.quantity)) || parseFloat(item.quantity) <= 0
    );
    if (hasInvalidAmount) {
      return addToast('All line items must have a positive quantity and unit price.', 'error');
    }
    try {
      setLoading(true);
      await onSave({ ...form, ...totals, status });
      onClose();
    } catch (e) { addToast(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
          <label style={labelStyle}>Client</label>
          <select className="fh-input" style={inputStyle} value={form.clientId} onChange={e=>setForm({...form, clientId:e.target.value})}>
            <option value="">-- Select Client --</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
          <label style={labelStyle}>Invoice Number</label>
          <input className="fh-input" style={inputStyle} value={form.invoiceNumber} onChange={e=>setForm({...form, invoiceNumber:e.target.value})} />
        </div>
      </div>
      
      <LineItemsTable 
        items={form.lineItems} 
        onChange={(id, k, v) => setForm(f => ({ ...f, lineItems: f.lineItems.map(li => li.id === id ? { ...li, [k]: v } : li) }))}
        onAdd={() => setForm(f => ({ ...f, lineItems: [...f.lineItems, { id: Date.now().toString(), description: '', hsn: '', quantity: 1, unitPrice: 0, discountPct: 0, unit: 'pcs' }] }))}
        onRemove={(id) => setForm(f => ({ ...f, lineItems: f.lineItems.filter(li => li.id !== id) }))}
      />

      <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:40 }}>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
           <TaxToggle taxMode={form.taxMode} onChange={v => setForm({...form, taxMode:v})} />
           <textarea className="fh-input" style={{ ...inputStyle, height: 120 }} placeholder="Notes..." value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} />
        </div>
        <TotalsBlock totals={totals} taxMode={form.taxMode} gstType={form.gstType} cgstRate={form.cgstRate} sgstRate={form.sgstRate} igstRate={form.igstRate} />
      </div>

      <div style={{ display:'flex', gap:12, marginTop:20 }}>
        <button disabled={loading} onClick={() => handleSave('sent')} className="fh-btn fh-btn-primary" style={{ flex: 1 }}>🚀 Save & Send</button>
        <button disabled={loading} onClick={() => handleSave('draft')} className="fh-btn fh-btn-secondary">Save Draft</button>
      </div>
    </div>
  );
}

function PaymentEntryModal({ open, onClose, invoice, onSave }) {
  const [amount, setAmount] = useState(invoice ? (invoice.grandTotal - (invoice.paidAmount || 0)) : 0);
  const [method, setMethod] = useState('Bank Transfer');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');

  if (!open || !invoice) return null;

  return (
    <Modal open={open} onClose={onClose} title={`Record Payment: ${invoice.invoiceNumber}`} width={450}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 800 }}>DUE AMOUNT</span>
            <span style={{ fontSize: 14, fontWeight: 900, color: 'var(--accent)' }}>{fmt(invoice.grandTotal - (invoice.paidAmount || 0))}</span>
          </div>
        </div>
        
        <div className="form-group">
          <label style={labelStyle}>Amount Collected</label>
          <input type="number" className="fh-input" value={amount} onChange={e => setAmount(Number(e.target.value))} />
        </div>

        <div className="form-group">
          <label style={labelStyle}>Payment Method</label>
          <select className="fh-input" value={method} onChange={e => setMethod(e.target.value)}>
            <option>Bank Transfer</option>
            <option>Cash</option>
            <option>UPI / GPay</option>
            <option>Cheque</option>
          </select>
        </div>

        <div className="form-group">
          <label style={labelStyle}>Payment Date</label>
          <input type="date" className="fh-input" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        <div className="form-group">
          <label style={labelStyle}>Notes (Optional)</label>
          <input className="fh-input" value={note} onChange={e => setNote(e.target.value)} placeholder="Ref number, etc." />
        </div>

        <button 
          onClick={() => onSave({ amount, method, date, note })} 
          className="fh-btn fh-btn-primary" 
          style={{ width: '100%', marginTop: 8 }}
        >Confirm Payment Entry</button>
      </div>
    </Modal>
  );
}

function InvoiceDetailsModal({ open, onClose, invoice, onUpdate, onPrint, isDark, settings, clients, projects }) {
  const [showPayment, setShowPayment] = useState(false);
  const client = (clients || []).find(c => c.id === invoice?.clientId) || { name: invoice?.clientName };

  if (!open || !invoice) return null;

  const handleRecordPayment = async (payData) => {
    const newPaidAmount = (invoice.paidAmount || 0) + payData.amount;
    let newStatus = invoice.status;
    if (newPaidAmount >= invoice.grandTotal) newStatus = 'paid';
    else if (newPaidAmount > 0) newStatus = 'partial';

    const paymentLog = {
      ...payData,
      id: "PAY-" + Date.now(),
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      createdAt: new Date().toISOString()
    };

    const history = [...(invoice.paymentHistory || []), paymentLog];
    await onUpdate(invoice.id, { 
      paidAmount: newPaidAmount, 
      status: newStatus,
      paymentHistory: history
    });
    setShowPayment(false);
  };

  return (
    <Modal open={open} onClose={onClose} title={invoice.invoiceNumber} width={800}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 32 }}>
        <div>
           <div style={{ marginBottom: 24 }}>
              <StatusBadge statusMap={INVOICE_STATUS} status={getEffectiveStatus(invoice)} />
              <h2 style={{ fontSize: 24, fontWeight: 900, marginTop: 8 }}>{client.name}</h2>
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Issued on {fmtDate(invoice.issueDate)} • Due on {fmtDate(invoice.dueDate)}</div>
           </div>

           <div style={{ marginBottom: 32 }}>
              <label style={labelStyle}>Line Items</label>
              <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 12, textAlign: 'left' }}>Description</th>
                    <th style={{ padding: 12, textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lineItems.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: 12 }}>{item.description} (x{item.quantity})</td>
                      <td style={{ padding: 12, textAlign: 'right', fontWeight: 700 }}>{fmt(item.unitPrice * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
           </div>

           <div>
              <label style={labelStyle}>Payment History</label>
              {!invoice.paymentHistory?.length ? (
                <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--surface-2)', borderRadius: 12 }}>No payments recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {invoice.paymentHistory.map((p, i) => (
                     <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--surface-2)', borderRadius: 12, fontSize: 13 }}>
                        <div><span style={{ fontWeight: 800 }}>{fmt(p.amount)}</span> via {p.method}</div>
                        <div style={{ color: 'var(--text-muted)' }}>{fmtDate(p.date)}</div>
                     </div>
                   ))}
                </div>
              )}
           </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
           <div style={{ background: 'var(--surface)', padding: 20, borderRadius: 20, border: '1.5px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 12 }}>FINANCIAL SUMMARY</div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Amount</div>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{fmt(invoice.grandTotal)}</div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Paid to Date</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>{fmt(invoice.paidAmount || 0)}</div>
              </div>
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Balance Due</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#ef4444' }}>{fmt(invoice.grandTotal - (invoice.paidAmount || 0))}</div>
              </div>
           </div>

           <button onClick={() => setShowPayment(true)} className="fh-btn fh-btn-primary" style={{ width: '100%' }}>Record Payment</button>
           <button onClick={() => onPrint(invoice)} className="fh-btn fh-btn-secondary" style={{ width: '100%' }}>Print Invoice</button>
           <button disabled onClick={() => alert('Editing coming soon')} className="fh-btn fh-btn-secondary" style={{ width: '100%', opacity: 0.5 }}>Edit Invoice</button>
        </div>
      </div>

      <PaymentEntryModal 
        open={showPayment} 
        onClose={() => setShowPayment(false)} 
        invoice={invoice} 
        onSave={handleRecordPayment} 
      />
    </Modal>
  );
}



// ==========================================
// PART 4 — SALES MODULE
// ==========================================

function SalesModule({ handlePreviewAndDownload, pdfLoading }) {
  const { currentUser, settings } = useApp();
  const { invoices, clients, projects, invoiceLimit, setInvoiceLimit } = useData();
  const { 
    createInvoice: onCreateInvoice, 
    updateInvoice: onUpdateInvoice, 
    deleteInvoice: onDeleteInvoice
  } = useActions();
  const loadMoreInvoices = () => setInvoiceLimit(prev => prev + 50);
  const { addToast } = useNotifications();
  const layout = useResponsive();

  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  
  // Date Filter State
  const [datePreset, setDatePreset] = useState('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo]     = useState('');
  
  const dateRange = useMemo(() => {
    if (datePreset === 'custom') return { from: customFrom, to: customTo };
    return getDateRange(datePreset) || { from:'', to:'' };
  }, [datePreset, customFrom, customTo]);

  const processedInvoices = useMemo(() => {
    return (invoices || []).map(inv => ({
      ...inv,
      uiStatus: getEffectiveStatus(inv),
      urgency: getUrgency(inv)
    }));
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    let res = processedInvoices.filter(inv => isInRange(inv.issueDate, dateRange.from, dateRange.to));
    
    if (activeFilter !== 'all') res = res.filter(i => i.uiStatus === activeFilter);
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(i => 
        (i.invoiceNumber||'').toLowerCase().includes(q) || 
        (i.clientName||'').toLowerCase().includes(q) || 
        fmt(i.grandTotal).includes(q)
      );
    }
    
    res.sort((a,b) => {
      if (sort === 'newest') return new Date(b.issueDate) - new Date(a.issueDate);
      if (sort === 'oldest') return new Date(a.issueDate) - new Date(b.issueDate);
      if (sort === 'high') return b.grandTotal - a.grandTotal;
      if (sort === 'low') return a.grandTotal - b.grandTotal;
      return 0;
    });
    return res;
  }, [processedInvoices, activeFilter, search, sort, dateRange]);

  const stats = useMemo(() => {
    const s = { total: 0, paid: 0, outstanding: 0, overdue: 0, count: 0 };
    (processedInvoices || []).forEach(inv => {
      s.total += inv.grandTotal;
      if (inv.status === 'paid') s.paid += inv.grandTotal;
      else if (['sent', 'partial', 'overdue'].includes(inv.uiStatus)) {
        s.outstanding += (inv.grandTotal - (inv.paidAmount || 0));
        if (inv.uiStatus === 'overdue') s.overdue += (inv.grandTotal - (inv.paidAmount || 0));
      }
      s.count++;
    });
    return s;
  }, [processedInvoices]);

  const handleCreate = async (data) => {
    const client = (clients || []).find(c => c.id === data.clientId);
    await onCreateInvoice({
      ...data,
      clientName: client?.name || 'Unknown',
      createdAt: new Date().toISOString(),
      paidAmount: 0
    });
    addToast('Invoice created!');
    setShowCreate(false);
  };

  const selectedInv = processedInvoices.find(i => i.id === selectedId);

  return (
    <div style={{ animation: 'fade-in 0.3s ease' }}>
      <SummaryBar items={[
        { label: 'Total Revenue', value: fmt(stats.total), color: 'var(--accent)' },
        { label: 'Unpaid / Outstanding', value: fmt(stats.outstanding), color: '#f59e0b' },
        { label: 'Total Overdue', value: fmt(stats.overdue), color: '#ef4444' },
        { label: 'Collection Rate', value: `${((stats.paid/stats.total)*100 || 0).toFixed(1)}%`, color: '#10b981' },
      ]} />

      {stats.overdue > 0 && (
        <div style={{ 
          background:'rgba(239,68,68,0.1)', border:'1.5px solid rgba(239,68,68,0.2)', 
          borderRadius:16, padding:'14px 20px', marginBottom:20, display:'flex', 
          justifyContent:'space-between', alignItems:'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
            <span style={{ fontWeight: 800, color: '#ef4444' }}>
              Attention Needed: {fmt(stats.overdue)} is currently overdue.
            </span>
          </div>
          <button onClick={() => setActiveFilter('overdue')} className="fh-btn" style={{ background: '#ef4444', color: '#fff' }}>View Overdue</button>
        </div>
      )}

      <div style={{ marginBottom: 24 }}>
        <DateRangeFilter 
          preset={datePreset} onPresetChange={setDatePreset}
          customFrom={customFrom} customTo={customTo} onCustomChange={(k,v) => k==='from' ? setCustomFrom(v) : setCustomTo(v)}
        />
        
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 2, background: 'var(--surface)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
            {['all','draft','sent','paid','overdue','cancelled'].map(f => (
              <button key={f} onClick={() => setActiveFilter(f)} style={{
                padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                background: activeFilter === f ? 'var(--accent)' : 'transparent',
                color: activeFilter === f ? '#fff' : 'var(--text-muted)'
              }}>{f}</button>
            ))}
          </div>
          
          <div style={{ flex: 1, position: 'relative' }}>
            <input placeholder="Search invoices..." value={search} onChange={e=>setSearch(e.target.value)} className="fh-input" style={{ ...inputStyle, paddingLeft: 40 }} />
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
          </div>

          <button onClick={() => setShowCreate(true)} className="fh-btn fh-btn-primary">+ New Invoice</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: layout.isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
        {filteredInvoices.map(inv => (
          <div key={inv.id} onClick={() => setSelectedId(inv.id)} className="fh-card-hover" style={{ 
            background: 'var(--surface)', borderRadius: 20, border: selectedId === inv.id ? '2px solid var(--accent)' : '1.5px solid var(--border)', padding: 20, cursor: 'pointer'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text-muted)' }}>{inv.invoiceNumber}</span>
              <StatusBadge statusMap={INVOICE_STATUS} status={inv.uiStatus} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 4 }}>{inv.clientName}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
               <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)' }}>{fmt(inv.grandTotal)}</div>
               <button onClick={(e) => { e.stopPropagation(); handlePreviewAndDownload('invoice', inv, true); }} className="fh-btn fh-btn-secondary" style={{ padding: '8px 12px' }}>📄</button>
            </div>
          </div>
        ))}
      </div>

      { (invoices || []).length >= (invoiceLimit || 50) && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32, marginBottom: 40 }}>
          <button 
            onClick={loadMoreInvoices}
            className="fh-btn fh-btn-secondary"
            style={{ padding: '10px 32px', fontWeight: 800 }}
          >
            Load 50 More Invoices
          </button>
        </div>
      )}

      <Drawer open={showCreate} title="Create New Invoice" onClose={() => setShowCreate(false)} width={900}>
         <InvoiceForm 
            clients={clients} projects={projects} 
            onSave={handleCreate} onClose={() => setShowCreate(false)} 
            currentUser={currentUser} addToast={addToast} 
            nextNum={() => nextDocNum(invoices, 'INV')}
            settings={settings}
         />
      </Drawer>

      <InvoiceDetailsModal 
        open={!!selectedId} 
        onClose={() => setSelectedId(null)} 
        invoice={selectedInv} 
        onUpdate={onUpdateInvoice}
        onPrint={(inv) => handlePreviewAndDownload('invoice', inv, true)}
        isDark={true}
        settings={settings}
        clients={clients}
        projects={projects}
      />
    </div>
  );
}

// ==========================================
// PART 5 — PDF ENGINE
// ==========================================

function PDFDocument({ type, data, settings, clients }) {
  const pdf = settings?.pdf || DEFAULT_PDF_SETTINGS;
  const accent = pdf.accentColor || '#6366f1';
  const party = clients?.find(c => c.id === data.clientId) || { name: data.clientName };

  return (
    <div id="pdf-doc" style={{ backgroundColor: '#fff', color: '#111', padding: 60, width: 800, minHeight: 1100, fontFamily: 'Arial' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${accent}`, paddingBottom: 20, marginBottom: 40 }}>
         <div>
            <div style={{ fontSize: 32, fontWeight: 900, color: accent }}>{settings?.companyName || 'QMEX'}</div>
            <div style={{ fontSize: 12, color: '#666' }}>{pdf.companyEmail}</div>
         </div>
         <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{type === 'purchase' ? 'PURCHASE ORDER' : 'INVOICE'}</div>
            <div style={{ fontWeight: 700 }}>{data.invoiceNumber}</div>
         </div>
      </div>
      <div style={{ marginBottom: 40 }}>
         <div style={{ fontSize: 12, color: '#666', textTransform: 'uppercase', fontWeight: 800 }}>{type === 'purchase' ? 'Vendor:' : 'Bill To:'}</div>
         <div style={{ fontSize: 18, fontWeight: 900 }}>{party.name}</div>
         <div style={{ fontSize: 14 }}>{party.address || 'India'}</div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
         <thead>
            <tr style={{ background: '#f3f4f6' }}>
               <th style={{ padding: 12, textAlign: 'left' }}>Description</th>
               <th style={{ padding: 12, textAlign: 'right' }}>Amount</th>
            </tr>
         </thead>
         <tbody>
            {data.lineItems?.map((item, i) => (
               <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: 12 }}>{item.description}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{fmt(item.unitPrice * item.quantity)}</td>
               </tr>
            ))}
         </tbody>
      </table>
      <div style={{ marginTop: 40, marginLeft: 'auto', width: 280 }}>
         <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eee' }}>
            <span style={{ color: '#666' }}>Subtotal:</span>
            <span>{fmt(data.taxableAmount || data.grandTotal)}</span>
         </div>
         {data.paidAmount > 0 && (
           <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eee', color: '#10b981', fontWeight: 700 }}>
              <span>Paid to Date:</span>
              <span>{fmt(data.paidAmount)}</span>
           </div>
         )}
         <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 900, borderTop: `2px solid ${accent}`, paddingTop: 12, marginTop: 8 }}>
            <span>{data.paidAmount >= data.grandTotal ? 'TOTAL PAID:' : 'BALANCE DUE:'}</span>
            <span style={{ color: data.paidAmount >= data.grandTotal ? '#10b981' : accent }}>
              {fmt(data.grandTotal - (data.paidAmount || 0))}
            </span>
         </div>
      </div>

      {data.status === 'paid' && (
        <div style={{ 
          marginTop: 60, border: '4px solid #10b981', color: '#10b981', 
          padding: '10px 20px', fontSize: 24, fontWeight: 900, width: 'fit-content',
          transform: 'rotate(-10deg)', opacity: 0.8, borderRadius: 8
        }}>PAID IN FULL</div>
      )}
    </div>
  );
}

function PDFPreviewModal({ open, onClose, onDownload, type, data, settings, clients, isLoading }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title="PDF Preview" width={900}>
       <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
          <div style={{ border: '1px solid #ccc', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
             <PDFDocument type={type} data={data} settings={settings} clients={clients} />
          </div>
          <button onClick={onDownload} className="fh-btn fh-btn-primary" style={{ width: '100%' }}>
             {isLoading ? 'Generating...' : 'Download PDF'}
          </button>
       </div>
    </Modal>
  );
}


// ==========================================
// PART 3 — MAIN HUB
// ==========================================

// ==========================================
// PART 4B — PURCHASES MODULE
// ==========================================

function PurchaseForm({ purchase, vendors, projects, onSave, onDelete, onClose, currentUser, addToast, nextNum, handlePreviewAndDownload, pdfLoading, settings }) {
  const [form, setForm] = useState(purchase || { ...DEFAULT_INVOICE_STATE, invoiceNumber: nextNum() });
  const [loading, setLoading] = useState(false);

  const totals = useMemo(() => calcTotals(form.lineItems, form.taxMode, form.cgstRate, form.sgstRate, form.igstRate, form.discountType, form.discountValue), [form]);

  const handleSave = async (status) => {
    if (!form.clientId) return addToast('Select a vendor', 'error');
    try {
      setLoading(true);
      await onSave({ ...form, ...totals, status });
      onClose();
    } catch (e) { addToast(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
          <label style={labelStyle}>Vendor</label>
          <select className="fh-input" style={inputStyle} value={form.clientId} onChange={e=>setForm({...form, clientId:e.target.value})}>
            <option value="">-- Select Vendor --</option>
            {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
          <label style={labelStyle}>PO / Bill Number</label>
          <input className="fh-input" style={inputStyle} value={form.invoiceNumber} onChange={e=>setForm({...form, invoiceNumber:e.target.value})} />
        </div>
      </div>
      
      <LineItemsTable 
        items={form.lineItems} 
        onChange={(id, k, v) => setForm(f => ({ ...f, lineItems: f.lineItems.map(li => li.id === id ? { ...li, [k]: v } : li) }))}
        onAdd={() => setForm(f => ({ ...f, lineItems: [...f.lineItems, { id: Date.now().toString(), description: '', hsn: '', quantity: 1, unitPrice: 0, discountPct: 0, unit: 'pcs' }] }))}
        onRemove={(id) => setForm(f => ({ ...f, lineItems: f.lineItems.filter(li => li.id !== id) }))}
      />

      <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:40 }}>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
           <TaxToggle taxMode={form.taxMode} onChange={v => setForm({...form, taxMode:v})} />
           <textarea className="fh-input" style={{ ...inputStyle, height: 120 }} placeholder="Notes..." value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} />
        </div>
        <TotalsBlock totals={totals} taxMode={form.taxMode} gstType={form.gstType} cgstRate={form.cgstRate} sgstRate={form.sgstRate} igstRate={form.igstRate} />
      </div>

      <div style={{ display:'flex', gap:12, marginTop:20 }}>
        <button disabled={loading} onClick={() => handleSave('sent')} className="fh-btn fh-btn-primary" style={{ flex: 1 }}>🚀 Save Purchase Order</button>
        <button disabled={loading} onClick={() => handleSave('draft')} className="fh-btn fh-btn-secondary">Save Draft</button>
      </div>
    </div>
  );
}

function PurchaseDetailsModal({ open, onClose, purchase, onUpdate, onPrint, isDark, settings, vendors, projects }) {
  const [showPayment, setShowPayment] = useState(false);
  const vendor = (vendors || []).find(v => v.id === purchase?.clientId) || { name: purchase?.clientName };

  if (!open || !purchase) return null;

  const handleRecordPayment = async (payData) => {
    const newPaidAmount = (purchase.paidAmount || 0) + payData.amount;
    let newStatus = purchase.status;
    if (newPaidAmount >= purchase.grandTotal) newStatus = 'paid';
    else if (newPaidAmount > 0) newStatus = 'partial';

    const paymentLog = {
      ...payData,
      id: "PAYOUT-" + Date.now(),
      invoiceId: purchase.id,
      invoiceNumber: purchase.invoiceNumber,
      createdAt: new Date().toISOString()
    };

    const history = [...(purchase.paymentHistory || []), paymentLog];
    await onUpdate(purchase.id, { 
      paidAmount: newPaidAmount, 
      status: newStatus,
      paymentHistory: history
    });
    setShowPayment(false);
  };

  return (
    <Modal open={open} onClose={onClose} title={`PO: ${purchase.invoiceNumber}`} width={800}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 32 }}>
        <div>
           <div style={{ marginBottom: 24 }}>
              <StatusBadge statusMap={INVOICE_STATUS} status={getEffectiveStatus(purchase)} />
              <h2 style={{ fontSize: 24, fontWeight: 900, marginTop: 8 }}>{vendor.name}</h2>
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Issued on {fmtDate(purchase.issueDate)} • Due on {fmtDate(purchase.dueDate)}</div>
           </div>

           <div style={{ marginBottom: 32 }}>
              <label style={labelStyle}>Line Items</label>
              <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 12, textAlign: 'left' }}>Description</th>
                    <th style={{ padding: 12, textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {purchase.lineItems.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: 12 }}>{item.description} (x{item.quantity})</td>
                      <td style={{ padding: 12, textAlign: 'right', fontWeight: 700 }}>{fmt(item.unitPrice * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
           </div>

           <div>
              <label style={labelStyle}>Payment History</label>
              {!purchase.paymentHistory?.length ? (
                <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--surface-2)', borderRadius: 12 }}>No payments recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {purchase.paymentHistory.map((p, i) => (
                     <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--surface-2)', borderRadius: 12, fontSize: 13 }}>
                        <div><span style={{ fontWeight: 800 }}>{fmt(p.amount)}</span> via {p.method}</div>
                        <div style={{ color: 'var(--text-muted)' }}>{fmtDate(p.date)}</div>
                     </div>
                   ))}
                </div>
              )}
           </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
           <div style={{ background: 'var(--surface)', padding: 20, borderRadius: 20, border: '1.5px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 12 }}>FINANCIAL SUMMARY</div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Amount Due</div>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{fmt(purchase.grandTotal)}</div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Paid to Vendor</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>{fmt(purchase.paidAmount || 0)}</div>
              </div>
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Balance Remaining</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#ef4444' }}>{fmt(purchase.grandTotal - (purchase.paidAmount || 0))}</div>
              </div>
           </div>

           <button onClick={() => setShowPayment(true)} className="fh-btn fh-btn-primary" style={{ width: '100%' }}>Record Payment</button>
           <button onClick={() => onPrint(purchase)} className="fh-btn fh-btn-secondary" style={{ width: '100%' }}>Print PO</button>
        </div>
      </div>

      <PaymentEntryModal open={showPayment} onClose={() => setShowPayment(false)} invoice={purchase} onSave={handleRecordPayment} />
    </Modal>
  );
}

function PurchasesModule({ handlePreviewAndDownload, pdfLoading }) {
  const { currentUser, settings } = useApp();
  const { purchases, vendors, projects } = useData();
  const { onCreatePurchase, updatePurchase: onUpdatePurchase, deletePurchase: onDeletePurchase } = useActions();
  const { addToast } = useNotifications();
  const layout = useResponsive();
  
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  
  const [datePreset, setDatePreset] = useState('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo]     = useState('');
  
  const dateRange = useMemo(() => {
    if (datePreset === 'custom') return { from: customFrom, to: customTo };
    return getDateRange(datePreset) || { from:'', to:'' };
  }, [datePreset, customFrom, customTo]);

  const processedPurchases = useMemo(() => {
    return purchases.map(pur => ({ ...pur, uiStatus: getEffectiveStatus(pur), urgency: getUrgency(pur) }));
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    let res = processedPurchases.filter(pur => isInRange(pur.issueDate, dateRange.from, dateRange.to));
    if (activeFilter !== 'all') res = res.filter(i => i.uiStatus === activeFilter);
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(i => (i.invoiceNumber||'').toLowerCase().includes(q) || (i.clientName||'').toLowerCase().includes(q) || fmt(i.grandTotal).includes(q));
    }
    res.sort((a,b) => {
      if (sort === 'newest') return new Date(b.issueDate) - new Date(a.issueDate);
      if (sort === 'oldest') return new Date(a.issueDate) - new Date(b.issueDate);
      if (sort === 'high') return b.grandTotal - a.grandTotal;
      if (sort === 'low') return a.grandTotal - b.grandTotal;
      return 0;
    });
    return res;
  }, [processedPurchases, activeFilter, search, sort, dateRange]);

  const stats = useMemo(() => {
    const s = { total: 0, paid: 0, outstanding: 0, overdue: 0, count: 0 };
    processedPurchases.forEach(pur => {
      s.total += pur.grandTotal;
      if (pur.status === 'paid') s.paid += pur.grandTotal;
      else if (['sent', 'partial', 'overdue'].includes(pur.uiStatus)) {
        s.outstanding += (pur.grandTotal - (pur.paidAmount || 0));
        if (pur.uiStatus === 'overdue') s.overdue += (pur.grandTotal - (pur.paidAmount || 0));
      }
      s.count++;
    });
    return s;
  }, [processedPurchases]);

  const handleCreate = async (data) => {
    const vendor = (vendors || []).find(v => v.id === data.clientId);
    await onCreatePurchase({
      ...data, clientName: vendor?.name || 'Unknown', createdAt: new Date().toISOString(), paidAmount: 0
    });
    addToast('Purchase Order created!');
    setShowCreate(false);
  };

  const selectedPur = processedPurchases.find(i => i.id === selectedId);

  return (
    <div style={{ animation: 'fade-in 0.3s ease' }}>
      <SummaryBar items={[
        { label: 'Total Accounts Payable', value: fmt(stats.total), color: 'var(--accent)' },
        { label: 'Unpaid / Outstanding AP', value: fmt(stats.outstanding), color: '#f59e0b' },
        { label: 'Total Overdue AP', value: fmt(stats.overdue), color: '#ef4444' },
      ]} />

      {stats.overdue > 0 && (
        <div style={{ background:'rgba(239,68,68,0.1)', border:'1.5px solid rgba(239,68,68,0.2)', borderRadius:16, padding:'14px 20px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
            <span style={{ fontWeight: 800, color: '#ef4444' }}>Attention Needed: {fmt(stats.overdue)} is currently overdue payable.</span>
          </div>
          <button onClick={() => setActiveFilter('overdue')} className="fh-btn" style={{ background: '#ef4444', color: '#fff' }}>View Overdue Payable</button>
        </div>
      )}

      <div style={{ marginBottom: 24 }}>
        <DateRangeFilter preset={datePreset} onPresetChange={setDatePreset} customFrom={customFrom} customTo={customTo} onCustomChange={(k,v) => k==='from' ? setCustomFrom(v) : setCustomTo(v)} />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 2, background: 'var(--surface)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
            {['all','draft','sent','paid','overdue','cancelled'].map(f => (
              <button key={f} onClick={() => setActiveFilter(f)} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, background: activeFilter === f ? 'var(--accent)' : 'transparent', color: activeFilter === f ? '#fff' : 'var(--text-muted)' }}>{f}</button>
            ))}
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            <input placeholder="Search purchases..." value={search} onChange={e=>setSearch(e.target.value)} className="fh-input" style={{ ...inputStyle, paddingLeft: 40 }} />
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
          </div>
          <button onClick={() => setShowCreate(true)} className="fh-btn fh-btn-primary">+ New Purchase Order</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: layout.isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
        {filteredPurchases.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontWeight: 600 }}>No purchase orders recorded for this filter.</div>
        )}
        {filteredPurchases.map(pur => (
          <div key={pur.id} onClick={() => setSelectedId(pur.id)} className="fh-card-hover" style={{ background: 'var(--surface)', borderRadius: 20, border: selectedId === pur.id ? '2px solid var(--accent)' : '1.5px solid var(--border)', padding: 20, cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text-muted)' }}>{pur.invoiceNumber}</span>
              <StatusBadge statusMap={INVOICE_STATUS} status={pur.uiStatus} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 4 }}>{pur.clientName}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
               <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)' }}>{fmt(pur.grandTotal)}</div>
               <button onClick={(e) => { e.stopPropagation(); handlePreviewAndDownload('purchase', pur, true); }} className="fh-btn fh-btn-secondary" style={{ padding: '8px 12px' }}>📄</button>
            </div>
          </div>
        ))}
      </div>

      <Drawer open={showCreate} title="Create New Purchase Order" onClose={() => setShowCreate(false)} width={900}>
         <PurchaseForm vendors={vendors} projects={projects} onSave={handleCreate} onClose={() => setShowCreate(false)} currentUser={currentUser} addToast={addToast} nextNum={() => nextDocNum(purchases, 'PO')} settings={settings} />
      </Drawer>

      <PurchaseDetailsModal open={!!selectedId} onClose={() => setSelectedId(null)} purchase={selectedPur} onUpdate={onUpdatePurchase} onPrint={(pur) => handlePreviewAndDownload('purchase', pur, true)} isDark={true} settings={settings} vendors={vendors} projects={projects} />
    </div>
  );
}

// ==========================================
// PART 4C — EXPENSES MODULE
// ==========================================

function ExpenseForm({ expense, onSave, onClose, currentUser, addToast }) {
  const [form, setForm] = useState(expense || {
    description: '', amount: '', category: 'Office Supplies', 
    date: today(), paymentMethod: 'Corporate Card', notes: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSave = async (status) => {
    if (!form.description || !form.amount) return addToast('Description and amount required', 'error');
    try {
      setLoading(true);
      await onSave({ ...form, amount: Number(form.amount), status });
      onClose();
    } catch (e) { addToast(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="form-group">
          <label style={labelStyle}>Description / Merchant*</label>
          <input className="fh-input" style={inputStyle} value={form.description} onChange={e=>setForm({...form, description:e.target.value})} placeholder="e.g. AWS Hosting, Uber..." />
        </div>
        <div className="form-group">
          <label style={labelStyle}>Amount*</label>
          <input type="number" className="fh-input" style={inputStyle} value={form.amount} onChange={e=>setForm({...form, amount:e.target.value})} />
        </div>
      </div>
      
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="form-group">
          <label style={labelStyle}>Category</label>
          <select className="fh-input" style={inputStyle} value={form.category} onChange={e=>setForm({...form, category:e.target.value})}>
            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label style={labelStyle}>Date incurred</label>
          <input type="date" className="fh-input" style={inputStyle} value={form.date} onChange={e=>setForm({...form, date:e.target.value})} />
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="form-group">
          <label style={labelStyle}>Payment Method</label>
          <select className="fh-input" style={inputStyle} value={form.paymentMethod} onChange={e=>setForm({...form, paymentMethod:e.target.value})}>
            <option>Corporate Card</option><option>Out of Pocket (Reimbursable)</option><option>Bank Transfer</option><option>Petty Cash</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label style={labelStyle}>Additional Notes</label>
        <textarea className="fh-input" style={{ ...inputStyle, height: 80 }} value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} />
      </div>

      <div style={{ display:'flex', gap:12, marginTop:10 }}>
        <button disabled={loading} onClick={() => handleSave(form.paymentMethod.includes('Reimbursable') ? 'pending' : 'approved')} className="fh-btn fh-btn-primary" style={{ flex: 1 }}>Submit Expense</button>
      </div>
    </div>
  );
}

function ExpenseDetailsModal({ open, onClose, expense, onApprove, onDelete, currentUser }) {
  if (!open || !expense) return null;

  return (
    <Modal open={open} onClose={onClose} title="Expense Details" width={600}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
         <div>
            <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 4 }}>{expense.description}</div>
            <div style={{ color: 'var(--text-muted)' }}>{fmtDate(expense.date)} • {expense.category}</div>
         </div>
         <StatusBadge statusMap={EXPENSE_STATUS} status={expense.status} />
      </div>

      <div style={{ background: 'var(--surface-2)', padding: 20, borderRadius: 16, marginBottom: 24 }}>
         <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 800, marginBottom: 4 }}>AMOUNT</div>
         <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--accent)' }}>{fmt(expense.amount)}</div>
         <div style={{ fontSize: 13, marginTop: 8 }}><strong>Method:</strong> {expense.paymentMethod}</div>
         {expense.notes && <div style={{ fontSize: 13, marginTop: 4 }}><strong>Notes:</strong> {expense.notes}</div>}
         <div style={{ fontSize: 13, marginTop: 4 }}><strong>Submitted By:</strong> {expense.submittedByName || 'Unknown'}</div>
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
         {expense.status === 'pending' && currentUser?.role !== 'employee' && (
           <button onClick={() => { onApprove(expense.id); onClose(); }} className="fh-btn fh-btn-primary" style={{ flex: 1 }}>✅ Approve</button>
         )}
         {(currentUser?.role === 'admin' || currentUser?.role === 'owner' || expense.submittedBy === currentUser?.id) && (
           <button onClick={() => { if(window.confirm('Delete this expense?')) { onDelete(expense.id); onClose(); } }} className="fh-btn" style={{ flex: 1, background: 'var(--error)', color: '#fff' }}>🗑️ Delete</button>
         )}
      </div>
    </Modal>
  );
}

function ExpensesModule() {
  const { currentUser } = useApp();
  const { expenses, finance } = useData();
  const { createExpense: onCreateExpense, updateExpense: onUpdateExpense, deleteExpense: onDeleteExpense, approveExpense: onApproveExpense } = useActions();
  const { addToast } = useNotifications();
  const layout = useResponsive();
  
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [datePreset, setDatePreset] = useState('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo]     = useState('');

  const dateRange = useMemo(() => {
    if (datePreset === 'custom') return { from: customFrom, to: customTo };
    return getDateRange(datePreset) || { from:'', to:'' };
  }, [datePreset, customFrom, customTo]);

  const filteredExpenses = useMemo(() => {
    let res = expenses.filter(ex => isInRange(ex.date, dateRange.from, dateRange.to));
    if (activeFilter !== 'all') res = res.filter(i => i.status === activeFilter);
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(i => (i.description||'').toLowerCase().includes(q) || (i.category||'').toLowerCase().includes(q));
    }
    return res.sort((a,b) => new Date(b.date) - new Date(a.date));
  }, [expenses, activeFilter, search, dateRange]);

  const stats = useMemo(() => {
    const s = { total: 0, pending: 0, count: 0 };
    expenses.filter(ex => isInRange(ex.date, dateRange.from, dateRange.to)).forEach(ex => {
      s.total += ex.amount;
      if (ex.status === 'pending') s.pending += ex.amount;
      s.count++;
    });
    return s;
  }, [expenses, dateRange]);

  const handleCreate = async (data) => {
    await onCreateExpense({ ...data, submittedBy: currentUser?.id, submittedByName: currentUser?.name, createdAt: new Date().toISOString() });
    addToast('Expense logged successfully!');
    setShowCreate(false);
  };

  const selectedEx = expenses.find(i => i.id === selectedId);

  return (
    <div style={{ animation: 'fade-in 0.3s ease' }}>
      <SummaryBar items={[
        { label: 'Period Total', value: fmt(stats.total), color: 'var(--text)' },
        { label: 'Pending Approval', value: fmt(stats.pending), color: 'var(--warning)' },
        { label: 'Transactions', value: stats.count, color: 'var(--accent)' }
      ]} />

      <div style={{ marginBottom: 24 }}>
        <DateRangeFilter preset={datePreset} onPresetChange={setDatePreset} customFrom={customFrom} customTo={customTo} onCustomChange={(k,v) => k==='from' ? setCustomFrom(v) : setCustomTo(v)} />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 2, background: 'var(--surface)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
            {['all','pending','approved','reimbursed'].map(f => (
              <button key={f} onClick={() => setActiveFilter(f)} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, background: activeFilter === f ? 'var(--accent)' : 'transparent', color: activeFilter === f ? '#fff' : 'var(--text-muted)', textTransform: 'capitalize' }}>{f}</button>
            ))}
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            <input placeholder="Search expenses..." value={search} onChange={e=>setSearch(e.target.value)} className="fh-input" style={{ ...inputStyle, paddingLeft: 40 }} />
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
          </div>
          <button onClick={() => setShowCreate(true)} className="fh-btn fh-btn-primary">+ Log Expense</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredExpenses.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontWeight: 600 }}>No expenses found for this filter.</div>
        )}
        {filteredExpenses.map(ex => (
          <div key={ex.id} onClick={() => setSelectedId(ex.id)} className="fh-card-hover" style={{ background: 'var(--surface)', borderRadius: 16, border: '1.5px solid var(--border)', padding: 16, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
               <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>💸</div>
               <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>{ex.description}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{fmtDate(ex.date)} • {ex.category} • By {ex.submittedByName || 'Unknown'}</div>
               </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
               <div style={{ fontWeight: 900, fontSize: 18, color: 'var(--text)' }}>{fmt(ex.amount)}</div>
               <StatusBadge statusMap={EXPENSE_STATUS} status={ex.status} />
            </div>
          </div>
        ))}
      </div>

      <Drawer open={showCreate} title="Log a New Expense" onClose={() => setShowCreate(false)} width={500}>
         <ExpenseForm onSave={handleCreate} onClose={() => setShowCreate(false)} currentUser={currentUser} addToast={addToast} />
      </Drawer>

      <ExpenseDetailsModal open={!!selectedId} onClose={() => setSelectedId(null)} expense={selectedEx} onApprove={onApproveExpense} onDelete={onDeleteExpense} currentUser={currentUser} />
    </div>
  );
}

// ==========================================
// PART 4D — REPORTS MODULE
// ==========================================

function ReportsModule() {
  const { invoices, purchases, expenses } = useData();
  const [datePreset, setDatePreset] = useState('year');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo]     = useState('');

  const dateRange = useMemo(() => {
    if (datePreset === 'custom') return { from: customFrom, to: customTo };
    return getDateRange(datePreset) || { from:'', to:'' };
  }, [datePreset, customFrom, customTo]);

  // Aggregation Logic
  const metrics = useMemo(() => {
    const rev = invoices.filter(i => isInRange(i.issueDate, dateRange.from, dateRange.to)).reduce((sum, i) => sum + (i.paidAmount || 0), 0);
    const cogs = purchases.filter(p => isInRange(p.issueDate, dateRange.from, dateRange.to)).reduce((sum, p) => sum + (p.grandTotal || 0), 0);
    const opex = expenses.filter(e => isInRange(e.date, dateRange.from, dateRange.to)).reduce((sum, e) => sum + (e.amount || 0), 0);
    const net = rev - cogs - opex;
    const margin = rev > 0 ? ((net / rev) * 100).toFixed(1) : 0;
    
    return { rev, cogs, opex, net, margin };
  }, [invoices, purchases, expenses, dateRange]);

  // Monthly Chart Data Generation
  const chartData = useMemo(() => {
    const months = {};
    const addAmt = (dateStr, type, amt) => {
      if(!dateStr) return;
      if(!isInRange(dateStr, dateRange.from, dateRange.to)) return;
      const d = new Date(dateStr);
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if(!months[key]) months[key] = { name: key, Timestamp: d.getTime(), Revenue: 0, Expenses: 0 };
      months[key][type] += amt;
    };
    
    invoices.forEach(i => addAmt(i.issueDate, 'Revenue', i.paidAmount || 0));
    purchases.forEach(p => addAmt(p.issueDate, 'Expenses', p.grandTotal || 0));
    expenses.forEach(e => addAmt(e.date, 'Expenses', e.amount || 0));
    
    return Object.values(months)
       .sort((a,b) => a.Timestamp - b.Timestamp)
       .map(({ name, Revenue, Expenses }) => ({ name, Revenue, Expenses, Profit: Math.max(0, Revenue - Expenses) }));
  }, [invoices, purchases, expenses, dateRange]);

  // Expense Breakdown (Pie Chart)
  const pieData = useMemo(() => {
    const cats = {};
    expenses.filter(e => isInRange(e.date, dateRange.from, dateRange.to)).forEach(e => {
      cats[e.category] = (cats[e.category] || 0) + e.amount;
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
  }, [expenses, dateRange]);

  const COLORS = ['var(--accent)', 'var(--success)', 'var(--warning)', 'var(--error)', 'var(--info)', 'var(--accent-light)', 'var(--success-bg)', 'var(--text-muted)'];

  return (
    <div style={{ animation: 'fade-in 0.3s ease' }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
         <h2 style={{ fontSize: 24, fontWeight: 900 }}>Financial Performance</h2>
         <DateRangeFilter preset={datePreset} onPresetChange={setDatePreset} customFrom={customFrom} customTo={customTo} onCustomChange={(k,v) => k==='from' ? setCustomFrom(v) : setCustomTo(v)} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 40 }}>
         {[ 
           { label: 'Total Revenue (Collected)', value: fmt(metrics.rev), color: 'var(--text)' },
           { label: 'Cost of Goods (Purchases)', value: fmt(metrics.cogs), color: 'var(--error)' },
           { label: 'Operating Expenses (OPEX)', value: fmt(metrics.opex), color: 'var(--warning)' },
           { label: 'Net Profit', value: fmt(metrics.net), color: metrics.net >= 0 ? 'var(--success)' : 'var(--error)' }
         ].map((card, idx) => (
           <div key={idx} style={{ background: 'var(--surface)', padding: 24, borderRadius: 20, border: '1.5px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-muted)' }}>{card.label}</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: card.color }}>{card.value}</div>
              {idx === 3 && (
                <div style={{ fontSize: 13, fontWeight: 800, color: metrics.margin >= 20 ? '#10b981' : 'var(--text-muted)', marginTop: 4 }}>
                   Profit Margin: {metrics.margin}%
                </div>
              )}
           </div>
         ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 32 }}>
         <div style={{ background: 'var(--surface)', padding: 32, borderRadius: 24, border: '1.5px solid var(--border)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 900, marginBottom: 24 }}>Cash Flow Trend</h3>
            <div style={{ height: 360, width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                       <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)', fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)', fontWeight: 600 }} tickFormatter={(v) => `₹${v/1000}k`} dx={-10} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', background: 'var(--bg)', color: 'var(--text)', fontWeight: 800 }} itemStyle={{ fontWeight: 900 }} formatter={(v) => fmt(v)} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: 20, fontSize: 13, fontWeight: 700 }} />
                  <Area type="monotone" dataKey="Revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                  <Area type="monotone" dataKey="Expenses" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExp)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
         </div>

         <div style={{ background: 'var(--surface)', padding: 32, borderRadius: 24, border: '1.5px solid var(--border)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 900, marginBottom: 24 }}>OPEX Breakdown</h3>
            {pieData.length === 0 ? (
               <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontWeight: 600 }}>No expenses to chart.</div>
            ) : (
               <>
                 <div style={{ height: 260, width: '100%' }}>
                   <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                       <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" stroke="none">
                         {pieData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                       </Pie>
                       <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', background: 'var(--bg)', color: 'var(--text)', fontWeight: 800 }} formatter={(v) => fmt(v)} />
                     </PieChart>
                   </ResponsiveContainer>
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
                    {pieData.slice(0, 4).map((entry, idx) => (
                       <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 700 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                             <div style={{ width: 12, height: 12, borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                             <span style={{ color: 'var(--text-muted)' }}>{entry.name}</span>
                          </div>
                          <span>{fmt(entry.value)}</span>
                       </div>
                    ))}
                 </div>
               </>
            )}
         </div>
      </div>
    </div>
  );
}

export default function FinanceHub() {
  const { currentUser, settings } = useApp();
  const { 
    invoices, clients, projects, finance, purchases, quotations, expenses, vendors 
  } = useData();
  const { 
    createInvoice: onCreateInvoice, updateInvoice: onUpdateInvoice, 
    addTransaction: onAddTransaction, createPurchase: onCreatePurchase,
    createExpense: onCreateExpense, createVendor: onCreateVendor 
  } = useActions();
  const { addToast } = useNotifications();
  const [activeTab, setActiveTab] = useState('sales');
  const [pdfLoading, setPdfLoading] = useState(false);
  const layout = useResponsive() || { isMobile: false, isDesktop: true };

  const TABS = [
    { id: 'sales', label: 'Sales', icon: '💰' },
    { id: 'purchases', label: 'Purchases', icon: '📥' },
    { id: 'expenses', label: 'Expenses', icon: '💸' },
    { id: 'reports', label: 'Reports', icon: '📊' }
  ];

  const [previewData, setPreviewData] = useState(null);

  const handlePreviewAndDownload = async (type, data, download=false) => {
    setPdfLoading(true);
    setPreviewData({ type, data });
    if (download) {
      setTimeout(async () => {
        const input = document.getElementById('pdf-doc');
        const canvas = await html2canvas(input, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const width = pdf.internal.pageSize.getWidth();
        const height = (canvas.height * width) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, width, height);
        pdf.save(`${data.invoiceNumber || 'document'}.pdf`);
        setPdfLoading(false);
      }, 500);
    } else {
      setPdfLoading(false);
    }
  };

  return (
    <FinanceErrorBoundary>
      <div style={{ maxWidth: 1600, margin: '0 auto', padding: layout.isMobile ? 12 : 32, color: 'var(--text)', fontFamily: '"Outfit", sans-serif' }}>
        <style>{`
           .fh-btn { padding: 10px 20px; border-radius: 12px; font-weight: 800; cursor: pointer; border: none; display: flex; align-items: center; gap: 8px; transition: all 0.2s; }
           .fh-btn-primary { background: var(--accent); color: #fff; }
           .fh-btn-secondary { background: var(--surface-2); color: var(--text); }
           .fh-input { width: 100%; appearance: none; background: var(--surface); border: 1.5px solid var(--border); border-radius: 12px; padding: 10px 16px; color: var(--text); font-size: 14px; outline: none; transition: all 0.2s; }
           .fh-input:focus { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(99,102,241,0.1); }
           .fh-card-hover { transition: all 0.2s; }
           .fh-card-hover:hover { transform: translateY(-4px); border-color: var(--accent) !important; box-shadow: var(--shadow-xl); }
           @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
           @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        `}</style>
        
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Finance Hub</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32, fontWeight: 600 }}>Manage your business finances with ease.</p>
        
        <div style={{ display: 'flex', gap: 8, marginBottom: 32, overflowX: 'auto', borderBottom: '1.5px solid var(--border)' }}>
           {TABS.map(t => (
             <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
               padding: '12px 24px', background: activeTab === t.id ? 'var(--surface)' : 'transparent',
               border: 'none', borderBottom: activeTab === t.id ? '3px solid var(--accent)' : '3px solid transparent',
               color: activeTab === t.id ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap'
             }}>{t.icon} {t.label}</button>
           ))}
        </div>

        <div style={{ minHeight: 600 }}>
           {activeTab === 'sales' && (
             <SalesModule 
                handlePreviewAndDownload={handlePreviewAndDownload} 
                pdfLoading={pdfLoading} 
             />
           )}
           {activeTab === 'purchases' && (
             <PurchasesModule 
                handlePreviewAndDownload={handlePreviewAndDownload} 
                pdfLoading={pdfLoading} 
             />
           )}
           {activeTab === 'expenses' && (
             <ExpensesModule />
           )}
           {activeTab === 'reports' && (
             <ReportsModule />
           )}
           {!['sales', 'purchases', 'expenses', 'reports'].includes(activeTab) && (
             <EmptyState icon="🏗️" title={`${activeTab} Module Coming Soon`} subtitle="We are currently restoring this section to the new stable core." />
           )}
        </div>

        <PDFPreviewModal 
           open={!!previewData} 
           onClose={() => setPreviewData(null)} 
           onDownload={() => handlePreviewAndDownload(previewData.type, previewData.data, true)}
           type={previewData?.type} 
           data={previewData?.data} 
           settings={settings} 
           clients={clients} 
           isLoading={pdfLoading} 
        />
      </div>
    </FinanceErrorBoundary>
  );
}


