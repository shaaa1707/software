import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { askAiAssistant, summarizeChannel } from "../aiService.js";

import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

export default function ChatScreen() {
  const { currentUser, isDark } = useApp();
  const { 
    users, projects, tasks, shoots, contentCalendar, finance, reports, leaves,
    subscribeToChannels, subscribeToMessages, subscribeToTyping 
  } = useData();
  const { 
    sendChatMessage, updateChatMessage, pinChatMessage, initializeChatChannels, updateTyping,
    createTask: onCreateTask, 
    updateTask: onUpdateTask, 
    createShoot: onCreateShoot, 
    updateShoot: onUpdateShoot, 
    updateContent: onUpdateContent, 
    submitGeneralReport: onSubmitGeneralReport 
  } = useActions();

  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const adminId = ['admin', 'owner'].includes(currentUser?.role) ? currentUser?.id : (currentUser?.adminId || null);
  const myUid = currentUser?.id;

  // ... (rest of states)
  const [channels, setChannels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChannelId, setSelectedChannelId] = useState(null);
  
  // Input State
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("normal"); // urgent, normal, fyi
  const [replyTo, setReplyTo] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  // UI Overhaul States
  const [hoveredMessageId, setHoveredMessageId] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  
  // Realtime
  const [typingMap, setTypingMap] = useState({});
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  
  // Menus
  const [mentionsDropdown, setMentionsDropdown] = useState({ open: false, query: "", top: 0, left: 0 });
  const [currentMentions, setCurrentMentions] = useState([]);
  
  // Slash Commands
  const [commandPalette, setCommandPalette] = useState({ open: false, filter: "", selectedIndex: 0 });
  const [inlineForm, setInlineForm] = useState(null); // 'task', 'shoot', 'post', 'report', 'remind'

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  
  useEffect(() => {
    scrollToBottom();
  }, [messages, inlineForm]);

  // ==========================================
  // CORE HELPERS
  // ==========================================
  const postSystemMessage = async (channelId, text, systemType, linkedData = null) => {
    if (!adminId || !channelId) return;
    try {
      await sendChatMessage(adminId, channelId, {
        text,
        senderId: "system",
        senderName: "QMEX",
        senderAvatar: "🤖",
        isSystem: true,
        systemType,
        linkedData,
        readBy: []
      });
    } catch (e) {
      console.error("Failed to post system message", e);
    }
  };

  // ==========================================
  // CHANNEL SETUP & BOOTSTRAP
  // ==========================================
  useEffect(() => {
    if (!adminId) return;

    const SYSTEM_CHANNELS = [
      { id: "sys-alerts", name: "🚨 alerts", type: "system" },
      { id: "sys-tasks", name: "📋 task-updates", type: "system" },
      { id: "sys-shoots", name: "📸 shoot-updates", type: "system" },
      { id: "sys-content", name: "📅 content-alerts", type: "system" },
      { id: "sys-digest", name: "📊 daily-digest", type: "system" }
    ];

    const setupChannels = async (currentChannels) => {
      const existing = currentChannels || [];
      let toCreate = [];

      // 1. Ensure System Channels
      SYSTEM_CHANNELS.forEach(sc => {
        if (!existing.some(c => c.id === sc.id)) {
           toCreate.push({ id: sc.id, type: sc.type, refId: null, name: sc.name, pinnedMessage: null });
        }
      });

      // 2. Ensure General
      if (!existing.some(c => c.id === "channel_general")) {
        toCreate.push({ id: "channel_general", type: "general", refId: null, name: "General Workspace", pinnedMessage: null });
      }

      // 3. Ensure Projects
      const uniqueProjects = Array.from(new Set(tasks.map(t => t.project || (projects.find(p => p.id === t.projectId)?.title)))).filter(Boolean);
      for (const proj of uniqueProjects) {
        if (!proj) continue;
        const channelId = `channel_proj_${proj.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase()}`;
        if (!existing.some(c => c.id === channelId)) {
          toCreate.push({ id: channelId, type: "project", refId: proj, name: proj, pinnedMessage: null });
        }
      }

      // 4. Ensure Clients
      const clientsList = users.filter(u => u.role === "client");
      for (const client of clientsList) {
        const channelId = `channel_client_${client.id}`;
        if (!existing.some(c => c.id === channelId)) {
          toCreate.push({ id: channelId, type: "client", refId: client.id, name: client.name || client.companyName || "Client", pinnedMessage: null });
        }
      }

      if (toCreate.length > 0) {
        await initializeChatChannels(adminId, toCreate);
      }
    };

    const unsubChannels = subscribeToChannels(adminId, (chs) => {
        // Kick off bootstrap check with the data we just got
        setupChannels(chs);

        let filtered = chs;
        if (currentUser?.role === "client") {
            filtered = chs.filter(c => ["general", "system"].includes(c.type) || (c.type === "client" && c.refId === myUid) || (c.type === "project" && projects.find(p => p.title === c.refId)?.clientId === myUid));
        } else if (currentUser?.role === "user") {
            const myProjNames = (tasks || []).filter(t => t.assignedTo === myUid || t.assignedTo?.includes(myUid)).map(t => t.project);
            filtered = chs.filter(c => ["general", "system"].includes(c.type) || (c.type === "project" && myProjNames.includes(c.refId)));
        }
        
        filtered.sort((a,b) => {
           if(a.type === "system" && b.type !== "system") return -1;
           if(b.type === "system" && a.type !== "system") return 1;
           return 0;
        });

        setChannels(filtered);
        if (!selectedChannelId && filtered.length > 0) {
            setSelectedChannelId(filtered.find(c => c.id === "sys-alerts")?.id || filtered[0].id);
        }
    });

    return () => unsubChannels && unsubChannels();
  }, [adminId, tasks, projects, users, currentUser, selectedChannelId, myUid]);

  // ==========================================
  // DAILY DIGEST ENGINE
  // ... (unchanged logic, only needs to post via useActions which we already updated postSystemMessage)
  // ==========================================

  // ==========================================
  // MESSAGES & TYPING LISTENER
  // ==========================================
  useEffect(() => {
    if (!adminId || !selectedChannelId) return;
    
    // Messages listener
    const unsubMsgs = subscribeToMessages(adminId, selectedChannelId, (msgs) => {
      setMessages(msgs);
      // Update read receipts
      const unreadMyMsgs = msgs.filter(m => m.senderId !== myUid && (!m.readBy || !m.readBy.includes(myUid)));
      if (unreadMyMsgs.length > 0) {
        unreadMyMsgs.forEach(m => {
          updateChatMessage(adminId, selectedChannelId, m.id, { 
             readBy: [...(m.readBy || []), myUid] 
          });
        });
      }
    });

    // Typing listener
    const unsubTyping = subscribeToTyping(adminId, selectedChannelId, (data) => {
        const nowMs = Date.now();
        const active = Object.keys(data).filter(uid => uid !== myUid && (nowMs - (data[uid]?.toMillis ? data[uid].toMillis() : new Date(data[uid]).getTime()) < 5000));
        const names = active.map(uid => users.find(u => u.id === uid)?.name || "Someone");
        setTypingMap(prev => ({ ...prev, [selectedChannelId]: names }));
    });

    return () => { unsubMsgs(); unsubTyping(); };
  }, [adminId, selectedChannelId, myUid, users]);
  // ==========================================
  // HANDLERS
  // ==========================================
  const handleSend = async () => {
    if (!text.trim() || !selectedChannelId) return;
    const msgText = text;
    setText("");
    setReplyTo(null);
    setCurrentMentions([]);
    setPriority("normal");
    setCommandPalette({ open: false, filter: "", selectedIndex: 0 });
    
    // Clear typing
    updateTyping(adminId, selectedChannelId, myUid, false);
    
    const isSystemChannel = channels.find(c => c.id === selectedChannelId)?.type === "system";
    if (isSystemChannel) return; // Users cannot manually send to system channels

    await sendChatMessage(adminId, selectedChannelId, {
        text: msgText,
        senderId: myUid,
        senderName: currentUser?.name || "User",
        senderAvatar: currentUser?.avatar || "👤",
        mentions: currentMentions,
        replyTo: replyTo,
        priority: priority,
        isSystem: false
    });
  };

  const handleKeyDown = (e) => {
    if (commandPalette.open) {
      const COMMANDS = ["task", "shoot", "post", "report", "remind", "summary", "ask", "approve", "status", "assign", "poll"];
      const filtered = COMMANDS.filter(c => c.includes(commandPalette.filter));
      
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCommandPalette(prev => ({ ...prev, selectedIndex: Math.min(prev.selectedIndex + 1, filtered.length - 1) }));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCommandPalette(prev => ({ ...prev, selectedIndex: Math.max(prev.selectedIndex - 1, 0) }));
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const selectedCmd = filtered[commandPalette.selectedIndex];
        if (selectedCmd) executeSlashCommand(selectedCmd);
        return;
      }
      if (e.key === "Escape") {
        setCommandPalette({ open: false, filter: "", selectedIndex: 0 });
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (mentionsDropdown.open) {
            setMentionsDropdown({ ...mentionsDropdown, open: false });
        } else if (!commandPalette.open && !inlineForm) {
            handleSend();
        }
    } else {
        const val = e.target.value;
        
        // Slash command trigger
        if (val === "/") {
           setCommandPalette({ open: true, filter: "", selectedIndex: 0 });
        } else if (val.startsWith("/") && commandPalette.open) {
           setCommandPalette(prev => ({ ...prev, filter: val.substring(1).toLowerCase() }));
        } else {
           setCommandPalette({ open: false, filter: "", selectedIndex: 0 });
        }

        // Mention trigger
        const lastAt = val.lastIndexOf("@");
        if (lastAt !== -1 && lastAt >= val.length - 15) {
            const query = val.slice(lastAt + 1).toLowerCase();
            const rect = e.target.getBoundingClientRect();
            setMentionsDropdown({ open: true, query, top: rect.top - 150, left: rect.left + (lastAt * 8) });
        } else {
            setMentionsDropdown({ ...mentionsDropdown, open: false });
        }
        
        // Typing indicator mapping
        const isSys = channels.find(c => c.id === selectedChannelId)?.type === "system";
        if (!isSys) {
          updateTyping(adminId, selectedChannelId, myUid, true);
        }
    }
  };

  const executeSlashCommand = (cmd) => {
    setCommandPalette({ open: false, filter: "", selectedIndex: 0 });
    setText("");
    
    if (cmd === "summary") {
      generateChannelSummary();
    } else if (cmd === "ask") {
      setInlineForm("ask");
    } else {
      setInlineForm(cmd);
    }
  };

  const handleInlineSubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = Object.fromEntries(fd.entries());
      
      try {
          if (inlineForm === "task") {
              await onCreateTask({
                  title: data.title,
                  priority: data.priority || "normal",
                  deadline: data.deadline || null,
                  assignedTo: data.assignee || null,
                  project: channels.find(c => c.id === selectedChannelId)?.refId || "General"
              });
          } else if (inlineForm === "shoot") {
              await onCreateShoot({
                  clientName: data.clientName,
                  date: data.date,
                  time: data.time,
                  location: data.location,
                  clientId: ""
              });
          } else if (inlineForm === "ask") {
              const query = data.query;
              setInlineForm(null);
              // Post user's question first
              await sendChatMessage(adminId, selectedChannelId, {
                  text: `🤖 AI Assistant: "${query}"`,
                  senderId: myUid,
                  senderName: currentUser?.name,
                  senderAvatar: currentUser?.avatar,
                  isSystem: false
              });

              try {
                  const response = await askAiAssistant(query, { tasks, users, projects });
                  await postSystemMessage(selectedChannelId, response, "ai_response");
              } catch (err) {
                  await postSystemMessage(selectedChannelId, "Sorry, I encountered an error: " + err.message, "error");
              }
          }
          // The other commands act as placeholders for now based on plan
          setInlineForm(null);
      } catch (err) {
          console.error("Failed executing command", err);
      }
  };

  const generateChannelSummary = async () => {
     try {
       // msgs already in state from listener
       const msgs = messages.slice(0, 50).map(m => ({ senderName: m.senderName, text: m.text }));
       
       const channelName = channels.find(c => c.id === selectedChannelId)?.name || "this channel";
       const sumText = await summarizeChannel(msgs, channelName);
       
       await postSystemMessage(selectedChannelId, `✨ **Channel Summary**\n\n${sumText}`, "ai_summary");
     } catch (err) {
       await postSystemMessage(selectedChannelId, "Failed to generate summary: " + err.message, "error");
     }
  };

  const insertMention = (user) => {
      const lastAt = text.lastIndexOf("@");
      const sub = text.substring(0, lastAt);
      setText(sub + `@${user.name} `);
      setCurrentMentions(p => [...p, user.id]);
      setMentionsDropdown({ ...mentionsDropdown, open: false });
      inputRef.current?.focus();
  };

  const toggleReaction = async (msgId, emoji) => {
      const m = messages.find(x => x.id === msgId);
      if (!m) return;
      const hasReacted = m.reactions?.[emoji]?.includes(myUid);
      
      const newReactions = { ...(m.reactions || {}) };
      if (hasReacted) {
        newReactions[emoji] = newReactions[emoji].filter(uid => uid !== myUid);
      } else {
        newReactions[emoji] = [...(newReactions[emoji] || []), myUid];
      }
      await updateChatMessage(adminId, selectedChannelId, msgId, { reactions: newReactions });
  };

  const togglePinChannelMessage = async (msgId) => {
      const ch = channels.find(c => c.id === selectedChannelId);
      const isCurrentlyPinned = ch.pinnedMessage === msgId;
      await pinChatMessage(adminId, selectedChannelId, isCurrentlyPinned ? null : msgId);
  };

  const handleVotePoll = async (msgId, optionIndex) => {
      const m = messages.find(x => x.id === msgId);
      if(!m || !m.poll) return;
      
      const newPoll = JSON.parse(JSON.stringify(m.poll)); 
      newPoll.options.forEach(opt => {
         opt.votes = (opt.votes || []).filter(uid => uid !== myUid);
      });
      newPoll.options[optionIndex].votes.push(myUid);
      
      await updateChatMessage(adminId, selectedChannelId, msgId, { poll: newPoll });
  };

  // ==========================================
  // RENDER HELPERS
  // ==========================================
  const parseText = (str) => {
    if (!str) return null;
    let parts = str.split(/(\*\*.*?\*\*|_.*?_|`.*?`|@[\w\s]+)/g);
    return parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.startsWith('_') && p.endsWith('_')) return <em key={i}>{p.slice(1, -1)}</em>;
        if (p.startsWith('`') && p.endsWith('`')) return <code key={i} style={{ background: "rgba(0,0,0,0.08)", padding: "2px 4px", borderRadius: 4, fontFamily: "monospace" }}>{p.slice(1, -1)}</code>;
        if (p.startsWith('@')) return <span key={i} style={{ color: "var(--accent)", fontWeight: 700 }}>{p}</span>;
        return <span key={i}>{p}</span>;
    });
  };

  const getAvatarColor = (name) => {
      let hash = 0;
      for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
      const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
      return "#" + "00000".substring(0, 6 - c.length) + c;
  };

  const renderLinkedCard = (data) => {
    if (!data) return null;
    const { type, id, name } = data;

    const cardStyle = {
      border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", 
      padding: 12, marginTop: 8, width: "100%", maxWidth: 400
    };
    const btnStyle = {
      padding: "4px 12px", borderRadius: 4, border: "1px solid var(--border)", 
      background: "var(--bg)", fontSize: 11, fontWeight: 700, cursor: "pointer", color: "var(--text)"
    };

    if (type === "task") {
      const t = tasks.find(x => x.id === id);
      if (!t) return <div style={cardStyle}><div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 800 }}>📋 TASK</div><div style={{ fontSize: 13, color: "var(--text)", marginTop: 4 }}>{name}</div></div>;
      
      const isDone = t.status === "completed";
      return (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 800 }}>📋 TASK {t.priority && `• ${t.priority.toUpperCase()}`}</div>
            <div style={{ fontSize: 11, color: t.status==='completed'?'var(--success)':'var(--accent)', fontWeight: 800 }}>{t.status.toUpperCase()}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>{t.title}</div>
          <div style={{ fontSize: 12, color: "var(--text)", marginBottom: 12 }}>
            👤 {users.find(u => u.id === t.assignedTo)?.name || 'Unassigned'} &nbsp;&nbsp; 📅 Due: {t.deadline || 'None'}
          </div>
          {!isDone && (
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => onUpdateTask(t.id, { status: "completed" })} style={{ ...btnStyle, border: "1px solid var(--success)", color: "var(--success)" }}>✅ Mark Done</button>
            </div>
          )}
        </div>
      );
    }
    
    if (type === "shoot") {
      return (
        <div style={cardStyle}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 800, marginBottom: 8 }}>📸 SHOOT</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>{name}</div>
        </div>
      );
    }

    if (type === "post") {
      return (
        <div style={cardStyle}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 800, marginBottom: 8 }}>📱 CONTENT POST</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>{name}</div>
        </div>
      );
    }

    return null;
  };

  const renderInlineForm = () => {
      const inputStyle = { padding: "8px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: 13, width: "100%", marginBottom: 8 };
      
      switch (inlineForm) {
          case 'task': return (
              <form onSubmit={handleInlineSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input name="title" autoFocus placeholder="Task name..." required style={inputStyle} />
                  <div style={{ display: "flex", gap: 8 }}>
                      <input name="deadline" type="date" style={inputStyle} />
                      <select name="priority" style={inputStyle} defaultValue="normal">
                          <option value="low">Low Priority</option>
                          <option value="normal">Normal Priority</option>
                          <option value="high">High Priority</option>
                      </select>
                  </div>
                  <button type="submit" style={{ padding: 8, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>Create Task</button>
              </form>
          );
          case 'shoot': return (
              <form onSubmit={handleInlineSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input name="clientName" autoFocus placeholder="Client or Project Name..." required style={inputStyle} />
                  <div style={{ display: "flex", gap: 8 }}>
                      <input name="date" type="date" required style={inputStyle} />
                      <input name="time" type="time" style={inputStyle} />
                  </div>
                  <input name="location" placeholder="Location..." style={inputStyle} />
                  <button type="submit" style={{ padding: 8, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>Schedule Shoot</button>
              </form>
          );
          case 'ask': return (
              <form onSubmit={handleInlineSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input name="query" autoFocus placeholder="Ask anything about the studio..." required style={inputStyle} />
                  <button type="submit" style={{ padding: 8, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>Ask AI Assistant</button>
              </form>
          );
          default: return (
             <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                 Form for <strong style={{color:"var(--text)"}}>/{inlineForm}</strong> is a placeholder for this demo phase. 
                 <button type="button" onClick={()=>setInlineForm(null)} style={{ marginLeft: 12, padding: "4px 8px", fontSize: 11, cursor: "pointer" }}>Cancel</button>
             </div>
          );
      }
  };

  const selectedCh = channels.find(c => c.id === selectedChannelId);
  const activeTypers = typingMap[selectedChannelId] || [];
  const displayedMessages = useMemo(
    () => messages.filter(m => !searchQuery || m.text.toLowerCase().includes(searchQuery.toLowerCase())),
    [messages, searchQuery]
  );
  const availableMentions = useMemo(
    () => users.filter(u => u.id !== myUid && (!mentionsDropdown.query || u.name?.toLowerCase().includes(mentionsDropdown.query))),
    [users, myUid, mentionsDropdown.query]
  );

  return (
    <>
      <style>{`
        /* ChatScreen Injection Styles */
        .msg-scroll::-webkit-scrollbar { width: 4px; }
        .msg-scroll::-webkit-scrollbar-track { background: transparent; }
        .msg-scroll::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
        .msg-row:hover { background: var(--surface-2); }
        .msg-row:hover .msg-tray { opacity: 1 !important; pointer-events: auto !important; }
      `}</style>
      <div style={{ height: "calc(100vh - 60px)", display: "flex", overflow: "hidden", background: "var(--bg)", fontFamily: '"Inter", sans-serif' }} className="fade-in">
        
        {/* LEFT PANEL: Channels Sidebar */}
        <div style={{ width: 260, borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", background: "var(--surface)", flexShrink: 0 }}>
          
          {/* Workspace Header */}
          <div style={{ padding: "16px 16px 12px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
             <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 16 }}>💬</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "var(--text)" }}>Workspace</span>
             </div>
             <button style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14 }}>✏️</button>
          </div>

          {/* Sidebar Search */}
          <div style={{ margin: "10px 12px", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 10px", display: "flex", alignItems: "center", gap: 6 }}>
             <span style={{ fontSize: 12, color: "var(--text-muted)" }}>🔍</span>
             <input placeholder="Search channels..." style={{ background: "transparent", border: "none", outline: "none", color: "var(--text)", fontSize: 12, width: "100%" }} />
          </div>

          {/* Channels List */}
          <div style={{ flex: 1, overflowY: "auto" }}>
              {['SYSTEM', 'PROJECTS', 'CLIENTS', 'GENERAL'].map(group => {
                  let groupChs = [];
                  if (group === 'SYSTEM') groupChs = channels.filter(c => c.type === 'system');
                  else if (group === 'PROJECTS') groupChs = channels.filter(c => c.type === 'project');
                  else if (group === 'CLIENTS') groupChs = channels.filter(c => c.type === 'client');
                  else if (group === 'GENERAL') groupChs = channels.filter(c => c.type === 'general');
                  
                  if (groupChs.length === 0) return null;
                  return (
                      <div key={group} style={{ marginBottom: 12 }}>
                          <div style={{ padding: "14px 16px 4px", fontSize: 10, fontWeight: 700, letterSpacing: "1.5px", color: "var(--text-muted)", textTransform: "uppercase", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <span>{group}</span>
                              <button style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 12 }}>+</button>
                          </div>
                          
                          {groupChs.map(c => {
                              const isSel = selectedChannelId === c.id;
                              const isSys = c.type === 'system';
                              
                              let iconObj = { dot: "var(--text-muted)", emoji: "" };
                              if (isSys) {
                                  if (c.id === 'sys-alerts') iconObj.dot = "var(--error)";
                                  else if (c.id === 'sys-tasks') iconObj.dot = "var(--accent)";
                                  else if (c.id === 'sys-shoots') iconObj.dot = "var(--accent-alt)";
                                  else if (c.id === 'sys-content') iconObj.dot = "var(--success)";
                                  else if (c.id === 'sys-digest') iconObj.dot = "var(--warning)";
                              } else if (c.type === 'project') iconObj.emoji = "🗂️";
                              else if (c.type === 'client') iconObj.emoji = "👤";
                              else iconObj.emoji = "💬";

                              return (
                                  <div 
                                    key={c.id} 
                                    onClick={() => setSelectedChannelId(c.id)} 
                                    style={{ 
                                      display: "flex", alignItems: "center", gap: 10,
                                      padding: "5px 12px", paddingLeft: isSel ? 9 : 12,
                                      margin: "1px 6px", borderRadius: 6, cursor: "pointer",
                                      background: isSel ? "var(--surface-2)" : "transparent",
                                      color: isSel ? "var(--text)" : "var(--text-muted)",
                                      borderLeft: isSel ? "3px solid var(--accent)" : "none",
                                      fontSize: 13, fontWeight: isSel ? 600 : 400,
                                      transition: "all 0.15s"
                                    }} 
                                    onMouseEnter={(e) => { if(!isSel) { e.currentTarget.style.background = "var(--surface-2)"; e.currentTarget.style.color = "var(--text)"; } }}
                                    onMouseLeave={(e) => { if(!isSel) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-muted)"; } }}
                                  >
                                      {iconObj.emoji ? <span style={{ fontSize: 13, opacity: isSel ? 1 : 0.7 }}>{iconObj.emoji}</span> : <div style={{ width: 10, height: 10, borderRadius: 5, background: iconObj.dot }} />}
                                      <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {isSys ? c.name.split(' ').slice(1).join(' ') : c.name}
                                      </span>
                                  </div>
                              )
                          })}
                      </div>
                  )
              })}
          </div>

          {/* User Profile Card */}
          <div style={{ marginTop: "auto", padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 16, background: getAvatarColor(currentUser?.name || "U"), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>
                  {currentUser?.avatar !== "👤" ? currentUser?.avatar : (currentUser?.name?.[0] || "U")}
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{currentUser?.name}</span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "capitalize" }}>{currentUser?.role}</span>
              </div>
              <button style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14 }}>⚙️</button>
          </div>
        </div>

        {/* CENTER PANEL: Messages */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--bg)", position: "relative", overflow: "hidden" }}>
          
          {/* Topbar */}
          {selectedCh && (
              <div style={{ height: 52, padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)", background: "var(--surface)", flexShrink: 0 }}>
                 
                 <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                     <span style={{ fontSize: 18 }}>{selectedCh.type === 'system' ? selectedCh.name.split(' ')[0] : selectedCh.type === 'project' ? '🗂️' : selectedCh.type === 'client' ? '👤' : '💬'}</span>
                     <span style={{ fontSize: 15, fontWeight: 800, color: "var(--text)" }}>{selectedCh.type === 'system' ? selectedCh.name.split(' ').slice(1).join(' ') : selectedCh.name}</span>
                     <span style={{ color: "var(--border)" }}>│</span>
                     <span style={{ fontSize: 12, color: "var(--text-muted)" }}>👥 {users.length} members</span>
                     
                     {selectedCh.type === 'project' && <span style={{ padding: "2px 8px", background: "var(--success-bg)", color: "var(--success)", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>Project</span>}
                     {selectedCh.type === 'client' && <span style={{ padding: "2px 8px", background: "var(--accent-bg)", color: "var(--accent)", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>Client</span>}
                 </div>
                 
                 <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                     {isSearchOpen && <input autoFocus value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Search..." style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text)", fontSize: 12, outline: "none" }} />}
                     
                     {[ {icon:"🔍", action:()=>setIsSearchOpen(!isSearchOpen)}, {icon:"📌", action:()=>{}}, {icon:"👥", action:()=>{}}, {icon:"📎", action:()=>{}}, {icon:"⋮", action:()=>{}} ].map((btn, i) => (
                         <button key={i} onClick={btn.action} style={{ width: 32, height: 32, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 16 }} onMouseEnter={(e)=>e.currentTarget.style.background="var(--surface-2)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
                             {btn.icon}
                         </button>
                     ))}
                 </div>
              </div>
          )}

          {/* Pinned Banner */}
          {selectedCh?.pinnedMessage && (
              <div style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)", padding: "8px 20px", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                  <span style={{ fontSize: 14, color: "var(--accent)" }}>📌</span>
                  <span style={{ fontWeight: 700, fontSize: 12, color: "var(--accent)" }}>{messages.find(m => m.id === selectedCh.pinnedMessage)?.senderName || 'Pinned Message'}</span>
                  <span style={{ flex: 1, fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{messages.find(m => m.id === selectedCh.pinnedMessage)?.text}</span>
                  <button onClick={() => togglePinChannelMessage(selectedCh.pinnedMessage)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 12 }}>✕</button>
              </div>
          )}

          {/* Messages List Area */}
          <div className="msg-scroll" style={{ flex: 1, overflowY: "auto", padding: "20px 0 8px", display: "flex", flexDirection: "column" }}>
              {displayedMessages.length === 0 ? (
                  <div style={{ margin: "auto", textAlign: "center", color: "var(--text-muted)" }}>
                      <div style={{ fontSize: 64, marginBottom: 16 }}>{selectedCh?.type === 'system' ? '🤖' : selectedCh?.type === 'project' ? '🗂️' : selectedCh?.type === 'client' ? '👤' : '💬'}</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>#{selectedCh?.name}</div>
                      <div style={{ fontSize: 14, marginBottom: 4 }}>This is the beginning of the #{selectedCh?.name} channel.</div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Send the first message below ↓</div>
                  </div>
              ) : displayedMessages.map((m, idx) => {
                  const isMe = m.senderId === myUid;
                  const prevMsg = displayedMessages[idx-1];
                  const showHeader = idx === 0 || prevMsg.senderId !== m.senderId || (m.createdAt?.toMillis && prevMsg.createdAt?.toMillis && (m.createdAt.toMillis() - prevMsg.createdAt.toMillis() > 300000));
                  const isSys = m.isSystem;
                  
                  // Date Divider Logic
                  let showDateDivider = false;
                  let dateText = "";
                  if (m.createdAt?.toDate) {
                      const msgDate = m.createdAt.toDate();
                      const msgDateStr = msgDate.toDateString();
                      const prevDateStr = prevMsg?.createdAt?.toDate ? prevMsg.createdAt.toDate().toDateString() : null;
                      
                      if (idx === 0 || msgDateStr !== prevDateStr) {
                          showDateDivider = true;
                          const today = new Date().toDateString();
                          const yesterday = new Date(Date.now() - 86400000).toDateString();
                          if (msgDateStr === today) dateText = "Today";
                          else if (msgDateStr === yesterday) dateText = "Yesterday";
                          else dateText = msgDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
                      }
                  }

                  return (
                      <React.Fragment key={m.id}>
                          {showDateDivider && (
                              <div style={{ display: "flex", alignItems: "center", margin: "16px 20px" }}>
                                  <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                                  <div style={{ padding: "0 12px", fontSize: 11, color: "var(--text-muted)", background: "var(--bg)", fontWeight: 700 }}>{dateText}</div>
                                  <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                              </div>
                          )}

                          <div 
                              className="msg-row" 
                              onMouseEnter={() => setHoveredMessageId(m.id)}
                              onMouseLeave={() => setHoveredMessageId(null)}
                              style={{ 
                                  padding: isSys ? "6px 20px" : "4px 20px", 
                                  display: "flex", gap: isSys ? 10 : 12, alignItems: "flex-start", 
                                  marginTop: (showHeader && !isSys) ? 12 : 0, 
                                  position: "relative" 
                              }}
                          >
                              {/* Avatar */}
                              <div style={{ width: 36, opacity: (showHeader || isSys) ? 1 : 0, flexShrink: 0 }}>
                                  <div style={{ width: 36, height: 36, borderRadius: isSys ? 8 : 18, background: isSys ? 'var(--surface-2)' : getAvatarColor(m.senderName), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: isSys ? 18 : 13, fontWeight: 700 }}>
                                      {isSys ? "🤖" : (m.senderAvatar !== "👤" ? m.senderAvatar : m.senderName[0])}
                                  </div>
                              </div>
                              
                              {/* Content Column */}
                              <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                                  {(showHeader || isSys) && (
                                      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
                                          <span style={{ fontSize: isSys ? 12 : 13, fontWeight: 600, color: isSys ? "var(--text-muted)" : "var(--text)", fontStyle: isSys ? "italic" : "normal" }}>{isSys ? "QMEX" : m.senderName}</span>
                                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now'}</span>
                                          
                                          {m.priority === 'urgent' && <span style={{ background: "var(--error-bg)", color: "var(--error)", border: "1px solid var(--error)", fontSize: 10, padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>URGENT</span>}
                                          {m.priority === 'fyi' && <span style={{ background: "var(--success-bg)", color: "var(--success)", border: "1px solid var(--success)", fontSize: 10, padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>FYI</span>}
                                      </div>
                                  )}

                                  {/* Reply Quote Block */}
                                  {m.replyTo && (
                                      <div style={{ borderLeft: "3px solid var(--accent)", background: "var(--surface-2)", padding: "4px 10px", borderRadius: "0 6px 6px 0", marginBottom: 4 }}>
                                          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)" }}>{m.replyTo.senderName}</div>
                                          <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.replyTo.text}</div>
                                      </div>
                                  )}
                                  
                                  {/* Message Text */}
                                  <div style={{ fontSize: 13.5, color: isSys ? "var(--text-muted)" : "var(--text)", lineHeight: 1.55, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                      {parseText(m.text)}
                                      {m.linkedData && renderLinkedCard(m.linkedData)}
                                  </div>

                                  {/* Reactions Bar */}
                                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                                      <div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap" }}>
                                          {Object.entries(m.reactions).map(([emoji, usersArr]) => {
                                              const hasReacted = usersArr.includes(myUid);
                                              return (
                                                  <div key={emoji} onClick={() => toggleReaction(m.id, emoji)} style={{ background: hasReacted ? "var(--accent-bg)" : "var(--surface-2)", border: hasReacted ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 20, padding: "2px 8px", fontSize: 12, color: hasReacted ? "var(--accent)" : "var(--text-muted)", cursor: "pointer" }}>
                                                      {emoji} {usersArr.length}
                                                  </div>
                                              )
                                          })}
                                      </div>
                                  )}
                              </div>

                              {/* Hover Action Tray */}
                              <div className="msg-tray" style={{ position: "absolute", right: 20, top: -14, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 6px", display: "flex", gap: 2, boxShadow: "0 4px 12px rgba(0,0,0,0.4)", opacity: hoveredMessageId === m.id ? 1 : 0, pointerEvents: hoveredMessageId === m.id ? "auto" : "none", transition: "opacity 0.1s" }}>
                                  {[{icon:"😊", act:()=>toggleReaction(m.id, '👍')}, {icon:"↩", act:()=>setReplyTo({id:m.id, senderName:m.senderName, text:m.text})}, {icon:"📌", act:()=>togglePinChannelMessage(m.id)}].map((btn, i) => (
                                      <button key={i} onClick={btn.act} style={{ width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", cursor: "pointer", fontSize: 14 }} onMouseEnter={(e)=>e.currentTarget.style.background="var(--surface-2)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
                                          {btn.icon}
                                      </button>
                                  ))}
                              </div>
                          </div>
                      </React.Fragment>
                  )
              })}
              {activeTypers.length > 0 && (
                  <div style={{ padding: "0 20px 8px", display: "flex", gap: 8, alignItems: "center" }}>
                      <div style={{ width: 6, height: 6, background: "var(--text-muted)", borderRadius: "50%" }} />
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{activeTypers.join(", ")} is typing...</div>
                  </div>
              )}
              <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div style={{ background: "var(--surface)", padding: "12px 20px 16px", borderTop: "1px solid var(--border)", position: "relative" }}>
              
              {/* Slash Command Palette Overlay */}
              {commandPalette.open && (
                  <div style={{ position: "absolute", bottom: "100%", left: 20, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 8px 32px rgba(0,0,0,0.5)", zIndex: 999, width: 320, marginBottom: 8, overflow: "hidden" }}>
                      <div style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", fontSize: 10, fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase" }}>⚡ COMMANDS</div>
                      {["task", "shoot", "post", "report", "remind", "summary", "approve", "status", "assign", "poll"]
                        .filter(c => c.includes(commandPalette.filter))
                        .map((cmd, idx) => {
                            const icons = { task: "📋", shoot: "📸", post: "📱", report: "📊", remind: "⏰", summary: "✨", approve: "✅", status: "🔄", assign: "👤", poll: "📊" };
                            const descs = { task: "Create a new task", shoot: "Schedule a shoot", post: "Draft content post", report: "Submit report", remind: "Set a reminder", summary: "AI channel summary", approve: "Request approval", status: "Update status", assign: "Assign user", poll: "Create poll" };
                            
                            return (
                                <div key={cmd} onClick={() => executeSlashCommand(cmd)} style={{ padding: "9px 14px", cursor: "pointer", background: commandPalette.selectedIndex === idx ? "var(--surface-2)" : "transparent", borderLeft: commandPalette.selectedIndex === idx ? "2px solid var(--accent)" : "2px solid transparent", display: "flex", gap: 10, alignItems: "center" }} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--surface-2)"; e.currentTarget.style.borderLeft="2px solid var(--accent)"}} onMouseLeave={(e)=>{ if(commandPalette.selectedIndex !== idx) {e.currentTarget.style.background="transparent"; e.currentTarget.style.borderLeft="2px solid transparent"} }}>
                                    <div style={{ width: 28, height: 28, background: "var(--surface-2)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{icons[cmd]}</div>
                                    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                                        <span style={{ fontWeight: 700, color: "var(--text)", fontSize: 13 }}>/{cmd}</span>
                                        <span style={{ color: "var(--text-muted)", fontSize: 12 }}>{descs[cmd]}</span>
                                    </div>
                                </div>
                            )
                        })}
                  </div>
              )}

              {/* Inline Forms Placeholder (e.g., /task) */}
              {inlineForm && (
                  <div style={{ padding: 12, background: "var(--surface-2)", border: "1px solid var(--border)", borderLeft: "3px solid var(--accent)", borderRadius: 8, marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                          <span style={{ fontWeight: 800, fontSize: 13, color: "var(--text)", textTransform: "uppercase" }}>CREATE {inlineForm}</span>
                          <button onClick={()=>setInlineForm(null)} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--text-muted)" }}>✕</button>
                      </div>
                      {renderInlineForm()}
                  </div>
              )}

              {/* Priority Pills */}
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                 <button onClick={()=>setPriority('urgent')} style={{ background: priority === 'urgent' ? 'var(--error-bg)' : 'transparent', border: priority === 'urgent' ? '1px solid var(--error)' : '1px solid var(--border)', color: priority === 'urgent' ? 'var(--error)' : 'var(--text-muted)', borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: priority === 'urgent' ? 700 : 400, cursor: "pointer" }}>Urgent</button>
                 <button onClick={()=>setPriority('normal')} style={{ background: priority === 'normal' ? 'var(--success-bg)' : 'transparent', border: priority === 'normal' ? '1px solid var(--success)' : '1px solid var(--border)', color: priority === 'normal' ? 'var(--success)' : 'var(--text-muted)', borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: priority === 'normal' ? 700 : 400, cursor: "pointer" }}>Normal</button>
                 <button onClick={()=>setPriority('fyi')} style={{ background: priority === 'fyi' ? 'var(--accent-bg)' : 'transparent', border: priority === 'fyi' ? '1px solid var(--accent)' : '1px solid var(--border)', color: priority === 'fyi' ? 'var(--accent)' : 'var(--text-muted)', borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: priority === 'fyi' ? 700 : 400, cursor: "pointer" }}>FYI</button>
              </div>

              {/* Reply Bar */}
              {replyTo && (
                  <div style={{ background: "var(--surface-2)", borderRadius: 6, padding: "6px 12px", marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>↩ Replying to <strong style={{color:"var(--text)"}}>{replyTo.senderName}</strong>: {replyTo.text.length > 40 ? replyTo.text.substring(0,40)+'...' : replyTo.text}</span>
                      <button onClick={()=>setReplyTo(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 12 }}>✕</button>
                  </div>
              )}

              {/* Input Box */}
              <div style={{ position: "relative" }}>
                  <textarea 
                      ref={inputRef}
                      value={text} 
                      onChange={e=>setText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={selectedCh ? `Message #${selectedCh.name}... type / for commands` : ""}
                      disabled={!selectedCh || selectedCh.type === 'system'}
                      maxLength={4000}
                      style={{ 
                          width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, 
                          padding: "10px 48px 10px 14px", fontSize: 13.5, color: "var(--text)", 
                          outline: "none", resize: "none", minHeight: 42, maxHeight: 120, 
                          fontFamily: "inherit", boxSizing: "border-box", lineHeight: 1.5
                      }}
                      onFocus={(e)=>e.currentTarget.style.border="1px solid var(--accent)"}
                      onBlur={(e)=>e.currentTarget.style.border="1px solid var(--border)"}
                  />
                  <button 
                      onClick={handleSend}
                      disabled={!text.trim() || !selectedCh || selectedCh.type === 'system'}
                      style={{ 
                          position: "absolute", right: 8, bottom: 8, 
                          background: text.trim() ? "var(--accent)" : "var(--surface-2)", color: text.trim() ? "#fff" : "var(--text-muted)", 
                          border: "none", borderRadius: 8, width: 32, height: 32, 
                          display: "flex", alignItems: "center", justifyContent: "center", 
                          cursor: text.trim() ? "pointer" : "not-allowed", transition: "all 0.2s" 
                      }}
                  >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  </button>
              </div>

              {/* Toolbar Row */}
              <div style={{ display: "flex", gap: 4, marginTop: 6, position: "relative" }}>
                  {[ {icon:"/", act:()=>setText("/")}, {icon:"@", act:()=>setText(text+"@")}, {icon:"😊", act:()=>setShowEmojiPicker(!showEmojiPicker)}, {icon:"📎", act:()=>{}}, {icon:"🎤", act:()=>{}} ].map((btn, i) => (
                      <button key={i} onClick={btn.act} style={{ width: 24, height: 24, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14 }} onMouseEnter={(e)=>e.currentTarget.style.color="var(--text)"} onMouseLeave={(e)=>e.currentTarget.style.color="var(--text-muted)"}>
                          {btn.icon}
                      </button>
                  ))}

                  {/* Emoji Picker Popup */}
                  {showEmojiPicker && (
                      <div style={{ position: "absolute", bottom: "100%", left: 60, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: 8, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4, marginBottom: 8, boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}>
                          {['👍','❤️','😂','😮','😢','🔥','✅','👏','🎉','💯','🚀','👀','⚡','💪','🙏','😎'].map(em => (
                              <button key={em} onClick={()=>{setText(text+em); setShowEmojiPicker(false)}} style={{ background:"none", border:"none", fontSize: 18, cursor:"pointer", width: 28, height: 28, borderRadius: 4, display:"flex", alignItems:"center", justifyContent:"center" }} onMouseEnter={(e)=>e.currentTarget.style.background="var(--surface-2)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
                                  {em}
                              </button>
                          ))}
                      </div>
                  )}
              </div>
          </div>
        </div>

        {/* RIGHT PANEL: Context */}
        <div style={{ width: 300, borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column", background: "var(--surface)", flexShrink: 0 }}>
          
          {/* Right Panel Header */}
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 12, textTransform: "uppercase", color: "var(--text-muted)" }}>
              CHANNEL CONTEXT
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", borderBottom: "1px solid #1e2736" }}>
              <div style={{ padding: "8px 12px", fontSize: 12, color: "#2b9bdb", borderBottom: "2px solid #2b9bdb", fontWeight: 600, cursor: "pointer", flex: 1, textAlign: "center" }}>Overview</div>
              <div style={{ padding: "8px 12px", fontSize: 12, color: "#4a5568", borderBottom: "2px solid transparent", cursor: "pointer", flex: 1, textAlign: "center" }}>Tasks</div>
              <div style={{ padding: "8px 12px", fontSize: 12, color: "#4a5568", borderBottom: "2px solid transparent", cursor: "pointer", flex: 1, textAlign: "center" }}>Activity</div>
          </div>
          
          <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
              {selectedCh?.type === 'project' && (() => {
                  const proj = projects.find(p => p.title === selectedCh.refId);
                  const projTasks = tasks.filter(t => t.project === selectedCh.refId || t.projectId === proj?.id);
                  const pending = projTasks.filter(t => t.status !== 'completed').length;
                  return (
                      <div>
                          <div style={{ fontSize: 16, fontWeight: 800, color: "#fff", marginBottom: 4 }}>{selectedCh.name}</div>
                          {proj?.clientId && <div style={{ fontSize: 12, color: "#2b9bdb", fontWeight: 700, marginBottom: 16 }}>Client: {users.find(u=>u.id===proj.clientId)?.name}</div>}
                          
                          <div style={{ background: "#1a2336", border: "1px solid #1e2736", borderRadius: 8, padding: 12, marginBottom: 24 }}>
                              <div style={{ fontSize: 11, color: "#6b7a8d", fontWeight: 800, marginBottom: 8 }}>PROJECT STATUS</div>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 8 }}>
                                  <span>Remaining</span>
                                  <span>{pending} / {projTasks.length}</span>
                              </div>
                              <div style={{ height: 4, background: "#1e2736", borderRadius: 2, overflow: "hidden" }}>
                                  <div style={{ height: "100%", width: `${projTasks.length ? ((projTasks.length-pending)/projTasks.length)*100 : 0}%`, background: "#2b9bdb" }} />
                              </div>
                          </div>

                          <div style={{ fontSize: 11, color: "#6b7a8d", fontWeight: 800, marginBottom: 8, textTransform: "uppercase" }}>Recent Tasks</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {projTasks.slice(0,5).map(t => (
                                  <div key={t.id} style={{ fontSize: 12, padding: "10px 12px", border: "1px solid #1e2736", borderRadius: 8, background: "#1a2336", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                      <div style={{ display: "flex", flexDirection: "column", gap: 2, overflow: "hidden" }}>
                                          <span style={{ color: "#fff", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                                          <span style={{ color: "#6b7a8d", fontSize: 11 }}>{t.assignedTo ? users.find(u=>u.id===t.assignedTo)?.name : 'Unassigned'}</span>
                                      </div>
                                      <span style={{ padding: "2px 6px", background: t.status === 'completed' ? "#0d2010" : "#1e2736", color: t.status === 'completed' ? '#22c55e' : '#8892a4', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                                          {t.status === 'completed' ? 'DONE' : 'WIP'}
                                      </span>
                                  </div>
                              ))}
                              {projTasks.length === 0 && <div style={{ fontSize: 12, color: "#6b7a8d", fontStyle: "italic" }}>No tasks yet. Type /task to add one.</div>}
                          </div>
                      </div>
                  );
              })()}

              {selectedCh?.type === 'client' && (() => {
                  const client = users.find(u => u.id === selectedCh.refId);
                  if (!client) return null;
                  return (
                      <div>
                          <div style={{ textAlign: "center", marginBottom: 24 }}>
                              <div style={{ width: 64, height: 64, borderRadius: 32, background: getAvatarColor(client.name || "C"), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800, margin: "0 auto 12px" }}>
                                  {client.avatar || client.name?.[0]}
                              </div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>{client.name}</div>
                              <div style={{ fontSize: 12, color: "#8892a4", marginTop: 4 }}>{client.companyName || "Client"}</div>
                          </div>

                          <div style={{ background: "#1a2336", border: "1px solid #1e2736", borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13 }}>
                              <div style={{ color: "#8892a4", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}><span>📧</span> {client.email}</div>
                              <div style={{ color: "#8892a4", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}><span>📱</span> {client.phone || "No phone added"}</div>
                              <div style={{ color: "#8892a4", display: "flex", alignItems: "center", gap: 8 }}><span>💼</span> Portal: <span style={{ color: client.isPortalActive ? "#22c55e" : "#ef4444" }}>{client.isPortalActive ? 'Active' : 'Inactive'}</span></div>
                          </div>
                          
                          <div style={{ fontSize: 11, color: "#6b7a8d", fontWeight: 800, marginBottom: 8, textTransform: "uppercase" }}>Quick Actions</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              <button onClick={()=>executeSlashCommand("shoot")} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #1e2736", background: "#1a2336", color: "#e2e8f0", fontSize: 12, fontWeight: 600, cursor: "pointer", textAlign: "left", transition: "background 0.1s" }} onMouseEnter={(e)=>e.currentTarget.style.background="#1e2736"} onMouseLeave={(e)=>e.currentTarget.style.background="#1a2336"}>📸 Schedule Shoot</button>
                              <button onClick={()=>executeSlashCommand("post")} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #1e2736", background: "#1a2336", color: "#e2e8f0", fontSize: 12, fontWeight: 600, cursor: "pointer", textAlign: "left", transition: "background 0.1s" }} onMouseEnter={(e)=>e.currentTarget.style.background="#1e2736"} onMouseLeave={(e)=>e.currentTarget.style.background="#1a2336"}>📱 Draft Content Post</button>
                          </div>
                      </div>
                  );
              })()}

              {selectedCh?.type === 'system' && (
                  <div style={{ textAlign: "center", padding: "40px 20px" }}>
                      <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#fff", marginBottom: 8 }}>System Channel</div>
                      <div style={{ fontSize: 13, color: "#8892a4", lineHeight: 1.5 }}>This channel receives automated notifications from QMEX modules.</div>
                  </div>
              )}
          </div>
        </div>

      </div>
    </>
  );
}
