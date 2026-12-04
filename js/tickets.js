
// ============================================
// NOC TICKETING TOOL - ALL TICKETS
// COMPLETE VERSION WITH AUDIT TIMELINE
// ============================================

const tableBody = document.getElementById("ticketTableBody");
const searchInput = document.getElementById("searchTicket");
const priorityFilter = document.getElementById("priorityFilter");
const statusFilter = document.getElementById("statusFilter");

const ticketStatuses = [
    "New",
    "Assigned",
    "In Progress",
    "Pending",
    "Resolved",
    "Closed"
];

const availableTeams = [
    "L2 Net + Comp Team",
    "L2 Infra Team",
    "Sales Queue"
];

// ============================================
// 1. LOCAL STORAGE
// ============================================

function getTicketData() {
    try {
        const data = JSON.parse(
            localStorage.getItem("nocTickets") || "[]"
        );

        if (!Array.isArray(data)) return [];

        data.forEach(ticket => {
            if (!Array.isArray(ticket.history)) {
                ticket.history = [];
            }

            if (!Array.isArray(ticket.worklogs)) {
                ticket.worklogs = [];
            }
        });

        return data;

    } catch (error) {
        console.error("Unable to read ticket data:", error);
        return [];
    }
}

function saveTicketData(tickets) {
    try {
        localStorage.setItem(
            "nocTickets",
            JSON.stringify(tickets)
        );

        return true;

    } catch (error) {
        console.error("Unable to save ticket data:", error);
        alert("Unable to save ticket data.");
        return false;
    }
}

// ============================================
// 2. USERS & ROLES
// ============================================

function getActiveEngineers(team) {
    try {
        const users = JSON.parse(
            localStorage.getItem("nocUsers") || "[]"
        );

        if (!Array.isArray(users)) return [];

        return users.filter(user =>
            user.status === "Active" &&
            user.team === team &&
            ["L1 Engineer", "L2 Engineer", "L3 Engineer"]
                .includes(user.role)
        );

    } catch (error) {
        console.error("Unable to load users:", error);
        return [];
    }
}

// ============================================
// 3. HISTORY / AUDIT LOG
// ============================================

function addHistory(ticket, action, details) {
    if (!Array.isArray(ticket.history)) {
        ticket.history = [];
    }

    ticket.history.push({
        action,
        details,
        changedBy: "NOC Admin",
        changedAt: new Date().toISOString()
    });
}

// ============================================
// 4. EVENT AND TICKET SYNCHRONIZATION
// ============================================

function syncLinkedEventStatus(ticket, newStatus) {
    if (!ticket.eventId) return;

    try {
        const events = JSON.parse(
            localStorage.getItem("nocEvents") || "[]"
        );

        if (!Array.isArray(events)) return;

        const event = events.find(
            item => item.id === ticket.eventId
        );

        if (!event) return;

        const statusMap = {
            "New": "Active",
            "Assigned": "Active",
            "In Progress": "Acknowledged",
            "Pending": "Acknowledged",
            "Resolved": "Resolved",
            "Closed": "Resolved"
        };

        const updatedStatus = statusMap[newStatus];

        if (!updatedStatus) return;

        event.status = updatedStatus;
        event.ticketId = ticket.id;
        event.updatedAt = new Date().toISOString();

        localStorage.setItem(
            "nocEvents",
            JSON.stringify(events)
        );

    } catch (error) {
        console.error("Event synchronization failed:", error);
    }
}

// ============================================
// 5. SUMMARY AND TICKET TABLE
// ============================================

