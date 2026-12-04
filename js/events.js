
// ==========================================
// NOC ALARM & EVENTS MODULE
// Connected to All Tickets using LocalStorage
// ==========================================

const eventTableBody = document.getElementById("eventTableBody");
const eventSearch = document.getElementById("eventSearch");
const severityFilter = document.getElementById("severityFilter");
const eventStatusFilter = document.getElementById("eventStatusFilter");

// ==========================================
// 1. GET EVENTS
// ==========================================

function getEvents() {

    let events = JSON.parse(localStorage.getItem("nocEvents"));

    if (!events) {

        events = [
            {
                id: "EVT-1001",
                device: "DSMD-BLR-CORE-01",
                description: "Core router connectivity lost",
                severity: "Critical",
                status: "Active",
                time: new Date().toISOString()
            },
            {
                id: "EVT-1002",
                device: "DSMD-BLR-SW-02",
                description: "Network interface down",
                severity: "Major",
                status: "Active",
                time: new Date().toISOString()
            },
            {
                id: "EVT-1003",
                device: "DSMD-BLR-SRV-01",
                description: "High CPU utilization detected",
                severity: "Warning",
                status: "Acknowledged",
                time: new Date().toISOString()
            },
            {
                id: "EVT-1004",
                device: "DSMD-BLR-DC-01",
                description: "Server temperature warning",
                severity: "Minor",
                status: "Active",
                time: new Date().toISOString()
            },
            {
                id: "EVT-1005",
                device: "DSMD-BLR-EDGE-01",
                description: "Packet loss detected",
                severity: "Major",
                status: "Resolved",
                time: new Date().toISOString()
            }
        ];

        saveEvents(events);
    }

    // Repair missing event descriptions
    events.forEach(event => {

        if (!event.description) {

            event.description =
                event.message ||
                event.name ||
                "Network event detected. Description not available.";

        }

    });

    saveEvents(events);

    return events;
}

// ==========================================
// 2. SAVE EVENTS
// ==========================================

function saveEvents(events) {

    localStorage.setItem(
        "nocEvents",
        JSON.stringify(events)
    );

}

// ==========================================
// 3. GET AND SAVE TICKETS
// ==========================================

function getTickets() {

    return JSON.parse(
        localStorage.getItem("nocTickets")
    ) || [];

}

function saveTickets(tickets) {

    localStorage.setItem(
        "nocTickets",
        JSON.stringify(tickets)
    );

}

// ==========================================
// 4. FIND ACTIVE ENGINEER
// ==========================================

function getAvailableEventEngineer(teamName) {

    const users = JSON.parse(
        localStorage.getItem("nocUsers")
    ) || [];

    const engineer = users.find(user => {

        const isActive =
            String(user.status || "").toLowerCase() === "active";

        const isCorrectTeam =
            user.team === teamName;

        const isEngineer = [
            "L1 Engineer",
            "L2 Engineer",
            "L3 Engineer"
        ].includes(user.role);

        return (
            isActive &&
            isCorrectTeam &&
            isEngineer
        );

    });

    return engineer ? engineer.name : "";

}

// ==========================================
// 5. GENERATE TICKET ID
// ==========================================

function generateEventTicketId(tickets) {

    let highestNumber = 1000;

    tickets.forEach(ticket => {

        const match = String(ticket.id || "").match(/(\d+)$/);

        if (match) {

            highestNumber = Math.max(
                highestNumber,
                Number(match[1])
            );

        }

    });

    return "TKT-" + (highestNumber + 1);

}

// ==========================================
// 6. MAP EVENT SEVERITY TO PRIORITY
// ==========================================

function getPriorityFromSeverity(severity) {

    const priorityMap = {
        Critical: "P1",
        Major: "P2",
        Warning: "P3",
        Minor: "P4"
    };

    return priorityMap[severity] || "P3";

}

// ==========================================
// 7. CREATE OR REPAIR TICKET FROM EVENT
// ==========================================

