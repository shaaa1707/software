import { useState, useRef, useEffect } from "react";
import { styles } from "../styles";
import { useApp } from "../context/AppContext";
import { useActions } from "../context/ActionsContext";
import { useNavigate } from "react-router-dom";

const gold = "#fbbf24";
const goldDark = "#d97706";

export default function OwnerLoginScreen() {
    const navigate = useNavigate();
    const { settings, isDark, errorMsg, setErrorMsg } = useApp();
    const { handleLogin: onLogin, handleGoogleLogin: onGoogleLogin, handleRegister: onRegister } = useActions();

    const [tab, setTab] = useState("login"); // 'login' | 'register'

    // Login state
    const [loginEmail, setLoginEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [showLoginPass, setShowLoginPass] = useState(false);

    // Register state
    const [regName, setRegName] = useState("");
    const [regUsername, setRegUsername] = useState("");
    const [regEmail, setRegEmail] = useState("");
    const [regPhone, setRegPhone] = useState("");
    const [regCompany, setRegCompany] = useState("");
    const [regPassword, setRegPassword] = useState("");
    const [regConfirmPass, setRegConfirmPass] = useState("");
    const [showRegPass, setShowRegPass] = useState(false);

    // Shared state
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [pendingMsg, setPendingMsg] = useState(""); // shown after successful owner registration

    const passwordRef = useRef(null);

    const clearError = () => { setError(""); setErrorMsg(""); };

    const switchTab = (t) => {
        setTab(t);
        clearError();
    };

    // ── LOGIN SUBMIT ──────────────────────────────────────────────────────────
    const handleLoginSubmit = async () => {
        clearError();
        if (!loginEmail || !loginPassword) { setError("Please fill all fields"); return; }
        if (!loginEmail.includes("@")) { setError("Please enter a valid email address"); return; }
        setIsLoading(true);
        try {
            const ok = await onLogin(loginEmail.trim().toLowerCase(), loginPassword, "owner");
            if (!ok) setError("Invalid credentials or not an Owner account.");
        } catch (err) {
            setError(err.message || "Authentication failed");
        } finally {
            setIsLoading(false);
        }
    };

    // ── REGISTER SUBMIT ───────────────────────────────────────────────────────
    const handleRegisterSubmit = async () => {
        clearError();
        if (!regName || !regEmail || !regPassword || !regCompany) {
            setError("Please fill all required fields"); return;
        }
        if (!regEmail.includes("@")) { setError("Please enter a valid email address"); return; }
        if (regPassword.length < 6) { setError("Password must be at least 6 characters"); return; }
        if (regPassword !== regConfirmPass) { setError("Passwords do not match"); return; }

        setIsLoading(true);
        try {
            const result = await onRegister(regName, regEmail, regPassword, "owner", {
                phone: regPhone,
                username: regUsername || regName,
                companyName: regCompany,
            });
            if (result?.justRegistered) {
                setPendingMsg(
                    `🎉 Registration successful! Your owner account is now under review. ` +
                    `You'll be able to log in once the Super Admin approves your request.`
                );
            }
        } catch (err) {
            setError(err.message || "Registration failed");
        } finally {
            setIsLoading(false);
        }
    };

    const ownerStyles = {
        card: {
            ...styles.loginCard,
            border: `2px solid ${gold}`,
            boxShadow: `0 0 40px ${gold}33`,
            background: "#0a0a0a",
        },
        input: { ...styles.input, color: "#fff", borderColor: `${gold}44` },
        btn: {
            ...styles.loginBtn,
            background: `linear-gradient(135deg, ${gold}, ${goldDark})`,
            color: "#000", fontWeight: 900, letterSpacing: 1,
        },
    };

    // Scroll to top when switching tabs (must be before any early returns)
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [tab]);

    const displayError = error || errorMsg;

    // ── PENDING APPROVAL SCREEN ───────────────────────────────────────────────
    if (pendingMsg) {
        return (
        <div style={{ ...styles.screen, background: "#050505" }}>
            <div style={{ ...styles.loginBg, alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ ...ownerStyles.card, maxWidth: 480, textAlign: "center" }} className="scale-in">
                        <div style={{ fontSize: 64, marginBottom: 24 }}>⏳</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: gold, marginBottom: 16, lineHeight: 1.3 }}>
                            Awaiting Super Admin Approval
                        </div>
                        <div style={{ fontSize: 14, color: "#aaa", lineHeight: 1.7, marginBottom: 28 }}>
                            {pendingMsg}
                        </div>
                        <div style={{
                            background: `${gold}15`, border: `1px solid ${gold}33`,
                            borderRadius: 12, padding: "14px 20px", marginBottom: 24,
                        }}>
                            <div style={{ fontSize: 12, color: gold, fontWeight: 700, marginBottom: 6 }}>📋 What happens next?</div>
                            <div style={{ fontSize: 12, color: "#888", textAlign: "left", lineHeight: 1.8 }}>
                                1. Super Admin reviews your registration<br />
                                2. You will be notified upon approval<br />
                                3. Return here to login once approved
                            </div>
                        </div>
                        <button
                            style={{ ...ownerStyles.btn, width: "100%" }}
                            onClick={() => { setPendingMsg(""); setTab("login"); }}
                        >
                            ← Back to Owner Login
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const displayErrorLocal = error || errorMsg;

    return (
        <div style={{ ...styles.screen, background: "#050505", overflowY: 'auto' }}>
            <div style={{
                ...styles.loginBg,
                alignItems: tab === 'register' ? 'flex-start' : 'center',
                paddingTop: tab === 'register' ? 32 : 24,
                paddingBottom: 32,
                minHeight: '100vh',
            }}>
                <div style={{
                    ...ownerStyles.card,
                    padding: tab === 'register' ? '32px 40px' : '48px',
                }} className="scale-in">

                    {/* BACK BUTTON */}
                    <button
                        onClick={() => navigate("/login")}
                        style={{
                            background: "none", border: "none", color: `${gold}66`, fontSize: 10,
                            fontWeight: 900, cursor: "pointer", marginBottom: 20, letterSpacing: 2,
                            display: "flex", alignItems: "center", justifyContent: "center", width: "100%",
                        }}
                    >
                        ❮ BACK TO SYSTEM LOGIN
                    </button>

                    {/* AVATAR */}
                    <div style={{ textAlign: "center", marginBottom: 24 }}>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                            <div style={{ position: "relative" }}>
                                <div style={{ position: "absolute", inset: -20, background: gold, opacity: 0.2, filter: "blur(30px)", borderRadius: "50%" }} />
                                <div style={{ ...styles.avatar, width: 80, height: 80, fontSize: 40, border: `3px solid ${gold}`, background: "#1a1a1a", position: "relative", zIndex: 1 }}>
                                    {settings.logo?.startsWith("data:image") ? (
                                        <img src={settings.logo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    ) : "👑"}
                                </div>
                            </div>
                        </div>
                        <div style={{ ...styles.logoText, fontSize: 28, color: gold, textShadow: `0 0 10px ${gold}66` }}>OWNER PORTAL</div>
                        <div style={{ fontSize: 10, color: gold, opacity: 0.7, letterSpacing: "0.5em", fontWeight: 700 }}>SYSTEM SOVEREIGN ACCESS</div>
                    </div>

                    {/* TAB SWITCHER */}
                    <div style={{
                        display: "flex", background: "#111", borderRadius: 12, padding: 4,
                        marginBottom: 24, border: `1px solid ${gold}22`,
                    }}>
                        {["login", "register"].map(t => (
                            <button
                                key={t}
                                onClick={() => switchTab(t)}
                                style={{
                                    flex: 1, padding: "10px", borderRadius: 10, border: "none",
                                    cursor: "pointer", fontWeight: 800, fontSize: 12,
                                    textTransform: "uppercase", letterSpacing: 1,
                                    background: tab === t ? `linear-gradient(135deg, ${gold}, ${goldDark})` : "transparent",
                                    color: tab === t ? "#000" : `${gold}88`,
                                    transition: "all 0.2s",
                                }}
                            >
                                {t === "login" ? "🔑 Login" : "📝 Register"}
                            </button>
                        ))}
                    </div>

                    <div style={{ padding: "0 4px" }}>

                        {/* ── LOGIN FORM ── */}
                        {tab === "login" && (
                            <>
                                {/* Google Login */}
                                <button
                                    className="btn-premium card-hover"
                                    style={{
                                        ...ownerStyles.btn, background: "white", color: "#000",
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        gap: 12, marginBottom: 20,
                                    }}
                                    onClick={async () => {
                                        setIsLoading(true);
                                        try { await onGoogleLogin(true); } catch (err) { setError(err.message || "Google Login failed"); } finally { setIsLoading(false); }
                                    }}
                                >
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" alt="Google" style={{ width: 18 }} />
                                    Owner Gmail Login
                                </button>

                                <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "16px 0" }}>
                                    <div style={{ flex: 1, height: 1, background: `${gold}22` }} />
                                    <span style={{ fontSize: 10, color: gold, fontWeight: 900, opacity: 0.5 }}>OR EMAIL</span>
                                    <div style={{ flex: 1, height: 1, background: `${gold}22` }} />
                                </div>

                                {/* Email */}
                                <div style={styles.inputGroup}>
                                    <div style={{ ...styles.inputWrap, background: "#111", border: `1px solid ${gold}33` }}>
                                        <span style={{ ...styles.inputIcon, color: gold }}>✉️</span>
                                        <input
                                            className="input-premium"
                                            style={ownerStyles.input}
                                            placeholder="Owner Email"
                                            value={loginEmail}
                                            onChange={e => { setLoginEmail(e.target.value); clearError(); }}
                                            onKeyDown={e => e.key === "Enter" && passwordRef.current?.focus()}
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div style={styles.inputGroup}>
                                    <div style={{ ...styles.inputWrap, background: "#111", border: `1px solid ${gold}33` }}>
                                        <span style={{ ...styles.inputIcon, color: gold }}>🔒</span>
                                        <input
                                            className="input-premium"
                                            style={ownerStyles.input}
                                            type={showLoginPass ? "text" : "password"}
                                            placeholder="Access Key"
                                            value={loginPassword}
                                            ref={passwordRef}
                                            onChange={e => { setLoginPassword(e.target.value); clearError(); }}
                                            onKeyDown={e => e.key === "Enter" && handleLoginSubmit()}
                                        />
                                        <span style={{ ...styles.inputIcon, right: 16, left: "auto", cursor: "pointer", color: gold }} onClick={() => setShowLoginPass(!showLoginPass)}>
                                            {showLoginPass ? "🙈" : "👁️"}
                                        </span>
                                    </div>
                                </div>

                                {displayErrorLocal && (
                                    <div style={{ color: "#ef4444", fontSize: 12, marginBottom: 14, textAlign: "center", fontWeight: 700, lineHeight: 1.5, background: "#ef444415", padding: "10px 14px", borderRadius: 10, border: "1px solid #ef444433" }}>
                                        {displayErrorLocal}
                                    </div>
                                )}

                                <button
                                    className="btn-premium"
                                    style={{ ...ownerStyles.btn, opacity: isLoading ? 0.7 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                                    onClick={handleLoginSubmit}
                                    disabled={isLoading}
                                >
                                    {isLoading ? "Authorizing..." : "AUTHORIZE SESSION ❯"}
                                </button>
                            </>
                        )}

                        {/* ── REGISTER FORM ── */}
                        {tab === "register" && (
                            <>
                                <div style={{ fontSize: 12, color: `${gold}88`, textAlign: "center", marginBottom: 16, lineHeight: 1.6 }}>
                                    Register your business. Your account will be reviewed and activated by the Super Admin.
                                </div>

                                {/* Full Name */}
                                {[
                                    { icon: "👤", placeholder: "Full Name *", value: regName, set: setRegName },
                                    { icon: "🏷️", placeholder: "Username (optional)", value: regUsername, set: setRegUsername },
                                    { icon: "✉️", placeholder: "Email Address *", value: regEmail, set: setRegEmail },
                                    { icon: "📱", placeholder: "Phone Number (optional)", value: regPhone, set: setRegPhone },
                                    { icon: "🏢", placeholder: "Company / Business Name *", value: regCompany, set: setRegCompany },
                                ].map(field => (
                                    <div key={field.placeholder} style={styles.inputGroup}>
                                        <div style={{ ...styles.inputWrap, background: "#111", border: `1px solid ${gold}33` }}>
                                            <span style={{ ...styles.inputIcon, color: gold }}>{field.icon}</span>
                                            <input
                                                className="input-premium"
                                                style={ownerStyles.input}
                                                placeholder={field.placeholder}
                                                value={field.value}
                                                onChange={e => { field.set(e.target.value); clearError(); }}
                                            />
                                        </div>
                                    </div>
                                ))}

                                {/* Password */}
                                <div style={styles.inputGroup}>
                                    <div style={{ ...styles.inputWrap, background: "#111", border: `1px solid ${gold}33` }}>
                                        <span style={{ ...styles.inputIcon, color: gold }}>🔒</span>
                                        <input
                                            className="input-premium"
                                            style={ownerStyles.input}
                                            type={showRegPass ? "text" : "password"}
                                            placeholder="Password (min 6 chars) *"
                                            value={regPassword}
                                            onChange={e => { setRegPassword(e.target.value); clearError(); }}
                                        />
                                        <span style={{ ...styles.inputIcon, right: 16, left: "auto", cursor: "pointer", color: gold }} onClick={() => setShowRegPass(!showRegPass)}>
                                            {showRegPass ? "🙈" : "👁️"}
                                        </span>
                                    </div>
                                </div>

                                {/* Confirm Password */}
                                <div style={styles.inputGroup}>
                                    <div style={{ ...styles.inputWrap, background: "#111", border: `1px solid ${gold}33` }}>
                                        <span style={{ ...styles.inputIcon, color: gold }}>🔑</span>
                                        <input
                                            className="input-premium"
                                            style={ownerStyles.input}
                                            type="password"
                                            placeholder="Confirm Password *"
                                            value={regConfirmPass}
                                            onChange={e => { setRegConfirmPass(e.target.value); clearError(); }}
                                            onKeyDown={e => e.key === "Enter" && handleRegisterSubmit()}
                                        />
                                    </div>
                                </div>

                                {displayErrorLocal && (
                                    <div style={{ color: "#ef4444", fontSize: 12, marginBottom: 14, textAlign: "center", fontWeight: 700, lineHeight: 1.5, background: "#ef444415", padding: "10px 14px", borderRadius: 10, border: "1px solid #ef444433" }}>
                                        {displayErrorLocal}
                                    </div>
                                )}

                                <button
                                    className="btn-premium"
                                    style={{ ...ownerStyles.btn, opacity: isLoading ? 0.7 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                                    onClick={handleRegisterSubmit}
                                    disabled={isLoading}
                                >
                                    {isLoading ? "Submitting..." : "SUBMIT APPLICATION ❯"}
                                </button>

                                <div style={{ marginTop: 14, textAlign: "center", fontSize: 11, color: `${gold}55`, lineHeight: 1.6 }}>
                                    Your account will be activated after Super Admin approval.
                                </div>
                            </>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}