function renderTickets() {
    if (!tableBody) return;

    const tickets = getTicketData();

    const activeTickets = tickets.filter(
        ticket => !ticket.archived
    );

    const search = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const priority = priorityFilter
        ? priorityFilter.value
        : "";

    const status = statusFilter
        ? statusFilter.value
        : "";

    const totalElement = document.getElementById("totalTickets");
    const openElement = document.getElementById("openTickets");
    const progressElement = document.getElementById("progressTickets");
    const closedElement = document.getElementById("closedTickets");

    if (totalElement) {
        totalElement.textContent = activeTickets.length;
    }

    if (openElement) {
        openElement.textContent = activeTickets.filter(ticket =>
            !["Resolved", "Closed"].includes(ticket.status)
        ).length;
    }

    if (progressElement) {
        progressElement.textContent = activeTickets.filter(ticket =>
            ticket.status === "In Progress"
        ).length;
    }

    if (closedElement) {
        closedElement.textContent = activeTickets.filter(ticket =>
            ticket.status === "Closed"
        ).length;
    }

    const filtered = activeTickets.filter(ticket => {
        const searchFields = [
            ticket.id,
            ticket.customer,
            ticket.category,
            ticket.assignedTeam,
            ticket.assignedEngineer,
            ticket.eventId
        ];

        const matchesSearch = searchFields.some(value =>
            String(value || "").toLowerCase().includes(search)
        );

        const matchesPriority =
            !priority || ticket.priority === priority;

        const matchesStatus =
            !status || ticket.status === status;

        return matchesSearch && matchesPriority && matchesStatus;
    });

    tableBody.innerHTML = "";

    const emptyMessage = document.getElementById("emptyMessage");

    if (emptyMessage) {
        emptyMessage.hidden = filtered.length > 0;
    }

    filtered.forEach(ticket => {
        const row = document.createElement("tr");

        [
            ticket.id || "-",
            ticket.customer || "-",
            ticket.category || "-"
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // PRIORITY
        const priorityCell = document.createElement("td");
        const priorityBadge = document.createElement("span");

        priorityBadge.className =
            "priority-badge " +
            String(ticket.priority || "").toLowerCase();

        priorityBadge.textContent = ticket.priority || "-";
        priorityCell.appendChild(priorityBadge);
        row.appendChild(priorityCell);

        // TEAM
        const teamCell = document.createElement("td");
        teamCell.textContent = ticket.assignedTeam || "-";
        row.appendChild(teamCell);

        // ENGINEER
        const engineerCell = document.createElement("td");
        engineerCell.textContent =
            ticket.assignedEngineer || "Not assigned";
        row.appendChild(engineerCell);

        // STATUS
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        const statusClass = String(ticket.status || "New")
            .toLowerCase()
            .replace(/\s+/g, "-");

        statusBadge.className = "status-badge " + statusClass;
        statusBadge.textContent = ticket.status || "New";

        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // CREATED DATE
        const dateCell = document.createElement("td");

        dateCell.textContent = ticket.createdAt
            ? formatDate(ticket.createdAt)
            : "-";

        row.appendChild(dateCell);

        // ACTIONS
        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.className = "action-btn view-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", () => {
            viewTicket(ticket.id);
        });

        const statusSelect = document.createElement("select");
        statusSelect.className = "status-select";

        ticketStatuses.forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            option.selected = (ticket.status || "New") === value;
            statusSelect.appendChild(option);
        });

        statusSelect.addEventListener("change", () => {
            updateTicketStatus(ticket.id, statusSelect.value);
        });

        const archiveButton = document.createElement("button");
        archiveButton.className = "action-btn delete-btn";
        archiveButton.textContent = "Archive";

        archiveButton.addEventListener("click", () => {
            archiveTicket(ticket.id);
        });

        actionCell.append(
            viewButton,
            statusSelect,
            archiveButton
        );

        row.appendChild(actionCell);
        tableBody.appendChild(row);
    });
}

// ============================================
// 6. DETAIL HELPERS
// ============================================

function addDetailLine(container, label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");

    strong.textContent = label + ": ";

    paragraph.append(
        strong,
        document.createTextNode(
            value === undefined ||
            value === null ||
            value === ""
                ? "-"
                : String(value)
        )
    );

    container.appendChild(paragraph);
}

function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    return isNaN(date.getTime())
        ? "-"
        : date.toLocaleString();
}

// ============================================
// 7. AUDIT TIMELINE
// ============================================

function renderAuditTimeline(container, ticket) {
    const heading = document.createElement("h3");
    heading.textContent = "Ticket Audit History";
    container.appendChild(heading);

    const history = Array.isArray(ticket.history)
        ? [...ticket.history]
        : [];

    const hasCreationEntry = history.some(entry =>
        String(entry.action || "")
            .toLowerCase()
            .includes("created")
    );

    if (!hasCreationEntry && ticket.createdAt) {
        history.push({
            action: "Ticket Created",
            details: "Ticket was created in the NOC Ticketing Tool",
            changedBy: ticket.createdBy || "System",
            changedAt: ticket.createdAt
        });
    }

    history.sort((a, b) => {
        const dateA = new Date(a.changedAt || a.time || 0);
        const dateB = new Date(b.changedAt || b.time || 0);

        return dateA - dateB;
    });

    if (history.length === 0) {
        addDetailLine(
            container,
            "History",
            "No history available"
        );
        return;
    }

    const timeline = document.createElement("div");
    timeline.className = "audit-timeline";

    history.reverse().forEach(entry => {
        const item = document.createElement("div");
        item.className = "audit-item";

        const action = document.createElement("h4");
        action.textContent = entry.action || "Activity";

        const details = document.createElement("p");
        details.textContent = entry.details || "-";

        const user = document.createElement("small");
        user.textContent =
            "Performed by: " +
            (entry.changedBy || "NOC Admin");

        const date = document.createElement("small");
        date.textContent =
            "Date: " +
            formatDate(entry.changedAt || entry.time);

        item.append(action, details, user, date);
        timeline.appendChild(item);
    });

    container.appendChild(timeline);
}

