
/* =========================================
   NOC TICKETING TOOL - SLA MANAGEMENT
========================================= */

const SLA_STORAGE_KEY = "nocTickets";

const SLA_TARGETS = {
    P1: { response: 1, resolution: 4 },
    P2: { response: 2, resolution: 8 },
    P3: { response: 4, resolution: 24 },
    P4: { response: 8, resolution: 48 }
};

let slaRefreshTimer = null;

/* =========================================
   STORAGE
========================================= */

function getSLATickets() {
    try {
        const tickets = JSON.parse(
            localStorage.getItem(SLA_STORAGE_KEY) || "[]"
        );

        return Array.isArray(tickets) ? tickets : [];
    } catch (error) {
        console.error("Unable to load tickets:", error);
        return [];
    }
}

/* =========================================
   DATE AND TIME HELPERS
========================================= */

function getValidDate(value) {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

function getTicketCreatedDate(ticket) {
    return getValidDate(ticket.createdAt);
}

function getTicketResponseDate(ticket) {
    const directDates = [
        ticket.firstResponseAt,
        ticket.acknowledgedAt,
        ticket.assignedAt
    ];

    for (const value of directDates) {
        const date = getValidDate(value);
        if (date) return date;
    }

    if (Array.isArray(ticket.history)) {
        const responseEntry = ticket.history.find(entry => {
            const action = String(
                entry.action || entry.status || ""
            ).toLowerCase();

            return [
                "assigned",
                "in progress",
                "pending",
                "resolved",
                "closed"
            ].includes(action);
        });

        if (responseEntry) {
            const date = getValidDate(
                responseEntry.timestamp || responseEntry.date
            );

            if (date) return date;
        }
    }

    return null;
}

function getTicketResolvedDate(ticket) {
    return getValidDate(
        ticket.resolvedAt || ticket.closedAt
    );
}

function getHoursBetween(start, end) {
    return Math.max(0, (end - start) / (1000 * 60 * 60));
}

function formatDuration(hours) {
    if (!Number.isFinite(hours)) return "-";

    const totalMinutes = Math.max(0, Math.floor(hours * 60));
    const days = Math.floor(totalMinutes / 1440);
    const remainingHours = Math.floor(
        (totalMinutes % 1440) / 60
    );
    const minutes = totalMinutes % 60;

    if (days > 0) {
        return `${days}d ${remainingHours}h`;
    }

    if (remainingHours > 0) {
        return `${remainingHours}h ${minutes}m`;
    }

    return `${minutes}m`;
}

/* =========================================
   SLA STATUS CALCULATION
========================================= */

function calculateClock(startDate, targetHours, endDate = null) {
    if (!startDate) {
        return {
            status: "Unknown",
            remaining: null,
            elapsed: 0,
            percentage: 0
        };
    }

    const now = new Date();
    const effectiveEnd = endDate || now;

    const elapsed = getHoursBetween(startDate, effectiveEnd);
    const percentage = (elapsed / targetHours) * 100;
    const remaining = targetHours - elapsed;

    let status = "Within SLA";

    if (endDate) {
        status = "Resolved";
    } else if (percentage >= 100) {
        status = "Breached";
    } else if (percentage >= 50) {
        status = "Warning";
    }

    return {
        status,
        remaining,
        elapsed,
        percentage
    };
}

function isExcludedFromSLA(ticket) {
    return (
        ticket.slaApplicable === false ||
        String(ticket.category || "").toLowerCase() === "other enquiry"
    );
}

function calculateTicketSLA(ticket) {
    const priority = String(ticket.priority || "").toUpperCase();
    const target = SLA_TARGETS[priority];

    if (isExcludedFromSLA(ticket)) {
        return {
            excluded: true,
            response: null,
            resolution: null,
            overallStatus: "Excluded",
            timeRemaining: "-"
        };
    }

    if (!target) {
        return {
            excluded: false,
            response: null,
            resolution: null,
            overallStatus: "Unknown",
            timeRemaining: "-"
        };
    }

    const createdDate = getTicketCreatedDate(ticket);
    const responseDate = getTicketResponseDate(ticket);
    const resolvedDate = getTicketResolvedDate(ticket);

    const response = responseDate
        ? calculateClock(
            createdDate,
            target.response,
            responseDate
        )
        : calculateClock(
            createdDate,
            target.response
        );

    const resolution = calculateClock(
        createdDate,
        target.resolution,
        resolvedDate
    );

    let overallStatus = "Within SLA";

    if (
        response.status === "Breached" ||
        resolution.status === "Breached"
    ) {
        overallStatus = "Breached";
    } else if (
        response.status === "Warning" ||
        resolution.status === "Warning"
    ) {
        overallStatus = "Warning";
    } else if (
        response.status === "Resolved" &&
        resolution.status === "Resolved"
    ) {
        overallStatus = "Resolved";
    } else if (
        response.status === "Unknown" ||
        resolution.status === "Unknown"
    ) {
        overallStatus = "Unknown";
    }

    const remainingValues = [
        response.status !== "Resolved" ? response.remaining : null,
        resolution.status !== "Resolved" ? resolution.remaining : null
    ].filter(value => value !== null);

    const timeRemaining = remainingValues.length
        ? formatDuration(Math.min(...remainingValues))
        : "-";

    return {
        excluded: false,
        response,
        resolution,
        overallStatus,
        timeRemaining,
        target
    };
}

/* =========================================
   DISPLAY STATUS
========================================= */

function getStatusClass(status) {
    switch (status) {
        case "Within SLA":
            return "sla-within";

        case "Warning":
            return "sla-warning";

        case "Breached":
            return "sla-breached";

        case "Resolved":
            return "sla-resolved";

        case "Excluded":
            return "sla-excluded";

        default:
            return "sla-unknown";
    }
}

function getClockLabel(clock) {
    if (!clock) return "-";

    if (clock.status === "Unknown") {
        return "No start date";
    }

    if (clock.status === "Resolved") {
        return "Completed";
    }

    if (clock.status === "Breached") {
        return "Breached";
    }

    return `${formatDuration(clock.remaining)} left`;
}

/* =========================================
   RENDER SLA TABLE
========================================= */

function renderSLATable() {
    const tableBody = document.getElementById("slaTableBody");

    if (!tableBody) return;

    const tickets = getSLATickets();

    const searchValue = (
        document.getElementById("slaSearch")?.value || ""
    ).toLowerCase();

    const priorityValue =
        document.getElementById("slaPriorityFilter")?.value || "";

    const statusValue =
        document.getElementById("slaStatusFilter")?.value || "";

    const filteredTickets = tickets.filter(ticket => {
        const sla = calculateTicketSLA(ticket);

        const ticketId = String(ticket.id || "").toLowerCase();
        const customer = String(
            ticket.customer || ticket.customerName || ""
        ).toLowerCase();

        const matchesSearch =
            ticketId.includes(searchValue) ||
            customer.includes(searchValue);

        const matchesPriority =
            !priorityValue ||
            String(ticket.priority || "").toUpperCase() === priorityValue;

        const matchesStatus =
            !statusValue ||
            sla.overallStatus === statusValue;

        return matchesSearch && matchesPriority && matchesStatus;
    });

    if (filteredTickets.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8">No SLA tickets found.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = filteredTickets.map(ticket => {
        const sla = calculateTicketSLA(ticket);

        const responseLabel = sla.excluded
            ? "Excluded"
            : getClockLabel(sla.response);

        const resolutionLabel = sla.excluded
            ? "Excluded"
            : getClockLabel(sla.resolution);

        const statusClass = getStatusClass(sla.overallStatus);

        return `
            <tr>
                <td>${escapeSLAHTML(ticket.id || "-")}</td>

                <td>${escapeSLAHTML(
                    ticket.customer || ticket.customerName || "-"
                )}</td>

                <td>${escapeSLAHTML(ticket.priority || "-")}</td>

                <td>${escapeSLAHTML(responseLabel)}</td>

                <td>${escapeSLAHTML(resolutionLabel)}</td>

                <td>${escapeSLAHTML(sla.timeRemaining)}</td>

                <td>
                    <span class="sla-status ${statusClass}">
                        ${escapeSLAHTML(sla.overallStatus)}
                    </span>
                </td>

                <td>
                    <button
                        class="sla-view-btn"
                        onclick="viewSLADetails('${escapeSLAAttribute(ticket.id)}')">
                        View
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

/* =========================================
   UPDATE SUMMARY CARDS
========================================= */

function updateSLASummary() {
    const tickets = getSLATickets();

    let total = 0;
    let within = 0;
    let warning = 0;
    let breached = 0;

    tickets.forEach(ticket => {
        const sla = calculateTicketSLA(ticket);

        if (sla.excluded) return;

        total++;

        if (sla.overallStatus === "Within SLA") {
            within++;
        } else if (sla.overallStatus === "Warning") {
            warning++;
        } else if (sla.overallStatus === "Breached") {
            breached++;
        }
    });

    setSLAValue("totalSLATickets", total);
    setSLAValue("withinSLATickets", within);
    setSLAValue("warningSLATickets", warning);
    setSLAValue("breachedSLATickets", breached);
}

function setSLAValue(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

/* =========================================
   VIEW SLA DETAILS
========================================= */

function viewSLADetails(ticketId) {
    const tickets = getSLATickets();

    const ticket = tickets.find(
        item => String(item.id) === String(ticketId)
    );

    if (!ticket) {
        alert("Ticket not found.");
        return;
    }

    const sla = calculateTicketSLA(ticket);
    const details = document.getElementById("slaDetails");
    const modal = document.getElementById("slaDetailsModal");

    if (!details || !modal) return;

    if (sla.excluded) {
        details.innerHTML = `
            <p><strong>Ticket ID:</strong> ${escapeSLAHTML(ticket.id)}</p>
            <p><strong>Customer:</strong> ${escapeSLAHTML(
                ticket.customer || ticket.customerName || "-"
            )}</p>
            <p><strong>Category:</strong> ${escapeSLAHTML(
                ticket.category || "-"
            )}</p>
            <p><strong>SLA Status:</strong> Excluded from fault SLA</p>
        `;
    } else {
        details.innerHTML = `
            <p><strong>Ticket ID:</strong> ${escapeSLAHTML(ticket.id || "-")}</p>
            <p><strong>Customer:</strong> ${escapeSLAHTML(
                ticket.customer || ticket.customerName || "-"
            )}</p>
            <p><strong>Priority:</strong> ${escapeSLAHTML(
                ticket.priority || "-"
            )}</p>
            <p><strong>Ticket Status:</strong> ${escapeSLAHTML(
                ticket.status || "-"
            )}</p>

            <hr>

            <h3>Response SLA</h3>
            <p><strong>Target:</strong> ${sla.target.response} hours</p>
            <p><strong>Status:</strong> ${escapeSLAHTML(
                sla.response.status
            )}</p>
            <p><strong>Elapsed:</strong> ${formatDuration(
                sla.response.elapsed
            )}</p>
            <p><strong>Remaining:</strong> ${sla.response.remaining >= 0
                ? formatDuration(sla.response.remaining)
                : "0m"
            }</p>

            <hr>

            <h3>Resolution SLA</h3>
            <p><strong>Target:</strong> ${sla.target.resolution} hours</p>
            <p><strong>Status:</strong> ${escapeSLAHTML(
                sla.resolution.status
            )}</p>
            <p><strong>Elapsed:</strong> ${formatDuration(
                sla.resolution.elapsed
            )}</p>
            <p><strong>Remaining:</strong> ${sla.resolution.remaining >= 0
                ? formatDuration(sla.resolution.remaining)
                : "0m"
            }</p>

            <hr>

            <p><strong>Overall SLA Status:</strong>
                ${escapeSLAHTML(sla.overallStatus)}
            </p>

            <p><strong>Created At:</strong> ${escapeSLAHTML(
                ticket.createdAt || "-"
            )}</p>

            <p><strong>Resolved At:</strong> ${escapeSLAHTML(
                ticket.resolvedAt || ticket.closedAt || "Not resolved"
            )}</p>
        `;
    }

    modal.style.display = "flex";
}

function closeSLADetails() {
    const modal = document.getElementById("slaDetailsModal");

    if (modal) {
        modal.style.display = "none";
    }
}

/* =========================================
   HTML SAFETY HELPERS
========================================= */

function escapeSLAHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function escapeSLAAttribute(value) {
    return String(value ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
}

/* =========================================
   REFRESH SLA
========================================= */

function refreshSLA() {
    updateSLASummary();
    renderSLATable();
}

/* =========================================
   INITIALIZE PAGE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    refreshSLA();

    document.getElementById("slaSearch")
        ?.addEventListener("input", renderSLATable);

    document.getElementById("slaPriorityFilter")
        ?.addEventListener("change", renderSLATable);

    document.getElementById("slaStatusFilter")
        ?.addEventListener("change", renderSLATable);

    const modal = document.getElementById("slaDetailsModal");

    modal?.addEventListener("click", function(event) {
        if (event.target === modal) {
            closeSLADetails();
        }
    });

    if (slaRefreshTimer) {
        clearInterval(slaRefreshTimer);
    }

    slaRefreshTimer = setInterval(refreshSLA, 60000);
});
