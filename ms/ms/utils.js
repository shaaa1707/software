// Helpers
export const statusColor = (s) => s === "done" ? "#34d399" : s === "in-progress" ? "#60a5fa" : "#fbbf24";
export const priorityColor = (p) => p === "high" ? "#f87171" : p === "medium" ? "#fb923c" : "#94a3b8";
export const calculateClientHealth = (client, projects, invoices, approvals) => {
    // FIX: guard against null/undefined arguments to prevent immediate crash
    if (!client || !projects || !invoices || !approvals) {
        return { score: 0, status: "Unknown", color: "#94a3b8" };
    }

    let projectScore = 100;
    let invoiceScore = 100;
    let approvalScore = 100;

    const clientProjects = projects.filter(p => p.clientId === client.id);
    const clientInvoices = invoices.filter(i => i.clientId === client.id);
    const clientApprovals = approvals.filter(a => a.clientId === client.id);

    // Project Health (40%)
    if (clientProjects.length > 0) {
        let totalPScore = 0;
        const now = new Date();
        clientProjects.forEach(p => {
            let s = p.progress || 0;
            if (p.deadline && new Date(p.deadline) < now && p.progress < 100) {
                const daysOverdue = Math.floor((now - new Date(p.deadline)) / (1000 * 60 * 60 * 24));
                s = Math.max(0, s - (daysOverdue * 2));
            }
            totalPScore += s;
        });
        projectScore = totalPScore / clientProjects.length;
    }

    // Financial Health (40%)
    if (clientInvoices.length > 0) {
        const paid = clientInvoices.filter(i => i.status === 'paid').length;
        const overdue = clientInvoices.filter(i => i.status === 'sent' && new Date(i.dueDate) < new Date()).length;
        invoiceScore = (paid / clientInvoices.length) * 100;
        invoiceScore = Math.max(0, invoiceScore - (overdue * 20));
    }

    // Approval Health (20%)
    if (clientApprovals.length > 0) {
        const approved = clientApprovals.filter(a => a.status === 'approved').length;
        approvalScore = (approved / clientApprovals.length) * 100;
    }

    const totalScore = Math.round((projectScore * 0.4) + (invoiceScore * 0.4) + (approvalScore * 0.2));
    
    let status = "Excellent";
    let color = "#10b981";
    if (totalScore < 40) { status = "Critical"; color = "#ef4444"; }
    else if (totalScore < 70) { status = "At Risk"; color = "#f97316"; }
    else if (totalScore < 90) { status = "Good"; color = "#facc15"; }

    return { score: totalScore, status, color };
};
