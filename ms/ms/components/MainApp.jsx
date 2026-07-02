import React, { useState, useMemo } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { 
  FiHome, FiUsers, FiClipboard, FiCheckCircle, FiBarChart2, FiCalendar, FiBox, FiMessageSquare, FiLogOut, FiMoon, FiSun, FiSearch, FiBell, FiSettings, FiLayout, FiPlus, FiMenu, FiX,
  FiBriefcase, FiCamera, FiTrendingUp, FiCpu, FiFileText, FiShield, FiZap, FiGitBranch, FiClock, FiDollarSign, FiAward, FiMic, FiBook, FiUserPlus, FiDatabase, FiPieChart, FiUserCheck, FiActivity, FiGlobe
} from 'react-icons/fi';

import { useDevice } from "../hooks/useDevice";
import { useResponsive } from "../hooks/useResponsive";
import AIAssistantPanel from "./AIAssistantPanel";
import TaskCreationReminderModal from "./TaskCreationReminderModal";
import { styles } from "../styles";
import { getAccess, canAccessRoute } from '../utils/accessControl';

import { useApp } from '../context/AppContext';
import { useNotifications } from '../context/NotificationsContext';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import GlobalSearch from "./GlobalSearch";

// ─── ERROR BOUNDARY ───────────────────────────────────────────────────────
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, errorInfo) { console.error("App Crash:", error, errorInfo); }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, background: 'var(--surface)', borderRadius: 16, border: '1px solid var(--error)', margin: 20 }}>
          <h2 style={{ color: 'var(--error)' }}>Something went wrong.</h2>
          <pre style={{ fontSize: 12, opacity: 0.7, overflow: 'auto' }}>{this.state.error?.message}</pre>
          <button className="btn-premium" onClick={() => window.location.reload()}>Reload App</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── PROTECTED ROUTE WRAPPER ─────────────────────────────────────────────
function ProtectedRoute({ routeId, children }) {
  const { currentUser } = useApp();
  if (!routeId || canAccessRoute(currentUser, routeId)) return children;
  return <Navigate to="/dashboard" replace />;
}

// ─── LAZY LOADED SCREENS ──────────────────────────────────────────────────
const DashboardScreen = React.lazy(() => import("./DashboardScreen"));
const OwnerDashboard = React.lazy(() => import("./OwnerDashboard"));
const ClientPortal = React.lazy(() => import("./ClientPortal"));
const EmployeeDashboardScreen = React.lazy(() => import("./EmployeeDashboardScreen"));
const BranchManagementScreen = React.lazy(() => import("./BranchManagementScreen"));
const ProjectsScreen = React.lazy(() => import("./ProjectsScreen"));
const ProjectDetailScreen = React.lazy(() => import("./ProjectDetailScreen"));
const ShootsScreen = React.lazy(() => import("./ShootsScreen"));
const ContentCalendarScreen = React.lazy(() => import("./ContentCalendarScreen"));
const OnboardingScreen = React.lazy(() => import("./OnboardingScreen"));
const ClientsScreen = React.lazy(() => import("./ClientsScreen"));
const CommsScreen = React.lazy(() => import("./CommsScreen"));
const EmployeeManagementScreen = React.lazy(() => import("./EmployeeManagementScreen"));
const EmployeeLoginTracker = React.lazy(() => import("./EmployeeLoginTracker"));
const SettingsScreen = React.lazy(() => import("./SettingsScreen"));
const PerformanceScreen = React.lazy(() => import("./PerformanceScreen"));
const WorkloadScreen = React.lazy(() => import("./WorkloadScreen"));
const ResourceCalendarScreen = React.lazy(() => import("./ResourceCalendarScreen"));
const AnalyticsScreen = React.lazy(() => import("./AnalyticsScreen"));
const TasksScreenV2 = React.lazy(() => import("./TasksScreenV2"));
const DocumentsScreen = React.lazy(() => import("./DocumentsScreen"));
const ApprovalsScreen = React.lazy(() => import("./ApprovalsScreen"));
const AutomationsScreen = React.lazy(() => import("./AutomationsScreen"));
const ProjectTemplatesScreen = React.lazy(() => import("./ProjectTemplatesScreen"));
const AuditLogScreen = React.lazy(() => import("./AuditLogScreen"));
const ReportBuilderScreen = React.lazy(() => import("./ReportBuilderScreen"));
const CalendarScreen = React.lazy(() => import("./CalendarScreen"));
const LeaveScreen = React.lazy(() => import("./LeaveScreen"));
const AttendanceSheet = React.lazy(() => import("./AttendanceSheet"));
const TimesheetScreen = React.lazy(() => import("./TimesheetScreen"));
const InventoryScreen = React.lazy(() => import("./InventoryScreen"));
const FinanceHub = React.lazy(() => import("./FinanceHub"));
const InvoiceScreen = React.lazy(() => import("./InvoiceScreen"));
const LeadersScreen = React.lazy(() => import("./LeadersScreen"));
const MyTeamScreen = React.lazy(() => import("./MyTeamScreen"));
const ChatScreen = React.lazy(() => import("./ChatScreen"));
const AnnouncementsScreen = React.lazy(() => import("./AnnouncementsScreen"));
const DocumentationScreen = React.lazy(() => import("./DocumentationScreen"));
const UsersScreen = React.lazy(() => import("./UsersScreen"));
const EmployeeRegisterScreen = React.lazy(() => import("./EmployeeRegisterScreen"));
const ProfileScreen = React.lazy(() => import("./ProfileScreen"));
const OrgChartScreen = React.lazy(() => import("./OrgChartScreen"));
const PeopleDirectoryScreen = React.lazy(() => import("./PeopleDirectoryScreen"));
const UniversalProfileScreen = React.lazy(() => import("./UniversalProfileScreen"));
const GeneralReportsScreen = React.lazy(() => import("./GeneralReportsScreen"));

