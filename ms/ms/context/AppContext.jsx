import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, collection, query, where, updateDoc } from 'firebase/firestore';

// ── Hardcoded Super Admin credentials (matches real provisioned Owner account) ──
const SUPER_ADMIN_EMAIL    = 'vishnurioqmex@gmail.com';
const SUPER_ADMIN_PASSWORD = '123456';
const SUPER_ADMIN_USER     = {
  id: 'zvAc9YJ2WBQeXj2CNw3C9e1ZfKI2',
  name: 'Super Admin',
  email: SUPER_ADMIN_EMAIL,
  role: 'owner', // System recognizes SA as an Owner
  status: 'approved',
};
const SA_SESSION_KEY = 'qmex_superadmin_session';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    // Restore Super Admin session on page refresh (sessionStorage persists within browser tab)
    try {
      if (sessionStorage.getItem(SA_SESSION_KEY) === 'true') {
        return { ...SUPER_ADMIN_USER };
      }
    } catch { /* ignore */ }
    return null;
  });

  const [isDark, setIsDark] = useState(() => {
    try { return JSON.parse(localStorage.getItem("qmex_isDark")) || false; } catch { return false; }
  });
  const [settings, setSettings] = useState({});
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [branches, setBranches] = useState([]);
  const [activeBranchId, setActiveBranchId] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [lastCreatedTask, setLastCreatedTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    localStorage.setItem("qmex_isDark", JSON.stringify(isDark));
    if (isDark) {
      document.body.classList.remove('light-theme');
    } else {
      document.body.classList.add('light-theme');
    }
  }, [isDark]);

  const toggleTheme = async () => {
    const newDark = !isDark;
    setIsDark(newDark);
    if (currentUser && currentUser.role !== 'superadmin' && currentUser.email !== SUPER_ADMIN_EMAIL) {
      try {
        await updateDoc(doc(db, "users", currentUser.id), { isDark: newDark });
      } catch (err) { console.error("Theme Sync Error:", err); }
    }
  };

  // ── Super Admin real login ──
  // Authenticates with the real 'Owner' account provisioned for vishnurioqmex@gmail.com
  const loginAsSuperAdmin = async (password) => {
    if (password !== SUPER_ADMIN_PASSWORD) return { success: false, error: "Incorrect Super Admin password." };

    try { sessionStorage.setItem(SA_SESSION_KEY, 'true'); } catch { /* ignore */ }
    setErrorMsg('');

    try {
      await signInWithEmailAndPassword(auth, SUPER_ADMIN_EMAIL, password);
      return { success: true };
    } catch (err) {
      console.error('Super Admin Firebase Auth failed:', err.code, err.message);
      
      // Auto-create for dev environments if user-not-found or invalid-cred
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
         try {
             const cred = await createUserWithEmailAndPassword(auth, SUPER_ADMIN_EMAIL, password);
             // Create user document in Firestore to fulfill auth rules and queries
             await setDoc(doc(db, "users", cred.user.uid), SUPER_ADMIN_USER);
             return { success: true };
         } catch (createErr) {
             console.error('Super Admin Auto-Create failed:', createErr);
             sessionStorage.removeItem(SA_SESSION_KEY);
             return { success: false, error: "Authentication failed. " + err.message };
         }
      }

      sessionStorage.removeItem(SA_SESSION_KEY);
      return { success: false, error: err.message };
    }
  };

  // ── Super Admin logout ──
  const logoutSuperAdmin = async () => {
    try { sessionStorage.removeItem(SA_SESSION_KEY); } catch { /* ignore */ }
    try { await signOut(auth); } catch { /* ignore */ }
    setCurrentUser(null);
  };

  useEffect(() => {
    const handleOnline  = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); };
  }, []);

  // ── Firebase Auth listener ──
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      // 1. If no user, or it's an anonymous user, clear everything
      if (!firebaseUser || firebaseUser.isAnonymous) {
        if (firebaseUser?.isAnonymous) await signOut(auth);
        setCurrentUser(null);
        setIsLoading(false);
        return;
      }

      // 2. Check if this is the Super Admin session
      const isSA = sessionStorage.getItem(SA_SESSION_KEY) === 'true' && firebaseUser.email === SUPER_ADMIN_EMAIL;

      if (isSA) {
        setCurrentUser({ ...SUPER_ADMIN_USER });
        setIsLoading(false);
        return;
      }

      // 3. Normal user logic
      try {
        const snap = await getDoc(doc(db, "users", firebaseUser.uid));
        if (snap.exists()) {
          const userData = snap.data();

          // ── Block unapproved / rejected owners ──
          if (userData.role === 'owner' && userData.status !== 'approved') {
            await signOut(auth);
            setCurrentUser(null);
            const msg = userData.status === 'rejected'
              ? `Your owner account was rejected. ${userData.rejectionReason ? 'Reason: ' + userData.rejectionReason : 'Contact the Super Admin.'}`
              : 'Your owner account is pending approval. Please wait for the Super Admin to review your request.';
            setErrorMsg(msg);
            setIsLoading(false);
            return;
          }

          setCurrentUser({ id: firebaseUser.uid, ...userData });
          if (userData.isDark !== undefined) setIsDark(userData.isDark);
        } else {
          // Authenticated but no Firestore record → sign out
          await signOut(auth);
          setCurrentUser(null);
        }
      } catch (err) {
        console.error("Auth Hook Error:", err);
        setCurrentUser(null);
      }
      setIsLoading(false);
    });
    return () => unsub();
  }, []);

  // Settings listener (skip for superadmin — no Firestore settings doc)
  useEffect(() => {
    if (!currentUser || currentUser.role === 'superadmin' || currentUser.email === SUPER_ADMIN_EMAIL) return;
    const adminId = currentUser.role === 'admin' ? currentUser.id : (currentUser.adminId || currentUser.id);
    const unsub = onSnapshot(doc(db, "settings", adminId), (snap) => {
      if (snap.exists()) setSettings(snap.data());
    });
    return unsub;
  }, [currentUser]);

  // Branches listener
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'owner') return;
    const unsub = onSnapshot(
      query(collection(db, "branches"), where("ownerId", "==", currentUser.id)),
      (snap) => setBranches(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return unsub;
  }, [currentUser]);

  // Logic for Admin IDs (God Mode support)
  const activeBranchAdminId = React.useMemo(() => {
    if (!activeBranchId) return null;
    return branches.find(b => b.id === activeBranchId)?.adminId || null;
  }, [activeBranchId, branches]);

  const currentAdminId = React.useMemo(() => {
    if (!currentUser) return null;
    const role = currentUser.role;
    if (role === 'owner' && activeBranchAdminId) return activeBranchAdminId;
    if (role === 'owner') return currentUser.id;
    if (role === 'admin') return currentUser.id;
    return currentUser.adminId || null;
  }, [currentUser, activeBranchAdminId]);

  const allAdminIds = React.useMemo(() => {
    if (currentUser?.role !== 'owner') return [];
    const ids = new Set([currentUser.id]);
    branches.forEach(b => { if (b.adminId) ids.add(b.adminId); });
    return [...ids];
  }, [currentUser, branches]);

  const value = {
    currentUser, setCurrentUser,
    currentAdminId, allAdminIds, activeBranchAdminId,
    isDark, setIsDark, toggleTheme,
    settings, setSettings,
    isOnline,
    branches, setBranches,
    activeBranchId, setActiveBranchId,
    isSearchOpen, setIsSearchOpen,
    isAiAssistantOpen, setIsAiAssistantOpen,
    lastCreatedTask, setLastCreatedTask,
    isLoading,
    errorMsg, setErrorMsg,
    loginAsSuperAdmin,
    logoutSuperAdmin,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