function createTicketFromEvent(eventId, automatic = false) {

    const events = getEvents();

    const event = events.find(e => e.id === eventId);

    if (!event) return;

    const eventDescription =
        event.description ||
        event.message ||
        event.name ||
        "Network event detected. Description not available.";

    const tickets = getTickets();

    // Find existing linked ticket
    const existingTicket = tickets.find(ticket =>
        ticket.eventId === event.id ||
        ticket.id === event.ticketId
    );

    // ======================================
    // REPAIR EXISTING TICKET
    // ======================================

    if (existingTicket) {

        // Repair description
        if (
            !existingTicket.description ||
            existingTicket.description.includes("undefined")
        ) {

            existingTicket.description =
                "Ticket automatically generated from network event.\n\n" +
                "Event ID: " + event.id + "\n" +
                "Device: " + (event.device || "Unknown Device") + "\n" +
                "Severity: " + event.severity + "\n" +
                "Description: " + eventDescription;

        }

        // Repair missing event link
        existingTicket.eventId = event.id;

        // Repair missing affected service
        if (!existingTicket.affectedService) {

            existingTicket.affectedService =
                event.device || "Unknown Device";

        }

        // Repair missing assigned team
        if (!existingTicket.assignedTeam) {

            existingTicket.assignedTeam = "L2 Net + Comp Team";

        }

        // Repair missing engineer assignment
        if (!existingTicket.assignedEngineer) {

            existingTicket.assignedEngineer =
                getAvailableEventEngineer(
                    existingTicket.assignedTeam
                );

        }

        // Keep event and ticket linked
        event.ticketId = existingTicket.id;

        // Synchronize resolved event with ticket
        if (
            event.status === "Resolved" &&
            existingTicket.status !== "Closed"
        ) {

            const resolutionTime =
                event.updatedAt || new Date().toISOString();

            if (existingTicket.status !== "Resolved") {

                existingTicket.status = "Resolved";

                existingTicket.resolvedAt = resolutionTime;

                existingTicket.updatedAt = resolutionTime;

                existingTicket.resolutionNotes =
                    "Automatically resolved because linked network event " +
                    event.id + " was marked as Resolved.";

                if (!Array.isArray(existingTicket.history)) {

                    existingTicket.history = [];

                }

                existingTicket.history.push({

                    action: "Ticket Resolved",

                    details:
                        "Automatically resolved from event " +
                        event.id,

                    time: resolutionTime

                });

            } else if (!existingTicket.resolvedAt) {

                existingTicket.resolvedAt = resolutionTime;

            }

        }

        saveTickets(tickets);

        saveEvents(events);

        if (!automatic) {

            alert(
                "Existing ticket repaired successfully!\n" +
                "Ticket ID: " + existingTicket.id
            );

        }

        return;

    }

    // ======================================
    // CREATE NEW TICKET
    // ======================================

    // Do not create a new ticket for a resolved event
    if (event.status === "Resolved") return;

    const priority = getPriorityFromSeverity(event.severity);

    const ticketId = generateEventTicketId(tickets);

    const currentTime = new Date().toISOString();

    const assignedTeam = "L2 Net + Comp Team";

    const assignedEngineer =
        getAvailableEventEngineer(assignedTeam);

    const newTicket = {

        id: ticketId,

        customer: "Internal NOC / Network Monitoring",

        contactPerson: "NOC Team",

        email: "",

        mobile: "",

        channel: "NMS Alarm",

        location: "Bengaluru",

        category: "Service / Network",

        affectedService: event.device || "Unknown Device",

        impact:
            event.severity === "Critical" ||
            event.severity === "Major"
                ? "High"
                : event.severity === "Warning"
                    ? "Medium"
                    : "Low",

        urgency:
            event.severity === "Critical"
                ? "High"
                : event.severity === "Major" ||
                  event.severity === "Warning"
                    ? "Medium"
                    : "Low",

        priority: priority,

        description:
            "Ticket automatically generated from network event.\n\n" +
            "Event ID: " + event.id + "\n" +
            "Device: " + (event.device || "Unknown Device") + "\n" +
            "Severity: " + event.severity + "\n" +
            "Description: " + eventDescription,

        assignedTeam: assignedTeam,

        assignedEngineer: assignedEngineer,

        status: "New",

        createdAt: currentTime,

        updatedAt: currentTime,

        source: "Alarm & Events",

        eventId: event.id,

        archived: false,

        history: [
            {
                action: "Ticket Created",
                details: "Created from event " + event.id,
                time: currentTime
            }
        ],

        worklogs: []

    };

    tickets.push(newTicket);

    saveTickets(tickets);

    // Link ticket to event
    event.ticketId = ticketId;

    saveEvents(events);

    if (!automatic) {

        alert(
            "Ticket created successfully!\n" +
            "Ticket ID: " + ticketId +
            "\nAssigned Engineer: " +
            (assignedEngineer || "No active engineer found")
        );

    }

}

// ==========================================
// 8. AUTOMATIC TICKET CREATION AND REPAIR
// ==========================================

