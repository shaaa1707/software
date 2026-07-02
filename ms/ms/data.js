// Data Models
export const INITIAL_USERS = [
  { id: "admin", name: "QMEX Admin", role: "admin", username: "admin", avatar: "QA", dept: "Management", email: "admin@qmex.com", color: "#2f81f7" },
  { id: "u1", name: "Ravi Kumar", role: "user", username: "ravi", avatar: "RK", dept: "Engineering", email: "ravi@company.com", jobTitle: "UI Designer", attendance: 78, performance: 82, status: "on-leave", color: "#f0883e" },
  { id: "u2", name: "Suresh Raj", role: "user", username: "suresh", avatar: "SR", dept: "Finance", email: "suresh@company.com", jobTitle: "Finance Analyst", attendance: 90, performance: 79, status: "active", color: "#e85555" },
  { id: "u3", name: "Arjun Sharma", role: "user", username: "arjun", avatar: "AS", dept: "Engineering", email: "arjun@company.com", jobTitle: "Software Engineer", attendance: 96, performance: 88, status: "active", color: "#2f81f7" },
  { id: "u4", name: "Meena Patel", role: "user", username: "meena", avatar: "MP", dept: "Sales", email: "meena@company.com", jobTitle: "Sales Executive", attendance: 98, performance: 91, status: "active", color: "#3fb950" },
  { id: "u5", name: "Priya Nair", role: "user", username: "priya", avatar: "PN", dept: "Product", email: "priya@company.com", jobTitle: "Product Manager", attendance: 92, performance: 94, status: "active", color: "#8957e5" },
];

export const INITIAL_TASKS = [
  { id: "t1", title: "Redesign landing page", desc: "Redesign the main website landing page for better conversion", assignedTo: "u1", assignedBy: "admin", status: "in-progress", priority: "high", due: "2026-03-01", createdAt: "2026-02-20", project: "Website Revamp" },
  { id: "t2", title: "Q1 Financial Report", desc: "Detailed breakdown of Q1 revenue and expenses", assignedTo: "u2", assignedBy: "admin", status: "pending", priority: "high", due: "2026-03-05", createdAt: "2026-02-21", project: "Finance Q1" },
  { id: "t3", title: "API integration for CRM", desc: "Sync customer data between internal tools", assignedTo: "u3", assignedBy: "admin", status: "in-progress", priority: "medium", due: "2026-03-10", createdAt: "2026-02-22", project: "CRM Module" },
  { id: "t4", title: "Sales deck for March", desc: "Create promotional slides for next month's sales calls", assignedTo: "u4", assignedBy: "admin", status: "done", priority: "low", due: "2026-03-15", createdAt: "2026-02-23", project: "Sales Drive" },
];

export const INITIAL_REPORTS = [
  { id: "r1", taskId: "t1", userId: "u1", text: "Completed the login form UI. Working on validation logic now.", createdAt: "2026-02-23 10:30" },
];

export const INITIAL_ANNOUNCEMENTS = [
  { id: "a1", title: "Employee Meeting Friday", text: "Mandatory employee meeting this Friday at 3PM in Conference Room B. Please bring your weekly progress reports.", createdAt: "2026-02-24 09:00", by: "admin" },
  { id: "a2", title: "New Leave Policy", text: "Updated leave policy effective March 1st. Please read the HR document shared via email.", createdAt: "2026-02-22 14:00", by: "admin" },
];

export const INITIAL_MESSAGES = [
  { id: "m1", from: "admin", to: "u1", text: "How's the login page coming along, Ravi?", time: "2026-02-24 11:00", read: true },
  { id: "m2", from: "u1", to: "admin", text: "Going well! Should be done by tomorrow.", time: "2026-02-24 11:05", read: true },
  { id: "m3", from: "u2", to: "u1", text: "Hey Ravi, can you share the color specs?", time: "2026-02-24 14:00", read: false },
];

