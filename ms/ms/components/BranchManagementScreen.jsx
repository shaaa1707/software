import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const PRESET_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f59e0b', '#10b981', '#3b82f6', '#14b8a6',
];

const CURRENCIES = ['₹ INR', '$ USD', '£ GBP', '€ EUR', '¥ JPY'];
const TIMEZONES  = ['Asia/Kolkata (IST)', 'America/New_York (EST)', 'America/Los_Angeles (PST)', 'Europe/London (GMT)', 'Asia/Dubai (GST)', 'Asia/Singapore (SGT)'];
const WEEKDAYS   = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const emptyForm = {
  name: '', code: '', location: '', color: '#6366f1', logo: '🏢', description: '',
  adminName: '', adminEmail: '', adminPassword: '', adminPhone: '',
  currency: '₹ INR', timezone: 'Asia/Kolkata (IST)',
  workStart: '09:00', workEnd: '18:00', weeklyOff: ['Sun'],
};

function InputField({ label, value, onChange, type = 'text', placeholder, required, maxLength, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
        {label}{required && <span style={{ color: '#ef4444' }}> *</span>}
      </label>
      {children || (
        <input
          type={type}
          value={value}
          onChange={e => onChange(maxLength ? e.target.value.slice(0, maxLength) : e.target.value)}
          placeholder={placeholder}
          style={{
            padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13, outline: 'none',
          }}
        />
      )}
      {hint && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{hint}</div>}
    </div>
  );
}

