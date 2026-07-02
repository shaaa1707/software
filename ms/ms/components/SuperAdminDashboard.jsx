import React, { useState, useEffect, useCallback } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth, secondaryAuth } from '../firebase';
import { createUserWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { useToast } from './Toast';
import { useApp } from '../context/AppContext';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const SUPER_ADMIN_EMAIL = 'vishnurioqmex@gmail.com';

function getStatusColor(status) {
  if (status === 'approved') return { text: '#10b981', bg: '#10b98118', border: '#10b98144' };
  if (status === 'rejected') return { text: '#ef4444', bg: '#ef444418', border: '#ef444444' };
  return { text: '#f59e0b', bg: '#f59e0b18', border: '#f59e0b44' };
}

function StatBadge({ label, count, color }) {
  return (
    <div style={{
      background: color.bg, border: `1px solid ${color.border}`,
      borderRadius: 12, padding: '16px 24px', textAlign: 'center', minWidth: 120,
    }}>
      <div style={{ fontSize: 28, fontWeight: 900, color: color.text }}>{count}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: color.text, opacity: 0.8, marginTop: 2, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
    </div>
  );
}

// ─── OWNER CARD ───────────────────────────────────────────────────────────────
function OwnerCard({ owner, onApprove, onReject, tab }) {
  const [loading, setLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [reason, setReason] = useState('');
  const status = owner.status || 'pending';
  const statusColor = getStatusColor(status);

  const handleApprove = async () => {
    setLoading(true);
    try { await onApprove(owner.id); } finally { setLoading(false); }
  };

  const handleRejectSubmit = async () => {
    setLoading(true);
    try { await onReject(owner.id, reason); setRejectModal(false); setReason(''); } finally { setLoading(false); }
  };

  return (
    <>
      <div style={{
        background: '#0f172a',
        border: `1px solid ${statusColor.border}`,
        borderLeft: `4px solid ${statusColor.text}`,
        borderRadius: 16,
        padding: 20,
        transition: 'all 0.2s',
        position: 'relative',
        overflow: 'hidden',
      }}
        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
      >
        {/* Subtle glow */}
        <div style={{ position: 'absolute', top: 0, right: 0, width: 100, height: 100, background: statusColor.text, opacity: 0.03, borderRadius: '50%', transform: 'translate(30%, -30%)', pointerEvents: 'none' }} />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14, background: statusColor.bg,
              border: `2px solid ${statusColor.border}`, display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
            }}>
              👑
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#f1f5f9' }}>{owner.name || owner.username || 'Unknown'}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{owner.companyName || 'No company'}</div>
            </div>
          </div>
          <div style={{
            padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 800,
            textTransform: 'uppercase', letterSpacing: 1,
            background: statusColor.bg, color: statusColor.text, border: `1px solid ${statusColor.border}`,
          }}>
            {status}
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
          {[
            { icon: '✉️', label: 'Email', value: owner.email },
            { icon: '📱', label: 'Phone', value: owner.phoneNumber || owner.phone || 'N/A' },
            { icon: '🏢', label: 'Company', value: owner.companyName || 'N/A' },
            { icon: '🕐', label: 'Registered', value: owner.createdAt ? new Date(owner.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A' },
          ].map(item => (
            <div key={item.label} style={{ background: '#1e293b', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ fontSize: 10, color: '#64748b', marginBottom: 3, fontWeight: 700 }}>{item.icon} {item.label}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', wordBreak: 'break-all' }}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* Rejection reason if rejected */}
        {status === 'rejected' && owner.rejectionReason && (
          <div style={{ background: '#ef444415', border: '1px solid #ef444433', borderRadius: 10, padding: '10px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', marginBottom: 4 }}>❌ Rejection Reason</div>
            <div style={{ fontSize: 12, color: '#fca5a5' }}>{owner.rejectionReason}</div>
          </div>
        )}

        {/* Approved at */}
        {status === 'approved' && owner.approvedAt && (
          <div style={{ background: '#10b98115', border: '1px solid #10b98133', borderRadius: 10, padding: '10px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#10b981' }}>
              ✅ Approved on {new Date(owner.approvedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
        )}

        {/* Action Buttons — only on Pending tab */}
        {tab === 'pending' && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handleApprove}
              disabled={loading}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 10, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
                background: loading ? '#1e293b' : 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', fontWeight: 800, fontSize: 13, transition: 'all 0.2s',
                opacity: loading ? 0.6 : 1,
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'scale(1.02)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {loading ? '...' : '✅ Approve'}
            </button>
            <button
              onClick={() => setRejectModal(true)}
              disabled={loading}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 10,
                border: '1px solid #ef444444', cursor: loading ? 'not-allowed' : 'pointer',
                background: '#ef444415', color: '#ef4444',
                fontWeight: 800, fontSize: 13, transition: 'all 0.2s',
                opacity: loading ? 0.6 : 1,
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#ef444425'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ef444415'; }}
            >
              ❌ Reject
            </button>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
          backdropFilter: 'blur(8px)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }} onClick={() => setRejectModal(false)}>
          <div style={{
            background: '#0f172a', border: '1px solid #ef444444', borderRadius: 20,
            padding: 28, width: '100%', maxWidth: 440,
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#f1f5f9', marginBottom: 8 }}>Reject Owner Request</div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
              Rejecting <strong style={{ color: '#e2e8f0' }}>{owner.name}</strong>'s application. Provide a reason (optional):
            </div>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Incomplete information, suspicious activity..."
              style={{
                width: '100%', minHeight: 80, padding: 14, borderRadius: 10, resize: 'vertical',
                background: '#1e293b', border: '1px solid #334155', color: '#e2e8f0',
                fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button
                onClick={() => setRejectModal(false)}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10, border: '1px solid #334155',
                  background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontWeight: 700, fontSize: 13,
                }}
              >Cancel</button>
              <button
                onClick={handleRejectSubmit}
                disabled={loading}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  color: '#fff', fontWeight: 800, fontSize: 13,
                }}
              >{loading ? 'Rejecting...' : '❌ Confirm Reject'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── SUPER ADMIN DASHBOARD ────────────────────────────────────────────────────
export default function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState('pending');
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queryError, setQueryError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logoutSuperAdmin } = useApp();

  // Real-time listener for ownerRequests
  useEffect(() => {
    const q = collection(db, 'ownerRequests');
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort newest first client-side
      docs.sort((a, b) => {
        const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return bTime - aTime;
      });
      setOwners(docs);
      setQueryError('');
      setLoading(false);
    }, (err) => {
      console.error('SuperAdmin listener error:', err.code, err.message);
      setQueryError(err.message || 'Failed to load owner requests.');
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleApprove = useCallback(async (requestId) => {
    try {
      console.log('[SuperAdmin] Approving owner request:', requestId);
      const requestRef = doc(db, 'ownerRequests', requestId);
      const requestSnap = await getDoc(requestRef);
      if (!requestSnap.exists()) throw new Error("Request not found");
      const requestData = requestSnap.data();

      // Step 1: Create user in Firebase Auth using secondaryAuth
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, requestData.email, requestData.password);
      const uid = userCredential.user.uid;
      
      await secondaryAuth.signOut();

      // Step 2: Save user in "users" collection
      const userData = {
        id: uid,
        uid: uid,
        name: requestData.name,
        email: requestData.email,
        phoneNumber: requestData.phoneNumber || '',
        companyName: requestData.companyName,
        username: requestData.username,
        role: "owner",
        status: "approved",
        adminId: uid,
        ownerId: uid,
        createdAt: new Date().toISOString(),
        portalEnabled: true
      };
      await setDoc(doc(db, "users", uid), userData);

      // Step 3: Update request status
      await updateDoc(requestRef, {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        authUid: uid
      });

      showToast('Owner approved successfully! Account created.', 'success');
    } catch (err) {
      console.error('[SuperAdmin] Approve failed:', err.code, err.message);
      showToast(`Failed to approve: ${err.message}`, 'error');
    }
  }, [showToast]);

  const handleReject = useCallback(async (requestId, reason) => {
    try {
      await updateDoc(doc(db, 'ownerRequests', requestId), {
        status: 'rejected',
        rejectedAt: new Date().toISOString(),
        rejectionReason: reason || 'No reason provided',
      });
      showToast('Owner request rejected.', 'info');
    } catch (err) {
      console.error(err);
      showToast(`Failed to reject: ${err.message}`, 'error');
    }
  }, [showToast]);

  const handleLogout = () => {
    logoutSuperAdmin();
    navigate('/login');
  };

  // Filter owners by tab and search
  const ownersByTab = {
    pending:  owners.filter(o => o.status === 'pending'  || !o.status),
    approved: owners.filter(o => o.status === 'approved'),
    rejected: owners.filter(o => o.status === 'rejected'),
  };

  const filteredOwners = ownersByTab[activeTab].filter(o => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (o.name || '').toLowerCase().includes(q)
      || (o.email || '').toLowerCase().includes(q)
      || (o.companyName || '').toLowerCase().includes(q);
  });

  const TABS = [
    { id: 'pending',  label: 'Pending',  color: getStatusColor('pending'),  count: ownersByTab.pending.length },
    { id: 'approved', label: 'Approved', color: getStatusColor('approved'), count: ownersByTab.approved.length },
    { id: 'rejected', label: 'Rejected', color: getStatusColor('rejected'), count: ownersByTab.rejected.length },
  ];

  return (
    <div style={{ height: '100vh', overflowY: 'auto', background: '#020617', color: '#e2e8f0', fontFamily: 'Inter, sans-serif' }}>
      
      {/* ── TOP BAR ── */}
      <header style={{
        background: '#0f172a', borderBottom: '1px solid #1e293b',
        padding: '0 32px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, boxShadow: '0 0 20px #6366f144',
          }}>🛡️</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.02em' }}>QMEX Super Admin</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: 1.5 }}>Owner Approval Portal</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
            Logged in as <span style={{ color: '#818cf8' }}>{SUPER_ADMIN_EMAIL}</span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 18px', borderRadius: 10, border: '1px solid #ef444433',
              background: '#ef444415', color: '#ef4444', cursor: 'pointer',
              fontWeight: 800, fontSize: 12,
            }}
          >Sign Out</button>
        </div>
      </header>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

        {/* ── PAGE TITLE ── */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#6366f1', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>
            🛡 Super Admin Control Panel
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.03em' }}>
            Owner Approval Requests
          </div>
          <div style={{ fontSize: 14, color: '#64748b', marginTop: 6 }}>
            Review, approve, or reject owner registration requests. Changes take effect immediately.
          </div>
        </div>

        {/* ── STAT BADGES ── */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
          {TABS.map(tab => (
            <StatBadge key={tab.id} label={tab.label} count={tab.count} color={tab.color} />
          ))}
          <div style={{
            background: '#1e293b15', border: '1px solid #1e293b',
            borderRadius: 12, padding: '16px 24px', textAlign: 'center', minWidth: 120,
          }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#e2e8f0' }}>{owners.length}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginTop: 2, textTransform: 'uppercase', letterSpacing: 1 }}>Total</div>
          </div>
        </div>

        {/* ── TABS + SEARCH ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', background: '#0f172a', borderRadius: 12, padding: 4, border: '1px solid #1e293b', gap: 2 }}>
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
                  fontWeight: 800, fontSize: 12, transition: 'all 0.2s',
                  background: activeTab === tab.id ? tab.color.bg : 'transparent',
                  color: activeTab === tab.id ? tab.color.text : '#64748b',
                  borderBottom: activeTab === tab.id ? `2px solid ${tab.color.text}` : '2px solid transparent',
                }}
              >
                {tab.label}
                <span style={{
                  marginLeft: 8, padding: '2px 8px', borderRadius: 20,
                  background: activeTab === tab.id ? tab.color.text : '#1e293b',
                  color: activeTab === tab.id ? '#fff' : '#64748b',
                  fontSize: 10, fontWeight: 900,
                }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#475569', pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              placeholder="Search by name, email, company..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                padding: '10px 14px 10px 38px', borderRadius: 10, width: 280,
                border: '1px solid #1e293b', background: '#0f172a',
                color: '#e2e8f0', fontSize: 13, outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>
        </div>

        {/* ── OWNER CARDS GRID ── */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, flexDirection: 'column', gap: 16 }}>
            <div style={{ width: 44, height: 44, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <div style={{ color: '#64748b', fontSize: 14, fontWeight: 600 }}>Loading owner requests...</div>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        ) : filteredOwners.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '80px 20px',
            background: '#0f172a', borderRadius: 20, border: '2px dashed #1e293b',
          }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>
              {activeTab === 'pending' ? '⏳' : activeTab === 'approved' ? '✅' : '❌'}
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>
              No {activeTab} owner requests
            </div>
            <div style={{ fontSize: 14, color: '#64748b' }}>
              {activeTab === 'pending' ? 'All requests have been reviewed.' : `No owners have been ${activeTab} yet.`}
            </div>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: 16,
          }}>
            {filteredOwners.map(owner => (
              <OwnerCard
                key={owner.id}
                owner={owner}
                tab={activeTab}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