// ============================================
// 8. VIEW TICKET DETAILS
// ============================================

function viewTicket(ticketId) {
    const ticket = getTicketData().find(
        item => item.id === ticketId
    );

    if (!ticket) return;

    const details = document.getElementById("ticketDetails");

    if (!details) return;

    details.innerHTML = "";

    const fields = [
        ["Ticket ID", ticket.id],
        ["Customer", ticket.customer],
        ["Contact Person", ticket.contactPerson],
        ["Email", ticket.email],
        ["Mobile", ticket.mobile],
        ["Channel", ticket.channel],
        ["Category", ticket.category],
        ["Affected Service", ticket.affectedService],
        ["Location", ticket.location],
        ["Priority", ticket.priority],
        ["Impact", ticket.impact],
        ["Urgency", ticket.urgency],
        ["Assigned Team", ticket.assignedTeam],
        ["Assigned Engineer", ticket.assignedEngineer],
        ["Status", ticket.status],
        ["Event ID", ticket.eventId],
        ["Pending Reason", ticket.pendingReason],
        ["Reminder Date", ticket.reminderDate],
        ["Resolution Notes", ticket.resolutionNotes],
        ["Created Date", formatDate(ticket.createdAt)],
        ["Description", ticket.description]
    ];

    fields.forEach(([label, value]) => {
        addDetailLine(details, label, value);
    });

    // ASSIGNMENT SECTION
    const assignmentHeading = document.createElement("h3");
    assignmentHeading.textContent = "Update Assignment";
    details.appendChild(assignmentHeading);

    const teamLabel = document.createElement("label");
    teamLabel.textContent = "Assigned Team";

    const teamInput = document.createElement("select");
    teamInput.id = "newAssignedTeam";

    const teamPlaceholder = document.createElement("option");
    teamPlaceholder.value = "";
    teamPlaceholder.textContent = "Select Team";
    teamInput.appendChild(teamPlaceholder);

    availableTeams.forEach(team => {
        const option = document.createElement("option");
        option.value = team;
        option.textContent = team;
        option.selected = (ticket.assignedTeam || "") === team;
        teamInput.appendChild(option);
    });

    const engineerLabel = document.createElement("label");
    engineerLabel.textContent = "Assigned Engineer";

    const engineerInput = document.createElement("select");
    engineerInput.id = "newAssignedEngineer";

    function populateAssignmentEngineers(selectedName = "") {
        engineerInput.innerHTML =
            '<option value="">Select Engineer</option>';

        const eligibleUsers = getActiveEngineers(teamInput.value);

        eligibleUsers.forEach(user => {
            const option = document.createElement("option");

            option.value = user.name;
            option.textContent =
                `${user.name} (${user.employeeId})`;

            option.selected = user.name === selectedName;
            engineerInput.appendChild(option);
        });

        if (
            selectedName &&
            !eligibleUsers.some(user => user.name === selectedName)
        ) {
            const option = document.createElement("option");

            option.value = selectedName;
            option.textContent =
                selectedName + " (Existing assignment)";
            option.selected = true;

            engineerInput.appendChild(option);
        }
    }

    populateAssignmentEngineers(ticket.assignedEngineer || "");

    teamInput.addEventListener("change", () => {
        populateAssignmentEngineers("");
    });

    const assignButton = document.createElement("button");
    assignButton.type = "button";
    assignButton.textContent = "Update Assignment";

    assignButton.addEventListener("click", () => {
        updateAssignment(ticket.id);
    });

    details.append(
        teamLabel,
        teamInput,
        engineerLabel,
        engineerInput,
        assignButton
    );

    // WORKLOG SECTION
    const worklogHeading = document.createElement("h3");
    worklogHeading.textContent = "Add Worklog";
    details.appendChild(worklogHeading);

    const worklogType = document.createElement("select");
    worklogType.id = "worklogType";

    [
        ["Internal", "Internal Note"],
        ["Customer Update", "Customer Update"]
    ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        worklogType.appendChild(option);
    });

    const worklogInput = document.createElement("textarea");
    worklogInput.id = "worklogInput";
    worklogInput.placeholder = "Enter worklog details";
    worklogInput.rows = 3;

    const worklogButton = document.createElement("button");
    worklogButton.type = "button";
    worklogButton.textContent = "Add Worklog";

    worklogButton.addEventListener("click", () => {
        addWorklog(ticket.id);
    });

    details.append(
        worklogType,
        worklogInput,
        worklogButton
    );

    // WORKLOG HISTORY
    const worklogHistoryHeading = document.createElement("h3");
    worklogHistoryHeading.textContent = "Worklog History";
    details.appendChild(worklogHistoryHeading);

    if (!ticket.worklogs.length) {
        addDetailLine(
            details,
            "Worklogs",
            "No worklogs added yet"
        );
    } else {
        ticket.worklogs.forEach(log => {
            addDetailLine(
                details,
                `${log.type} - ${formatDate(log.createdAt)}`,
                `${log.message} (By: ${log.createdBy || "NOC Admin"})`
            );
        });
    }

    // AUDIT TIMELINE
    renderAuditTimeline(details, ticket);

    const modal = document.getElementById("ticketModal");

    if (modal) {
        modal.style.display = "block";
    }
}

