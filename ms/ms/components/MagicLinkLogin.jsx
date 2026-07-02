import React, { useEffect, useState } from "react";
import { db, auth } from "../firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { signInWithEmailAndPassword } from "firebase/auth";

export default function MagicLinkLogin({ onSuccess }) {
  const [status, setStatus] = useState("Verifying your magic link…");
  const [error, setError] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("magic");
    if (!token) { setError("Invalid or missing magic link token."); return; }

    (async () => {
      try {
        const ref = doc(db, "magicLinks", token);
        const snap = await getDoc(ref);
        if (!snap.exists()) { setError("This link is invalid or has expired."); return; }
        const data = snap.data();
        if (data.used) { setError("This link has already been used. Ask your admin for a new one."); return; }
        if (data.expiresAt < Date.now()) { setError("This link has expired. Ask your admin for a new one."); return; }
        await updateDoc(ref, { used: true });
        await signInWithEmailAndPassword(auth, data.email, data.tempPassword);
        onSuccess();
      } catch (e) {
        console.error("Magic link error:", e);
        setError("Login failed: " + e.message);
      }
    })();
  }, []);

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a" }}>
      <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 24, padding: 48, textAlign: "center", maxWidth: 400, width: "100%" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>{error ? "❌" : "🔗"}</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#f1f5f9", marginBottom: 8 }}>Magic Login</div>
        {error
          ? <div style={{ color: "#ef4444", fontSize: 14 }}>{error}</div>
          : <div style={{ color: "#94a3b8", fontSize: 14 }}>{status}</div>
        }
      </div>
    </div>
  );
}
