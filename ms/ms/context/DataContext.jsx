import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { db } from '../firebase';
import { 
  collection, query, where, onSnapshot, orderBy, limit, doc, getDoc, getDocs, setDoc, updateDoc 
} from 'firebase/firestore';
import { useApp } from './AppContext';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { currentUser, currentAdminId, allAdminIds, activeBranchId, activeBranchAdminId, settings, setSettings } = useApp();

  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [reports, setReports] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [messages, setMessages] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [shoots, setShoots] = useState([]);
  const [contentCalendar, setContentCalendar] = useState([]);
  const [onboarding, setOnboarding] = useState([]);
  const [taskTemplates, setTaskTemplates] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [customDocs, setCustomDocs] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [projectTemplates, setProjectTemplates] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [dbNotifications, setDbNotifications] = useState([]);
  const [loginRecords, setLoginRecords] = useState([]);
  const [calendarConfig, setCalendarConfig] = useState({});
  const [invoices, setInvoices] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [timeLogs, setTimeLogs] = useState([]);
  const [communications, setCommunications] = useState([]);
  const [clientActivity, setClientActivity] = useState([]);
  const [employeeActivity, setEmployeeActivity] = useState([]);
  
  const [taskLimit, setTaskLimit] = useState(50);
  const [invoiceLimit, setInvoiceLimit] = useState(50);

  // Helper functions from App.jsx
  const chunkArray = (arr, size) => {
    const chunks = [];
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size));
    }
    return chunks;
  };

  const queryByOwner = useCallback(async (collectionName, ownerId) => {
    const q = query(
      collection(db, collectionName),
      where('ownerId', '==', ownerId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }, []);

  const queryByAdmin = (col, orderFld = 'createdAt', lim = null) => {
    const role = currentUser?.role;
    let q;
    if (role === 'owner' && activeBranchAdminId) {
      q = query(collection(db, col), where('adminId', '==', activeBranchAdminId));
    } else if (role === 'owner' && !activeBranchAdminId) {
      if (allAdminIds.length > 0 && allAdminIds.length <= 30) {
        q = query(collection(db, col), where('adminId', 'in', allAdminIds));
      } else {
        q = query(collection(db, col), where('adminId', '==', currentUser.id));
      }
    } else {
      q = query(collection(db, col), where('adminId', '==', currentAdminId));
    }

    if (orderFld) q = query(q, orderBy(orderFld, "desc"));
    if (lim) q = query(q, limit(lim));
    return q;
  };

  const safeSnap = (q, onData, label) =>
    onSnapshot(q, onData, (err) => console.warn(`[${label}] listener error:`, err.message));

  const batchSnap = (col, onData, label, orderFld = 'createdAt', lim = null) => {
    if (currentUser?.role === 'owner' && !activeBranchAdminId && allAdminIds.length > 30) {
      const chunks = chunkArray(allAdminIds, 30);
      const partialResults = new Array(chunks.length).fill([]);
      const unsubs = chunks.map((chunk, idx) => {
        let q = query(collection(db, col), where('adminId', 'in', chunk));
        if (orderFld) q = query(q, orderBy(orderFld, "desc"));
        if (lim) q = query(q, limit(lim));
        return onSnapshot(q, (snapshot) => {
          partialResults[idx] = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
          onData(partialResults.flat());
        }, (err) => console.warn(`[${label} batch ${idx}] listener error:`, err.message));
      });
      return () => unsubs.forEach(u => u());
    }
    return safeSnap(queryByAdmin(col, orderFld, lim), (snapshot) => {
      onData(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
    }, label);
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    if (!currentAdminId && currentUser?.role !== 'owner') return;

    const unsubs = [
      safeSnap(queryByAdmin("tasks", "createdAt", taskLimit), snap => setTasks(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "tasks"),
      safeSnap(queryByAdmin("reports"), snap => setReports(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "reports"),
      safeSnap(queryByAdmin("announcements"), snap => setAnnouncements(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "announcements"),
      safeSnap(queryByAdmin("messages"), snap => setMessages(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "messages"),
      safeSnap(queryByAdmin("finance"), snap => { /* handled by sub-collections now */ }, "finance"),
      safeSnap(queryByAdmin("inventory"), snap => { /* handle inventory state */ }, "inventory"),
      safeSnap(queryByAdmin("leaves"), snap => setLeaves(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "leaves"),
      safeSnap(queryByAdmin("projects"), snap => setProjects(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "projects"),
      safeSnap(queryByAdmin("tracker"), snap => setLoginRecords(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "tracker"),
      safeSnap(queryByAdmin("taskTemplates"), snap => setTaskTemplates(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "taskTemplates"),
      safeSnap(queryByAdmin("shoots"), snap => setShoots(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "shoots"),
      safeSnap(queryByAdmin("contentCalendar"), snap => setContentCalendar(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "contentCalendar"),
      safeSnap(queryByAdmin("onboarding"), snap => setOnboarding(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "onboarding"),
      safeSnap(queryByAdmin("attendance"), snap => setAttendanceRecords(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "attendance"),
      safeSnap(queryByAdmin("invoices", "createdAt", invoiceLimit), snap => setInvoices(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "invoices"),
      safeSnap(queryByAdmin("purchases"), snap => setPurchases(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "purchases"),
      safeSnap(queryByAdmin("quotations"), snap => setQuotations(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "quotations"),
      safeSnap(queryByAdmin("expenses"), snap => setExpenses(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "expenses"),
      safeSnap(queryByAdmin("payments"), snap => setPayments(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "payments"),
      safeSnap(queryByAdmin("vendors"), snap => setVendors(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "vendors"),
      safeSnap(queryByAdmin("timeLogs"), snap => setTimeLogs(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "timeLogs"),
      safeSnap(queryByAdmin("documents"), snap => setDocuments(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "documents"),
      safeSnap(queryByAdmin("customDocs"), snap => setCustomDocs(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "customDocs"),
      safeSnap(queryByAdmin("approvals"), snap => setApprovals(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "approvals"),
      safeSnap(queryByAdmin("automations"), snap => setAutomations(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "automations"),
      safeSnap(queryByAdmin("projectTemplates"), snap => setProjectTemplates(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "projectTemplates"),
      batchSnap("auditLog", (data) => {
        const sorted = data.sort((a, b) => {
          const dbT = val => val?.toMillis ? val.toMillis() : new Date(val || 0).getTime();
          return dbT(b.timestamp) - dbT(a.timestamp);
        });
        setAuditLogs(sorted.slice(0, 500));
      }, "auditLog", "timestamp", 500),
      onSnapshot(query(collection(db, "notifications"), where("targetUserId", "==", currentUser.id), orderBy("timestamp", "desc"), limit(50)), (snapshot) => {
        setDbNotifications(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
      }),
      onSnapshot(doc(db, "calendarConfig", currentAdminId || currentUser.id), (docSnap) => {
        if (docSnap.exists()) setCalendarConfig(docSnap.data());
      }),
      safeSnap(query(collection(db, `communications/${currentAdminId || currentUser?.id}/logs`)), snap => setCommunications(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "communications"),
      safeSnap(query(collection(db, `clientActivity/${currentAdminId || currentUser?.id}/logs`)), snap => setClientActivity(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "clientActivity"),
      safeSnap(query(collection(db, `employeeActivity/${currentAdminId || currentUser?.id}/logs`)), snap => setEmployeeActivity(snap.docs.map(d => ({ ...d.data(), id: d.id }))), "employeeActivity")
    ];

    return () => unsubs.forEach(u => typeof u === 'function' && u());
  }, [currentAdminId, currentUser?.id, activeBranchId, activeBranchAdminId, allAdminIds.length, taskLimit, invoiceLimit]);

  // Owner sees ALL users in their org via ownerId
  // All other roles see their branch via adminId (existing behaviour)
  useEffect(() => {
    if (!currentUser?.id) return;
    if (!currentAdminId && currentUser?.role !== 'owner') return;
    let q;
    if (currentUser?.role === 'owner') {
      // Owner queries by ownerId to get EVERYONE across all branches
      q = query(collection(db, 'users'), where('ownerId', '==', currentUser.id));
    } else if (activeBranchAdminId) {
      q = query(collection(db, 'users'), where('adminId', '==', activeBranchAdminId));
    } else {
      q = query(collection(db, 'users'), where('adminId', '==', currentAdminId));
    }
    const unsub = onSnapshot(q, snap => setUsers(snap.docs.map(d => ({ ...d.data(), id: d.id }))), 
      err => console.warn("[users] owner-aware listener error:", err.message));
    return unsub;
  }, [currentUser, currentAdminId, activeBranchAdminId]);

  // ── REAL-TIME UTILITIES ──
  const subscribeToCollection = (path, queryConstraints, onData) => {
    let q = collection(db, path);
    if (queryConstraints && queryConstraints.length > 0) {
      q = query(q, ...queryConstraints);
    }
    return onSnapshot(q, (snapshot) => {
      onData(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
    }, (err) => console.warn(`[Subscription: ${path}] error:`, err.message));
  };

  const subscribeToDoc = (path, onData) => {
    return onSnapshot(doc(db, path), (docSnap) => {
      if (docSnap.exists()) onData({ ...docSnap.data(), id: docSnap.id });
      else onData(null);
    }, (err) => console.warn(`[Doc Subscription: ${path}] error:`, err.message));
  };

  const subscribeToChannels = (adminId, onData) => {
    const q = query(collection(db, `chats/${adminId}/channels`));
    return onSnapshot(q, (snap) => {
      onData(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    });
  };

  const subscribeToMessages = (adminId, channelId, onData, lim = 50) => {
    const q = query(
      collection(db, `chats/${adminId}/channels/${channelId}/messages`),
      orderBy("createdAt", "desc"),
      limit(lim)
    );
    return onSnapshot(q, (snap) => {
      onData(snap.docs.map(d => ({ ...d.data(), id: d.id })).reverse());
    });
  };

  const subscribeToTyping = (adminId, channelId, onData) => {
    return onSnapshot(doc(db, `chats/${adminId}/typing/${channelId}`), (d) => {
      onData(d.exists() ? d.data() : {});
    });
  };

  const value = {
    users, setUsers, tasks, setTasks, projects, setProjects, leaves, setLeaves,
    reports, setReports, announcements, setAnnouncements, messages, setMessages, 
    attendanceRecords, setAttendanceRecords, shoots, setShoots,
    contentCalendar, setContentCalendar, onboarding, setOnboarding, 
    taskTemplates, setTaskTemplates, documents, setDocuments, 
    customDocs, setCustomDocs, approvals, setApprovals,
    automations, setAutomations, projectTemplates, setProjectTemplates, 
    auditLogs, setAuditLogs, dbNotifications, setDbNotifications, 
    loginRecords, setLoginRecords,
    calendarConfig, setCalendarConfig, 
    invoices, setInvoices, purchases, setPurchases, quotations, setQuotations, 
    expenses, setExpenses, payments, setPayments, vendors, setVendors, 
    finance: invoices, // Legacy compatibility
    statusBadge: null, 
    priorityBadge: null, // placeholder if needed by legacy
    timeLogs, setTimeLogs,
    communications, setCommunications, clientActivity, setClientActivity,
    employeeActivity, setEmployeeActivity,
    taskLimit, setTaskLimit, invoiceLimit, setInvoiceLimit,
    queryByOwner, queryByAdmin,
    subscribeToCollection, subscribeToDoc,
    subscribeToChannels, subscribeToMessages, subscribeToTyping
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