export default function MainApp() {
  const { 
    currentUser, currentAdminId, isDark, setIsDark, toggleTheme, settings, setSettings, isOnline, branches, activeBranchId,
    isSearchOpen, setIsSearchOpen, isAiAssistantOpen, setIsAiAssistantOpen, lastCreatedTask
  } = useApp();
  
  const { 
    users, tasks, projects, leaves, reports, announcements, messages, attendanceRecords, 
    shoots, contentCalendar, onboarding, taskTemplates, documents, customDocs, 
    approvals, automations, projectTemplates, auditLogs, dbNotifications, 
    loginRecords, calendarConfig, invoices, purchases, quotations, expenses, 
    payments, vendors, timeLogs, taskLimit, setTaskLimit, invoiceLimit, setInvoiceLimit
  } = useData();

  const { markNotificationAsRead, sendMessage: onSendMessage, markRead: onMarkRead } = useNotifications();

  const {
    handleLogout: onLogout, handleLogin,
    createUser: onCreateUser, updateUser: onUpdateUser, deleteUser: onDeleteUser,
    createTask: onCreateTask, onUpdateTaskStatus, deleteTask: onDeleteTask, onUpdateTask,
    updateProject: onUpdateProject, submitReport: onSubmitReport,
    createAnnouncement: onCreateAnnouncement,
    createInvoice: onCreateInvoice, updateInvoice: onUpdateInvoice, deleteInvoice: onDeleteInvoice,
    addTransaction: onAddTransaction, updateTransaction: onUpdateTransaction, deleteTransaction: onDeleteTransaction,
    createPurchase: onCreatePurchase, updatePurchase: onUpdatePurchase, deletePurchase: onDeletePurchase,
    createQuotation: onCreateQuotation, updateQuotation: onUpdateQuotation, deleteQuotation: onDeleteQuotation,
    createExpense: onCreateExpense, updateExpense: onUpdateExpense, deleteExpense: onDeleteExpense, approveExpense: onApproveExpense,
    recordPayment: onRecordPayment, deletePayment: onDeletePayment,
    createVendor: onCreateVendor, updateVendor: onUpdateVendor, deleteVendor: onDeleteVendor,
    createInventory: onCreateInventory, updateInventory: onUpdateInventory, deleteInventory: onDeleteInventory,
    createTimeLog: onCreateTimeLog, updateTimeLog: onUpdateTimeLog, deleteTimeLog: onDeleteTimeLog,
    markAttendance, approveLeave, markLeaveAsLOP, createProject: onCreateProject, deleteProject: onDeleteProject,
    createShoot: onCreateShoot, updateShoot: onUpdateShoot, deleteShoot: onDeleteShoot,
    createContent: onCreateContent, updateContent: onUpdateContent, deleteContent: onDeleteContent,
    createOnboarding: onCreateOnboarding, updateOnboarding: onUpdateOnboarding, deleteOnboarding: onDeleteOnboarding,
    saveCalendarConfig: onSaveCalendarConfig, onSubmitGeneralReport,
    createDocument: onCreateDocument, updateDocument: onUpdateDocument, deleteDocument: onDeleteDocument,
    createApproval: onCreateApproval, updateApproval: onUpdateApproval, deleteApproval: onDeleteApproval,
    createAutomation: onCreateAutomation, updateAutomation: onUpdateAutomation, deleteAutomation: onDeleteAutomation,
    createProjectTemplate: onCreateProjectTemplate, updateProjectTemplate: onUpdateProjectTemplate, deleteProjectTemplate: onDeleteProjectTemplate,
    createBranch: onCreateBranch, updateBranch: onUpdateBranch, deleteBranch: onDeleteBranch,
    switchBranch: onSwitchBranch
  } = useActions();



  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = ['admin', 'owner'].includes(currentUser?.role);
  const [isMenuOpen, setIsMenuOpen] = useState(window.innerWidth >= 768);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const device = useDevice();
  const layout = useResponsive();
  const activeRoute = location.pathname === "/" ? "dashboard" : location.pathname.substring(1).split('/')[0];

  const unreadCount = (messages || []).filter(m => m.to === currentUser?.id && !m.read).length;
  const userAccess = getAccess(currentUser);

  // Permission-driven ALL_TABS — single source of truth
  const ALL_TABS = [
    // OVERVIEW
    { id: "dashboard",         label: "Home",           icon: <FiHome />,         section: "OVERVIEW" },
    { id: "analytics",         label: "Analytics",      icon: <FiBarChart2 />,    section: "OVERVIEW" },
    { id: "performance",       label: "Performance",    icon: <FiTrendingUp />,   section: "OVERVIEW" },
    { id: "daily_reports",     label: "Reports",        icon: <FiFileText />,     section: "OVERVIEW" },
    // WORK
    { id: "projects",          label: "Projects",       icon: <FiLayout />,       section: "WORK" },
    { id: "tasks",             label: "Tasks",          icon: <FiClipboard />,    section: "WORK" },
    { id: "shoots",            label: "Shoots",         icon: <FiCamera />,       section: "WORK" },
    { id: "content-calendar",  label: "Content Cal",    icon: <FiCalendar />,     section: "WORK" },
    { id: "calendar",          label: "Calendar",       icon: <FiCalendar />,     section: "WORK" },
    { id: "workload",          label: "Workload",       icon: <FiCpu />,          section: "WORK" },
    { id: "resource-calendar", label: "Resources",      icon: <FiActivity />,     section: "WORK" },
    // CLIENTS
    { id: "clients",           label: "Clients",        icon: <FiBriefcase />,    section: "CLIENTS" },
    { id: "onboarding",        label: "Onboarding",     icon: <FiAward />,        section: "CLIENTS" },
    // PEOPLE
    { id: "manage_employees",  label: "Employees",      icon: <FiUsers />,        section: "PEOPLE" },
    { id: "orgchart",          label: "Org Chart",      icon: <FiGitBranch />,    section: "PEOPLE" },
    { id: "people",            label: "People",         icon: <FiUsers />,        section: "PEOPLE" },
    { id: "my_team",           label: "My Team",        icon: <FiUsers />,        section: "PEOPLE" },
    { id: "leaders",           label: "Leaders",        icon: <FiAward />,        section: "PEOPLE" },
    { id: "tracker",           label: "Tracker",        icon: <FiClock />,        section: "PEOPLE" },
    { id: "register",          label: "Register",       icon: <FiUserPlus />,     section: "PEOPLE" },
    // OPERATIONS
    { id: "finance",           label: "Finance",        icon: <FiBarChart2 />,    section: "OPERATIONS" },
    { id: "invoices",          label: "Invoices",       icon: <FiDollarSign />,   section: "OPERATIONS" },
    { id: "inventory",         label: "Inventory",      icon: <FiBox />,          section: "OPERATIONS" },
    { id: "leave",             label: "Leave",          icon: <FiCalendar />,     section: "OPERATIONS" },
    { id: "attendance",        label: "Attendance",     icon: <FiCheckCircle />,  section: "OPERATIONS" },
    { id: "timesheet",         label: "Timesheet",      icon: <FiClock />,        section: "OPERATIONS" },
    { id: "approvals",         label: "Approvals",      icon: <FiShield />,       section: "OPERATIONS" },
    // COMMUNICATION
    { id: "chat",              label: "Chat",           icon: <FiMessageSquare />, section: "COMMUNICATION", badge: unreadCount },
    { id: "announce",          label: "Announcements",  icon: <FiMic />,          section: "COMMUNICATION" },
    { id: "comms",             label: "Comms",          icon: <FiGlobe />,        section: "COMMUNICATION" },
    // SYSTEM
    { id: "documents",         label: "Documents",      icon: <FiFileText />,     section: "SYSTEM" },
    { id: "documentation",     label: "Docs",           icon: <FiBook />,         section: "SYSTEM" },
    { id: "automations",       label: "Automations",    icon: <FiZap />,          section: "SYSTEM" },
    { id: "audit-log",         label: "Audit Log",      icon: <FiDatabase />,     section: "SYSTEM" },
    { id: "report-builder",    label: "Report Builder", icon: <FiDatabase />,     section: "SYSTEM" },
    { id: "project-templates", label: "Templates",      icon: <FiGitBranch />,    section: "SYSTEM" },
    { id: "users",             label: "Users",          icon: <FiUsers />,        section: "SYSTEM" },
    { id: "settings",          label: "Settings",       icon: <FiSettings />,     section: "SYSTEM" },
    // OWNER ONLY
    { id: "branches",          label: "Branches",       icon: <FiGlobe />,        section: "OWNER" },
  ];

  // Filter tabs by role permissions and group by section
  const tabs = ALL_TABS.filter(tab => canAccessRoute(currentUser, tab.id));
  const tabsBySection = tabs.reduce((acc, tab) => {
    if (!acc[tab.section]) acc[tab.section] = [];
    acc[tab.section].push(tab);
    return acc;
  }, {});

  const notifications = useMemo(() => {
    const staticNotifs = dbNotifications.filter(n => !n.read);
    let autoNotifs = [];
    if (isAdmin) {
      const pendingLeaves = leaves.filter(l => l.status === "pending");
      if (pendingLeaves.length > 0) {
        autoNotifs.push({ id: "admin-leaves", icon: "🗓️", title: "Pending Leaves", text: `${pendingLeaves.length} leave requests await your approval.`, link: "leave" });
      }
    }
    return [...autoNotifs, ...staticNotifs];
  }, [dbNotifications, leaves, isAdmin]);

  const commonProps = {
    onBack: () => navigate(-1),
    device,
    layout,
    isAdmin,
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", background: "var(--bg)", color: "var(--text)", overflow: "hidden", flexDirection: "column" }}>

      {/* Offline Banner */}
      {!isOnline && (
        <div style={{
          background: 'linear-gradient(90deg, #ef4444, #dc2626)', color: '#fff', padding: '8px 16px',
          fontSize: 12, fontWeight: 700, textAlign: 'center', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <span>⚠️</span> You're offline — changes will sync when connection is restored. Avoid deleting or creating items until reconnected.
        </div>
      )}

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

      {/* Sidebar Backdrop (Mobile only) */}
      {layout.isMobile && isMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMenuOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 199,
            backdropFilter: "blur(2px)",
          }}
        />
      )}

      {/* Sidebar */}
      <aside 
        aria-label="Main navigation"
        className={`glass ${layout.isMobile ? (isMenuOpen ? "slide-in-left" : "slide-out-left") : ""}`} style={{ 
        width: layout.isMobile ? 280 : layout.sidebarWidth,
        position: layout.isMobile ? "fixed" : "relative",
        left: layout.isMobile ? (isMenuOpen ? 0 : -280) : 0,
        top: 0, bottom: 0,
        display: "flex", flexDirection: "column", borderRight: "1px solid var(--border)", zIndex: 200,
        background: "var(--glass)", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
      }}>
        <div style={{ padding: "24px 24px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          {settings.logo?.startsWith("data:image") ? (
            <img src={settings.logo} style={{ width: 44, height: 44, borderRadius: 12, objectFit: "cover" }} />
          ) : (
            <span style={{ fontSize: 32 }}>{settings.logo}</span>
          )}
          <div>
            <div style={{ ...styles.topName, color: "var(--accent)" }}>{settings.companyName}</div>
            <div style={styles.topRole}>WORKSPACE</div>
          </div>
        </div>

        {/* ── Owner Branch Switcher ── */}
        {currentUser?.role === 'owner' && (
          <div style={{ padding: '0 12px 12px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontSize: 9, fontWeight: 900, color: 'var(--text-muted)', letterSpacing: 1.5, padding: '4px 4px 6px', textTransform: 'uppercase', opacity: 0.5 }}>
              Active Branch
            </div>
            <select
              value={activeBranchId || ''}
              onChange={e => onSwitchBranch && onSwitchBranch(e.target.value || null)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: 12, fontWeight: 700, cursor: 'pointer', outline: 'none' }}
            >
              <option value="">🌐 All Branches (Global)</option>
              {branches.filter(b => b.isActive !== false).map(b => (
                <option key={b.id} value={b.id}>{b.logo || '🏢'} {b.name}</option>
              ))}
            </select>
            {activeBranchId && (
              <button
                onClick={() => { onSwitchBranch && onSwitchBranch(null); navigate('/dashboard'); }}
                style={{
                  marginTop: 6, width: '100%', padding: '6px 10px', borderRadius: 8,
                  background: 'rgba(251,191,36,0.12)', border: '1px solid #fbbf2444',
                  color: '#fbbf24', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                  textAlign: 'left', letterSpacing: 0.3,
                }}>
                ← Back to Global Overview
              </button>
            )}
          </div>
        )}

        <nav style={{ flex: 1, padding: "0 12px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          {Object.entries(tabsBySection).map(([section, sectionTabs]) => (
            <React.Fragment key={section}>
              <div style={{
                fontSize: 9, fontWeight: 900, color: "var(--text-muted)",
                letterSpacing: 1.5, padding: "14px 16px 4px",
                textTransform: "uppercase", opacity: 0.5,
              }}>
                {section}
              </div>
              {sectionTabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { navigate(`/${tab.id}`); if (layout.isMobile) setIsMenuOpen(false); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "10px 16px",
                    borderRadius: "12px", border: "none",
                    background: activeRoute === tab.id ? "var(--accent-gradient)" : "transparent",
                    color: activeRoute === tab.id ? "white" : "var(--text-muted)",
                    cursor: "pointer", transition: "all 0.2s", fontWeight: 700,
                    fontSize: 12, textAlign: "left", width: "100%",
                  }}
                >
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{tab.icon}</span>
                  <span style={{ flex: 1 }}>{tab.label}</span>
                  {tab.badge > 0 && <span style={styles.navBadge}>{tab.badge}</span>}
                </button>
              ))}
            </React.Fragment>
          ))}
        </nav>

        <div style={{ padding: "20px 24px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 12 }}>
           <button onClick={toggleTheme} className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', gap: 12 }}>
             {isDark ? <FiSun /> : <FiMoon />} {isDark ? 'Light' : 'Dark'} Mode
           </button>
           <button onClick={onLogout} className="btn-premium" style={{ width: "100%", background: "none", border: "1px solid rgba(239, 68, 68, 0.3)", color: "var(--error)", boxShadow: "none" }}>LOGOUT</button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        
        {/* Top Header */}
        <header className="glass" style={{ 
          height: layout.topBarHeight, background: "var(--glass)", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", zIndex: 100
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {layout.isMobile && (
              <button style={{ background: "none", border: "none", color: "var(--text)", fontSize: 24 }} onClick={() => setIsMenuOpen(true)}><FiMenu /></button>
            )}
            {!layout.isMobile && (
              <div style={{ fontSize: 13, fontWeight: 800, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1 }}>
                {tabs.find(t => t.id === activeRoute)?.label || "Dashboard"}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={() => setIsAiAssistantOpen(true)} className="btn-premium" style={{ background: "linear-gradient(135deg, #a06aff, #ff6eb4)", border: "none", color: "#fff", padding: "8px 16px", borderRadius: 12 }}>
              ✨ AI
            </button>
            <button onClick={() => setIsSearchOpen(true)} className="btn-secondary" style={{ width: 42, height: 42, padding: 0 }}><FiSearch /></button>
            
            <div style={{ position: "relative" }}>
              <button onClick={() => setShowNotifications(!showNotifications)} className="btn-secondary" style={{ width: 42, height: 42, padding: 0, position: "relative" }}>
                <FiBell />
                {notifications.length > 0 && <span style={{ position: "absolute", top: 10, right: 10, width: 8, height: 8, background: "var(--error)", borderRadius: "50%" }} />}
              </button>
              {showNotifications && (
                <div className="scale-in" style={{ position: "absolute", top: 52, right: 0, width: 320, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, boxShadow: "var(--shadow-xl)", zIndex: 1001, padding: 8 }}>
                  <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", fontWeight: 800 }}>Notifications</div>
                  {notifications.length === 0 ? <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>No unread notifications</div> : notifications.map(n => (
                    <div key={n.id} onClick={() => { markNotificationAsRead(n.id); navigate(`/${n.link}`); setShowNotifications(false); }} style={{ padding: 12, borderRadius: 12, cursor: "pointer" }} className="card-hover">
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{n.title}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{n.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div 
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 12px", borderRadius: "12px", background: "var(--surface-2)", cursor: "pointer" }}
              onClick={() => navigate('/profile')}
            >
              <div style={{ textAlign: "right", display: layout.isMobile ? 'none' : 'block' }}>
                <p style={{ fontSize: 12, fontWeight: 800 }}>{currentUser?.name || 'User'}</p>
                {/* Role Badge */}
                <div style={{
                  fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1,
                  padding: '2px 7px', borderRadius: 20, marginTop: 2, display: 'inline-block',
                  background: userAccess.color + '22', color: userAccess.color,
                  border: `1px solid ${userAccess.color}44`,
                }}>
                  {userAccess.icon} {userAccess.label}
                </div>
              </div>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: userAccess.color || "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: "bold" }}>
                {currentUser?.avatar || currentUser?.name?.charAt(0) || 'U'}
              </div>
            </div>
          </div>
        </header>

        {/* Owner Branch Context Banner */}
        {currentUser?.role === 'owner' && activeBranchId && (() => {
          const branch = branches.find(b => b.id === activeBranchId);
          return (
            <div style={{
              background: 'linear-gradient(90deg, #fbbf2422, #d9770622)',
              borderBottom: '1px solid #fbbf2433',
              padding: '6px 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              fontSize: 12, fontWeight: 700, color: '#fbbf24',
            }}>
              <span>👑 Viewing Branch: {branch?.logo || '🏢'} {branch?.name || activeBranchId}</span>
              <button
                onClick={() => { onSwitchBranch && onSwitchBranch(null); navigate('/dashboard'); }}
                style={{ background: 'none', border: 'none', color: '#fbbf24', cursor: 'pointer', fontWeight: 900, fontSize: 11 }}>
                ← Exit Branch View
              </button>
            </div>
          );
        })()}

        {/* Routes */}
        <section 
          aria-hidden={layout.isMobile && isMenuOpen ? "true" : undefined}
          style={{ flex: 1, overflowY: "auto", padding: layout.pagePadding, paddingBottom: layout.isMobile ? 100 : layout.pagePadding }}>
          <AppErrorBoundary>
          <React.Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: 14 }}>
              <div className="flex flex-col items-center gap-4">
                <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <span>Loading workspace...</span>
              </div>
            </div>
          }>
            <Routes>
              <Route path="/dashboard" element={<ProtectedRoute routeId="dashboard">{(() => {
                const role = currentUser?.role;
                if (role === 'owner') {
                  if (activeBranchId) return <DashboardScreen />;
                  return <OwnerDashboard />;
                }
                if (role === 'client') return <ClientPortal />;
                if (role === 'employee') return <EmployeeDashboardScreen />;
                return <DashboardScreen />;
              })()}</ProtectedRoute>} />

              <Route path="/branches" element={
                <ProtectedRoute routeId="branches">
                  <BranchManagementScreen />
                </ProtectedRoute>
              } />
              <Route path="/projects" element={<ProtectedRoute routeId="projects"><ProjectsScreen /></ProtectedRoute>} />
              <Route path="/projects/:id" element={<ProtectedRoute routeId="projects"><ProjectDetailScreen /></ProtectedRoute>} />
              <Route path="/shoots" element={<ProtectedRoute routeId="shoots"><ShootsScreen /></ProtectedRoute>} />
              <Route path="/content-calendar" element={<ProtectedRoute routeId="content-calendar"><ContentCalendarScreen /></ProtectedRoute>} />
              <Route path="/onboarding" element={<ProtectedRoute routeId="onboarding"><OnboardingScreen /></ProtectedRoute>} />
              <Route path="/clients" element={<ProtectedRoute routeId="clients"><ClientsScreen /></ProtectedRoute>} />
              <Route path="/comms" element={<ProtectedRoute routeId="comms"><CommsScreen /></ProtectedRoute>} />
              <Route path="/manage_employees" element={<ProtectedRoute routeId="manage_employees"><EmployeeManagementScreen /></ProtectedRoute>} />
              <Route path="/tracker" element={<ProtectedRoute routeId="tracker"><EmployeeLoginTracker /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute routeId="settings"><SettingsScreen /></ProtectedRoute>} />
              <Route path="/performance" element={<ProtectedRoute routeId="performance"><PerformanceScreen /></ProtectedRoute>} />
              <Route path="/workload" element={<ProtectedRoute routeId="workload"><WorkloadScreen /></ProtectedRoute>} />
              <Route path="/resource-calendar" element={<ProtectedRoute routeId="resource-calendar"><ResourceCalendarScreen /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute routeId="analytics"><AnalyticsScreen /></ProtectedRoute>} />
              <Route path="/tasks" element={<ProtectedRoute routeId="tasks"><TasksScreenV2 /></ProtectedRoute>} />
              <Route path="/documents" element={<ProtectedRoute routeId="documents"><DocumentsScreen /></ProtectedRoute>} />
              <Route path="/approvals" element={<ProtectedRoute routeId="approvals"><ApprovalsScreen /></ProtectedRoute>} />
              <Route path="/automations" element={<ProtectedRoute routeId="automations"><AutomationsScreen /></ProtectedRoute>} />
              <Route path="/project-templates" element={<ProtectedRoute routeId="project-templates"><ProjectTemplatesScreen /></ProtectedRoute>} />
              <Route path="/audit-log" element={<ProtectedRoute routeId="audit-log"><AuditLogScreen /></ProtectedRoute>} />
              <Route path="/report-builder" element={<ProtectedRoute routeId="report-builder"><ReportBuilderScreen /></ProtectedRoute>} />
              <Route path="/calendar" element={<ProtectedRoute routeId="calendar"><CalendarScreen /></ProtectedRoute>} />
              <Route path="/leave" element={<ProtectedRoute routeId="leave"><LeaveScreen /></ProtectedRoute>} />
              <Route path="/attendance" element={<ProtectedRoute routeId="attendance"><AttendanceSheet /></ProtectedRoute>} />
              <Route path="/timesheet" element={<ProtectedRoute routeId="timesheet"><TimesheetScreen /></ProtectedRoute>} />
              <Route path="/inventory" element={<ProtectedRoute routeId="inventory"><InventoryScreen /></ProtectedRoute>} />
              <Route path="/finance" element={<ProtectedRoute routeId="finance"><FinanceHub /></ProtectedRoute>} />
              <Route path="/invoices" element={<ProtectedRoute routeId="invoices"><InvoiceScreen /></ProtectedRoute>} />
              <Route path="/leaders" element={<ProtectedRoute routeId="leaders"><LeadersScreen /></ProtectedRoute>} />
              <Route path="/my_team" element={<ProtectedRoute routeId="my_team"><MyTeamScreen /></ProtectedRoute>} />

              <Route path="/chat" element={<ProtectedRoute routeId="chat"><ChatScreen /></ProtectedRoute>} />
              <Route path="/announce" element={<ProtectedRoute routeId="announce"><AnnouncementsScreen /></ProtectedRoute>} />
              <Route path="/documentation" element={<ProtectedRoute routeId="documentation"><DocumentationScreen /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute routeId="users"><UsersScreen /></ProtectedRoute>} />
              <Route path="/register" element={<ProtectedRoute routeId="register"><EmployeeRegisterScreen /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute routeId="profile"><UniversalProfileScreen /></ProtectedRoute>} />
              <Route path="/profile/:userId" element={<ProtectedRoute routeId="profile"><UniversalProfileScreen /></ProtectedRoute>} />
              <Route path="/orgchart" element={<ProtectedRoute routeId="orgchart"><OrgChartScreen /></ProtectedRoute>} />
              <Route path="/people" element={<ProtectedRoute routeId="people"><PeopleDirectoryScreen /></ProtectedRoute>} />
              <Route path="/daily_reports" element={<ProtectedRoute routeId="daily_reports"><GeneralReportsScreen /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </React.Suspense>
          </AppErrorBoundary>
        </section>

        {isAiAssistantOpen && <AIAssistantPanel />}
        {isSearchOpen && <GlobalSearch onClose={() => setIsSearchOpen(false)} />}
        {lastCreatedTask && <TaskCreationReminderModal />}
      </main>
      </div>{/* end flex row wrapper */}
    </div>
  );
}