function SectionHeader({ title, icon }) {
  return (
    <div style={{
      fontSize: 12, fontWeight: 900, color: 'var(--text-muted)', textTransform: 'uppercase',
      letterSpacing: 1.2, padding: '16px 0 8px', borderTop: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      {icon} {title}
    </div>
  );
}

// ─── BRANCH DRAWER ────────────────────────────────────────────────────────────
function BranchDrawer({ isOpen, onClose, branch, onSave, onDeactivate, isSaving }) {
  const isEdit = !!branch?.id;
  const [form, setForm] = useState(isEdit ? { ...emptyForm, ...branch } : { ...emptyForm });
  const [showPass, setShowPass] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setForm(isEdit ? { ...emptyForm, ...branch } : { ...emptyForm });
      setConfirmDeactivate(false);
    }
  }, [isOpen, branch]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const toggleOff = (day) => {
    const off = form.weeklyOff || [];
    set('weeklyOff', off.includes(day) ? off.filter(d => d !== day) : [...off, day]);
  };

  const handleSave = () => {
    if (!form.name || !form.code) { alert('Branch Name and Code are required.'); return; }
    if (!isEdit && (!form.adminEmail || !form.adminPassword)) {
      alert('Admin Email and Password are required for new branches.'); return;
    }
    if (!isEdit && form.adminPassword.length < 8) {
      alert('Admin password must be at least 8 characters.'); return;
    }
    onSave({ ...form, code: form.code.toUpperCase().slice(0, 5) });
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 1000, backdropFilter: 'blur(2px)',
        }}
      />
      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, height: '100vh', width: 480, maxWidth: '95vw',
        background: 'var(--bg)', borderLeft: '1px solid var(--border)',
        zIndex: 1001, display: 'flex', flexDirection: 'column', overflowY: 'auto',
        boxShadow: '-8px 0 40px rgba(0,0,0,0.2)',
      }}>
        {/* Drawer Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 1,
        }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--text)' }}>
              {isEdit ? '✏️ Edit Branch' : '🏢 New Branch'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {isEdit ? `Editing: ${branch.name}` : 'Fill in branch details below'}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', fontSize: 20, cursor: 'pointer',
            color: 'var(--text-muted)', padding: 4,
          }}>✕</button>
        </div>

        {/* Drawer Body */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>

          {/* SECTION 1 — Branch Info */}
          <SectionHeader title="Branch Info" icon="🏢" />

          <InputField label="Branch Name" value={form.name} onChange={v => set('name', v)}
            placeholder="Mumbai HQ" required />
          <InputField label="Branch Code" value={form.code}
            onChange={v => set('code', v.toUpperCase())}
            placeholder="MUM" required maxLength={5}
            hint="Short identifier, max 5 chars e.g. MUM / DEL / CHN" />
          <InputField label="Location" value={form.location} onChange={v => set('location', v)}
            placeholder="Mumbai, Maharashtra" />

          {/* Color Picker */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Branch Color
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {PRESET_COLORS.map(c => (
                <div
                  key={c}
                  onClick={() => set('color', c)}
                  style={{
                    width: 28, height: 28, borderRadius: 8, background: c, cursor: 'pointer',
                    border: form.color === c ? '3px solid var(--text)' : '3px solid transparent',
                    boxSizing: 'border-box', transition: 'transform .15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                />
              ))}
              <input type="color" value={form.color} onChange={e => set('color', e.target.value)}
                style={{ width: 28, height: 28, border: 'none', borderRadius: 8, cursor: 'pointer', padding: 0 }} />
            </div>
          </div>

          {/* Logo / Emoji */}
          <InputField label="Branch Logo / Emoji" value={form.logo} onChange={v => set('logo', v)}
            placeholder="🏢 or paste emoji" hint="Use a single emoji as your branch logo" />

          {/* Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Description
            </label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              rows={2}
              placeholder="What does this branch handle?"
              style={{
                padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13,
                resize: 'vertical', outline: 'none', fontFamily: 'inherit',
              }}
            />
          </div>

          {/* SECTION 2 — Admin Account */}
          {!isEdit && (
            <>
              <SectionHeader title="Branch Admin Account" icon="🛡" />
              <div style={{
                padding: '10px 12px', borderRadius: 10,
                background: '#6366f115', border: '1px solid #6366f133',
                fontSize: 12, color: 'var(--text-muted)',
              }}>
                ℹ️ This will automatically create a Firebase Auth account and admin user for this branch.
              </div>
              <InputField label="Admin Full Name" value={form.adminName} onChange={v => set('adminName', v)}
                placeholder="Raj Sharma" required />
              <InputField label="Admin Email" value={form.adminEmail} onChange={v => set('adminEmail', v)}
                type="email" placeholder="raj@company.com" required />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                  Admin Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.adminPassword}
                    onChange={e => set('adminPassword', e.target.value)}
                    placeholder="Min 8 characters"
                    style={{
                      width: '100%', padding: '9px 40px 9px 12px', borderRadius: 10,
                      border: '1px solid var(--border)', background: 'var(--surface-2)',
                      color: 'var(--text)', fontSize: 13, outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                  <button onClick={() => setShowPass(!showPass)} style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontSize: 14,
                    color: 'var(--text-muted)',
                  }}>{showPass ? '🙈' : '👁'}</button>
                </div>
              </div>
              <InputField label="Admin Phone" value={form.adminPhone} onChange={v => set('adminPhone', v)}
                placeholder="+91 9876543210" />
            </>
          )}

          {/* SECTION 3 — Branch Settings */}
          <SectionHeader title="Branch Settings" icon="⚙️" />

          {/* Currency */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Currency
            </label>
            <select value={form.currency} onChange={e => set('currency', e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13 }}>
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Timezone */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Timezone
            </label>
            <select value={form.timezone} onChange={e => set('timezone', e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13 }}>
              {TIMEZONES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Working Hours */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Default Working Hours
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="time" value={form.workStart} onChange={e => set('workStart', e.target.value)}
                style={{ flex: 1, padding: '9px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13 }} />
              <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>–</span>
              <input type="time" value={form.workEnd} onChange={e => set('workEnd', e.target.value)}
                style={{ flex: 1, padding: '9px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', fontSize: 13 }} />
            </div>
          </div>

          {/* Weekly Off Days */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Weekly Off Days
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {WEEKDAYS.map(day => {
                const active = (form.weeklyOff || []).includes(day);
                return (
                  <button
                    key={day}
                    onClick={() => toggleOff(day)}
                    style={{
                      padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 700,
                      cursor: 'pointer', border: `1px solid ${active ? '#ef4444' : 'var(--border)'}`,
                      background: active ? '#ef444415' : 'var(--surface-2)',
                      color: active ? '#ef4444' : 'var(--text-muted)',
                    }}>
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deactivate (edit only) */}
          {isEdit && (
            <div style={{ marginTop: 8 }}>
              {!confirmDeactivate ? (
                <button
                  onClick={() => setConfirmDeactivate(true)}
                  style={{
                    width: '100%', padding: '10px', borderRadius: 10,
                    background: '#ef444410', border: '1px solid #ef444430',
                    color: '#ef4444', fontWeight: 700, fontSize: 13, cursor: 'pointer',
                  }}>
                  ⚠️ Deactivate Branch
                </button>
              ) : (
                <div style={{ padding: '12px', borderRadius: 10, background: '#ef444415', border: '1px solid #ef444440' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#ef4444', marginBottom: 10 }}>
                    Are you sure? This will hide the branch from all views.
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => { onDeactivate(branch.id); onClose(); }}
                      style={{ flex: 1, padding: '8px', borderRadius: 8, background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}>
                      Yes, Deactivate
                    </button>
                    <button onClick={() => setConfirmDeactivate(false)}
                      style={{ flex: 1, padding: '8px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)', fontWeight: 700, cursor: 'pointer', color: 'var(--text)' }}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid var(--border)',
          display: 'flex', gap: 10,
          position: 'sticky', bottom: 0, background: 'var(--bg)',
        }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '11px', borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--surface-2)', color: 'var(--text)', fontWeight: 700, fontSize: 13, cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={handleSave} disabled={isSaving} style={{
            flex: 2, padding: '11px', borderRadius: 10, border: 'none',
            background: form.color || '#6366f1', color: '#fff',
            fontWeight: 800, fontSize: 13, cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.7 : 1,
          }}>
            {isSaving ? '⏳ Saving...' : isEdit ? '💾 Save Changes' : '🏢 Create Branch + Admin →'}
          </button>
        </div>
      </div>
    </>
  );
}

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

// ─── BRANCH MANAGEMENT SCREEN ─────────────────────────────────────────────────
export default function BranchManagementScreen() {
  const { currentUser, isDark } = useApp();
  const { branches, users } = useData();
  const { 
    createBranch: onCreateBranch, 
    updateBranch: onUpdateBranch, 
    deleteBranch: onDeleteBranch, 
    switchBranch: onSwitchBranch 
  } = useActions();

  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen]     = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [isSaving, setIsSaving]         = useState(false);
  const [search, setSearch]             = useState('');

  const activeBranches = (branches || []).filter(b => b.isActive !== false);
  const filtered = activeBranches.filter(b =>
    b.name?.toLowerCase().includes(search.toLowerCase()) ||
    b.code?.toLowerCase().includes(search.toLowerCase()) ||
    b.location?.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => { setEditingBranch(null); setDrawerOpen(true); };
  const openEdit   = (b) => { setEditingBranch(b);   setDrawerOpen(true); };
  const closeDrawer = () => { setDrawerOpen(false); setEditingBranch(null); };

  const handleSave = async (formData) => {
    setIsSaving(true);
    try {
      if (editingBranch?.id) {
        await onUpdateBranch(editingBranch.id, formData);
      } else {
        await onCreateBranch(formData);
      }
      closeDrawer();
    } catch (err) {
      alert('Error saving branch: ' + (err.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    await onDeleteBranch(id);
  };

  const getBranchEmployeeCount = (branch) =>
    (users || []).filter(u => u.branchId === branch.id || u.adminId === branch.adminId).length;

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4 }}>
            👑 Owner Panel
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>Branch Management</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
            {activeBranches.length} {activeBranches.length === 1 ? 'branch' : 'branches'} active
          </div>
        </div>
        <button onClick={openCreate} style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
          background: '#6366f1', color: '#fff', border: 'none', borderRadius: 12,
          fontWeight: 700, fontSize: 13, cursor: 'pointer',
        }}>
          + New Branch
        </button>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 20 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search branches by name, code, or location…"
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 12,
            border: '1px solid var(--border)', background: 'var(--surface)',
            color: 'var(--text)', fontSize: 13, outline: 'none', boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Branch Table / Grid */}
      {filtered.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px 20px',
          background: 'var(--surface)', borderRadius: 20,
          border: '2px dashed var(--border)',
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏢</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
            {search ? 'No branches match your search' : 'No branches yet'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6, marginBottom: 20 }}>
            {search ? 'Try a different search term' : 'Create your first branch to get started.'}
          </div>
          {!search && (
            <button onClick={openCreate} style={{
              padding: '10px 24px', background: '#6366f1', color: '#fff',
              border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer',
            }}>
              + Create Branch
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: 'var(--surface)', borderRadius: 16, border: '1px solid var(--border)', overflow: 'hidden' }}>
          {/* Table Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '2fr 80px 1.5fr 1.5fr 80px 100px 120px',
            padding: '10px 20px', borderBottom: '1px solid var(--border)',
            fontSize: 10, fontWeight: 900, color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: 1,
          }}>
            <span>Branch Name</span>
            <span>Code</span>
            <span>Location</span>
            <span>Admin</span>
            <span>Staff</span>
            <span>Status</span>
            <span>Actions</span>
          </div>

          {/* Table Rows */}
          {filtered.map((branch, i) => (
            <div key={branch.id} style={{
              display: 'grid',
              gridTemplateColumns: '2fr 80px 1.5fr 1.5fr 80px 100px 120px',
              padding: '14px 20px', alignItems: 'center',
              borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
              transition: 'background .15s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* Name */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 18,
                  background: (branch.color || '#6366f1') + '18',
                  border: `2px solid ${branch.color || '#6366f1'}33`,
                  flexShrink: 0,
                }}>
                  {branch.logo || '🏢'}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>{branch.name}</div>
                  {branch.description && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180 }}>
                      {branch.description}
                    </div>
                  )}
                </div>
              </div>

              {/* Code */}
              <span style={{
                padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 900,
                background: (branch.color || '#6366f1') + '15', color: branch.color || '#6366f1',
                letterSpacing: 1, whiteSpace: 'nowrap',
              }}>
                {branch.code || '—'}
              </span>

              {/* Location */}
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{branch.location || '—'}</span>

              {/* Admin */}
              <span style={{ fontSize: 12, color: 'var(--text)' }}>{branch.adminName || '—'}</span>

              {/* Staff count */}
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                {getBranchEmployeeCount(branch)}
              </span>

              {/* Status */}
              <span style={{
                padding: '4px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800,
                background: branch.isActive !== false ? '#10b98115' : '#ef444415',
                color: branch.isActive !== false ? '#10b981' : '#ef4444',
                whiteSpace: 'nowrap',
              }}>
                {branch.isActive !== false ? '● Active' : '● Inactive'}
              </span>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => { onSwitchBranch(branch.id); navigate('/dashboard'); }}
                  title="Enter Branch"
                  style={{
                    padding: '6px 10px', borderRadius: 8, border: 'none',
                    background: branch.color || '#6366f1', color: '#fff',
                    fontSize: 11, fontWeight: 700, cursor: 'pointer',
                  }}>
                  Enter →
                </button>
                <button
                  onClick={() => openEdit(branch)}
                  title="Edit Branch"
                  style={{
                    padding: '6px 8px', borderRadius: 8,
                    border: '1px solid var(--border)', background: 'var(--surface-2)',
                    color: 'var(--text-muted)', fontSize: 13, cursor: 'pointer',
                  }}>
                  ⚙
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drawer */}
      <BranchDrawer
        isOpen={drawerOpen}
        onClose={closeDrawer}
        branch={editingBranch}
        onSave={handleSave}
        onDeactivate={handleDeactivate}
        isSaving={isSaving}
      />
    </div>
  );
}
