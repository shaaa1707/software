import React, { useState, useRef } from "react";
import { styles } from "../styles";
import { useApp } from "../context/AppContext";
import { useActions } from "../context/ActionsContext";
import { useNavigate } from "react-router-dom";

const SUPER_ADMIN_EMAIL = "vishnurioqmex@gmail.com";

export default function LoginScreen() {
    const navigate = useNavigate();
    const { settings, isDark, errorMsg, loginAsSuperAdmin } = useApp();
    const { 
        handleLogin: onLogin, 
        handleGoogleLogin: onAdminGoogleLogin, 
        handleRegister: onRegister 
    } = useActions();
    const [isRegistering, setIsRegistering] = useState(false);
    const [name, setName] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [loginType, setLoginType] = useState("admin"); // 'admin' | 'employee' | 'client'
    const [isSuperAdminMode, setIsSuperAdminMode] = useState(false);
    const passwordInputRef = useRef(null);

    const isAdminMode = loginType === "admin";

    const activateSuperAdmin = () => {
        setIsSuperAdminMode(true);
        setLoginType("admin");
        setIsRegistering(false);
        setUsername(SUPER_ADMIN_EMAIL);
        setPassword("");
        setError("");
        // Focus password field after render
        setTimeout(() => passwordInputRef.current?.focus(), 100);
    };


    const handleSubmit = async () => {
        if (!username || !password || (isRegistering && !name)) { setError("Please fill all fields"); return; }

        // ── Super Admin: client-side auth only — NO Firebase email/password call ──
        if (isSuperAdminMode) {
            const res = await loginAsSuperAdmin(password);
            if (res && res.success) {
                navigate("/superadmin");
            } else {
                setError(res?.error || "Incorrect Super Admin password. Please try again.");
            }
            return;
        }

        try {
            if (isRegistering) {
                if (onRegister) {
                    await onRegister(name, username, password, loginType);
                } else {
                    setError("Registration is not available.");
                }
            } else {
                const ok = await onLogin(username, password, loginType);
                if (!ok) setError("Invalid username or password");
            }
        } catch (err) {
            setError(err.message || "Authentication failed");
        }
    };

    const handleGoogleLogin = async () => {
        try {
            await onAdminGoogleLogin();
        } catch (err) {
            setError(err.message || "Google Login failed");
        }
    };

    return (
        <div style={styles.screen}>
            {/* Portal switcher buttons — top right */}
            <div style={{ position: "absolute", top: 24, right: 24, display: "flex", gap: 10, zIndex: 100, flexWrap: "wrap", justifyContent: "flex-end" }}>
                {/* 🛡 Super Admin — always visible, purple accent */}
                <button
                    onClick={activateSuperAdmin}
                    style={{
                        background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                        border: "none", padding: "8px 18px", borderRadius: 10,
                        color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 900,
                        boxShadow: "0 0 16px #6366f144", letterSpacing: 0.5,
                    }}>
                    🛡️ Super Admin
                </button>
                {loginType !== "admin" && (
                    <button onClick={() => { setLoginType("admin"); setIsSuperAdminMode(false); setError(""); navigate("/login"); }}
                        style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.15)", padding: "8px 16px", borderRadius: 10, color: "#ccc", cursor: "pointer", fontSize: 12, fontWeight: 700, backdropFilter: "blur(10px)" }}>
                        🛡 Admin Portal
                    </button>
                )}
                {loginType !== "employee" && (
                    <button onClick={() => { setLoginType("employee"); setIsSuperAdminMode(false); setError(""); navigate("/login"); }}
                        style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.15)", padding: "8px 16px", borderRadius: 10, color: "#ccc", cursor: "pointer", fontSize: 12, fontWeight: 700, backdropFilter: "blur(10px)" }}>
                        👤 Employee Login
                    </button>
                )}
                {/* 👑 Owner Portal — gold, always visible */}
                <button
                    onClick={() => navigate("/owner-login")}
                    style={{
                        background: "linear-gradient(135deg, #fbbf24, #d97706)",
                        border: "none", padding: "8px 18px", borderRadius: 10,
                        color: "#000", cursor: "pointer", fontSize: 12, fontWeight: 900,
                        boxShadow: "0 0 16px #fbbf2444", letterSpacing: 0.5,
                    }}>
                    👑 Owner Portal
                </button>
                {loginType !== "client" && (
                    <button onClick={() => navigate("/client-login")}
                        style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.15)", padding: "8px 16px", borderRadius: 10, color: "#ccc", cursor: "pointer", fontSize: 12, fontWeight: 700, backdropFilter: "blur(10px)" }}>
                        🏢 Client Portal
                    </button>
                )}
            </div>

            <div style={styles.loginBg}>
                <div style={styles.loginCard} className="scale-in">
                    <div style={{ textAlign: "center", marginBottom: 40 }}>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
                            <div style={{ position: "relative" }}>
                                <div style={{ position: "absolute", inset: -15, background: "var(--accent)", opacity: 0.15, filter: "blur(20px)", borderRadius: "50%", pointerEvents: "none" }}></div>
                                <div style={{ ...styles.avatar, width: 88, height: 88, fontSize: 40, boxShadow: "var(--shadow-xl)", position: "relative", zIndex: 1, pointerEvents: "none", overflow: "hidden" }} className="accent-glow">
                                    {settings.logo?.startsWith("data:image") ? (
                                        <img src={settings.logo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    ) : (
                                        settings.logo
                                    )}
                                </div>
                            </div>
                        </div>
                        <div style={{ ...styles.logoText, fontSize: 28, letterSpacing: "-0.05em" }}>
                            {isSuperAdminMode ? "Super Admin" : loginType === "admin" ? "QMEX Architecture" : loginType === "employee" ? "Personnel QMEX" : loginType === "client" ? "Client Portal" : "QMEX Login"}
                        </div>
                        <div style={{ ...styles.logoSub, letterSpacing: "0.3em", fontSize: 10 }}>
                            {isSuperAdminMode ? "SYSTEM CONTROL ACCESS" : "AUTHENTICATION PROTOCOL"}
                        </div>
                    </div>

                    {/* Super Admin Mode Banner */}
                    {isSuperAdminMode && (
                        <div style={{
                            background: "linear-gradient(135deg, #6366f115, #8b5cf615)",
                            border: "1px solid #6366f133",
                            borderLeft: "4px solid #6366f1",
                            borderRadius: 12,
                            padding: "12px 16px",
                            marginBottom: 20,
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                        }}>
                            <span style={{ fontSize: 20 }}>🛡️</span>
                            <div>
                                <div style={{ fontSize: 12, fontWeight: 800, color: "#818cf8" }}>Super Admin Mode Active</div>
                                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Enter your password to continue</div>
                            </div>
                            <button
                                onClick={() => { setIsSuperAdminMode(false); setUsername(""); setPassword(""); }}
                                style={{ marginLeft: "auto", background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 16, fontWeight: 700 }}
                            >×</button>
                        </div>
                    )}


                    <div style={{ padding: "0 8px" }}>
                        {isAdminMode && !isRegistering && !isSuperAdminMode ? (
                            <div style={{ marginBottom: 24 }}>
                                <button
                                    className="btn-premium card-hover"
                                    style={{
                                        ...styles.loginBtn,
                                        background: "white",
                                        color: "#1f2937",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 12,
                                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                                    }}
                                    onClick={handleGoogleLogin}
                                >
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" alt="Google" style={{ width: 18 }} />
                                    Continue with Gmail
                                </button>
                                <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "24px 0" }}>
                                    <div style={{ flex: 1, height: 1, background: "var(--border)" }}></div>
                                    <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>OR SYSTEM LOGIN</span>
                                    <div style={{ flex: 1, height: 1, background: "var(--border)" }}></div>
                                </div>
                            </div>
                        ) : null}

                        {isRegistering && (
                            <div style={styles.inputGroup}>
                                <div style={styles.inputWrap}>
                                    <span style={styles.inputIcon}>📝</span>
                                    <input
                                        className="input-premium"
                                        style={styles.input}
                                        placeholder="Full Name"
                                        value={name}
                                        onChange={e => { setName(e.target.value); setError(""); }}
                                    />
                                </div>
                            </div>
                        )}

                        <div style={styles.inputGroup}>
                            <div style={styles.inputWrap}>
                                <span style={styles.inputIcon}>✉️</span>
                                <input
                                    className="input-premium"
                                    style={styles.input}
                                    placeholder={loginType === "admin" ? "Email Address or Username" : "Email Address"}
                                    value={username}
                                    onChange={e => { setUsername(e.target.value); setError(""); }}
                                    onKeyDown={e => e.key === "Enter" && passwordInputRef.current?.focus()}
                                />
                            </div>
                        </div>

                        <div style={styles.inputGroup}>
                            <div style={styles.inputWrap}>
                                <span style={styles.inputIcon}>🔒</span>
                                <input
                                    className="input-premium"
                                    style={styles.input}
                                    type={showPass ? "text" : "password"}
                                    placeholder="Enter password"
                                    value={password}
                                    ref={passwordInputRef}
                                    onChange={e => { setPassword(e.target.value); setError(""); }}
                                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                                />
                                <span style={{ ...styles.inputIcon, right: 16, left: "auto", cursor: "pointer" }} onClick={() => setShowPass(!showPass)}>
                                    {showPass ? "🙈" : "👁️"}
                                </span>
                            </div>
                        </div>

                        {(error || errorMsg) && <div style={{ color: "var(--error)", fontSize: 13, marginBottom: 20, textAlign: "center", fontWeight: 700 }}>{error || errorMsg}</div>}

                        <button
                            className="btn-premium"
                            style={{
                                ...styles.loginBtn,
                                ...(isSuperAdminMode ? {
                                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                                    boxShadow: "0 0 20px #6366f144",
                                } : {})
                            }}
                            onClick={handleSubmit}
                        >
                            {isRegistering ? "Create Account →" : isSuperAdminMode ? "🛡️ Access Control Panel →" : "Sign In →"}
                        </button>

                        {!isAdminMode && (
                            <div style={{ marginTop: 24, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                                {isRegistering ? "Already have an account? " : "Don't have an account? "}
                                <span
                                    style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}
                                    onClick={() => { setIsRegistering(!isRegistering); setError(""); }}
                                >
                                    {isRegistering ? "Sign In" : "Create one"}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
