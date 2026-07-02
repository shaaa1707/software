import React, { useState } from "react";
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';

const sections = [
  {
    id: "overview",
    icon: "🏠",
    title: "Overview",
    content: `
## QMEX Management Suite

QMEX is an all-in-one business management platform designed to streamline operations, track projects, manage teams, and automate workflows.

### Key Highlights
- **Role-based Access**: Admin, Employee, and Client portals with tailored dashboards.
- **Real-time Data**: All data syncs instantly via Firebase Firestore.
- **AI-Powered**: Built-in AI assistant for task summaries and daily reports.
- **Offline Support**: Works offline with automatic sync on reconnect.
    `
  },
  {
    id: "dashboard",
    icon: "📊",
    title: "Dashboard",
    content: `
## Dashboard (Command Center)

The Dashboard is your central hub for monitoring the health of your business at a glance.

### Key Metrics
- **Active Projects** — Total projects currently in progress.
- **Open Tasks** — Tasks pending completion across all projects.
- **Client Health Score** — Dynamic score (0–100) reflecting the overall health of your client relationships.
- **Revenue Overview** — Finance summary showing income vs. expenses.

### How to Use
1. Log in as **Admin** to access the admin dashboard.
2. View KPIs in the top card row.
3. Scroll down to see recent tasks, upcoming deadlines, and team activity.
4. Click any card to navigate to the relevant module.
    `
  },
  {
    id: "projects",
    icon: "🚀",
    title: "Projects",
    content: `
## Projects Module

Manage all your client projects from creation to completion.

### Features
- Create and edit project details (title, client, budget, deadline, lead).
- Track project status: **Pending → In Progress → Completed**.
- **Budget vs. Actuals** tracking per project.
- Initialize projects from reusable **Project Templates**.
- View a detailed breakdown of tasks, team members, and milestones per project.

### How to Create a Project
1. Navigate to **Projects** from the sidebar.
2. Click the **+ New Project** button.
3. Fill in the project name, client, lead, budget, and deadline.
4. Optionally select a **Template** to auto-generate standard tasks.
5. Click **Save**.
    `
  },
  {
    id: "tasks",
    icon: "📋",
    title: "Tasks",
    content: `
## Tasks Module

A comprehensive task management system for your entire team.

### Features
- Create tasks with titles, descriptions, priorities, deadlines, and assignees.
- Smart filters: **Today, Tomorrow, This Week, Overdue**, and Status filters.
- **Time Tracking**: Start/stop timers directly on tasks.
- Report submission per task.

### How to Create a Task
1. Navigate to **Tasks** from the sidebar.
2. Click **+ New Task**.
3. Fill in the task details and assign team members.
4. Click **Create**.

### Time Tracking
- Click the **▶ Start Timer** button on any task to begin tracking.
- Click **⏹ Stop** to end and log the time entry.
- View all time logs in the **Timesheet** module.
    `
  },
  {
    id: "clients",
    icon: "👤",
    title: "Clients",
    content: `
## Client Management

Handle your entire client lifecycle from onboarding to billing.

### Features
- Maintain a client directory with contact information.
- View all projects, invoices, and approvals per client.
- **Client Health Score**: A real-time score (0–100) based on project progress, financial health, and approval stability.
- **Client Portal**: Each client gets a dedicated login to view their project status and invoices.

### Client Health Score Breakdown
| Factor | Weight |
|---|---|
| Project Health (on-time delivery) | 40% |
| Financial Health (paid vs. overdue invoices) | 40% |
| Approval Health (rejection stability) | 20% |
    `
  },
  {
    id: "finance",
    icon: "🏦",
    title: "Finance & Invoices",
    content: `
## Finance Module

Track all income and expenses with full visibility.

### Features
- Log income and expense transactions with categories and notes.
- Visual summary of total income vs. expenses.
- **Dynamic Currency**: Set your preferred currency symbol (₹, $, £, €) in Settings.
- Link transactions to specific projects.

## Invoices

Generate and manage professional client invoices.

### How to Create an Invoice
1. Go to **Invoices** from the sidebar.
2. Click **+ New Invoice**.
3. Select the client, add line items, and set the due date.
4. Click **Save** to create the invoice.
5. Mark invoices as **Paid** when payment is received.
    `
  },
  {
    id: "hr",
    icon: "🧑‍💼",
    title: "HR & Attendance",
    content: `
## HR Modules

A suite of tools for managing your team.

### Attendance
- Mark daily attendance (Present, Absent, Half-Day) for each employee.
- View attendance history with a monthly summary.

### Leave Management
- Employees submit leave requests with dates and reasons.
- Admins can **Approve**, **Reject**, or mark as **LOP (Loss of Pay)**.
- Approved leaves are reflected in the **Resource Calendar** to detect scheduling conflicts.

### Employee Management
- Register new employees with roles, departments, and permissions.
- View performance metrics (tasks completed, reports submitted) per employee.
    `
  },
  {
    id: "ai-assistant",
    icon: "🤖",
    title: "AI Assistant",
    content: `
## AI Assistant

QMEX has a built-in AI assistant powered by **Google Gemini**.

### Capabilities
- **Summarize Tasks**: Get an intelligent summary of all current open tasks.
- **Summarize Today's Reports**: Digest all daily reports submitted today into a concise brief.
- **Free-form Chat**: Ask any business question and get an AI-powered answer.

### Setup
The AI Assistant requires a **Gemini API Key**.
1. Get your free API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Add it to your \`.env\` file: \`VITE_GEMINI_API_KEY=your_key_here\`.
3. Restart the development server.

### How to Open
- Click the **🤖 AI** button in the top navigation bar.
    `
  },
  {
    id: "automations",
    icon: "⚡",
    title: "Automations",
    content: `
## Workflow Automations

Create rule-based automations to reduce manual work.

### Supported Triggers
- **Task Overdue**: Fires when a task passes its deadline without completion.
- **Invoice Overdue**: Fires when a client invoice is past its due date.
- **Project Delayed**: Fires when a project passes its deadline.

### Supported Actions
- **Send System Notification**: Creates a notification in the recipient's inbox.
- **Create Follow-up Task**: Automatically generates a new task as a follow-up.

### How to Create an Automation
1. Navigate to **Automations** from the sidebar.
2. Click **+ Add Rule**.
3. Select a trigger, define conditions, and choose an action.
4. Toggle the rule **Active** to enable it.
    `
  },
  {
    id: "resource-calendar",
    icon: "🗓️",
    title: "Resource Calendar",
    content: `
## Resource Planning Calendar

A visual monthly timeline to manage team allocation and detect conflicts.

### Features
- View all team members on a monthly grid.
- See task assignments as colored bars across their duration.
- **Conflict Highlighting**: Automatically flags days with overlapping tasks or tasks assigned during approved leave.
- Filter by project or team member.

### How to Use
1. Navigate to **Res. Planner** from the sidebar.
2. Browse the current month's allocation.
3. Use the project filter to focus on a specific project.
4. Red/orange highlights indicate scheduling conflicts or leave overlaps.
    `
  },
  {
    id: "settings",
    icon: "⚙️",
    title: "Settings",
    content: `
## System Settings

Customize QMEX to match your organization's brand and preferences.

### Available Settings
- **Company Name**: Updated throughout the app.
- **App Logo**: Upload a PNG or use an emoji.
- **Global Currency Symbol**: Change from ₹ to $, €, £, etc.
- **Dark / Light Mode**: Toggle from the top navigation bar.
- **Notification Preferences**: Manage push notification settings.
    `
  }
];


