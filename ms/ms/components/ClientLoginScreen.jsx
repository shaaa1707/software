import React, { useState, useEffect } from "react";
import { styles } from '../styles';
import { useApp } from "../context/AppContext";
import { useActions } from "../context/ActionsContext";
import { useNavigate } from "react-router-dom";

export default function ClientLoginScreen() {
    const navigate = useNavigate();
    const { settings, errorMsg } = useApp();
    const { handleClientLogin } = useActions();
    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        document.body.style.background = "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)";
        return () => { document.body.style.background = ""; };
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await handleClientLogin(email, password);
            // AppContext will handle the redirect via onAuthStateChanged
        } catch (err) {
            console.error("Login Error:", err);
            if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
                setError("Invalid email or password.");
            } else {
                setError(err.message || "Failed to sign in.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "var(--font-sans)" }}>
            <div style={{ width: "100%", maxWidth: 420, background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: 40, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)", animation: "fade-in 0.6s ease-out" }}>
                
                <div style={{ textAlign: "center", marginBottom: 32 }}>
                    <button 
                        onClick={() => navigate("/login")} 
                        style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", fontSize: 11, fontWeight: 700, cursor: "pointer", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%" }}
                    >
                        ← BACK TO SYSTEM LOGIN
                    </button>
                    <div style={{ width: 64, height: 64, background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", boxShadow: "0 10px 25px rgba(59, 130, 246, 0.3)" }}>
                        <span style={{ fontSize: 24, color: "#fff", fontWeight: 800 }}>Q</span>
                    </div>
                    <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 8px 0", color: "#fff", letterSpacing: "-0.5px" }}>Client Portal</h1>
                    <p style={{ margin: 0, color: "rgba(255,255,255,0.5)", fontSize: 13, lineHeight: 1.5 }}>
                        Log in to view your project workspaces,<br/> timelines, and updates.
                    </p>
                </div>

                <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    
                    {error && (
                        <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", color: "#ef4444", padding: "12px 16px", borderRadius: 8, fontSize: 13, textAlign: "center", animation: "shake 0.3s" }}>
                            {error}
                        </div>
                    )}

                    <div>
                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8, color: "rgba(255,255,255,0.8)" }}>Email Address</label>
                        <input 
                            type="email"
                            required
                            style={{ width: "100%", padding: "12px 16px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 14, color: "#fff", outline: "none", transition: "all 0.2s" }}
                            placeholder="you@company.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onFocus={e => e.target.style.borderColor = "#3b82f6"}
                            onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8, color: "rgba(255,255,255,0.8)" }}>Password</label>
                        <input 
                            type="password"
                            required
                            style={{ width: "100%", padding: "12px 16px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 14, color: "#fff", outline: "none", transition: "all 0.2s" }}
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            onFocus={e => e.target.style.borderColor = "#3b82f6"}
                            onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
                        />
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button type="button" onClick={() => alert("Please contact your Account Manager natively to reset your credentials.")} style={{ background: "none", border: "none", color: "#3b82f6", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                            Forgot Password?
                        </button>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        style={{ marginTop: 8, width: "100%", padding: "14px", background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, transition: "transform 0.1s, box-shadow 0.2s", boxShadow: loading ? "none" : "0 8px 20px rgba(37, 99, 235, 0.4)" }}
                        onMouseDown={e => { if(!loading) e.currentTarget.style.transform = "scale(0.98)" }}
                        onMouseUp={e => { if(!loading) e.currentTarget.style.transform = "scale(1)" }}
                        onMouseLeave={e => { if(!loading) e.currentTarget.style.transform = "scale(1)" }}
                    >
                        {loading ? "Authenticating..." : "Sign In to Portal"}
                    </button>
                </form>

            </div>
        </div>
    );
}
