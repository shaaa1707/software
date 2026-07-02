import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function EmployeeRegisterScreen() {
    const navigate = useNavigate();
    const { isDark } = useApp();
    const { users = [] } = useData();
    const { createUser: onCreateUser } = useActions();
    const onBack = () => navigate(-1);
    const initialForm = { name: "", username: "", password: "", dept: "", empId: "", email: "", role: "user", teamRole: "team_member", teamLeaderId: "", salary: "", attendance: 100 };
    const [form, setForm] = useState(initialForm);
    const [message, setMessage] = useState({ text: "", type: "" });
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!form.name.trim()) { setMessage({ text: "Error: Full name is required.", type: "error" }); return; }
        if (!form.email.trim() || !form.email.includes("@")) { setMessage({ text: "Error: A valid email address is required for login.", type: "error" }); return; }
        if (!form.password || form.password.length < 6) { setMessage({ text: "Error: Password must be at least 6 characters.", type: "error" }); return; }
        if (!form.username.trim()) { setMessage({ text: "Error: Username is required.", type: "error" }); return; }

        setLoading(true);
        setMessage({ text: "", type: "" });

        try {
            const initials = form.name.trim().split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
            await onCreateUser({
                ...form,
                email: form.email.trim().toLowerCase(),
                username: form.username.trim().toLowerCase(),
                name: form.name.trim(),
                avatar: initials,
                performance: 0,
                status: "active",
                color: isDark ? "#ccff00" : "#fc3d21"
            });
            setMessage({ text: "✓ Employee created successfully. They can now log in with their email.", type: "success" });
            setForm(initialForm);
            setTimeout(() => setMessage({ text: "", type: "" }), 5000);
        } catch (err) {
            const msg = err.code === "auth/email-already-in-use"
                ? "Error: This email is already registered."
                : err.code === "auth/invalid-email"
                ? "Error: Invalid email address format."
                : "Error: " + (err.message || "Failed to create employee.");
            setMessage({ text: msg, type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const vars = {
        '--bg': isDark ? '#050505' : '#e9e7e1',
        '--surface': isDark ? '#121212' : '#f0eee8',
        '--text': isDark ? '#f4f4f4' : '#111111',
        '--muted': isDark ? '#666666' : '#888888',
        '--accent': isDark ? '#ccff00' : '#eb3110',
        '--border': isDark ? '#222222' : '#d1cec7',
        '--input-bg': isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
        '--input-bg-focus': isDark ? 'rgba(204, 255, 0, 0.05)' : 'rgba(235, 49, 16, 0.05)',
    };

    return (
        <div style={{ ...vars, minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', position: 'relative', overflowY: 'auto', overflowX: 'hidden' }} className="sk-wrapper">
            <style>
                {`
              @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&family=JetBrains+Mono:wght@400;700&display=swap');
              
              .sk-wrapper {
                font-family: 'JetBrains Mono', monospace;
              }
              .sk-heading {
                font-family: 'Bricolage Grotesque', sans-serif;
                font-weight: 800;
                text-transform: uppercase;
                line-height: 0.85;
                letter-spacing: -0.04em;
              }
              .sk-grid {
                display: grid;
                grid-template-columns: 1fr;
              }
              @media (min-width: 1024px) {
                .sk-grid { grid-template-columns: 350px 1fr; }
              }
              .sk-left {
                border-right: 1px solid var(--border);
                border-bottom: 1px solid var(--border);
                padding: clamp(20px, 4vw, 40px);
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                position: relative;
                min-height: 400px;
                background: var(--bg);
              }
              .sk-right {
                padding: clamp(20px, 5vw, 60px);
                max-width: 900px;
                width: 100%;
                background: var(--bg);
              }
              .sk-input-wrap {
                margin-bottom: 24px;
                position: relative;
              }
              .sk-input {
                width: 100%;
                background: var(--input-bg);
                border: 1px solid var(--border);
                color: var(--text);
                padding: 16px 20px;
                font-family: 'JetBrains Mono', monospace;
                font-size: 15px;
                border-radius: 4px;
                transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                outline: none;
                appearance: none;
              }
              .sk-input:focus {
                border-color: var(--text);
                background: var(--input-bg-focus);
                transform: translate(-4px, -4px);
                box-shadow: 4px 4px 0px var(--accent);
              }
              .sk-label {
                display: block;
                font-size: 11px;
                text-transform: uppercase;
                letter-spacing: 0.1em;
                color: var(--muted);
                margin-bottom: 8px;
                font-weight: 700;
              }
              .sk-btn {
                background: var(--text);
                color: var(--bg);
                border: none;
                padding: 24px 40px;
                font-family: 'Bricolage Grotesque', sans-serif;
                font-size: 20px;
                font-weight: 800;
                text-transform: uppercase;
                cursor: pointer;
                transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                border-radius: 4px;
                width: 100%;
                margin-top: 20px;
                letter-spacing: -0.02em;
              }
              .sk-btn:hover {
                background: var(--accent);
                color: ${isDark ? '#000' : '#fff'};
                transform: translate(-6px, -6px);
                box-shadow: 6px 6px 0px var(--text);
              }
              .sk-btn:active {
                transform: translate(0px, 0px);
                box-shadow: 0px 0px 0px var(--text);
              }
              .sk-sect {
                 margin-bottom: 60px;
              }
              .sk-sect-title {
                font-family: 'Bricolage Grotesque', sans-serif;
                font-size: 28px;
                font-weight: 800;
                text-transform: uppercase;
                border-bottom: 3px solid var(--text);
                padding-bottom: 12px;
                margin-bottom: 30px;
                color: var(--text);
                letter-spacing: -0.03em;
              }
              .sk-row {
                display: grid;
                grid-template-columns: 1fr;
                gap: 20px;
              }
              @media (min-width: 768px) {
                .sk-row { grid-template-columns: 1fr 1fr; }
              }
              .sk-back {
                background: transparent;
                border: 1px solid var(--border);
                color: var(--text);
                padding: 10px 20px;
                font-family: 'JetBrains Mono', monospace;
                font-weight: 700;
                font-size: 13px;
                cursor: pointer;
                border-radius: 4px;
                text-transform: uppercase;
                transition: 0.2s;
              }
              .sk-back:hover {
                 background: var(--text);
                 color: var(--bg);
              }
              @keyframes sk-reveal {
                from { opacity: 0; transform: translateY(30px); filter: blur(8px); }
                to { opacity: 1; transform: translateY(0); filter: blur(0); }
              }
              .anim-1 { animation: sk-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; opacity: 0; }
              .anim-2 { animation: sk-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; opacity: 0; }
              .anim-3 { animation: sk-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards; opacity: 0; }
              .anim-4 { animation: sk-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards; opacity: 0; }
              
              .sk-decorative-cross {
                position: absolute;
                width: 20px;
                height: 20px;
                opacity: 0.3;
              }
              .sk-decorative-cross::before, .sk-decorative-cross::after {
                content: '';
                position: absolute;
                background: var(--text);
              }
              .sk-decorative-cross::before { width: 100%; height: 1px; top: 9px; left: 0; }
              .sk-decorative-cross::after { height: 100%; width: 1px; top: 0; left: 9px; }
            `}
            </style>

            <div className="sk-grid">
                <div className="sk-left">
                    <div style={{ zIndex: 10, position: 'relative' }}>
                        <button onClick={onBack} className="sk-back">← Retreat</button>
                    </div>

                    <div style={{ marginTop: '10vh', position: 'relative', zIndex: 10 }}>
                        <div className="sk-decorative-cross" style={{ top: '-40px', left: '0%' }}></div>
                        <div className="sk-heading anim-1" style={{ fontSize: 'clamp(48px, 6vw, 96px)' }}>
                            SYSTEM<br />
                            <span style={{ color: 'transparent', WebkitTextStroke: '1.5px var(--muted)' }}>NEW</span><br />
                            <span style={{ color: 'var(--accent)' }}>NODE</span>
                        </div>
                        <div className="anim-2" style={{ marginTop: 30, fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', maxWidth: 250 }}>
                            <p>Initialize a new operative node into the network architecture. Verification protocols apply automatically.</p>
                        </div>
                    </div>

                    <div style={{ fontSize: 10, opacity: 0.4, marginTop: 40, letterSpacing: '0.1em' }} className="anim-3">
                        V. 2.0.4 - ENCRYPTED MOD
                    </div>

                    <svg style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '100%', opacity: 0.03, pointerEvents: 'none' }}>
                        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--text)" strokeWidth="1" />
                        </pattern>
                        <rect width="100%" height="100%" fill="url(#grid)" />
                    </ svg>
                </div>

                <div className="sk-right">
                    <div style={{ maxWidth: 700 }}>
                        <div className="sk-sect anim-2">
                            <div className="sk-sect-title">01 / Node Identify</div>
                            <div className="sk-row">
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Full Designation *</label>
                                    <input className="sk-input" placeholder="e.g. Jane Doe" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                                </div>
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Comms Address (Email) * — used to log in</label>
                                    <input className="sk-input" type="email" placeholder="jane@qmex.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                                </div>
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Sector (Department)</label>
                                    <input className="sk-input" placeholder="Engineering" value={form.dept} onChange={e => setForm({ ...form, dept: e.target.value })} />
                                </div>
                            </div>

                            <div className="sk-row" style={{ marginTop: 10 }}>
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Hierarchy Level</label>
                                    <select className="sk-input" style={{ cursor: 'pointer' }} value={form.teamRole} onChange={e => setForm({ ...form, teamRole: e.target.value })}>
                                        <option value="team_member">Operative (Member)</option>
                                        <option value="team_leader">Commander (Leader)</option>
                                    </select>
                                </div>
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Assigned Commander</label>
                                    <select className="sk-input" style={{ cursor: 'pointer' }} value={form.teamLeaderId} onChange={e => setForm({ ...form, teamLeaderId: e.target.value })}>
                                        <option value="">-- Unassigned --</option>
                                        {users.filter(u => u.teamRole === "team_leader").map(tl => (
                                            <option key={tl.id} value={tl.id}>{tl.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="sk-input-wrap" style={{ marginTop: 10 }}>
                                <label className="sk-label">Remuneration Protocol (₹ Salary)</label>
                                <input type="number" className="sk-input" placeholder="0.00" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} />
                            </div>
                        </div>

                        <div className="sk-sect anim-3">
                            <div className="sk-sect-title">02 / Security</div>
                            <div className="sk-row">
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Network Username *</label>
                                    <input className="sk-input" placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
                                </div>
                                <div className="sk-input-wrap">
                                    <label className="sk-label">Passkey *</label>
                                    <input type="password" className="sk-input" placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                                </div>
                            </div>
                        </div>

                        <div className="anim-4" style={{ marginTop: 80 }}>
                            {message.text && (
                                <div style={{ padding: '16px 20px', marginBottom: 20, borderLeft: `4px solid ${message.type === 'success' ? 'var(--accent)' : 'red'}`, background: 'var(--input-bg)', fontSize: 13, fontWeight: 700, color: message.type === 'success' ? 'var(--accent)' : 'red' }}>
                                    {message.text}
                                </div>
                            )}

                            <button className="sk-btn" onClick={handleRegister} disabled={loading} style={{ opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
                                {loading ? 'INITIALIZING...' : 'INITIALIZE NODE →'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
