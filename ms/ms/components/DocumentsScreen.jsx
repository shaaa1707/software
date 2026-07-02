import React, { useState, useMemo } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { styles } from '../styles';

function statusBadge(status) {
    const map = {
        Draft: { cls: "badge-blue", label: "Draft" },
        Sent: { cls: "badge-yellow", label: "Sent" },
        Signed: { cls: "badge-green", label: "Signed" },
        Expired: { cls: "badge-red", label: "Expired" },
    };
    const s = map[status] || { cls: "badge-gray", label: status };
    return <span className={`badge ${s.cls}`}><span className="badge-dot" />{s.label}</span>;
}

export default function DocumentsScreen() {
    const { isDark } = useApp();
    const { documents, projects } = useData();
    const { 
        createDocument: onCreate, 
        updateDocument: onUpdate, 
        deleteDocument: onDelete 
    } = useActions();
    const [showCreate, setShowCreate] = useState(false);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [editingDoc, setEditingDoc] = useState(null);

    const filteredDocs = useMemo(() => {
        return documents.filter(doc => {
            const matchesSearch = doc.name?.toLowerCase().includes(search.toLowerCase()) || 
                                doc.projectName?.toLowerCase().includes(search.toLowerCase());
            const matchesStatus = filterStatus === "all" || doc.status === filterStatus;
            return matchesSearch && matchesStatus;
        });
    }, [documents, search, filterStatus]);

    const handleSave = (docData) => {
        if (editingDoc) {
            onUpdate(editingDoc.id, docData);
        } else {
            onCreate(docData);
        }
        setShowCreate(false);
        setEditingDoc(null);
    };

    return (
        <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto', minHeight: "100vh" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h1 style={{ fontSize: 32, fontWeight: 900, letterSpacing: "-1px", margin: 0 }}>Documents & Contracts</h1>
                    <p style={{ color: "var(--text-muted)", marginTop: 8 }}>Manage your agreements, invoices, and legal documents.</p>
                </div>
                <button className="btn-premium" onClick={() => setShowCreate(true)} style={{ background: "var(--accent)", color: "#fff", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>➕</span> Upload Document
                </button>
            </div>

            {/* Filter Bar */}
            <div className="glass" style={{ padding: 16, borderRadius: 16, marginBottom: 24, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                    <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.5 }}>🔍</span>
                    <input 
                        type="text" 
                        placeholder="Search by name or project..." 
                        className="input-premium"
                        style={{ width: "100%", paddingLeft: 36 }}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <select 
                    className="input-premium" 
                    value={filterStatus} 
                    onChange={e => setFilterStatus(e.target.value)}
                    style={{ width: 150 }}
                >
                    <option value="all">All Statuses</option>
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Signed">Signed</option>
                    <option value="Expired">Expired</option>
                </select>
            </div>

            {/* Document Grid/List */}
            <div className="glass" style={{ borderRadius: 16, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", color: "var(--text)" }}>
                    <thead>
                        <tr style={{ background: "rgba(0,0,0,0.2)", borderBottom: "1px solid var(--border)" }}>
                            <th style={{ textAlign: "left", padding: "16px 24px", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Document Name</th>
                            <th style={{ textAlign: "left", padding: "16px 24px", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Project</th>
                            <th style={{ textAlign: "left", padding: "16px 24px", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Status</th>
                            <th style={{ textAlign: "left", padding: "16px 24px", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Expiry Date</th>
                            <th style={{ textAlign: "right", padding: "16px 24px", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredDocs.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>
                                    No documents found matching your criteria.
                                </td>
                            </tr>
                        ) : (
                            filteredDocs.map(doc => (
                                <tr key={doc.id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.2s" }} className="hover-row">
                                    <td style={{ padding: "16px 24px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                            <span style={{ fontSize: 24 }}>📄</span>
                                            <div>
                                                <div style={{ fontWeight: 600 }}>{doc.name}</div>
                                                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{doc.type || "Agreement"}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: "16px 24px" }}>
                                        {doc.projectName || "Unlinked"}
                                    </td>
                                    <td style={{ padding: "16px 24px" }}>
                                        {statusBadge(doc.status)}
                                    </td>
                                    <td style={{ padding: "16px 24px" }}>
                                        <span style={{ color: doc.status === "Expired" ? "var(--error)" : "inherit" }}>
                                            {doc.expiryDate || "—"}
                                        </span>
                                    </td>
                                    <td style={{ padding: "16px 24px", textAlign: "right" }}>
                                        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                                            <a href={doc.link} target="_blank" rel="noopener noreferrer" className="btn-premium" style={{ padding: "4px 8px", fontSize: 12, textDecoration: "none" }}>👁️ View</a>
                                            <button className="btn-premium" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => { setEditingDoc(doc); setShowCreate(true); }}>✏️ Edit</button>
                                            <button className="btn-premium" style={{ padding: "4px 8px", fontSize: 12, background: "rgba(239, 68, 68, 0.1)", color: "var(--error)" }} onClick={() => onDelete(doc.id)}>🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {showCreate && (
                <DocumentModal 
                    doc={editingDoc}
                    projects={projects}
                    onSave={handleSave}
                    onClose={() => { setShowCreate(false); setEditingDoc(null); }}
                />
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                .hover-row:hover { background: rgba(255,255,255,0.02) !important; }
                .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; borderRadius: 20px; fontSize: 11px; fontWeight: 700; textTransform: uppercase; }
                .badge-dot { width: 6px; height: 6px; borderRadius: 50%; background: currentColor; }
                .badge-blue { background: rgba(59, 130, 246, 0.1); color: #3b82f6; }
                .badge-yellow { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
                .badge-green { background: rgba(16, 185, 129, 0.1); color: #10b981; }
                .badge-red { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
                .badge-gray { background: rgba(156, 163, 175, 0.1); color: #9ca3af; }
            `}} />
        </div>
    );
}

function DocumentModal({ doc, projects, onSave, onClose }) {
    const [form, setForm] = useState(doc || {
        name: "",
        type: "Contract",
        status: "Draft",
        projectId: "",
        projectName: "",
        expiryDate: "",
        link: ""
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(form);
    };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}>
            <div className="glass" style={{ width: "100%", maxWidth: 500, padding: 32, borderRadius: 24, border: "1px solid var(--border)" }}>
                <h3 style={{ margin: "0 0 24px 0", fontSize: 20, fontWeight: 800 }}>{doc ? "Edit Document" : "Upload New Document"}</h3>
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div>
                        <label style={labelStyle}>Document Name</label>
                        <input 
                            type="text" 
                            className="input-premium" 
                            style={{ width: "100%" }} 
                            required 
                            value={form.name}
                            onChange={e => setForm({...form, name: e.target.value})}
                        />
                    </div>
                    <div style={{ display: "flex", gap: 16 }}>
                        <div style={{ flex: 1 }}>
                            <label style={labelStyle}>Type</label>
                            <select className="input-premium" style={{ width: "100%" }} value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                                <option>Contract</option>
                                <option>Invoice</option>
                                <option>NDAs</option>
                                <option>Proposals</option>
                                <option>Receipt</option>
                            </select>
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={labelStyle}>Status</label>
                            <select className="input-premium" style={{ width: "100%" }} value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                                <option>Draft</option>
                                <option>Sent</option>
                                <option>Signed</option>
                                <option>Expired</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label style={labelStyle}>Associated Project</label>
                        <select 
                            className="input-premium" 
                            style={{ width: "100%" }}
                            value={form.projectId}
                            onChange={e => {
                                const p = projects.find(proj => proj.id === e.target.value);
                                setForm({...form, projectId: e.target.value, projectName: p ? p.title : ""});
                            }}
                        >
                            <option value="">No Project</option>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>Expiry Date</label>
                        <input 
                            type="date" 
                            className="input-premium" 
                            style={{ width: "100%" }}
                            value={form.expiryDate}
                            onChange={e => setForm({...form, expiryDate: e.target.value})}
                        />
                    </div>
                    <div>
                        <label style={labelStyle}>Document Link (URL)</label>
                        <input 
                            type="url" 
                            className="input-premium" 
                            style={{ width: "100%" }} 
                            placeholder="https://drive.google.com/..." 
                            required
                            value={form.link}
                            onChange={e => setForm({...form, link: e.target.value})}
                        />
                    </div>
                    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
                        <button type="button" className="btn-premium" onClick={onClose} style={{ flex: 1, background: "transparent", border: "1px solid var(--border)" }}>Cancel</button>
                        <button type="submit" className="btn-premium" style={{ flex: 1, background: "var(--accent)", color: "#fff" }}>{doc ? "Update" : "Create"}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

const labelStyle = { display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5 };
