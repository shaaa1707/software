import React, { createContext, useContext, useCallback } from 'react';
import { 
  doc, setDoc, updateDoc, deleteDoc, collection, addDoc, 
  writeBatch, increment, arrayUnion, serverTimestamp, getDoc, getDocs, query, where 
} from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, getAuth,
  GoogleAuthProvider, signInWithPopup
} from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { db, auth, firebaseConfig } from '../firebase';
import { useApp } from './AppContext';
import { useData } from './DataContext';
import { useNotifications } from './NotificationsContext';
import { useNavigate } from 'react-router-dom';

const ActionsContext = createContext(null);

export function ActionsProvider({ children }) {
  const { currentUser, currentAdminId, activeBranchAdminId, setActiveBranchId, branches } = useApp();
  const { tasks, projects, leaves, users, calendarConfig, documents, automations, invoices } = useData();
  const { notifyUser, logAction } = useNotifications();
  const navigate = useNavigate();

  // Helper: Sanitize object for Firestore
  const sanitizeObject = (obj, excludeKeys = []) => {
    const sanitized = {};
    Object.keys(obj).forEach(key => {
      if (obj[key] !== undefined && !excludeKeys.includes(key)) {
        sanitized[key] = obj[key] === null ? null : obj[key];
      }
    });
    return sanitized;
  };

  const handleLogin = useCallback(async (username, password, loginType) => {
    const identifier = (username || "").trim().toLowerCase();
    try {
      if (identifier.includes("@")) {
        const userCredential = await signInWithEmailAndPassword(auth, identifier, password);
        const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();

          // Role mismatch check
          if (loginType === 'owner' && userData.role !== 'owner') {
            await auth.signOut();
            throw new Error("This account is not an Owner account.");
          }

          // ── Block unapproved / rejected owners ──
          if (userData.role === 'owner' && userData.status !== 'approved') {
            await auth.signOut();
            const msg = userData.status === 'rejected'
              ? `Access denied. Your application was rejected. ${userData.rejectionReason ? 'Reason: ' + userData.rejectionReason : ''}`
              : 'Access denied. Your owner account is awaiting Super Admin approval.';
            throw new Error(msg);
          }

          navigate("/dashboard");
          return userData;
        } else if (loginType === 'client') {
           const identRef = await getDoc(doc(db, "clientIdentities", userCredential.user.uid));
           if (identRef.exists()) {
              navigate("/dashboard");
              return { ...identRef.data(), role: 'client', id: identRef.data().clientId };
           }
        }
      }
      throw new Error("Invalid login");
    } catch (err) {
      console.error(err);
      throw err;
    }
  }, [navigate]);

  const handleGoogleLogin = useCallback(async (enforceOwner = false) => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const userDoc = await getDoc(doc(db, "users", result.user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (enforceOwner && userData.role !== 'owner') {
          await auth.signOut();
          throw new Error("Only Owner accounts can access the Owner Portal.");
        }
        navigate("/dashboard");
        return userData;
      } else {
        // If user doesn't exist in our users collection, sign them out
        await auth.signOut();
        throw new Error("Account not found in our records. Please contact an administrator.");
      }
    } catch (err) {
      console.error("Google Login Error:", err);
      throw err;
    }
  }, [navigate]);

  const handleRegister = useCallback(async (name, email, password, role = 'user', extraData = {}) => {
    try {
      // ── Owner registration: Save to ownerRequests and DO NOT create Auth user yet ──
      if (role === 'owner') {
        const requestData = {
          name,
          email: email.trim().toLowerCase(),
          phoneNumber: extraData.phone || '',
          companyName: extraData.companyName || '',
          username: extraData.username || name,
          password: password, // Store as is for Super Admin to create account later
          status: 'pending',
          createdAt: serverTimestamp()
        };
        await addDoc(collection(db, "ownerRequests"), requestData);
        logAction("Requested", "Auth", `Owner request from "${name}" submitted`, "pending");
        return { justRegistered: true };
      }

      // Standard registration (admin, employee, etc.)
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;
      const adminId = currentAdminId || uid;
      const userData = {
        id: uid,
        name,
        email,
        role,
        adminId,
        createdAt: new Date().toISOString(),
        portalEnabled: true,
      };
      await setDoc(doc(db, "users", uid), userData);
      logAction("Registered", "Auth", `User "${name}" registered as ${role}`, uid);
      navigate("/dashboard");
      return userData;
    } catch (err) {
      console.error("Registration Error:", err);
      throw err;
    }
  }, [currentAdminId, logAction, navigate]);

  const handleLogout = useCallback(async () => {
    await auth.signOut();
    navigate("/login");
  }, [navigate]);

  const onUpdateTask = useCallback(async (task) => {
    try {
      await updateDoc(doc(db, "tasks", task.id), task);
      logAction("Updated", "Tasks", `Task "${task.title}" updated`, task.id);
    } catch (err) { alert(err.message); }
  }, [logAction]);

  const onUpdateTaskStatus = useCallback(async (taskId, newStatus) => {
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    await updateDoc(doc(db, 'tasks', taskId), { status: newStatus });
    logAction("Status Changed", "Tasks", `Task "${t.title}" moved to ${newStatus}`, taskId);
    if (t.assignedBy && currentUser?.id && t.assignedBy !== currentUser.id) {
      notifyUser(t.assignedBy, { title: "Task Updated", text: `Task "${t.title}" moved to ${newStatus}`, icon: "🔄", link: "tasks" });
    }
  }, [tasks, currentUser, logAction, notifyUser]);

  const createTask = useCallback(async (taskData) => {
    const id = "t_" + Date.now();
    let resolvedAdminId = currentAdminId;
    if (currentUser?.role === 'owner' && !activeBranchAdminId) {
       const u = users.find(u => u.id === (Array.isArray(taskData.assignedTo) ? taskData.assignedTo[0] : taskData.assignedTo));
       if (u?.adminId) resolvedAdminId = u.adminId;
    }
    const newTask = { ...sanitizeObject(taskData), id, adminId: resolvedAdminId, assignedBy: currentUser.id, createdAt: new Date().toISOString(), status: taskData.status || "pending" };
    const batch = writeBatch(db);
    batch.set(doc(db, "tasks", id), newTask);
    batch.set(doc(db, "taskTracker", id), { ...newTask, trackingCode: `QMEX-T-${id.slice(-6).toUpperCase()}`, history: [{ status: newTask.status, time: new Date().toISOString(), updatedBy: currentUser.name }] });
    await batch.commit();
    logAction("Created", "Tasks", `Task "${newTask.title}" created`, id);
    return newTask;
  }, [currentAdminId, currentUser, activeBranchAdminId, users, logAction]);

  const createProject = useCallback(async (projectData) => {
    const { templateTasks, ...safeData } = sanitizeObject(projectData);
    const id = "p_" + Date.now();
    const newProject = { ...safeData, id, adminId: currentAdminId, ownerId: currentUser?.role === 'owner' ? currentUser.id : undefined, createdAt: new Date().toISOString(), status: projectData.status || "planning", progress: 0 };
    await setDoc(doc(db, "projects", id), newProject);
    logAction("Created", "Projects", `Project "${newProject.title}" created`, id);
    return newProject;
  }, [currentAdminId, currentUser, logAction]);

  const updateProject = useCallback(async (project) => {
    await updateDoc(doc(db, "projects", project.id), project);
    logAction("Updated", "Projects", `Project "${project.title}" updated`, project.id);
  }, [logAction]);

  const deleteProject = useCallback(async (id) => {
    const p = projects.find(x => x.id === id);
    const projectTasks = tasks.filter(t => t.projectId === id);
    const batch = writeBatch(db);
    projectTasks.forEach(t => { batch.delete(doc(db, "tasks", t.id)); batch.delete(doc(db, "taskTracker", t.id)); });
    batch.delete(doc(db, "projects", id));
    await batch.commit();
    logAction("Deleted", "Projects", `Project "${p?.title || id}" deleted`, id);
  }, [projects, tasks, logAction]);

  const addTransaction = useCallback(async (data) => {
    const id = "f" + Date.now();
    await setDoc(doc(db, "finance", id), { ...data, id, adminId: currentAdminId, date: new Date().toISOString().slice(0, 10) });
    logAction("Added Transaction", "Finance", `${data.type} of ${data.amount}`, id);
  }, [currentAdminId, logAction]);

  const createBranch = useCallback(async (data) => {
    const id = 'branch_' + Date.now();
    const batch = writeBatch(db);
    batch.set(doc(db, 'branches', id), { ...sanitizeObject(data, ['adminPassword']), id, ownerId: currentUser.id, createdAt: new Date().toISOString(), isActive: true });
    await batch.commit();
    logAction('Created', 'Branches', `Branch "${data.name}" created`, id);
  }, [currentUser, logAction]);

  const switchBranch = useCallback((id) => setActiveBranchId(id), [setActiveBranchId]);

  const updateBranch = useCallback(async (id, data) => {
    await updateDoc(doc(db, "branches", id), sanitizeObject(data));
    logAction("Updated", "Branches", data.name || id, id);
  }, [logAction]);

  const deleteBranch = useCallback(async (id) => {
    await deleteDoc(doc(db, "branches", id));
    logAction("Deleted", "Branches", id, id);
  }, [logAction]);

  const submitReport = useCallback(async (taskId, reportText) => {
    if (!taskId || !reportText?.trim()) return;
    const reportId = 'rpt_' + Date.now();
    await setDoc(doc(db, "reports", reportId), {
      id: reportId,
      taskId,
      text: reportText.trim(),
      submittedBy: currentUser?.id,
      submittedByName: currentUser?.name || currentUser?.username || "User",
      adminId: currentAdminId,
      createdAt: new Date().toISOString(),
    });
    await logAction("Submitted Report", "Tasks", reportText.trim().slice(0, 80), taskId);
  }, [currentUser, currentAdminId, logAction]);

  // ── AUTOMATION ENGINE (with idempotency + memory management) ──
  const lastProcessedRef = React.useRef({});
  const automationIntervalRef = React.useRef(null);
  const automationDataRef = React.useRef({ tasks: [], invoices: [], projects: [], automations: [], currentAdminId: null, currentUser: null });

  // Keep refs updated without triggering useEffect re-runs
  React.useEffect(() => {
    automationDataRef.current = { tasks, invoices, projects, automations, currentAdminId, currentUser };
  }, [tasks, invoices, projects, automations, currentAdminId, currentUser]);

  React.useEffect(() => {
    if (!currentAdminId || !currentUser) return;

    const engineRun = async () => {
      const { tasks: t, invoices: inv, projects: proj, automations: auto, currentAdminId: adminId, currentUser: user } = automationDataRef.current;
      const enabledRules = (auto || []).filter(r => r.enabled);
      if (enabledRules.length === 0) return;

      const now = new Date();
      const nowMs = now.getTime();

      // Cleanup stale keys (older than 1 hour)
      const ONE_HOUR = 3600000;
      for (const key of Object.keys(lastProcessedRef.current)) {
        if (nowMs - lastProcessedRef.current[key] > ONE_HOUR) {
          delete lastProcessedRef.current[key];
        }
      }

      for (const rule of enabledRules) {
        let entities = [];
        if (rule.trigger === "TASK_OVERDUE") {
          entities = (t || []).filter(task => task.status !== "completed" && task.status !== "done" && task.deadline && new Date(task.deadline) < now)
            .map(task => ({ type: "task", data: task }));
        } else if (rule.trigger === "INVOICE_OVERDUE") {
          entities = (inv || []).filter(i => i.status === "Unpaid" && i.dueDate && new Date(i.dueDate) < now)
            .map(i => ({ type: "invoice", data: i }));
        } else if (rule.trigger === "PROJECT_DELAYED") {
          entities = (proj || []).filter(p => (typeof p.progress === 'number' ? p.progress < 100 : true) && p.deadline && new Date(p.deadline) < now)
            .map(p => ({ type: "project", data: p }));
        }

        for (const event of entities) {
          const processKey = `${rule.id}_${event.data.id}`;
          if (lastProcessedRef.current[processKey]) continue;

          try {
            if (rule.action === "SEND_NOTIFICATION") {
              const msgText = rule.actionConfig?.message || `Automation: ${rule.name} triggered for ${event.data.title || event.data.name || event.data.id}`;
              await addDoc(collection(db, `chats/${adminId}/channels/sys-alerts/messages`), {
                text: `⚡ **Automation: ${rule.name}**\n${msgText}`,
                senderId: "system", senderName: "QMEX", senderAvatar: "🤖",
                isSystem: true, systemType: "automation_alert",
                linkedData: { type: event.type, id: event.data.id },
                createdAt: new Date(), readBy: [], reactions: {}, pinned: false
              });
            }

            if (rule.action === "CREATE_TASK") {
              const existingAutoTask = (t || []).find(task =>
                task.automationRuleId === rule.id && task.automationSourceId === event.data.id
              );
              if (!existingAutoTask) {
                const taskTitle = rule.actionConfig?.taskTitle || `Follow-up: ${rule.name}`;
                await createTask({
                  title: taskTitle,
                  priority: "high",
                  status: "pending",
                  deadline: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                  description: `Automatically created by rule: ${rule.name}`,
                  assignedTo: event.data.assignedTo || user?.id,
                  automationRuleId: rule.id,
                  automationSourceId: event.data.id,
                });
              }
            }
            lastProcessedRef.current[processKey] = nowMs;
          } catch (err) {
            console.warn(`[Automation] Rule "${rule.name}" failed:`, err.message);
          }
        }
      }
    };

    const initialTimeout = setTimeout(engineRun, 10000);
    automationIntervalRef.current = setInterval(engineRun, 60000);
    return () => {
      clearTimeout(initialTimeout);
      clearInterval(automationIntervalRef.current);
    };
  }, [currentAdminId, currentUser, createTask]);

  const updateUser = useCallback(async (userId, data) => {
    await updateDoc(doc(db, "users", userId), sanitizeObject(data));
    logAction("Updated", "Users", `User data updated`, userId);
  }, [logAction]);

  const createUser = useCallback(async (userData) => {
    const { password, ...safeData } = userData;
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, userData.email, password);
    const id = userCredential.user.uid;

    // Determine ownerId — always trace back to the top-level owner
    const resolvedOwnerId =
      userData.ownerId ||
      currentUser?.ownerId ||
      (currentUser?.role === 'owner' ? currentUser.id : null) ||
      currentAdminId;

    // Determine adminId — for admins being created, they are their own admin
    const resolvedAdminId =
      userData.role === 'admin' ? id : (userData.adminId || currentAdminId);

    const newUser = {
      ...safeData,
      id,
      ownerId: resolvedOwnerId,
      adminId: resolvedAdminId,
      teamLeaderId: userData.teamLeaderId || null,
      role: userData.role || 'employee',
      createdAt: new Date().toISOString(),
      hiredBy: currentUser?.id || null,
      hiredByName: currentUser?.name || null,
    };

    await setDoc(doc(db, "users", id), newUser);

    // If admin is being created by owner, add to owner's branchIds
    if (userData.role === 'admin' && currentUser?.role === 'owner') {
      await updateDoc(doc(db, "users", currentUser.id), {
        branchIds: arrayUnion(id)
      });
    }

    logAction("Created", "Users", `${newUser.role} "${newUser.name}" hired`, id);
    return id;
  }, [currentUser, currentAdminId, logAction]);

  const deleteUser = useCallback(async (userId) => {
    await deleteDoc(doc(db, "users", userId));
    logAction("Deleted", "Users", userId, userId);
  }, [logAction]);

  const createAnnouncement = useCallback(async (data) => {
    const id = "ann_" + Date.now();
    await setDoc(doc(db, "announcements", id), { ...data, id, adminId: currentAdminId, createdAt: new Date().toISOString() });
    logAction("Posted", "Announcements", data.title, id);
  }, [currentAdminId, logAction]);

  const deleteAnnouncement = useCallback(async (id) => {
    await deleteDoc(doc(db, "announcements", id));
    logAction("Deleted", "Announcements", id, id);
  }, [logAction]);

  const createCustomDoc = useCallback(async (data) => {
    const id = "doc_" + Date.now();
    await setDoc(doc(db, "documents", id), { ...data, id, adminId: currentAdminId, createdAt: new Date().toISOString() });
    logAction("Created", "Documents", data.title, id);
  }, [currentAdminId, logAction]);

  const updateCustomDoc = useCallback(async (id, data) => {
    await updateDoc(doc(db, "documents", id), sanitizeObject(data));
    logAction("Updated", "Documents", data.title || id, id);
  }, [logAction]);

  const deleteCustomDoc = useCallback(async (id) => {
    await deleteDoc(doc(db, "documents", id));
    logAction("Deleted", "Documents", id, id);
  }, [logAction]);

  const createInventory = useCallback(async (data) => {
    const id = "inv_" + Date.now();
    await setDoc(doc(db, "inventory", id), { ...data, id, adminId: currentAdminId, createdAt: new Date().toISOString() });
    logAction("Added", "Inventory", data.itemName, id);
  }, [currentAdminId, logAction]);

  const updateInventory = useCallback(async (id, data) => {
    await updateDoc(doc(db, "inventory", id), sanitizeObject(data));
    logAction("Updated", "Inventory", data.itemName || id, id);
  }, [logAction]);

  const deleteInventory = useCallback(async (id) => {
    await deleteDoc(doc(db, "inventory", id));
    logAction("Deleted", "Inventory", id, id);
  }, [logAction]);

  const createInvoice = useCallback(async (data) => {
    const id = "invoice_" + Date.now();
    await setDoc(doc(db, "invoices", id), { ...data, id, adminId: currentAdminId, createdAt: new Date().toISOString() });
    logAction("Created", "Invoices", data.invoiceNumber, id);
  }, [currentAdminId, logAction]);

  const updateInvoice = useCallback(async (id, data) => {
    await updateDoc(doc(db, "invoices", id), sanitizeObject(data));
    logAction("Updated", "Invoices", id, id);
  }, [logAction]);


  const updateApproval = useCallback(async (id, data) => {
    await updateDoc(doc(db, "approvals", id), sanitizeObject(data));
    logAction("Updated", "Approvals", id, id);
  }, [logAction]);

  // ── SUPER ADMIN: Owner approval actions ──
  const approveOwner = useCallback(async (uid) => {
    await updateDoc(doc(db, 'users', uid), {
      status: 'approved',
      approvedAt: new Date().toISOString(),
      rejectionReason: null,
    });
    logAction('Approved', 'SuperAdmin', `Owner ${uid} approved`, uid);
  }, [logAction]);

  const rejectOwner = useCallback(async (uid, reason) => {
    await updateDoc(doc(db, 'users', uid), {
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      rejectionReason: reason || 'No reason provided',
    });
    logAction('Rejected', 'SuperAdmin', `Owner ${uid} rejected`, uid);
  }, [logAction]);

  const value = {
    handleLogin, handleLogout, handleGoogleLogin, handleRegister, approveOwner, rejectOwner, onUpdateTask, onUpdateTaskStatus, createTask, submitReport, deleteTask: (id) => {
      deleteDoc(doc(db, "tasks", id));
      deleteDoc(doc(db, "taskTracker", id));
      logAction("Deleted", "Tasks", id, id);
    },
    createProject, updateProject, deleteProject, 
    addTransaction, updateTransaction: (id, data) => updateDoc(doc(db, "finance", id), sanitizeObject(data)), deleteTransaction: (id) => deleteDoc(doc(db, "finance", id)),
    createBranch, updateBranch, deleteBranch, switchBranch,
    updateUser, createUser, deleteUser,
    createAnnouncement, deleteAnnouncement,
    createCustomDoc, updateCustomDoc, deleteCustomDoc,
    createInventory, updateInventory, deleteInventory,
    createInvoice, updateInvoice, deleteInvoice: (id) => deleteDoc(doc(db, "invoices", id)), 
    updateApproval, createApproval: (data) => addDoc(collection(db, "approvals"), { ...data, createdAt: new Date().toISOString() }), deleteApproval: (id) => deleteDoc(doc(db, "approvals", id)),
    createOnboarding: (data) => addDoc(collection(db, "onboarding"), { ...data, createdAt: new Date().toISOString() }), 
    updateOnboarding: (id, data) => updateDoc(doc(db, "onboarding", id), sanitizeObject(data)), 
    deleteOnboarding: (id) => deleteDoc(doc(db, "onboarding", id)),
    markAttendance: async (userId, date, status, extras = {}) => {
      const id = `${userId}_${date}`;
      await setDoc(doc(db, "attendance", id), { userId, date, status, ...extras, adminId: currentAdminId, updatedAt: new Date().toISOString() });
    },
    approveLeave: (id) => updateDoc(doc(db, "leaves", id), { status: "approved", approvedAt: new Date().toISOString() }),
    markLeaveAsLOP: (id) => updateDoc(doc(db, "leaves", id), { lop: true }),
    requestLeave: async (leaveData) => {
      const id = leaveData.id || "lv_" + Date.now();
      const newLeave = { ...leaveData, id, adminId: currentAdminId, createdAt: new Date().toISOString() };
      await setDoc(doc(db, "leaves", id), newLeave);
      
      // Notify Admin
      if (currentUser.adminId || currentAdminId) {
        const adminId = currentUser.adminId || currentAdminId;
        await addDoc(collection(db, `chats/${adminId}/channels/sys-alerts/messages`), {
          text: `🗓️ **${currentUser.name}** applied for ${newLeave.leaveCategory === 'permission' ? 'Permission' : newLeave.type + ' leave'} (${newLeave.from}${newLeave.to !== newLeave.from ? ' to ' + newLeave.to : ''})`,
          senderId: "system",
          senderName: "QMEX",
          isSystem: true,
          createdAt: new Date()
        });
      }
      logAction("Requested Leave", "Leaves", `${newLeave.type} leave`, id);
    },
    rejectLeave: (id) => updateDoc(doc(db, "leaves", id), { status: "rejected", rejectedAt: new Date().toISOString() }),
    onSubmitGeneralReport: (data) => addDoc(collection(db, "generalReports"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateGeneralReport: (id, data) => updateDoc(doc(db, "generalReports", id), sanitizeObject(data)),
    createTimeLog: (data) => addDoc(collection(db, "timeLogs"), { ...data, createdAt: new Date().toISOString() }),
    updateTimeLog: (id, data) => updateDoc(doc(db, "timeLogs", id), sanitizeObject(data)),
    deleteTimeLog: (id) => deleteDoc(doc(db, "timeLogs", id)),
    createShoot: (data) => addDoc(collection(db, "shoots"), { ...data, createdAt: new Date().toISOString() }),
    updateShoot: (id, data) => updateDoc(doc(db, "shoots", id), sanitizeObject(data)),
    deleteShoot: (id) => deleteDoc(doc(db, "shoots", id)),
    createContent: (data) => addDoc(collection(db, "contentCalendar"), { ...data, createdAt: new Date().toISOString() }),
    updateContent: (id, data) => updateDoc(doc(db, "contentCalendar", id), sanitizeObject(data)),
    deleteContent: (id) => deleteDoc(doc(db, "contentCalendar", id)),
    saveCalendarConfig: (data) => setDoc(doc(db, "calendarConfig", currentAdminId), data),
    createAutomation: (data) => addDoc(collection(db, "automations"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateAutomation: (id, data) => updateDoc(doc(db, "automations", id), sanitizeObject(data)),
    deleteAutomation: (id) => deleteDoc(doc(db, "automations", id)),
    createProjectTemplate: (data) => addDoc(collection(db, "projectTemplates"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateProjectTemplate: (id, data) => updateDoc(doc(db, "projectTemplates", id), sanitizeObject(data)),
    deleteProjectTemplate: (id) => deleteDoc(doc(db, "projectTemplates", id)),
    createDocument: (data) => addDoc(collection(db, "documents", "custom", "items"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateDocument: (id, data) => updateDoc(doc(db, "documents", "custom", "items", id), sanitizeObject(data)),
    deleteDocument: (id) => deleteDoc(doc(db, "documents", "custom", "items", id)),
    createVendor: (data) => addDoc(collection(db, "vendors"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateVendor: (id, data) => updateDoc(doc(db, "vendors", id), sanitizeObject(data)),
    deleteVendor: (id) => deleteDoc(doc(db, "vendors", id)),
    createExpense: (data) => addDoc(collection(db, "expenses"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateExpense: (id, data) => updateDoc(doc(db, "expenses", id), sanitizeObject(data)),
    deleteExpense: (id) => deleteDoc(doc(db, "expenses", id)),
    approveExpense: (id) => updateDoc(doc(db, "expenses", id), { status: "approved", approvedAt: new Date().toISOString() }),
    createPurchase: (data) => addDoc(collection(db, "purchases"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updatePurchase: (id, data) => updateDoc(doc(db, "purchases", id), sanitizeObject(data)),
    deletePurchase: (id) => deleteDoc(doc(db, "purchases", id)),
    createQuotation: (data) => addDoc(collection(db, "quotations"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    updateQuotation: (id, data) => updateDoc(doc(db, "quotations", id), sanitizeObject(data)),
    deleteQuotation: (id) => deleteDoc(doc(db, "quotations", id)),
    recordPayment: (data) => addDoc(collection(db, "payments"), { ...data, adminId: currentAdminId, createdAt: new Date().toISOString() }),
    deletePayment: (id) => deleteDoc(doc(db, "payments", id)),
    logClientActivity: async (clientId, clientName, action) => {
      await addDoc(collection(db, `clientActivity/${currentAdminId}/logs`), {
        clientId, clientName, action, by: currentUser.name, timestamp: serverTimestamp()
      });
    },
    logEmployeeActivity: async (employeeId, employeeName, action) => {
      await addDoc(collection(db, `employeeActivity/${currentAdminId}/logs`), {
        employeeId, employeeName, action, by: currentUser.name || currentUser.username || currentUser.email, timestamp: serverTimestamp()
      });
    },
    submitCommLog: async (payload) => {
      await addDoc(collection(db, `communications/${currentAdminId}/logs`), { ...payload, sentAt: serverTimestamp() });
    },
    updateCommLog: async (logId, updates) => {
      await updateDoc(doc(db, `communications/${currentAdminId}/logs`, logId), { ...updates, acknowledgedAt: serverTimestamp() });
    },
    createPortalUser: async (email, password, clientId, companyName, contactName) => {
      const clientCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const portalUid = clientCred.user.uid;
      await secondaryAuth.signOut();
      await setDoc(doc(db, "clientIdentities", portalUid), {
        clientId, adminId: currentAdminId, companyName, contactName, email, portalEnabled: true, createdAt: serverTimestamp()
      });
      return portalUid;
    },
    createEmployeeLogin: async (email, password, employeeId, name, role, dept, accessLevel) => {
      const clientCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const empUid = clientCred.user.uid;
      await secondaryAuth.signOut();
      await setDoc(doc(db, "employeeIdentities", empUid), {
        employeeId, adminId: currentAdminId, name, role, dept, email, accessLevel, loginEnabled: true, createdAt: serverTimestamp()
      });
      return empUid;
    },
    updateEmployeeAccess: async (employeeId, loginUid, updates) => {
      const batch = writeBatch(db);
      batch.update(doc(db, "users", employeeId), updates);
      if (loginUid) {
        batch.update(doc(db, "employeeIdentities", loginUid), updates);
      }
      await batch.commit();
    },
    revokeEmployeeAccess: async (employeeId, loginUid) => {
      const batch = writeBatch(db);
      batch.update(doc(db, "users", employeeId), { loginEnabled: false });
      if (loginUid) {
        batch.update(doc(db, "employeeIdentities", loginUid), { loginEnabled: false });
      }
      await batch.commit();
    },
    createMagicLink: async (email, password, userId) => {
      const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      await setDoc(doc(db, "magicLinks", token), { 
        email, 
        tempPassword: password, 
        expiresAt: Date.now() + 24 * 3600 * 1000, 
        used: false, 
        userId 
      });
      return `${window.location.origin}${window.location.pathname}?magic=${token}`;
    },
    sendResetPassword: async (email) => {
      await sendPasswordResetEmail(secondaryAuth, email);
    },
    revokePortalAccess: async (userId) => {
      await updateDoc(doc(db, "users", userId), { portalEnabled: false });
      logAction("Revoked Access", "Users", `Portal access revoked`, userId);
    },

    // ── SYSTEM ADMINISTRATION ──
    updateSettings: async (data) => {
      const targetId = currentAdminId || "global";
      await setDoc(doc(db, "settings", targetId), data);
      logAction("Updated", "Settings", "System preferences updated", targetId);
    },

    clearServerData: async () => {
      const collections = ["tasks", "reports", "finance", "leaves", "projects", "messages", "announcements", "inventory", "tracker"];
      const batchLimit = 500;
      for (const col of collections) {
        const q = query(collection(db, col), where("adminId", "==", currentAdminId));
        const snap = await getDocs(q);
        if (snap.empty) continue;

        // Process in batches if necessary
        let count = 0;
        let batch = writeBatch(db);
        for (const d of snap.docs) {
          batch.delete(d.ref);
          count++;
          if (count >= batchLimit) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
          }
        }
        if (count > 0) await batch.commit();
      }
      const targetId = currentAdminId || "global";
      await updateDoc(doc(db, "settings", targetId), { lastClearDate: new Date().toISOString() });
      logAction("Cleared", "Database", "Server storage reset", targetId);
    },

    createAdminAccount: async (adminForm) => {
      const secondaryApp = initializeApp(firebaseConfig, 'admin-creator-' + Date.now());
      const secondaryAuthInstance = getAuth(secondaryApp);
      try {
        const cred = await createUserWithEmailAndPassword(secondaryAuthInstance, adminForm.email, adminForm.password);
        const uid = cred.user.uid;
        await setDoc(doc(db, 'users', uid), {
          id: uid,
          name: adminForm.name,
          email: adminForm.email,
          role: 'admin',
          adminId: uid,
          createdAt: new Date().toISOString(),
          createdBy: currentUser.id
        });
        logAction("Created", "Admins", `Admin "${adminForm.name}" created`, uid);
        return uid;
      } finally {
        await secondaryAuthInstance.signOut();
        await deleteApp(secondaryApp);
      }
    },

    createOwnerAccount: async (ownerForm) => {
      const secondaryApp = initializeApp(firebaseConfig, 'owner-creator-' + Date.now());
      const secondaryAuthInstance = getAuth(secondaryApp);
      try {
        let uid;
        try {
          const cred = await createUserWithEmailAndPassword(secondaryAuthInstance, ownerForm.email, ownerForm.password);
          uid = cred.user.uid;
        } catch (authErr) {
          if (authErr.code === 'auth/email-already-in-use') {
            const cred = await signInWithEmailAndPassword(secondaryAuthInstance, ownerForm.email, ownerForm.password);
            uid = cred.user.uid;
          } else throw authErr;
        }

        const now = new Date().toISOString();
        const avatar = ownerForm.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

        await setDoc(doc(db, 'owners', uid), {
          id: uid, name: ownerForm.name, email: ownerForm.email,
          role: 'owner', companyName: ownerForm.companyName,
          companyLogo: '🏢', plan: 'pro', branchIds: [],
          createdAt: now, createdBy: currentUser?.id || 'system',
        });

        await setDoc(doc(db, 'users', uid), {
          id: uid, name: ownerForm.name, email: ownerForm.email,
          role: 'owner', adminId: uid, ownerId: uid,
          branchId: '', branchName: '', companyName: ownerForm.companyName,
          avatar, createdAt: now, updatedAt: now, createdBy: currentUser?.id || 'system',
        }, { merge: true });

        logAction("Created", "Owners", `Owner "${ownerForm.name}" created`, uid);
        return uid;
      } finally {
        await secondaryAuthInstance.signOut();
        await deleteApp(secondaryApp);
      }
    },

    // ── TRACKER & CHAT ──
    updateTrackerSession: async (adminId, sessionId, data) => {
      await updateDoc(doc(db, "tracker", adminId, "sessions", sessionId), data);
    },

    sendChatMessage: async (adminId, channelId, messageData) => {
      await addDoc(collection(db, `chats/${adminId}/channels/${channelId}/messages`), {
        ...messageData,
        createdAt: serverTimestamp(),
        reactions: {},
        pinned: false,
        readBy: [messageData.senderId]
      });
    },

    updateChatMessage: async (adminId, channelId, messageId, data) => {
      await updateDoc(doc(db, `chats/${adminId}/channels/${channelId}/messages/${messageId}`), data);
    },

    pinChatMessage: async (adminId, channelId, messageId) => {
      await updateDoc(doc(db, `chats/${adminId}/channels/${channelId}`), {
        pinnedMessage: messageId
      });
    },

    createChatChannel: async (adminId, channelData) => {
      const { id, ...data } = channelData;
      await setDoc(doc(db, `chats/${adminId}/channels/${id}`), {
        ...data,
        createdAt: serverTimestamp()
      });
    },

    initializeChatChannels: async (adminId, channels) => {
      const batch = writeBatch(db);
      channels.forEach(ch => {
        const { id, ...data } = ch;
        batch.set(doc(db, `chats/${adminId}/channels/${id}`), {
          ...data,
          createdAt: serverTimestamp()
        });
      });
      await batch.commit();
    },

    updateTyping: async (adminId, channelId, userId, isTyping) => {
      const ref = doc(db, `chats/${adminId}/typing/${channelId}`);
      if (isTyping) {
        await setDoc(ref, { [userId]: serverTimestamp() }, { merge: true });
      } else {
        await updateDoc(ref, { [userId]: deleteField() });
      }
    },

    handleClientLogin: async (email, password) => {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      const identRef = await getDoc(doc(db, "clientIdentities", uid));
      if (!identRef.exists()) {
        await auth.signOut();
        throw new Error("This account is not configured for Portal Access. Contact your vendor.");
      }

      const identData = identRef.data();
      if (!identData.portalEnabled) {
        await auth.signOut();
        throw new Error("Portal access has been revoked. Contact your vendor.");
      }

      return {
        ...identData,
        id: identData.clientId,
        uid: uid,
        role: "client"
      };
    }
  };

  return <ActionsContext.Provider value={value}>{children}</ActionsContext.Provider>;
}

export const useActions = () => {
  const ctx = useContext(ActionsContext);
  if (!ctx) throw new Error('useActions must be used within ActionsProvider');
  return ctx;
};
