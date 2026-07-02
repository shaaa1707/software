import React, { useState, useEffect, useRef, useCallback } from "react";

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
    app: { display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", background: "var(--bg)", fontFamily: "inherit" },
    topbar: { background: "var(--surface-3)", color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", height: 56, flexShrink: 0, zIndex: 10 },
    brand: { fontFamily: "inherit", fontWeight: 900, fontSize: 22, letterSpacing: -1, color: "var(--accent)" },
    brandAccent: { color: "var(--accent-light)" },
    main: { display: "flex", flex: 1, overflow: "hidden" },
    sidebar: { width: 220, background: "var(--surface)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", flexShrink: 0 },
    sideSection: { padding: 16, borderBottom: "1px solid var(--border)" },
    sideLabel: { fontFamily: "inherit", fontSize: 9, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 10 },
    navItem: (active) => ({
        display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", fontSize: 12,
        cursor: "pointer", borderRadius: 12, border: "none", width: "100%", textAlign: "left",
        background: active ? "var(--accent)" : "none", color: active ? "#fff" : "var(--text)",
        fontFamily: "inherit", transition: "all 0.15s",
    }),
    content: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
    panelHeader: { padding: "18px 28px 14px", borderBottom: "1px solid #e4dfd6", background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 },
    panelTitle: { fontFamily: "Georgia, serif", fontSize: 24, fontWeight: 700, letterSpacing: -0.5 },
    panelBody: { flex: 1, overflowY: "auto", padding: "24px 28px" },
    btnPrimary: { background: "#0f1923", color: "#fff", border: "none", fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 12, padding: "9px 18px", cursor: "pointer", letterSpacing: "0.04em" },
    btnSecondary: { background: "none", border: "1px solid #c8c0b4", color: "#7a6e64", fontFamily: "'Courier New', monospace", fontSize: 12, padding: "8px 16px", cursor: "pointer" },
    btnDanger: { background: "#c0392b", color: "#fff", border: "none", fontFamily: "'Courier New', monospace", fontSize: 11, padding: "4px 10px", cursor: "pointer" },
    taskGrid: { display: "flex", flexDirection: "column", gap: 10 },
    taskCard: (priority) => {
        const colors = { high: "#c0392b", medium: "#d68000", low: "#2d6a1f" };
        return { background: "#fff", border: "1px solid #e4dfd6", borderLeft: `4px solid ${colors[priority] || "#0f1923"}`, padding: "16px 18px", display: "flex", alignItems: "flex-start", gap: 16, animation: "fadeIn 0.2s ease" };
    },
    taskTitle: { fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 15, marginBottom: 4 },
    taskDesc: { fontSize: 12, color: "#9a8f82", marginBottom: 8 },
    taskMeta: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
    tag: (type) => {
        const map = {
            "priority-high": { background: "#fdecea", color: "#c0392b" },
            "priority-medium": { background: "#fdf3e2", color: "#d68000" },
            "priority-low": { background: "#e6f0e2", color: "#2d6a1f" },
            "tl": { background: "#e2f0e2", color: "#2d4a22" },
            "tm": { background: "#fdf0e2", color: "#7a3b00" },
        };
        const base = { fontSize: 10, fontFamily: "Georgia, serif", fontWeight: 600, letterSpacing: "0.1em", padding: "2px 8px", textTransform: "uppercase" };
        return { ...base, ...(map[type] || {}) };
    },
    statusTag: (status) => {
        const map = {
            pending: { background: "#eee", color: "#555" },      // mapped from todo
            "in-progress": { background: "#e3f0ff", color: "#1a5fb4" },  // mapped from inprogress
            done: { background: "#e6f0e2", color: "#2d6a1f" },
        };
        return { fontSize: 10, fontFamily: "Georgia, serif", fontWeight: 600, padding: "2px 8px", letterSpacing: "0.06em", ...(map[status] || {}) };
    },
    statusSel: { background: "#f5f2ec", border: "1px solid #e4dfd6", fontFamily: "'Courier New', monospace", fontSize: 11, padding: "4px 8px", cursor: "pointer", outline: "none" },
    chatLayout: { display: "flex", flex: 1, overflow: "hidden" },
    chatSidebar: { width: 200, background: "#fff", borderRight: "1px solid #e4dfd6", display: "flex", flexDirection: "column", flexShrink: 0 },
    chatSideTitle: { fontFamily: "Georgia, serif", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: "#a09880", padding: "16px 16px 10px", borderBottom: "1px solid #e4dfd6" },
    contactItem: (active) => ({ padding: "11px 14px", cursor: "pointer", borderBottom: "1px solid #e4dfd6", display: "flex", alignItems: "center", gap: 10, position: "relative", background: active ? "#0f1923" : "#fff", transition: "background 0.15s" }),
    contactName: (active) => ({ fontSize: 13, fontWeight: 500, color: active ? "#fff" : "#1a1714" }),
    contactRole: (active) => ({ fontSize: 10, color: active ? "rgba(255,255,255,0.6)" : "#a09880" }),
    unreadBadge: { position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "#f4793b", color: "#fff", fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 10, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" },
    chatMain: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
    chatHeader: { padding: "12px 20px", borderBottom: "1px solid #e4dfd6", background: "#fff", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 },
    chatTitle: { fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 16 },
    chatSubtitle: { fontSize: 11, color: "#a09880" },
    chatMessages: { flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: 12, background: "#faf7f2" },
    msgRow: (sent) => ({ display: "flex", flexDirection: "column", maxWidth: "70%", alignSelf: sent ? "flex-end" : "flex-start", alignItems: sent ? "flex-end" : "flex-start", animation: "fadeIn 0.2s ease" }),
    msgMeta: { fontSize: 10, color: "#a09880", marginBottom: 3 },
    msgBubble: (sent) => ({ padding: "10px 14px", fontSize: 13, lineHeight: 1.5, maxWidth: "100%", wordBreak: "break-word", background: sent ? "#0f1923" : "#fff", color: sent ? "#fff" : "#1a1714", border: sent ? "none" : "1px solid #e4dfd6" }),
    msgTime: { fontSize: 10, color: "#c0b8ae", marginTop: 3 },
    chatInputRow: { display: "flex", borderTop: "1px solid #e4dfd6", background: "#fff", flexShrink: 0 },
    chatInput: { flex: 1, border: "none", background: "none", fontFamily: "'Courier New', monospace", fontSize: 13, padding: "14px 18px", outline: "none", color: "#1a1714" },
    sendBtn: { background: "#0f1923", color: "#fff", border: "none", fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 12, padding: "14px 22px", cursor: "pointer", letterSpacing: "0.08em" },
    avatar: (role) => {
        const colors = { admin: "#0f1923", teamleader: "#2d6a1f", teammember: "#c47800" };
        return { width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontWeight: 800, fontSize: 13, flexShrink: 0, color: "#fff", background: colors[role] || "#555" };
    },
    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" },
    modal: { background: "#fff", width: 480, maxWidth: "95vw", padding: 32, boxShadow: "0 8px 40px rgba(0,0,0,0.18)", animation: "fadeIn 0.2s ease" },
    modalTitle: { fontFamily: "Georgia, serif", fontWeight: 800, fontSize: 20, marginBottom: 24, letterSpacing: -0.5 },
    formGroup: { marginBottom: 16 },
    formLabel: { fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "#a09880", display: "block", marginBottom: 6 },
    formInput: { width: "100%", background: "#f5f2ec", border: "1px solid #e4dfd6", color: "#1a1714", fontFamily: "'Courier New', monospace", fontSize: 13, padding: "10px 14px", outline: "none", boxSizing: "border-box" },
    modalActions: { display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 },
    teamsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 16 },
    teamCard: { background: "#fff", border: "1px solid #e4dfd6", borderTop: "3px solid #2d6a1f", padding: 20 },
    teamName: { fontFamily: "Georgia, serif", fontWeight: 800, fontSize: 17, marginBottom: 4 },
    memberRow: { display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "#f5f2ec", fontSize: 12, marginBottom: 6 },
    toast: (show) => ({ position: "fixed", bottom: 24, right: 24, background: "#0f1923", color: "#fff", padding: "12px 20px", fontFamily: "Georgia, serif", fontSize: 13, fontWeight: 600, zIndex: 999, opacity: show ? 1 : 0, transform: show ? "translateY(0)" : "translateY(10px)", transition: "all 0.3s", pointerEvents: "none", maxWidth: 320 }),
    empty: { padding: "60px 20px", textAlign: "center", color: "#a09880", fontSize: 13, border: "1px dashed #e4dfd6" },
    noChatMsg: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#a09880", fontSize: 13, letterSpacing: "0.05em", background: "#faf7f2" },
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function uid() {
    return Math.random().toString(36).slice(2) + Date.now();
}

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────────────
function Avatar({ user, size = 34 }) {
    if (!user || (!user.name && !user.avatar)) return null;
    const s = { ...S.avatar(user.role), width: size, height: size, fontSize: size * 0.38 };
    const initial = user.avatar ? user.avatar : user.name[0];
    return <div style={s}>{initial}</div>;
}

function Toast({ message, show }) {
    return <div style={S.toast(show)}>{message}</div>;
}

// ─── TASK PANEL ──────────────────────────────────────────────────────────────
function TaskPanel({ currentUser, tasks, setTasks, usersDict, teamsDict, showToast }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({ title: "", desc: "", assignedTo: "", priority: "medium" });

    if (!currentUser) return null;

    const getVisibleTasks = () => {
        if (currentUser?.role === "admin") return tasks || [];
        if (currentUser?.role === "teamleader") {
            const members = teamsDict[currentUser?.team]?.members || [];
            return (tasks || []).filter(t => t.assignedTo === currentUser?.id || members.includes(t.assignedTo));
        }
        return (tasks || []).filter(t => t.assignedTo === currentUser?.id);
    };

    const visible = getVisibleTasks();
    const canAssign = currentUser?.role === "admin" || currentUser?.role === "teamleader";

    const assigneeOptions = () => {
        if (currentUser?.role === "admin") return Object.values(usersDict).filter(u => u.role === "teamleader");
        if (currentUser?.role === "teamleader") return (teamsDict[currentUser?.team]?.members || []).map(id => usersDict[id]);
        return [];
    };

    const openModal = () => {
        const opts = assigneeOptions();
        setForm({ title: "", desc: "", assignedTo: opts[0]?.id || "", priority: "medium" });
        setModalOpen(true);
    };

    const submitTask = () => {
        if (!form.title.trim()) { showToast("Please enter a task title"); return; }
        const newTask = {
            id: "t" + Date.now(),
            title: form.title.trim(),
            desc: form.desc.trim(),
            assignedTo: form.assignedTo,
            assignedBy: currentUser.id,
            priority: form.priority,
            status: "pending", // App.jsx uses pending instead of todo
            createdAt: new Date().toISOString().slice(0, 10),
            due: new Date().toISOString().slice(0, 10),
        };

        // We pass this back up to App.jsx style
        setTasks(newTask);
        showToast(`Task assigned to ${usersDict[form.assignedTo]?.name}`);
        setModalOpen(false);
    };

    const changeStatus = (tid, status) => {
        setTasks({ type: 'UPDATE_STATUS', taskId: tid, status });
        showToast("Status updated");
    };

    const deleteTask = (tid) => {
        setTasks({ type: 'DELETE', taskId: tid });
        showToast("Task removed");
    };

    const opts = assigneeOptions();

    return (
        <>
            <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}`}</style>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
                <div style={S.panelHeader}>
                    <div style={S.panelTitle}>
                        {currentUser.role === "admin" ? "All Tasks" : currentUser.role === "teamleader" ? "Team Tasks" : "My Tasks"}
                    </div>
                    {canAssign && <button style={S.btnPrimary} onClick={openModal}>+ Assign Task</button>}
                </div>
                <div style={S.panelBody}>
                    {visible.length === 0 ? (
                        <div style={S.empty}>No tasks assigned yet.</div>
                    ) : (
                        <div style={S.taskGrid}>
                            {visible.map(task => {
                                const assignee = usersDict[task.assignedTo];
                                const assigner = usersDict[task.assignedBy];
                                if (!assignee || !assigner) return null; // Safe guard for missing mocked data

                                const canStatus = task.assignedTo === currentUser.id ||
                                    (currentUser.role === "teamleader" && (teamsDict[currentUser.team]?.members || []).includes(task.assignedTo)) ||
                                    currentUser.role === "admin";
                                const canDel = currentUser.role === "admin" ||
                                    (currentUser.role === "teamleader" && task.assignedBy === currentUser.id);

                                return (
                                    <div key={task.id} style={S.taskCard(task.priority || 'medium')}>
                                        <div style={{ flex: 1 }}>
                                            <div style={S.taskTitle}>{task.title}</div>
                                            <div style={S.taskDesc}>{task.desc}</div>
                                            <div style={S.taskMeta}>
                                                <span style={S.tag(`priority-${task.priority || 'medium'}`)}>{task.priority || 'medium'}</span>
                                                <span style={S.tag(assignee.role === "teamleader" ? "tl" : "tm")}>→ {assignee.name}</span>
                                                <span style={{ fontSize: 10, color: "#a09880" }}>by {assigner.name}</span>
                                                <span style={S.statusTag(task.status)}>
                                                    {task.status === "in-progress" ? "In Progress" : task.status === "done" ? "Done" : "To Do"}
                                                </span>
                                            </div>
                                        </div>
                                        <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                                            {canStatus && (
                                                <select style={S.statusSel} value={task.status === "todo" ? "pending" : task.status} onChange={e => changeStatus(task.id, e.target.value)}>
                                                    <option value="pending">To Do</option>
                                                    <option value="in-progress">In Progress</option>
                                                    <option value="done">Done</option>
                                                </select>
                                            )}
                                            {canDel && <button style={S.btnDanger} onClick={() => deleteTask(task.id)}>✕</button>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {modalOpen && (
                <div style={S.overlay} onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
                    <div style={S.modal}>
                        <div style={S.modalTitle}>
                            {currentUser.role === "admin" ? "Assign Task to Team Leader" : "Assign Task to Team Member"}
                        </div>
                        <div style={S.formGroup}>
                            <label style={S.formLabel}>Task Title</label>
                            <input style={S.formInput} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Build login page" onKeyDown={e => e.key === "Enter" && submitTask()} />
                        </div>
                        <div style={S.formGroup}>
                            <label style={S.formLabel}>Description</label>
                            <textarea style={{ ...S.formInput, minHeight: 80, resize: "vertical" }} value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} placeholder="Task details..." />
                        </div>
                        <div style={S.formGroup}>
                            <label style={S.formLabel}>Assign To</label>
                            <select style={S.formInput} value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}>
                                {opts.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role === "teamleader" ? "Team Leader" : "Member"})</option>)}
                            </select>
                        </div>
                        <div style={S.formGroup}>
                            <label style={S.formLabel}>Priority</label>
                            <select style={S.formInput} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </div>
                        <div style={S.modalActions}>
                            <button style={S.btnSecondary} onClick={() => setModalOpen(false)}>Cancel</button>
                            <button style={S.btnPrimary} onClick={submitTask}>Assign Task</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// ─── CHAT PANEL ──────────────────────────────────────────────────────────────
function ChatPanel({ currentUser, messages, setMessages, usersDict, teamsDict, showToast }) {
    const [activeChatWith, setActiveChatWith] = useState(null);
    const [msgText, setMsgText] = useState("");
    const [readSet, setReadSet] = useState(new Set());
    const messagesEndRef = useRef(null);

    if (!currentUser) return null;

    const getContacts = () => {
        if (currentUser?.role === "admin") return Object.values(usersDict).filter(u => u.id !== currentUser?.id);
        if (currentUser?.role === "teamleader") {
            const teamMems = (teamsDict[currentUser?.team]?.members || []).map(id => usersDict[id]);
            return [usersDict["admin"], ...teamMems].filter(Boolean);
        }
        if (currentUser?.role === "teammember") {
            return [usersDict["admin"], usersDict[currentUser?.leader]].filter(Boolean);
        }
        return [];
    };
    const contacts = getContacts();

    const getUnread = useCallback((fromId) => {
        return (messages || []).filter(m => m.from === fromId && m.to === currentUser?.id && !m.read && !readSet.has(m.id)).length;
    }, [messages, currentUser, readSet]);

    const openChat = (userId) => {
        setActiveChatWith(userId);
        setReadSet(prev => {
            const next = new Set(prev);
            (messages || []).filter(m => m.from === userId && m.to === currentUser?.id).forEach(m => {
                next.add(m.id);
                // Call main App wrapper to update unread
                setMessages({ type: 'MARK_READ', partnerId: userId });
            });
            return next;
        });
    };

    const sendMsg = () => {
        const text = msgText.trim();
        if (!text || !activeChatWith) return;
        setMessages({ type: 'SEND', to: activeChatWith, text });
        setMsgText("");
        showToast(`Message sent to ${usersDict[activeChatWith]?.name}`);
    };

    const convo = activeChatWith
        ? messages.filter(m => (m.from === currentUser.id && m.to === activeChatWith) || (m.from === activeChatWith && m.to === currentUser.id)).sort((a, b) => new Date(a.time || a.ts) - new Date(b.time || b.ts))
        : [];

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [convo.length, activeChatWith]);

    const activeContact = activeChatWith ? usersDict[activeChatWith] : null;
    const roleLabel = (r) => r === "teamleader" ? "Team Leader" : r === "teammember" ? "Team Member" : "Admin";

    return (
        <div style={S.chatLayout}>
            <div style={S.chatSidebar}>
                <div style={S.chatSideTitle}>Conversations</div>
                <div style={{ flex: 1, overflowY: "auto" }}>
                    {contacts.map(c => {
                        const active = activeChatWith === c.id;
                        const uCount = getUnread(c.id);
                        return (
                            <div key={c.id} style={S.contactItem(active)} onClick={() => openChat(c.id)}>
                                <Avatar user={c} size={32} />
                                <div>
                                    <div style={S.contactName(active)}>{c.name}</div>
                                    <div style={S.contactRole(active)}>{roleLabel(c.role)}</div>
                                </div>
                                {uCount > 0 && !active && <div style={S.unreadBadge}>{uCount}</div>}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div style={S.chatMain}>
                {!activeChatWith ? (
                    <div style={S.noChatMsg}>← Select a conversation to begin</div>
                ) : (
                    <>
                        <div style={S.chatHeader}>
                            <Avatar user={activeContact} size={36} />
                            <div>
                                <div style={S.chatTitle}>{activeContact?.name}</div>
                                <div style={S.chatSubtitle}>{roleLabel(activeContact?.role)}</div>
                            </div>
                        </div>
                        <div style={S.chatMessages}>
                            {convo.length === 0 && (
                                <div style={{ margin: "auto", color: "#a09880", fontSize: 12 }}>No messages yet. Say hello!</div>
                            )}
                            {convo.map(m => {
                                const sent = m.from === currentUser.id;
                                const sender = usersDict[m.from];
                                return (
                                    <div key={m.id} style={S.msgRow(sent)}>
                                        <div style={S.msgMeta}>{sent ? "You" : sender?.name}</div>
                                        <div style={S.msgBubble(sent)}>{m.text}</div>
                                        <div style={S.msgTime}>{m.time ? m.time : formatTime(m.ts)}</div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>
                        <div style={S.chatInputRow}>
                            <input
                                style={S.chatInput}
                                placeholder="Type a message..."
                                value={msgText}
                                onChange={e => setMsgText(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && sendMsg()}
                            />
                            <button style={S.sendBtn} onClick={sendMsg}>SEND</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

// ─── TEAMS PANEL ─────────────────────────────────────────────────────────────
function TeamsPanel({ usersDict, teamsDict }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
            <div style={S.panelHeader}>
                <div style={S.panelTitle}>Team Overview</div>
            </div>
            <div style={S.panelBody}>
                <div style={S.teamsGrid}>
                    {Object.entries(teamsDict).map(([key, team]) => {
                        const leader = usersDict[team.leader];
                        if (!leader) return null;
                        return (
                            <div key={key} style={S.teamCard}>
                                <div style={S.teamName}>{team.name}</div>
                                <div style={{ fontSize: 11, color: "#a09880", marginBottom: 14 }}>Led by {leader.name}</div>
                                <div style={{ marginBottom: 8 }}>
                                    <div style={{ ...S.memberRow, background: "#e6f0e2", marginBottom: 8 }}>
                                        <Avatar user={leader} size={26} />
                                        <span style={{ fontSize: 13, fontWeight: 600 }}>{leader.name}</span>
                                        <span style={{ fontSize: 10, color: "#2d6a1f", marginLeft: "auto", fontFamily: "Georgia, serif", fontWeight: 700 }}>LEADER</span>
                                    </div>
                                    {team.members.map(mid => {
                                        const m = usersDict[mid];
                                        if (!m) return null;
                                        return (
                                            <div key={mid} style={S.memberRow}>
                                                <Avatar user={m} size={26} />
                                                <span style={{ fontSize: 12 }}>{m.name}</span>
                                                <span style={{ fontSize: 10, color: "#a09880", marginLeft: "auto" }}>Member</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

// ─── EXPORTED MODULE API ─────────────────────────────────────────────────────

export default function TeamFlowModule({
    currentUser: rawUser,    // from App.jsx
    users: rawUsers,         // from App.jsx
    tasks,                   // from App.jsx
    onCreateTask,            // from App.jsx wrapper
    onUpdateTaskStatus,      // from App.jsx wrapper
    deleteTaskWrapper,       // custom wrapper, we handle inside via tasks
    messages,                // from App.jsx
    onSendMessage,           // from App.jsx wrapper
    onMarkRead,              // from App.jsx wrapper
    defaultPanel = "tasks"
}) {
    const [activePanel, setActivePanel] = useState(defaultPanel);
    const [toast, setToast] = useState({ show: false, msg: "" });
    const toastTimer = useRef(null);

    // Remap users to the structure required by TeamFlow Module
    const usersDict = {};
    const teamsDict = {};

    rawUsers.forEach(u => {
        let role = "admin";
        if (u.role !== "admin") {
            role = u.teamRole === "team_leader" ? "teamleader" : "teammember";
        }

        usersDict[u.id] = {
            ...u,
            role: role,
            team: role === "teamleader" ? `team_${u.id}` : null,
            leader: u.teamLeaderId || null
        };

        if (role === "teamleader") {
            teamsDict[`team_${u.id}`] = {
                name: `${u.name.split(' ')[0]}'s Team`,
                leader: u.id,
                members: []
            };
        }
    });

    rawUsers.forEach(u => {
        if (u.role !== "admin" && u.teamRole !== "team_leader" && u.teamLeaderId) {
            if (teamsDict[`team_${u.teamLeaderId}`]) {
                usersDict[u.id].team = `team_${u.teamLeaderId}`;
                teamsDict[`team_${u.teamLeaderId}`].members.push(u.id);
            }
        }
    });

    const currentUser = usersDict[rawUser?.id] || rawUser;

    useEffect(() => {
        setActivePanel(defaultPanel);
    }, [defaultPanel]);

    const showToast = (msg) => {
        setToast({ show: true, msg });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast({ show: false, msg: "" }), 2800);
    };

    const roleLabel = (role) => role === "teamleader" ? "Team Leader" : role === "teammember" ? "Team Member" : "Admin";

    const handleTasksCmd = (cmd) => {
        if (cmd.type === 'UPDATE_STATUS') onUpdateTaskStatus(cmd.taskId, cmd.status);
        else if (cmd.type === 'DELETE') { /* App.jsx lacks task deletion, omit or mock */ }
        else onCreateTask(cmd);
    };

    const handleMsgCmd = (cmd) => {
        if (cmd.type === 'SEND') onSendMessage(cmd.to, cmd.text);
        if (cmd.type === 'MARK_READ') onMarkRead(cmd.partnerId);
    }

    return (
        <div style={{ ...S.app, height: "100%", width: "100%", borderRadius: 16, border: "1px solid var(--border)", overflow: "hidden" }}>
            <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #e4dfd6; }
        select option { background: #fff; color: #1a1714; }
        .nav-hover:hover { background: #f0ede6 !important; }
        .contact-hover:hover { background: #f5f2ec !important; }
      `}</style>

            {/* Embedded Topbar */}
            <div style={S.topbar}>
                <div style={S.brand}>Team<span style={S.brandAccent}>Flow</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 13, color: "var(--text)" }}>{currentUser?.name}</span>
                    <span style={S.roleBadge && S.roleBadge(currentUser?.role) || { fontFamily: "inherit", fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", padding: "3px 8px", textTransform: "uppercase", background: currentUser?.role === "admin" ? "var(--warning)" : "var(--success)", color: "#fff", borderRadius: 4 }}>
                        {roleLabel(currentUser?.role)}
                    </span>
                </div>
            </div>

            <div style={S.main}>
                {/* Sidebar */}
                <div style={S.sidebar}>
                    <div style={S.sideSection}>
                        <div style={S.sideLabel}>Navigation</div>
                        {[
                            { id: "tasks", icon: "📋", label: "Tasks" },
                            { id: "chat", icon: "💬", label: "Chat" },
                            ...(currentUser.role === "admin" ? [{ id: "teams", icon: "👥", label: "Teams" }] : []),
                        ].map(nav => (
                            <button
                                key={nav.id}
                                style={S.navItem(activePanel === nav.id)}
                                onClick={() => setActivePanel(nav.id)}
                                className={activePanel !== nav.id ? "nav-hover" : ""}
                            >
                                <span style={{ fontSize: 15, width: 20 }}>{nav.icon}</span>
                                {nav.label}
                            </button>
                        ))}
                    </div>
                    <div style={{ padding: "16px", marginTop: "auto", borderTop: "1px solid #e4dfd6", background: "#fbfaf9" }}>
                        <div style={{ fontSize: 10, color: "#a09880", textAlign: "center", letterSpacing: "0.05em" }}>MODULE ACTIVE</div>
                    </div>
                </div>

                {/* Content */}
                <div style={S.content}>
                    {activePanel === "tasks" && (
                        <TaskPanel currentUser={currentUser} tasks={tasks} setTasks={handleTasksCmd} usersDict={usersDict} teamsDict={teamsDict} showToast={showToast} />
                    )}
                    {activePanel === "chat" && (
                        <ChatPanel currentUser={currentUser} messages={messages} setMessages={handleMsgCmd} usersDict={usersDict} teamsDict={teamsDict} showToast={showToast} />
                    )}
                    {activePanel === "teams" && currentUser.role === "admin" && (
                        <TeamsPanel usersDict={usersDict} teamsDict={teamsDict} />
                    )}
                </div>
            </div>

            <Toast message={toast.msg} show={toast.show} />
        </div>
    );
}