function syncEventsToTickets() {

    const events = getEvents();

    const tickets = getTickets();

    events.forEach(event => {

        // Check if a ticket already exists
        const existingTicket = tickets.find(ticket =>
            ticket.eventId === event.id ||
            ticket.id === event.ticketId
        );

        // Repair existing tickets even if event is resolved
        if (existingTicket) {

            createTicketFromEvent(event.id, true);

            return;

        }

        // Create tickets for active Critical and Major events
        const shouldCreateAutomatically =
            (
                event.severity === "Critical" ||
                event.severity === "Major"
            ) &&
            event.status !== "Resolved";

        if (shouldCreateAutomatically) {

            createTicketFromEvent(event.id, true);

        }

    });

}

// ==========================================
// 9. OPEN LINKED TICKET
// ==========================================

function openTicketFromEvent(ticketId) {

    if (!ticketId) {

        alert("No Ticket ID available for this event.");

        return;

    }

    window.location.href =
        "tickets.html?ticketId=" +
        encodeURIComponent(ticketId);

}

// ==========================================
// 10. DISPLAY EVENTS
// ==========================================

function renderEvents() {

    // Create or repair linked tickets
    syncEventsToTickets();

    const events = getEvents();

    const search = eventSearch.value.toLowerCase();

    const severity = severityFilter.value;

    const status = eventStatusFilter.value;

    // Summary cards
    document.getElementById("totalEvents").textContent =
        events.length;

    document.getElementById("criticalEvents").textContent =
        events.filter(e =>
            e.severity === "Critical" &&
            e.status !== "Resolved"
        ).length;

    document.getElementById("majorEvents").textContent =
        events.filter(e =>
            e.severity === "Major" &&
            e.status !== "Resolved"
        ).length;

    document.getElementById("warningEvents").textContent =
        events.filter(e =>
            e.severity === "Warning" &&
            e.status !== "Resolved"
        ).length;

    document.getElementById("resolvedEvents").textContent =
        events.filter(e =>
            e.status === "Resolved"
        ).length;

    // Search and filters
    const filteredEvents = events.filter(event => {

        const matchesSearch =
            String(event.id || "").toLowerCase().includes(search) ||
            String(event.device || "").toLowerCase().includes(search) ||
            String(event.description || "").toLowerCase().includes(search) ||
            String(event.ticketId || "").toLowerCase().includes(search);

        const matchesSeverity =
            severity === "" ||
            event.severity === severity;

        const matchesStatus =
            status === "" ||
            event.status === status;

        return (
            matchesSearch &&
            matchesSeverity &&
            matchesStatus
        );

    });

    eventTableBody.innerHTML = "";

    document.getElementById("noEvents").hidden =
        filteredEvents.length > 0;

    filteredEvents.forEach(event => {

        const row = document.createElement("tr");

        // Event ID
        const eventIdCell = document.createElement("td");

        eventIdCell.textContent = event.id;

        row.appendChild(eventIdCell);

        // Device
        const deviceCell = document.createElement("td");

        deviceCell.textContent = event.device || "-";

        row.appendChild(deviceCell);

        // Description
        const descriptionCell = document.createElement("td");

        descriptionCell.textContent =
            event.description || "Description not available";

        row.appendChild(descriptionCell);

        // Severity
        const severityCell = document.createElement("td");

        const severityBadge = document.createElement("span");

        severityBadge.className =
            "severity-badge severity-" + event.severity;

        severityBadge.textContent = event.severity;

        severityCell.appendChild(severityBadge);

        row.appendChild(severityCell);

        // Event Status
        const statusCell = document.createElement("td");

        const statusBadge = document.createElement("span");

        statusBadge.className =
            "event-status " + event.status;

        statusBadge.textContent = event.status;

        statusCell.appendChild(statusBadge);

        row.appendChild(statusCell);

        // Generated Ticket ID
        const ticketCell = document.createElement("td");

        if (event.ticketId) {

            const ticketButton = document.createElement("button");

            ticketButton.className =
                "event-action-btn view-event-btn";

            ticketButton.textContent = event.ticketId;

            ticketButton.title = "Click to view ticket";

            ticketButton.addEventListener("click", () => {

                openTicketFromEvent(event.ticketId);

            });

            ticketCell.appendChild(ticketButton);

        } else {

            ticketCell.textContent = "Not generated";

        }

        row.appendChild(ticketCell);

        // Event Time
        const timeCell = document.createElement("td");

        timeCell.textContent = event.time
            ? new Date(event.time).toLocaleString()
            : "-";

        row.appendChild(timeCell);

        // Actions
        const actionCell = document.createElement("td");

        // View button
        const viewButton = document.createElement("button");

        viewButton.className =
            "event-action-btn view-event-btn";

        viewButton.textContent = "View";

        viewButton.addEventListener("click", () => {

            viewEvent(event.id);

        });

        actionCell.appendChild(viewButton);

        // Create Ticket button
        if (!event.ticketId) {

            const createButton = document.createElement("button");

            createButton.className = "event-action-btn";

            createButton.textContent = "Create Ticket";

            createButton.addEventListener("click", () => {

                createTicketFromEvent(event.id);

                renderEvents();

            });

            actionCell.appendChild(createButton);

        }

        // Acknowledge button
        if (event.status === "Active") {

            const acknowledgeButton =
                document.createElement("button");

            acknowledgeButton.className =
                "event-action-btn ack-event-btn";

            acknowledgeButton.textContent = "Acknowledge";

            acknowledgeButton.addEventListener("click", () => {

                updateEventStatus(event.id, "Acknowledged");

            });

            actionCell.appendChild(acknowledgeButton);

        }

        // Resolve button
        if (event.status !== "Resolved") {

            const resolveButton =
                document.createElement("button");

            resolveButton.className =
                "event-action-btn resolve-event-btn";

            resolveButton.textContent = "Resolve";

            resolveButton.addEventListener("click", () => {

                updateEventStatus(event.id, "Resolved");

            });

            actionCell.appendChild(resolveButton);

        }

        row.appendChild(actionCell);

        eventTableBody.appendChild(row);

    });

}