export default function DocumentationScreen() {
  const { isDark, settings, currentUser } = useApp();
  const { customDocs = [] } = useData();
  const { 
    createCustomDoc: onCreateCustomDoc, 
    updateCustomDoc: onUpdateCustomDoc, 
    deleteCustomDoc: onDeleteCustomDoc 
  } = useActions();
  const [activeSection, setActiveSection] = useState("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [formContent, setFormContent] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formIcon, setFormIcon] = useState('📄');

  const bg = isDark ? "#0d1117" : "#f8fbff";
  const card = isDark ? "rgba(255,255,255,0.04)" : "#ffffff";
  const border = isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
  const text = isDark ? "#c9d1d9" : "#1f2328";
  const muted = isDark ? "#8b949e" : "#64748b";
  const accent = "#00ffe0";
  
  let activeSection_ = sections.find(s => s.id === activeSection);
  const isCustom = !activeSection_;
  if (isCustom && activeSection !== 'create-new') {
    activeSection_ = customDocs.find(s => s.id === activeSection);
  }

  const handleSave = async () => {
    if(!formTitle) return alert("Title required");
    if(activeSection === 'create-new') {
      const docData = { title: formTitle, icon: formIcon, content: formContent, authorId: currentUser?.id };
      await onCreateCustomDoc(docData);
      setActiveSection('overview');
    } else {
      await onUpdateCustomDoc(activeSection, { title: formTitle, icon: formIcon, content: formContent });
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    if(window.confirm('Are you sure you want to delete this document?')) {
      await onDeleteCustomDoc(activeSection);
      setActiveSection('overview');
    }
  };

  const startEdit = () => {
    setFormTitle(activeSection_?.title || '');
    setFormIcon(activeSection_?.icon || '📄');
    setFormContent(activeSection_?.content || '');
    setIsEditing(true);
  };

  const handlePrint = () => {
    window.print();
  };

  // Convert markdown-ish content to simple HTML for display
  const renderContent = (content) => {
    const lines = content.trim().split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("## ")) return <h2 key={i} style={{ color: accent, fontSize: 22, fontWeight: 800, margin: "24px 0 12px", letterSpacing: -0.5 }}>{line.slice(3)}</h2>;
      if (line.startsWith("### ")) return <h3 key={i} style={{ color: text, fontSize: 16, fontWeight: 700, margin: "18px 0 8px" }}>{line.slice(4)}</h3>;
      if (line.startsWith("|---|")) return null; // skip separator row
      if (line.startsWith("|")) {
        const cells = line.split("|").filter(c => c.trim());
        const isHeader = lines[i + 1]?.startsWith("|---|");
        return (
          <tr key={i} style={{ borderBottom: `1px solid ${border}` }}>
            {cells.map((c, j) => isHeader
              ? <th key={j} style={{ padding: "8px 16px", textAlign: "left", color: muted, fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>{c.trim()}</th>
              : <td key={j} style={{ padding: "8px 16px", color: text, fontSize: 14 }}>{c.trim()}</td>
            )}
          </tr>
        );
      }
      if (line.startsWith("- **")) {
        const match = line.match(/- \*\*(.+?)\*\*[:\s—–-]*(.*)/);
        if (match) return (
          <li key={i} style={{ padding: "4px 0", color: text, fontSize: 14 }}>
            <strong style={{ color: accent }}>{match[1]}</strong>
            {match[2] ? ` — ${match[2]}` : ""}
          </li>
        );
      }
      if (line.startsWith("- ")) return <li key={i} style={{ padding: "3px 0", color: text, fontSize: 14 }}>{line.slice(2)}</li>;
      if (line.match(/^\d+\./)) return <li key={i} style={{ padding: "3px 0", color: text, fontSize: 14, listStyleType: "decimal" }}>{line.replace(/^\d+\.\s*/, "")}</li>;
      if (line.trim() === "") return <div key={i} style={{ height: 8 }} />;
      return <p key={i} style={{ color: text, fontSize: 14, lineHeight: 1.7, margin: "4px 0" }}>{line}</p>;
    }).reduce((acc, el, i, arr) => {
      // Wrap consecutive list items in ul/ol
      if (!el) return acc;
      acc.push(el);
      return acc;
    }, []);
  };

  return (
    <div style={{ display: "flex", height: "100%", background: bg, fontFamily: "Inter, sans-serif" }}>
      {/* Sidebar */}
      <div style={{
        width: 240, borderRight: `1px solid ${border}`, padding: "24px 12px",
        display: "flex", flexDirection: "column", gap: 4, overflowY: "auto", flexShrink: 0
      }}>
        <div style={{ padding: "0 8px 16px", color: accent, fontWeight: 800, fontSize: 13, letterSpacing: 2, textTransform: "uppercase" }}>
          📖 User Manual
        </div>
        {sections.map(s => (
          <button
            key={s.id}
            onClick={() => { setActiveSection(s.id); setIsEditing(false); }}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10,
              border: "none", cursor: "pointer", textAlign: "left", fontWeight: 600, fontSize: 13,
              background: activeSection === s.id ? "rgba(0,255,224,0.12)" : "transparent",
              color: activeSection === s.id ? accent : muted,
              transition: "all 0.2s"
            }}
          >
            <span>{s.icon}</span>
            <span>{s.title}</span>
          </button>
        ))}

        {customDocs.length > 0 && (
          <>
            <div style={{ padding: "24px 8px 16px", color: accent, fontWeight: 800, fontSize: 13, letterSpacing: 2, textTransform: "uppercase" }}>
              📂 Custom Docs
            </div>
            {customDocs.map(s => (
              <button
                key={s.id}
                onClick={() => { setActiveSection(s.id); setIsEditing(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10,
                  border: "none", cursor: "pointer", textAlign: "left", fontWeight: 600, fontSize: 13,
                  background: activeSection === s.id ? "rgba(0,255,224,0.12)" : "transparent",
                  color: activeSection === s.id ? accent : muted,
                  transition: "all 0.2s"
                }}
              >
                <span>{s.icon || '📄'}</span>
                <span>{s.title}</span>
              </button>
            ))}
          </>
        )}

        <div style={{ marginTop: "auto", paddingTop: 16 }}>
          {(currentUser?.role === 'admin' || currentUser?.role === 'owner') && (
            <button
              onClick={() => { setActiveSection('create-new'); setFormTitle(''); setFormIcon('📄'); setFormContent(''); setIsEditing(true); }}
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 12, border: `1.5px dashed ${accent}`,
                background: "transparent", color: accent, fontWeight: 800, fontSize: 13, cursor: "pointer",
                marginBottom: 12, transition: "all 0.2s"
              }}
              onMouseOver={e => e.currentTarget.style.background = "rgba(0,255,224,0.1)"}
              onMouseOut={e => e.currentTarget.style.background = "transparent"}
            >
              + Add Document
            </button>
          )}

          <button
            onClick={handlePrint}
            style={{
              width: "100%", padding: "12px 16px", borderRadius: 12, border: "none",
              background: "linear-gradient(135deg, #00ffe0, #0ea5e9)", color: "#0d1117",
              fontWeight: 800, fontSize: 13, cursor: "pointer", display: "flex",
              alignItems: "center", justifyContent: "center", gap: 8
            }}
          >
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "40px 48px" }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          
          {(activeSection === 'create-new' || isEditing) ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <h2 style={{ color: text, fontSize: 24, fontWeight: 900 }}>{activeSection === 'create-new' ? 'Draft New Document' : 'Edit Document'}</h2>
              <div style={{ display: 'flex', gap: 16 }}>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 80 }}>
                    <label style={{ color: muted, fontSize: 12, fontWeight: 700 }}>Icon</label>
                    <input style={{ background: card, border: `1px solid ${border}`, color: text, padding: '12px', borderRadius: 8, fontSize: 20, textAlign: 'center' }} value={formIcon} onChange={e=>setFormIcon(e.target.value)} />
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                    <label style={{ color: muted, fontSize: 12, fontWeight: 700 }}>Title</label>
                    <input style={{ background: card, border: `1px solid ${border}`, color: text, padding: '12px 16px', borderRadius: 8, fontSize: 18, fontWeight: 700, outline: 'none' }} placeholder="Document Title..." value={formTitle} onChange={e=>setFormTitle(e.target.value)} />
                 </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                 <label style={{ color: muted, fontSize: 12, fontWeight: 700 }}>Content (Markdown Supported)</label>
                 <textarea style={{ background: card, border: `1px solid ${border}`, color: text, padding: '16px', borderRadius: 12, minHeight: 400, fontSize: 15, lineHeight: 1.6, outline: 'none', fontFamily: 'monospace' }} placeholder="Write your documentation here using Markdown..." value={formContent} onChange={e=>setFormContent(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                 <button onClick={handleSave} style={{ background: "linear-gradient(135deg, #00ffe0, #0ea5e9)", color: "#0d1117", border: 'none', padding: '12px 24px', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>💾 Save Document</button>
                 <button onClick={() => { setIsEditing(false); if(activeSection==='create-new') setActiveSection('overview'); }} style={{ background: 'transparent', color: muted, border: `1px solid ${border}`, padding: '12px 24px', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>Cancel</button>
              </div>
            </div>
          ) : activeSection_ ? (
            <>
              {/* Header */}
              <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 36, marginBottom: 8 }}>{activeSection_.icon}</div>
                  <h1 style={{ color: text, fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -1 }}>
                    {activeSection_.title}
                  </h1>
                  <div style={{ width: 48, height: 3, background: accent, borderRadius: 99, marginTop: 12 }} />
                </div>
                {isCustom && (currentUser?.role === 'admin' || currentUser?.role === 'owner') && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={startEdit} style={{ background: 'var(--surface)', color: text, padding: '8px 16px', borderRadius: 8, border: `1px solid ${border}`, fontWeight: 700, cursor: 'pointer' }}>Edit</button>
                    <button onClick={handleDelete} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '8px 16px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}>Delete</button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 16, padding: 32 }}>
                <ul style={{ paddingLeft: 20, margin: 0 }}>
                  {renderContent(activeSection_.content || "")}
                </ul>
              </div>

              {/* Navigation (Only show for default manual pages to avoid huge complexity merging logic for now) */}
              {!isCustom && (
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 32 }}>
                  {sections.findIndex(s => s.id === activeSection) > 0 && (
                    <button onClick={() => setActiveSection(sections[sections.findIndex(s => s.id === activeSection) - 1].id)} style={{ padding: "10px 20px", borderRadius: 10, border: `1px solid ${border}`, background: "transparent", color: muted, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>← Previous</button>
                  )}
                  <div />
                  {sections.findIndex(s => s.id === activeSection) < sections.length - 1 && (
                    <button onClick={() => setActiveSection(sections[sections.findIndex(s => s.id === activeSection) + 1].id)} style={{ padding: "10px 20px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #00ffe0, #0ea5e9)", color: "#0d1117", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Next →</button>
                  )}
                </div>
              )}
            </>
          ) : (
             <div style={{ textAlign: 'center', color: muted, padding: 60, fontWeight: 600 }}>Document not found.</div>
          )}
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body { background: white !important; }
          button { display: none !important; }
        }
      `}</style>
    </div>
  );
}