function closeTicketModal() {
    const modal = document.getElementById("ticketModal");

    if (modal) {
        modal.style.display = "none";
    }
}

// ============================================
// 9. UPDATE TEAM AND ENGINEER
// ============================================

function updateAssignment(ticketId) {
    const teamInput = document.getElementById("newAssignedTeam");
    const engineerInput = document.getElementById("newAssignedEngineer");

    if (!teamInput || !engineerInput) return;

    const newTeam = teamInput.value;
    const newEngineer = engineerInput.value;

    if (!newTeam) {
        alert("Please select an assigned team.");
        return;
    }

    if (!newEngineer) {
        alert("Please select an active engineer.");
        return;
    }

    const tickets = getTicketData();

    const ticket = tickets.find(item => item.id === ticketId);

    if (!ticket) return;

    const oldTeam = ticket.assignedTeam || "Not assigned";
    const oldEngineer = ticket.assignedEngineer || "Not assigned";

    if (oldTeam === newTeam && oldEngineer === newEngineer) {
        alert("This assignment is already saved.");
        return;
    }

    ticket.assignedTeam = newTeam;
    ticket.assignedEngineer = newEngineer;
    ticket.updatedAt = new Date().toISOString();

    addHistory(
        ticket,
        "Assignment Updated",
        `Team: ${oldTeam} → ${newTeam}. Engineer: ${oldEngineer} → ${newEngineer}.`
    );

    if (!saveTicketData(tickets)) return;

    alert("Assignment updated successfully.");

    viewTicket(ticketId);
    renderTickets();
}

// ============================================
// 10. ADD WORKLOG
// ============================================

function addWorklog(ticketId) {
    const input = document.getElementById("worklogInput");
    const typeInput = document.getElementById("worklogType");

    if (!input || !typeInput) return;

    const message = input.value.trim();
    const type = typeInput.value;

    if (!message) {
        alert("Please enter worklog details.");
        return;
    }

    const tickets = getTicketData();

    const ticket = tickets.find(item => item.id === ticketId);

    if (!ticket) return;

    ticket.worklogs.push({
        type,
        message,
        createdBy: "NOC Admin",
        createdAt: new Date().toISOString()
    });

    ticket.updatedAt = new Date().toISOString();

    addHistory(
        ticket,
        "Worklog Added",
        `${type}: ${message}`
    );

    if (!saveTicketData(tickets)) return;

    alert("Worklog added successfully.");

    viewTicket(ticketId);
}

// ============================================
// 11. UPDATE TICKET STATUS
// ============================================

