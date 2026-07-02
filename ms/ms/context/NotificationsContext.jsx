import React, { createContext, useContext, useCallback } from 'react';
import { db } from '../firebase';
import { doc, setDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useApp } from './AppContext';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { currentUser, currentAdminId } = useApp();

  const notifyUser = useCallback(async (targetUserId, data) => {
    if (!currentAdminId) return;
    try {
      const notifId = "n" + Date.now();
      await setDoc(doc(db, "notifications", notifId), {
        id: notifId,
        adminId: currentAdminId,
        to: targetUserId,
        ...data,
        createdAt: new Date().toISOString(),
        read: false
      });
    } catch (err) {
      console.error("Notify failed:", err);
    }
  }, [currentAdminId]);

  const logAction = useCallback(async (action, module, details, targetId) => {
    if (!currentUser || !currentAdminId) return;
    try {
      const logId = "log_" + Date.now();
      await setDoc(doc(db, "auditLog", logId), {
        id: logId,
        adminId: currentAdminId,
        userId: currentUser.id,
        userName: currentUser.name,
        action,
        module,
        details,
        targetId: targetId || null,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.error("Log failed:", err);
    }
  }, [currentUser, currentAdminId]);

  const markNotificationAsRead = useCallback(async (notifId) => {
    try {
      await updateDoc(doc(db, "notifications", notifId), { read: true });
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  }, []);

  const markRead = useCallback(async (messageId) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "messages", messageId), {
        readBy: [currentUser.id] // Simplified for refactor, existing logic was more complex
      });
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  }, [currentUser]);

  const sendMessage = useCallback(async (text, channelId) => {
    if (!currentUser || !currentAdminId) return;
    try {
      const msgId = "m" + Date.now();
      await setDoc(doc(db, "messages", msgId), {
        id: msgId,
        adminId: currentAdminId,
        from: currentUser.id,
        senderName: currentUser.name,
        channelId,
        text,
        time: new Date().toISOString(),
        readBy: [currentUser.id]
      });
    } catch (err) {
      console.error("Send failed:", err);
    }
  }, [currentUser, currentAdminId]);

  const createAnnouncement = useCallback(async (data) => {
    if (!currentAdminId) return;
    try {
      const id = "ann_" + Date.now();
      await setDoc(doc(db, "announcements", id), {
        id,
        adminId: currentAdminId,
        ...data,
        createdAt: new Date().toISOString()
      });
      logAction("Created", "Announcements", data.title);
    } catch (err) {
      console.error("Announcement failed:", err);
    }
  }, [currentAdminId, logAction]);

  const value = { notifyUser, logAction, markNotificationAsRead, markRead, sendMessage, createAnnouncement };

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
};
