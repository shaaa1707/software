import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Google Generative AI with API key directly
// This bypasses Firebase App Check entirely — works on Spark (free) plan
let client = null;
let model = null;

function getModel() {
  if (!model) {
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) throw new Error("VITE_GEMINI_API_KEY not set in .env");
      client = new GoogleGenerativeAI(apiKey);
      model = client.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
      console.log("Gemini AI model ready: gemini-2.5-flash-lite");
    } catch (err) {
      console.error("Failed to initialize Gemini AI model:", err);
    }
  }
  return model;
}

/**
 * Summarizes a list of tasks for the manager.
 */
export async function summarizeTasks(tasks, users) {
  if (!tasks || tasks.length === 0) return "No tasks to summarize.";

  const taskListText = tasks.map(t => {
    const assignedUser = users.find(u => u.id === t.assignedTo)?.name || "Unassigned";
    return `Task: ${t.title}\nAssigned To: ${assignedUser}\nStatus: ${t.status}\nPriority: ${t.priority}\nDue: ${t.due || "No due date"}\n---`;
  }).join("\n");

  const prompt = `You are a Project Management AI Assistant for QMEX Software. Analyze these tasks and provide a summary.

Output ONLY exactly 3 bullet points:
* **Current Progress**: [1 sentence summary of what is getting done]
* **Priority Focus**: [1 sentence summary of high-priority or upcoming deadlines]
* **Potential Bottlenecks**: [1 sentence summary of overdue or stuck items, or "None identified"]

Tasks:
${taskListText}`;

  try {
    const m = getModel();
    if (!m) throw new Error("AI model not initialized. Check VITE_GEMINI_API_KEY in .env");
    const result = await m.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("summarizeTasks error:", error);
    throw error;
  }
}

/**
 * Summarizes daily reports for the CEO.
 */
export async function summarizeDailyReports(reports, users, tasks) {
  if (!reports || reports.length === 0) return "No reports to summarize today.";

  const reportText = reports.map(r => {
    const userName = users.find(u => u.id === r.userId)?.name || "Unknown";
    return `Employee: ${userName}\nWork Done: ${r.workDone}\nPlan for Tomorrow: ${r.planTomorrow}\n---`;
  }).join("\n");

  const prompt = `You are an AI Executive Assistant for QMEX Software. Summarize these daily reports for the CEO.

Output ONLY exactly 3 bullet points:
* **What was achieved today**: [1 sentence summary of the biggest wins]
* **Potential Blockers**: [1 sentence, or "None reported"]
* **Overall Team Momentum**: [1 sentence assessment]

Reports:
${reportText}`;

  try {
    const m = getModel();
    if (!m) throw new Error("AI model not initialized. Check VITE_GEMINI_API_KEY in .env");
    const result = await m.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("summarizeDailyReports error:", error);
    throw error;
  }
}

/**
 * General AI Assistant — answers questions using live app context.
 */
export async function askAiAssistant(query, context = {}) {
  const { tasks = [], users = [], projects = [], currentUser = {} } = context;

  const pendingTasks = tasks.filter(t => t.status === "pending").length;
  const inProgressTasks = tasks.filter(t => t.status === "in-progress").length;
  const overdueTasks = tasks.filter(t => t.due && new Date(t.due) < new Date() && t.status !== "done").length;
  const activeProjects = projects.filter(p => p.status === "in_progress").length;

  const prompt = `You are the QMEX AI Assistant — a smart, concise project management assistant.
You are talking to: ${currentUser.name || "Admin"} (${currentUser.role || "admin"})

Current workspace snapshot:
- Total tasks: ${tasks.length} (${pendingTasks} pending, ${inProgressTasks} in-progress, ${overdueTasks} overdue)
- Active projects: ${activeProjects} of ${projects.length}
- Team size: ${users.filter(u => u.role === "user").length} employees

User question: ${query}

Reply in 2-4 sentences max. Be direct, helpful, and actionable.`;

  try {
    const m = getModel();
    if (!m) throw new Error("AI model not initialized. Check VITE_GEMINI_API_KEY in .env");
    const result = await m.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("askAiAssistant error:", error);
    throw error;
  }
}

/**
 * Summarizes a chat channel based on recent messages.
 */
export async function summarizeChannel(messages, channelName) {
  if (!messages || messages.length === 0) return "No messages to summarize.";

  const conversationText = messages.slice(-30).map(m => `${m.senderName}: ${m.text}`).join("\n");

  const prompt = `Summarize the following conversation in #${channelName} for a team lead.
Format: A concise paragraph highlighting key decisions, action items, or urgent issues.

Conversation:
${conversationText}`;

  try {
    const m = getModel();
    if (!m) throw new Error("AI model not initialized. Check VITE_GEMINI_API_KEY in .env");
    const result = await m.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("summarizeChannel error:", error);
    throw error;
  }
}