// ==========================================
// 11. UPDATE EVENT STATUS
// ==========================================

function updateEventStatus(eventId, newStatus) {

    const events = getEvents();

    const event = events.find(e => e.id === eventId);

    if (!event) return;

    const currentTime = new Date().toISOString();

    event.status = newStatus;

    event.updatedAt = currentTime;

    // Update linked ticket when event is resolved
    if (newStatus === "Resolved" && event.ticketId) {

        const tickets = getTickets();

        const ticket = tickets.find(
            t => t.id === event.ticketId
        );

        if (ticket && ticket.status !== "Closed") {

            if (ticket.status !== "Resolved") {

                ticket.status = "Resolved";

                ticket.resolvedAt = currentTime;

                ticket.updatedAt = currentTime;

                ticket.resolutionNotes =
                    "Automatically resolved because linked network event " +
                    event.id + " was marked as Resolved.";

                if (!Array.isArray(ticket.history)) {

                    ticket.history = [];

                }

                ticket.history.push({

                    action: "Ticket Resolved",

                    details:
                        "Automatically resolved from event " +
                        event.id,

                    time: currentTime

                });

            } else if (!ticket.resolvedAt) {

                ticket.resolvedAt = currentTime;

            }

            saveTickets(tickets);

        }

    }

    saveEvents(events);

    renderEvents();

    alert("Event status updated to " + newStatus);

}

// ==========================================
// 12. VIEW EVENT DETAILS
// ==========================================

function viewEvent(eventId) {

    const events = getEvents();

    const event = events.find(e => e.id === eventId);

    if (!event) return;

    const details = document.getElementById("eventDetails");

    details.innerHTML = "";

    const fields = [

        ["Event ID", event.id],

        ["Device Name", event.device || "-"],

        [
            "Description",
            event.description || "Description not available"
        ],

        ["Severity", event.severity],

        ["Status", event.status],

        [
            "Event Time",
            event.time
                ? new Date(event.time).toLocaleString()
                : "-"
        ],

        ["Generated Ticket", event.ticketId || "No ticket created"]

    ];

    fields.forEach(([label, value]) => {

        const paragraph = document.createElement("p");

        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.append(
            strong,
            document.createTextNode(String(value))
        );

        details.appendChild(paragraph);

    });

    document.getElementById("eventModal").style.display = "block";

}

// ==========================================
// 13. CLOSE EVENT MODAL
// ==========================================

function closeEventModal() {

    document.getElementById("eventModal").style.display = "none";

}

// ==========================================
// 14. SEARCH AND FILTERS
// ==========================================

eventSearch.addEventListener("input", renderEvents);

severityFilter.addEventListener("change", renderEvents);

eventStatusFilter.addEventListener("change", renderEvents);

// ==========================================
// 15. INITIAL DISPLAY
// ==========================================

renderEvents();