export const INITIAL_FINANCE = [
  { id: "f1", type: "income", category: "Sales", amount: 45000, desc: "Website Project - TechCorp", date: "2026-02-10" },
  { id: "f2", type: "income", category: "Sales", amount: 160000, desc: "Mobile App - StartupX", date: "2026-02-15" },
  { id: "f3", type: "expense", category: "Salary", amount: 120000, desc: "February Salaries", date: "2026-02-20" },
  { id: "f4", type: "expense", category: "Rent", amount: 50000, desc: "Office Rent", date: "2026-02-01" },
  { id: "f5", type: "expense", category: "Utilities", amount: 15000, desc: "Electricity & Internet", date: "2026-02-05" },
  { id: "f6", type: "expense", category: "Marketing", amount: 62000, desc: "LinkedIn Ads Q1", date: "2026-02-12" },
];

export const MONTHLY_REVENUE_DATA = [
  { month: "Oct", val: 120 }, { month: "Nov", val: 150 }, { month: "Dec", val: 140 },
  { month: "Jan", val: 180 }, { month: "Feb", val: 205 }, { month: "Mar", val: 0 }
];

export const MONTHLY_EXPENSE_DATA = [
  { month: "Oct", val: 80 }, { month: "Nov", val: 110 }, { month: "Dec", val: 130 },
  { month: "Jan", val: 210 }, { month: "Feb", val: 247 }, { month: "Mar", val: 0 }
];

export const INITIAL_INVENTORY = [
  { id: 1, name: "DM Cloud", pid: "DMC-001", version: "v4.2.1", vendor: "DM Technologies", type: "Hybrid Cloud", plan: "Enterprise", price: 49999, seats: 240, maxSeats: 500, status: "active", category: "Cloud Storage", color: "#38bdf8", desc: "A full-featured hybrid cloud platform for enterprise storage, compute, and collaboration.", expiry: "2026-12-31", support: "Dedicated Manager" },
  { id: 2, name: "DM CRM Pro", pid: "CRM-002", version: "v2.8.0", vendor: "DM Technologies", type: "SaaS", plan: "Professional", price: 12999, seats: 85, maxSeats: 100, status: "active", category: "CRM", color: "#34d399", desc: "Customer relationship management with AI-powered insights and pipeline tracking.", expiry: "2025-09-30", support: "Chat" },
  { id: 3, name: "SecureVault", pid: "SV-003", version: "v1.5.3", vendor: "CipherCore", type: "On-Premise", plan: "Enterprise", price: 29999, seats: 50, maxSeats: 50, status: "active", category: "Security", color: "#f87171", desc: "Enterprise-grade on-premise data encryption and access management solution.", expiry: "2026-03-15", support: "24/7" },
  { id: 4, name: "AnalyticsHub", pid: "AH-004", version: "v3.0.0-beta", vendor: "DataViz Inc", type: "SaaS", plan: "Starter", price: 3999, seats: 12, maxSeats: 20, status: "beta", category: "Analytics", color: "#fbbf24", desc: "Real-time business analytics and BI dashboards. Currently in beta testing.", expiry: "2025-12-01", support: "Email" },
];

export const INITIAL_LEAVES = [
  { id: "l1", userId: "u1", type: "Sick Leave", from: "2026-02-20", to: "2026-02-22", reason: "Fever and cold", status: "approved", appliedOn: "2026-02-19" },
  { id: "l2", userId: "u3", type: "Casual Leave", from: "2026-03-05", to: "2026-03-06", reason: "Personal work", status: "pending", appliedOn: "2026-02-24" },
];

export const MONTHLY_STATS_DATA = [
  { m: "Sep", i: 95, e: 70 }, { m: "Oct", i: 120, e: 80 }, { m: "Nov", i: 150, e: 110 },
  { m: "Dec", i: 140, e: 130 }, { m: "Jan", i: 180, e: 110 }, { m: "Feb", i: 205, e: 100 },
];

export const INITIAL_LOGIN_RECORDS = [];

export const calculateWeeklyAttendance = (records) => {
  // Mock logic to return attendance data for users
  // You can populate this with actual logic if needed
  return {};
};
