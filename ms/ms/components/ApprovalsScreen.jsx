import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useNavigate } from 'react-router-dom';

export default function ApprovalsScreen() {
    const { isDark } = useApp();
    const { approvals, projects, users } = useData();
    const { createApproval: onCreateApproval, updateApproval: onUpdateApproval } = useActions();
    const navigate = useNavigate();
    const onBack = () => navigate(-1);
    const [showCreate, setShowCreate] = useState(false);
    const [newApproval, setNewApproval] = useState({ projectId: '', title: '', description: '', fileUrl: '' });

    const getProjectTitle = (id) => projects.find(p => p.id === id)?.title || 'Unknown Project';
    const getClientName = (id) => users.find(u => u.id === id)?.name || 'Unknown Client';

    const handleCreate = () => {
        if (!newApproval.projectId || !newApproval.title) return alert("Project and Title are required");
        const project = projects.find(p => p.id === newApproval.projectId);
        onCreateApproval({
            ...newApproval,
            clientId: project?.clientId || '',
            status: 'pending',
            createdAt: new Date().toISOString(),
            feedback: ''
        });
        setShowCreate(false);
        setNewApproval({ projectId: '', title: '', description: '', fileUrl: '' });
    };

    return (
        <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <div>
                    <h1 style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.04em', margin: 0, color: 'var(--text)' }}>Client Approvals</h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '14px', fontWeight: 500 }}>Manage deliverables and client feedback loops</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                        onClick={() => setShowCreate(true)}
                        className="btn-premium"
                        style={{ padding: '12px 24px', background: 'var(--accent-gradient)', color: '#000', border: 'none', fontWeight: 800 }}
                    >
                        + New Request
                    </button>
                    <button 
                        onClick={onBack}
                        className="btn-premium"
                        style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'none' }}
                    >
                        Back
                    </button>
                </div>
            </div>

            {/* List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {approvals.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '80px', background: 'var(--surface)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
                        <h3 style={{ color: 'var(--text)', margin: 0 }}>No approval requests yet</h3>
                        <p style={{ color: 'var(--text-muted)' }}>Create your first request to start the client feedback loop.</p>
                    </div>
                ) : (
                    approvals.map(appr => (
                        <div key={appr.id} className="premium-card card-hover" style={{ padding: '24px', borderRadius: '24px', background: 'var(--surface)', border: '1px solid var(--border)', transition: 'transform 0.3s ease' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            {getProjectTitle(appr.projectId)}
                                        </span>
                                        <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>•</span>
                                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                                            Client: {getClientName(appr.clientId)}
                                        </span>
                                    </div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--text)' }}>{appr.title}</h3>
                                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>{appr.description}</p>
                                    
                                    {appr.feedback && (
                                        <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,249,196,0.05)', borderRadius: '12px', borderLeft: '4px solid #fbc02d' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbc02d', marginBottom: '4px', textTransform: 'uppercase' }}>Client Feedback</div>
                                            <div style={{ fontSize: '13px', color: 'var(--text)', fontStyle: 'italic' }}>"{appr.feedback}"</div>
                                        </div>
                                    )}
                                </div>
                                
                                <div style={{ textAlign: 'right', minWidth: '120px' }}>
                                    <div style={{ 
                                        display: 'inline-block', padding: '6px 12px', borderRadius: '12px', fontSize: '11px', fontWeight: 800,
                                        background: appr.status === 'approved' ? 'rgba(34, 197, 94, 0.1)' : appr.status === 'rejected' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                        color: appr.status === 'approved' ? '#22c55e' : appr.status === 'rejected' ? '#ef4444' : '#3b82f6',
                                        textTransform: 'uppercase', marginBottom: '8px'
                                    }}>
                                        {appr.status}
                                    </div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                        Requested {new Date(appr.createdAt).toLocaleDateString()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create Modal */}
            {showCreate && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(8px)' }}>
                    <div className="glass" style={{ width: '480px', padding: '32px', borderRadius: '32px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
                        <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 24px 0', color: 'var(--text)' }}>Request Approval</h2>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>Target Project</label>
                                <select 
                                    value={newApproval.projectId}
                                    onChange={e => setNewApproval({...newApproval, projectId: e.target.value})}
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text)' }}
                                >
                                    <option value="">Select Project...</option>
                                    {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                                </select>
                            </div>
                            
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>Deliverable Title</label>
                                <input 
                                    type="text"
                                    value={newApproval.title}
                                    onChange={e => setNewApproval({...newApproval, title: e.target.value})}
                                    placeholder="e.g. Logo Design V1"
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text)' }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>Description</label>
                                <textarea 
                                    value={newApproval.description}
                                    onChange={e => setNewApproval({...newApproval, description: e.target.value})}
                                    placeholder="What should the client review?"
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text)', minHeight: '100px' }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>Resource Link (Optional)</label>
                                <input 
                                    type="text"
                                    value={newApproval.fileUrl}
                                    onChange={e => setNewApproval({...newApproval, fileUrl: e.target.value})}
                                    placeholder="https://gdrive.com/..."
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text)' }}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
                            <button 
                                onClick={handleCreate}
                                className="btn-premium"
                                style={{ flex: 1, padding: '14px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800 }}
                            >
                                Send Request
                            </button>
                            <button 
                                onClick={() => setShowCreate(false)}
                                className="btn-premium"
                                style={{ flex: 1, padding: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text)' }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
