import React from 'react';
import { styles } from '../styles';

export default function LogoutScreen({ isDark, settings, currentUser }) {
    return (
        <div style={{ ...styles.screen, justifyContent: "center", alignItems: "center" }}>
            <div className="scale-in" style={{ textAlign: "center", padding: 48, background: "var(--surface)", borderRadius: 32, border: "1px solid var(--border)", boxShadow: "var(--shadow-2xl)", maxWidth: 400, width: "90%" }}>
                <div style={{ ...styles.avatar, width: 80, height: 80, margin: "0 auto 24px", fontSize: 32, background: currentUser?.color || "var(--accent)" }}>
                    {currentUser?.avatar || "🔒"}
                </div>
                <div style={{ ...styles.logoText, fontSize: 24 }}>System Secure</div>
                <div style={{ color: "var(--text-muted)", fontSize: 14, fontWeight: 500, marginTop: 12, lineHeight: 1.6 }}>
                    Thank you for your contribution, <strong>{currentUser?.name}</strong>.
                    <br />Your session has been terminated securely.
                </div>
                <div style={{ marginTop: 32, display: "flex", justifyContent: "center", gap: 8 }}>
                    <div className="pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)" }} />
                    <div className="pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", animationDelay: "0.2s" }} />
                    <div className="pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", animationDelay: "0.4s" }} />
                </div>
                <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 800, letterSpacing: 2, marginTop: 24, textTransform: "uppercase" }}>Returning to portal...</div>
            </div>
        </div>
    );
}
