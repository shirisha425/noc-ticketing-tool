
// ======================================
// NOC REPORTS & MIS MANAGEMENT
// ======================================

let currentReportData = null;

// Get LocalStorage Data Safely
function getReportData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Unable to read " + key, error);
        return [];
    }
}

// Get Tickets and Incidents
function getReportTickets() {
    return getReportData("nocTickets");
}

function getReportIncidents() {
    return getReportData("nocIncidents");
}

// Date Filtering
function filterByDate(records, dateField, startDate, endDate) {
    return records.filter(record => {
        if (!record[dateField]) return false;

        const recordDate = new Date(record[dateField]);

        if (isNaN(recordDate.getTime())) return false;

        const dateOnly = recordDate.toISOString().slice(0, 10);

        if (startDate && dateOnly < startDate) return false;
        if (endDate && dateOnly > endDate) return false;

        return true;
    });
}

// Generate Report
function generateReport() {
    const startDate = document.getElementById("reportStartDate").value;
    const endDate = document.getElementById("reportEndDate").value;

    if (startDate && endDate && startDate > endDate) {
        alert("From Date cannot be later than To Date.");
        return;
    }

    let tickets = getReportTickets();
    let incidents = getReportIncidents();

    tickets = filterByDate(tickets, "createdAt", startDate, endDate);
    incidents = filterByDate(incidents, "createdAt", startDate, endDate);

    currentReportData = {
        tickets: tickets,
        incidents: incidents,
        startDate: startDate,
        endDate: endDate
    };

    updateTicketSummary(tickets);
    updateTicketStatusReport(tickets);
    updatePriorityReport(tickets);
    updateIncidentReport(incidents);
    updateSLAReport(tickets);
}

// Ticket Summary Cards
function updateTicketSummary(tickets) {
    const total = tickets.length;

    const open = tickets.filter(ticket =>
        ["New", "Assigned", "In Progress", "Pending"].includes(ticket.status)
    ).length;

    const resolved = tickets.filter(ticket =>
        ticket.status === "Resolved"
    ).length;

    const closed = tickets.filter(ticket =>
        ticket.status === "Closed"
    ).length;

    document.getElementById("reportTotalTickets").textContent = total;
    document.getElementById("reportOpenTickets").textContent = open;
    document.getElementById("reportResolvedTickets").textContent = resolved;
    document.getElementById("reportClosedTickets").textContent = closed;
}

// Ticket Status Report
function updateTicketStatusReport(tickets) {
    const tbody = document.getElementById("ticketStatusReport");

    tbody.innerHTML = "";

    const statuses = [
        "New",
        "Assigned",
        "In Progress",
        "Pending",
        "Resolved",
        "Closed"
    ];

    statuses.forEach(status => {
        const count = tickets.filter(ticket =>
            ticket.status === status
        ).length;

        addReportRow(tbody, [status, count]);
    });
}

// Priority-wise Report
function updatePriorityReport(tickets) {
    const tbody = document.getElementById("priorityReport");

    tbody.innerHTML = "";

    const priorities = [
        { name: "P1", description: "Critical" },
        { name: "P2", description: "High" },
        { name: "P3", description: "Medium" },
        { name: "P4", description: "Low" }
    ];

    priorities.forEach(priority => {
        const count = tickets.filter(ticket =>
            ticket.priority === priority.name
        ).length;

        addReportRow(tbody, [
            priority.name,
            priority.description,
            count
        ]);
    });
}

// Incident Report
function updateIncidentReport(incidents) {
    const tbody = document.getElementById("incidentReport");

    tbody.innerHTML = "";

    const statuses = [
        "New",
        "Open",
        "Investigating",
        "In Progress",
        "Pending",
        "Resolved",
        "Closed"
    ];

    statuses.forEach(status => {
        const count = incidents.filter(incident =>
            incident.status === status
        ).length;

        addReportRow(tbody, [status, count]);
    });
}

// SLA Performance Report
function updateSLAReport(tickets) {
    const tbody = document.getElementById("slaReport");

    tbody.innerHTML = "";

    const eligibleTickets = tickets.filter(ticket =>
        ticket.slaApplicable !== false &&
        ticket.category !== "Other Enquiry"
    );

    const targets = {
        P1: 4,
        P2: 8,
        P3: 24,
        P4: 48
    };

    let within = 0;
    let warning = 0;
    let breached = 0;

    eligibleTickets.forEach(ticket => {
        if (["Resolved", "Closed"].includes(ticket.status)) {
            within++;
            return;
        }

        const targetHours = targets[ticket.priority];

        if (!targetHours || !ticket.createdAt) {
            warning++;
            return;
        }

        const elapsedHours =
            (Date.now() - new Date(ticket.createdAt).getTime()) /
            (1000 * 60 * 60);

        const percentage = (elapsedHours / targetHours) * 100;

        if (percentage >= 100) {
            breached++;
        } else if (percentage >= 50) {
            warning++;
        } else {
            within++;
        }
    });

    addReportRow(tbody, ["Within SLA (estimated)", within]);
    addReportRow(tbody, ["SLA Warning (estimated)", warning]);
    addReportRow(tbody, ["SLA Breached (estimated)", breached]);
    addReportRow(tbody, ["SLA Applicable Tickets", eligibleTickets.length]);
    addReportRow(
        tbody,
        ["Other Enquiry (excluded)", tickets.length - eligibleTickets.length]
    );
}

// Create Table Rows Safely
function addReportRow(tbody, values) {
    const row = document.createElement("tr");

    values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    tbody.appendChild(row);
}

// CSV Export
function exportReport() {
    if (!currentReportData) {
        generateReport();

        if (!currentReportData) return;
    }

    const { tickets, incidents, startDate, endDate } = currentReportData;

    const rows = [
        ["NOC REPORTS AND MIS"],
        ["From Date", startDate || "All dates"],
        ["To Date", endDate || "All dates"],
        [],
        ["TICKET REPORT"],
        [
            "Ticket ID",
            "Customer",
            "Category",
            "Priority",
            "Assigned Team",
            "Status",
            "Created Date"
        ]
    ];

    tickets.forEach(ticket => {
        rows.push([
            ticket.id,
            ticket.customer,
            ticket.category,
            ticket.priority,
            ticket.assignedTeam,
            ticket.status,
            ticket.createdAt
        ]);
    });

    rows.push([]);
    rows.push(["INCIDENT REPORT"]);
    rows.push([
        "Incident ID",
        "Title",
        "Linked Ticket",
        "Priority",
        "Assigned Team",
        "Escalation Level",
        "Status",
        "Created Date"
    ]);

    incidents.forEach(incident => {
        rows.push([
            incident.id,
            incident.title,
            incident.linkedTicket,
            incident.priority,
            incident.assignedTeam,
            incident.escalationLevel,
            incident.status,
            incident.createdAt
        ]);
    });

    const csvContent = rows.map(row =>
        row.map(value => {
            let text = String(value ?? "");

            // Prevent spreadsheet formula execution
            if (/^[=+\-@\t\r]/.test(text)) {
                text = "'" + text;
            }

            return '"' + text.replace(/"/g, '""') + '"';
        }).join(",")
    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "NOC_MIS_Report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

// Initial Page Load
document.addEventListener("DOMContentLoaded", function() {
    generateReport();
});
