
// ==========================================
// NOC TICKETING TOOL - DASHBOARD
// ==========================================

let ticketStatusChart = null;
let ticketPriorityChart = null;
let alarmSeverityChart = null;

document.addEventListener("DOMContentLoaded", loadDashboard);

// ==========================================
// READ LOCAL STORAGE
// ==========================================

function readDashboardData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Error reading " + key, error);
        return [];
    }
}

// ==========================================
// SAFE HTML
// ==========================================

function escapeDashboardHTML(value) {
    return String(value ?? "-").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// ==========================================
// FORMAT DATE
// ==========================================

function formatDashboardDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return escapeDashboardHTML(value);
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// ==========================================
// UPDATE DASHBOARD VALUES
// ==========================================

function setDashboardValue(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

// ==========================================
// MAIN DASHBOARD
// ==========================================

function loadDashboard() {

    const tickets = readDashboardData("nocTickets");
    const events = readDashboardData("nocEvents");

    const getStatus = ticket =>
        String(ticket.status || "New").trim().toLowerCase();

    const getPriority = ticket =>
        String(ticket.priority || "").trim().toUpperCase();

    // Ticket counts

    const statusCounts = {
        New: tickets.filter(t => getStatus(t) === "new").length,
        Assigned: tickets.filter(t => getStatus(t) === "assigned").length,
        "In Progress": tickets.filter(t => getStatus(t) === "in progress").length,
        Pending: tickets.filter(t => getStatus(t) === "pending").length,
        Resolved: tickets.filter(t => getStatus(t) === "resolved").length,
        Closed: tickets.filter(t => getStatus(t) === "closed").length
    };

    const priorityCounts = {
        P1: tickets.filter(t => getPriority(t) === "P1").length,
        P2: tickets.filter(t => getPriority(t) === "P2").length,
        P3: tickets.filter(t => getPriority(t) === "P3").length,
        P4: tickets.filter(t => getPriority(t) === "P4").length
    };

    // Summary cards

    setDashboardValue("totalTickets", tickets.length);

    setDashboardValue(
        "openTickets",
        statusCounts.New + statusCounts.Assigned
    );

    setDashboardValue("progressTickets", statusCounts["In Progress"]);
    setDashboardValue("resolvedTickets", statusCounts.Resolved);
    setDashboardValue("closedTickets", statusCounts.Closed);

    // Active alarms

    const activeEvents = events.filter(event =>
        String(event.status || "").trim().toLowerCase() !== "resolved"
    );

    setDashboardValue("activeAlarms", activeEvents.length);

    // Status overview

    setDashboardValue("newCount", statusCounts.New);
    setDashboardValue("assignedCount", statusCounts.Assigned);
    setDashboardValue("inProgressCount", statusCounts["In Progress"]);
    setDashboardValue("pendingCount", statusCounts.Pending);
    setDashboardValue("resolvedCount", statusCounts.Resolved);
    setDashboardValue("closedCount", statusCounts.Closed);

    // Priority overview

    setDashboardValue("p1Count", priorityCounts.P1);
    setDashboardValue("p2Count", priorityCounts.P2);
    setDashboardValue("p3Count", priorityCounts.P3);
    setDashboardValue("p4Count", priorityCounts.P4);

    // Charts

    createTicketStatusChart(statusCounts);
    createTicketPriorityChart(priorityCounts);
    createAlarmSeverityChart(events);

    // Recent tickets

    displayRecentTickets(tickets);

    // Recent alarm events

    displayRecentAlarmEvents(events);
}

// ==========================================
// TICKET STATUS CHART
// ==========================================

function createTicketStatusChart(counts) {

    const canvas = document.getElementById("ticketStatusChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (ticketStatusChart) {
        ticketStatusChart.destroy();
    }

    ticketStatusChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: Object.keys(counts),
            datasets: [{
                data: Object.values(counts),
                backgroundColor: [
                    "#2878c7",
                    "#7556c9",
                    "#17a2b8",
                    "#f0ad4e",
                    "#28a745",
                    "#6c757d"
                ],
                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

// ==========================================
// TICKET PRIORITY CHART
// ==========================================

function createTicketPriorityChart(counts) {

    const canvas = document.getElementById("ticketPriorityChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (ticketPriorityChart) {
        ticketPriorityChart.destroy();
    }

    ticketPriorityChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: ["P1 - Critical", "P2 - High", "P3 - Medium", "P4 - Low"],

            datasets: [{
                label: "Number of Tickets",
                data: [
                    counts.P1,
                    counts.P2,
                    counts.P3,
                    counts.P4
                ],
                backgroundColor: [
                    "#dc3545",
                    "#fd7e14",
                    "#ffc107",
                    "#28a745"
                ],
                borderRadius: 5
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

// ==========================================
// ALARM SEVERITY CHART
// ==========================================

function createAlarmSeverityChart(events) {

    const canvas = document.getElementById("alarmSeverityChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (alarmSeverityChart) {
        alarmSeverityChart.destroy();
    }

    const activeEvents = events.filter(event =>
        String(event.status || "").trim().toLowerCase() !== "resolved"
    );

    const severityCounts = {
        Critical: 0,
        Major: 0,
        Minor: 0,
        Warning: 0
    };

    activeEvents.forEach(event => {

        const severity = String(event.severity || "")
            .trim().toLowerCase();

        if (severity === "critical") {
            severityCounts.Critical++;
        } else if (severity === "major") {
            severityCounts.Major++;
        } else if (severity === "minor") {
            severityCounts.Minor++;
        } else if (severity === "warning") {
            severityCounts.Warning++;
        }
    });

    alarmSeverityChart = new Chart(canvas, {
        type: "pie",

        data: {
            labels: Object.keys(severityCounts),

            datasets: [{
                data: Object.values(severityCounts),
                backgroundColor: [
                    "#dc3545",
                    "#fd7e14",
                    "#ffc107",
                    "#2878c7"
                ],
                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

// ==========================================
// RECENT TICKETS TABLE
// ==========================================

function displayRecentTickets(tickets) {

    const tableBody = document.getElementById("recentTicketsBody");

    if (!tableBody) return;

    if (tickets.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7">No tickets available.</td>
            </tr>
        `;
        return;
    }

    const recentTickets = [...tickets]
        .sort((a, b) => {
            return new Date(b.createdAt || 0) -
                   new Date(a.createdAt || 0);
        })
        .slice(0, 5);

    tableBody.innerHTML = recentTickets.map(ticket => {

        const ticketId = escapeDashboardHTML(ticket.id);
        const customer = escapeDashboardHTML(ticket.customer);
        const category = escapeDashboardHTML(ticket.category);
        const priority = escapeDashboardHTML(ticket.priority);
        const team = escapeDashboardHTML(ticket.assignedTeam);
        const status = escapeDashboardHTML(ticket.status || "New");
        const date = formatDashboardDate(ticket.createdAt);

        const priorityClass = String(ticket.priority || "").toLowerCase();

        const statusClass = String(ticket.status || "new")
            .toLowerCase()
            .replace(/\s+/g, "-");

        return `
            <tr>
                <td>${ticketId}</td>
                <td>${customer}</td>
                <td>${category}</td>
                <td>
                    <span class="priority-badge ${priorityClass}">
                        ${priority}
                    </span>
                </td>
                <td>${team}</td>
                <td>
                    <span class="status-badge ${statusClass}">
                        ${status}
                    </span>
                </td>
                <td>${date}</td>
            </tr>
        `;

    }).join("");
}

// ==========================================
// RECENT ALARM EVENTS TABLE
// ==========================================

function displayRecentAlarmEvents(events) {

    const tableBody = document.getElementById("recentEventsBody");

    if (!tableBody) return;

    if (!events || events.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="7">No alarm events available.</td>
            </tr>
        `;

        return;
    }

    // Latest 5 events first

    const recentEvents = [...events]
        .sort((a, b) => {

            const dateA = new Date(a.time || 0).getTime();
            const dateB = new Date(b.time || 0).getTime();

            return dateB - dateA;

        })
        .slice(0, 5);

    tableBody.innerHTML = recentEvents.map(event => {

        const eventId = escapeDashboardHTML(event.id);
        const device = escapeDashboardHTML(event.device);
        const description = escapeDashboardHTML(
            event.description || "Description not available"
        );

        const severity = String(event.severity || "Minor");
        const safeSeverity = escapeDashboardHTML(severity);

        const status = String(event.status || "-");
        const safeStatus = escapeDashboardHTML(status);

        const ticketId = escapeDashboardHTML(
            event.ticketId || "Not generated"
        );

        const eventTime = formatDashboardDate(event.time);

        const severityClass = [
            "Critical",
            "Major",
            "Warning",
            "Minor"
        ].includes(severity) ? severity : "Minor";

        const statusClass = [
            "Active",
            "Acknowledged",
            "Resolved"
        ].includes(status) ? status : "";

        return `
            <tr>
                <td>${eventId}</td>
                <td>${device}</td>
                <td>${description}</td>

                <td>
                    <span class="event-severity ${severityClass}">
                        ${safeSeverity}
                    </span>
                </td>

                <td>
                    <span class="event-status-badge ${statusClass}">
                        ${safeStatus}
                    </span>
                </td>

                <td>${ticketId}</td>
                <td>${eventTime}</td>
            </tr>
        `;

    }).join("");
}

// ==========================================
// REFRESH WHEN RETURNING TO DASHBOARD
// ==========================================

window.addEventListener("pageshow", function () {

    if (document.readyState === "complete") {
        loadDashboard();
    }

});