function updateTicketStatus(ticketId, newStatus) {
    const tickets = getTicketData();

    const ticket = tickets.find(item => item.id === ticketId);

    if (!ticket) return;

    const oldStatus = ticket.status || "New";

    if (oldStatus === newStatus) return;

    // REOPEN CLOSED TICKET
    if (oldStatus === "Closed" && newStatus !== "Closed") {
        const closedTime = ticket.closedAt
            ? new Date(ticket.closedAt).getTime()
            : null;

        const hoursSinceClosure = closedTime
            ? (Date.now() - closedTime) / (1000 * 60 * 60)
            : Infinity;

        if (hoursSinceClosure > 48) {
            alert("This ticket cannot be reopened after 48 hours.");
            renderTickets();
            return;
        }

        const reason = prompt("Enter the reason for reopening:");

        if (!reason || !reason.trim()) {
            alert("Reopening reason is required.");
            renderTickets();
            return;
        }

        ticket.status = "In Progress";
        ticket.reopenedAt = new Date().toISOString();
        ticket.closedAt = null;
        ticket.updatedAt = new Date().toISOString();

        addHistory(
            ticket,
            "Ticket Reopened",
            `Ticket reopened from Closed to In Progress. Reason: ${reason.trim()}`
        );

        syncLinkedEventStatus(ticket, "In Progress");

        if (saveTicketData(tickets)) {
            renderTickets();
        }

        return;
    }

    // CLOSE ONLY AFTER RESOLUTION
    if (newStatus === "Closed" && oldStatus !== "Resolved") {
        alert("Resolve the ticket before closing it.");
        renderTickets();
        return;
    }

    // PENDING VALIDATION
    if (newStatus === "Pending") {
        const reason = prompt("Enter the pending reason:");

        if (!reason || !reason.trim()) {
            alert("Pending reason is required.");
            renderTickets();
            return;
        }

        const reminderDate = prompt(
            "Enter reminder date (YYYY-MM-DD):"
        );

        if (!reminderDate) {
            alert("Reminder date is required.");
            renderTickets();
            return;
        }

        const parsedDate = new Date(reminderDate + "T00:00:00");
        const today = new Date().toISOString().slice(0, 10);

        if (
            isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== reminderDate ||
            reminderDate < today
        ) {
            alert("Enter a valid reminder date today or in the future.");
            renderTickets();
            return;
        }

        ticket.pendingReason = reason.trim();
        ticket.reminderDate = reminderDate;
    }

    // RESOLUTION VALIDATION
    if (newStatus === "Resolved") {
        const resolution = prompt("Enter resolution notes:");

        if (!resolution || !resolution.trim()) {
            alert("Resolution notes are required.");
            renderTickets();
            return;
        }

        const service = prompt(
            "Enter affected service:",
            ticket.affectedService || ""
        );

        if (!service || !service.trim()) {
            alert("Affected service is required.");
            renderTickets();
            return;
        }

        ticket.resolutionNotes = resolution.trim();
        ticket.affectedService = service.trim();
        ticket.resolvedAt = new Date().toISOString();
    }

    if (newStatus === "Closed") {
        ticket.closedAt = new Date().toISOString();
    }

    ticket.status = newStatus;
    ticket.updatedAt = new Date().toISOString();

    addHistory(
        ticket,
        "Status Changed",
        `Status changed from ${oldStatus} to ${newStatus}`
    );

    syncLinkedEventStatus(ticket, newStatus);

    if (saveTicketData(tickets)) {
        renderTickets();
    }
}

// ============================================
// 12. ARCHIVE TICKET
// ============================================

function archiveTicket(ticketId) {
    const confirmed = confirm(
        "Archive this ticket? It will be hidden from the active ticket list."
    );

    if (!confirmed) return;

    const tickets = getTicketData();

    const ticket = tickets.find(item => item.id === ticketId);

    if (!ticket) return;

    ticket.archived = true;
    ticket.archivedAt = new Date().toISOString();

    addHistory(
        ticket,
        "Ticket Archived",
        "Ticket archived by NOC Admin"
    );

    if (!saveTicketData(tickets)) return;

    renderTickets();

    alert("Ticket archived successfully.");
}

// ============================================
// 13. SEARCH AND FILTERS
// ============================================

if (searchInput) {
    searchInput.addEventListener("input", renderTickets);
}

if (priorityFilter) {
    priorityFilter.addEventListener("change", renderTickets);
}

if (statusFilter) {
    statusFilter.addEventListener("change", renderTickets);
}

// ============================================
// 14. OPEN SELECTED TICKET FROM EVENTS
// ============================================

function openSelectedEventTicket() {
    const params = new URLSearchParams(window.location.search);

    const ticketId = params.get("ticketId");

    if (!ticketId) return;

    const tickets = getTicketData();

    const selectedTicket = tickets.find(
        ticket => ticket.id === ticketId
    );

    if (!selectedTicket) {
        alert("Ticket not found: " + ticketId);
        return;
    }

    viewTicket(ticketId);

    window.history.replaceState(
        {},
        document.title,
        window.location.pathname
    );
}

// ============================================
// 15. INITIAL LOAD
// ============================================

renderTickets();
openSelectedEventTicket();
