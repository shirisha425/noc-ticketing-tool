
// =====================================
// INCIDENT MANAGEMENT
// =====================================

const INCIDENT_KEY = "nocIncidents";

let incidents = JSON.parse(localStorage.getItem(INCIDENT_KEY)) || [];
let selectedIncidentId = null;

// =====================================
// SAVE INCIDENTS
// =====================================

function saveIncidents() {
    localStorage.setItem(INCIDENT_KEY, JSON.stringify(incidents));
}

// =====================================
// INCIDENT HISTORY
// =====================================

function addIncidentHistory(incident, action, note) {
    incident.history = incident.history || [];

    incident.history.push({
        action: action,
        note: note || "",
        date: new Date().toISOString()
    });
}

// =====================================
// NORMALIZE OLD INCIDENT RECORDS
// =====================================

function normalizeIncidents() {
    incidents.forEach(incident => {
        incident.severity = incident.severity || "Major";
        incident.affectedService = incident.affectedService || "-";
        incident.incidentCommander = incident.incidentCommander || "-";
        incident.rootCause = incident.rootCause || "";
        incident.resolutionNotes = incident.resolutionNotes || "";
        incident.worklogs = incident.worklogs || [];
        incident.history = incident.history || [];
        incident.escalationLevel = incident.escalationLevel || "L1";
    });

    saveIncidents();
}

// =====================================
// SAMPLE INCIDENTS
// =====================================

function loadSampleIncidents() {
    if (incidents.length > 0) return;

    incidents = [
        {
            id: "INC-1001",
            title: "Core Router Connectivity Issue",
            linkedTicket: "NOC-00001",
            priority: "P1",
            severity: "Critical",
            affectedService: "Core Network Connectivity",
            assignedTeam: "L2 Net + Comp Team",
            incidentCommander: "Network Engineer",
            description: "Core router connectivity is unavailable.",
            status: "In Progress",
            escalationLevel: "L2",
            worklogs: [
                {
                    note: "Incident assigned to network team.",
                    date: new Date().toISOString()
                }
            ],
            history: [
                {
                    action: "Incident Created",
                    note: "Sample incident created.",
                    date: new Date().toISOString()
                }
            ],
            rootCause: "",
            resolutionNotes: "",
            createdAt: new Date().toISOString()
        },
        {
            id: "INC-1002",
            title: "High Packet Loss",
            linkedTicket: "NOC-00002",
            priority: "P2",
            severity: "Major",
            affectedService: "Network Connectivity",
            assignedTeam: "L2 Net + Comp Team",
            incidentCommander: "Network Engineer",
            description: "Packet loss reported on the network.",
            status: "New",
            escalationLevel: "L1",
            worklogs: [],
            history: [
                {
                    action: "Incident Created",
                    note: "Sample incident created.",
                    date: new Date().toISOString()
                }
            ],
            rootCause: "",
            resolutionNotes: "",
            createdAt: new Date().toISOString()
        }
    ];

    saveIncidents();
}

// =====================================
// GENERATE INCIDENT ID
// =====================================

function generateIncidentId() {
    let highestNumber = 1000;

    incidents.forEach(incident => {
        const number = parseInt(
            String(incident.id).replace("INC-", ""),
            10
        );

        if (!isNaN(number) && number > highestNumber) {
            highestNumber = number;
        }
    });

    return "INC-" + (highestNumber + 1);
}

// =====================================
// DISPLAY INCIDENTS
// =====================================

function renderIncidents() {
    const tableBody = document.getElementById("incidentTableBody");

    if (!tableBody) return;

    const searchText =
        document.getElementById("incidentSearch")?.value.toLowerCase() || "";

    const priorityFilter =
        document.getElementById("incidentPriorityFilter")?.value || "";

    const statusFilter =
        document.getElementById("incidentStatusFilter")?.value || "";

    const filtered = incidents.filter(incident => {
        const matchesSearch =
            String(incident.id || "").toLowerCase().includes(searchText) ||
            String(incident.title || "").toLowerCase().includes(searchText);

        const matchesPriority =
            !priorityFilter || incident.priority === priorityFilter;

        const matchesStatus =
            !statusFilter || incident.status === statusFilter;

        return matchesSearch && matchesPriority && matchesStatus;
    });

    tableBody.innerHTML = "";

    const noIncidents = document.getElementById("noIncidents");

    if (noIncidents) {
        noIncidents.hidden = filtered.length !== 0;
    }

    if (filtered.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.textContent = "No incidents found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    filtered.forEach(incident => {
        const row = document.createElement("tr");

        const values = [
            incident.id,
            incident.title,
            incident.linkedTicket || "-",
            incident.priority,
            incident.assignedTeam,
            incident.incidentCommander || "-",
            incident.escalationLevel,
            incident.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value || "-";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.textContent = "View";
        viewButton.className = "incident-action-btn";

        viewButton.addEventListener("click", () => {
            openIncidentDetails(incident.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });

    updateIncidentSummary();
}

// =====================================
// SUMMARY CARDS
// =====================================

function updateIncidentSummary() {
    const setCount = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    setCount("totalIncidents", incidents.length);

    setCount(
        "openIncidents",
        incidents.filter(i =>
            ["New", "Assigned", "Pending"].includes(i.status)
        ).length
    );

    setCount(
        "progressIncidents",
        incidents.filter(i => i.status === "In Progress").length
    );

    setCount(
        "resolvedIncidents",
        incidents.filter(i => i.status === "Resolved").length
    );

    setCount(
        "closedIncidents",
        incidents.filter(i => i.status === "Closed").length
    );
}

// =====================================
// OPEN AND CLOSE CREATE FORM
// =====================================

function openIncidentForm() {
    document.getElementById("incidentFormModal").style.display = "block";

    const message = document.getElementById("incidentFormMessage");

    if (message) {
        message.textContent = "";
    }
}

function closeIncidentForm() {
    document.getElementById("incidentFormModal").style.display = "none";
}

// =====================================
// CREATE INCIDENT
// =====================================

document.getElementById("incidentForm")?.addEventListener("submit", function(event) {
    event.preventDefault();

    const title =
        document.getElementById("incidentTitle").value.trim();

    const linkedTicket =
        document.getElementById("linkedTicket").value.trim();

    const priority =
        document.getElementById("incidentPriority").value;

    const severity =
        document.getElementById("incidentSeverity")?.value || "Major";

    const affectedService =
        document.getElementById("affectedService")?.value.trim() || "-";

    const assignedTeam =
        document.getElementById("incidentTeam").value;

    const incidentCommander =
        document.getElementById("incidentCommander")?.value.trim() || "-";

    const description =
        document.getElementById("incidentDescription").value.trim();

    const message = document.getElementById("incidentFormMessage");

    if (!title || !priority || !assignedTeam || !description) {
        message.textContent = "Please complete all required fields.";
        return;
    }

    const newIncident = {
        id: generateIncidentId(),
        title,
        linkedTicket,
        priority,
        severity,
        affectedService,
        assignedTeam,
        incidentCommander,
        description,
        status: "New",
        escalationLevel: "L1",
        worklogs: [],
        history: [],
        rootCause: "",
        resolutionNotes: "",
        createdAt: new Date().toISOString()
    };

    addIncidentHistory(
        newIncident,
        "Incident Created",
        "Incident created successfully."
    );

    incidents.unshift(newIncident);

    saveIncidents();
    renderIncidents();

    this.reset();

    message.textContent =
        "Incident created successfully: " + newIncident.id;

    setTimeout(() => {
        closeIncidentForm();
    }, 1000);
});

// =====================================
// VIEW INCIDENT DETAILS
// =====================================

function openIncidentDetails(id) {
    const incident = incidents.find(i => i.id === id);

    if (!incident) return;

    selectedIncidentId = id;

    const details = document.getElementById("incidentDetails");
    details.innerHTML = "";

    const fields = [
        ["Incident ID", incident.id],
        ["Title", incident.title],
        ["Linked Ticket", incident.linkedTicket || "-"],
        ["Priority", incident.priority],
        ["Severity", incident.severity],
        ["Affected Service", incident.affectedService],
        ["Assigned Team", incident.assignedTeam],
        ["Incident Commander", incident.incidentCommander],
        ["Escalation Level", incident.escalationLevel],
        ["Status", incident.status],
        ["Description", incident.description],
        ["Root Cause", incident.rootCause || "-"],
        ["Resolution Notes", incident.resolutionNotes || "-"],
        [
            "Created",
            incident.createdAt
                ? new Date(incident.createdAt).toLocaleString()
                : "-"
        ]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(value || "-")
        );

        details.appendChild(paragraph);
    });

    // Show incident history
    renderIncidentHistory(incident);

    document.getElementById("updateIncidentStatus").value =
        incident.status;

    document.getElementById("incidentWorklog").value = "";

    document.getElementById("resolutionNotes").value =
        incident.resolutionNotes || "";

    const rootCauseField = document.getElementById("incidentRootCause");

    if (rootCauseField) {
        rootCauseField.value = incident.rootCause || "";
    }

    document.getElementById("incidentDetailsModal").style.display = "block";
}

// =====================================
// DISPLAY INCIDENT HISTORY
// =====================================

function renderIncidentHistory(incident) {
    const historyContainer = document.getElementById("incidentHistory");

    if (!historyContainer) return;

    historyContainer.innerHTML = "";

    const historyItems = [
        ...(incident.history || []),
        ...(incident.worklogs || []).map(log => ({
            action: "Worklog",
            note: log.note,
            date: log.date
        }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (historyItems.length === 0) {
        historyContainer.textContent = "No incident history available.";
        return;
    }

    historyItems.forEach(item => {
        const entry = document.createElement("div");
        entry.className = "incident-history-entry";

        const heading = document.createElement("strong");
        heading.textContent = item.action || "Update";

        const note = document.createElement("p");
        note.textContent = item.note || "-";

        const date = document.createElement("small");
        date.textContent = item.date
            ? new Date(item.date).toLocaleString()
            : "-";

        entry.appendChild(heading);
        entry.appendChild(note);
        entry.appendChild(date);

        historyContainer.appendChild(entry);
    });
}

// =====================================
// CLOSE INCIDENT DETAILS
// =====================================

function closeIncidentDetails() {
    document.getElementById("incidentDetailsModal").style.display = "none";
    selectedIncidentId = null;
}

// =====================================
// UPDATE STATUS AND WORKLOG
// =====================================

function saveIncidentUpdate() {
    const incident = incidents.find(i => i.id === selectedIncidentId);

    if (!incident) return;

    const newStatus =
        document.getElementById("updateIncidentStatus").value;

    const worklog =
        document.getElementById("incidentWorklog").value.trim();

    const resolutionNotes =
        document.getElementById("resolutionNotes").value.trim();

    const rootCause =
        document.getElementById("incidentRootCause")?.value.trim() || "";

    if (newStatus === "Pending" && !worklog) {
        alert("Please enter a reason in the worklog before setting Pending.");
        return;
    }

    if (newStatus === "Resolved" && !resolutionNotes) {
        alert("Please enter resolution notes before resolving the incident.");
        return;
    }

    if (newStatus === "Closed" && incident.status !== "Resolved") {
        alert("Only a resolved incident can be closed.");
        return;
    }

    const oldStatus = incident.status;

    if (worklog) {
        incident.worklogs = incident.worklogs || [];

        incident.worklogs.push({
            note: worklog,
            date: new Date().toISOString()
        });

        addIncidentHistory(incident, "Worklog Added", worklog);
    }

    if (rootCause) {
        incident.rootCause = rootCause;
    }

    if (resolutionNotes) {
        incident.resolutionNotes = resolutionNotes;
    }

    if (newStatus !== oldStatus) {
        incident.status = newStatus;

        addIncidentHistory(
            incident,
            "Status Changed",
            oldStatus + " → " + newStatus
        );

        if (newStatus === "Resolved") {
            incident.resolvedAt = new Date().toISOString();
        }

        if (newStatus === "Closed") {
            incident.closedAt = new Date().toISOString();
        }
    }

    saveIncidents();
    renderIncidents();
    openIncidentDetails(incident.id);

    alert("Incident updated successfully.");
}

// =====================================
// ESCALATE INCIDENT
// =====================================

function escalateIncident() {
    const incident = incidents.find(i => i.id === selectedIncidentId);

    if (!incident) return;

    const levels = ["L1", "L2", "L3", "NOC Head"];

    const currentIndex = levels.indexOf(incident.escalationLevel);

    if (currentIndex === levels.length - 1) {
        alert("Incident is already escalated to NOC Head.");
        return;
    }

    incident.escalationLevel = levels[currentIndex + 1];

    const escalationMessage =
        "Incident escalated to " + incident.escalationLevel;

    incident.worklogs = incident.worklogs || [];

    incident.worklogs.push({
        note: escalationMessage,
        date: new Date().toISOString()
    });

    addIncidentHistory(
        incident,
        "Incident Escalated",
        escalationMessage
    );

    saveIncidents();
    renderIncidents();
    openIncidentDetails(incident.id);

    alert(escalationMessage);
}

// =====================================
// SEARCH AND FILTER EVENTS
// =====================================

document.getElementById("incidentSearch")
    ?.addEventListener("input", renderIncidents);

document.getElementById("incidentPriorityFilter")
    ?.addEventListener("change", renderIncidents);

document.getElementById("incidentStatusFilter")
    ?.addEventListener("change", renderIncidents);

// =====================================
// INITIALIZE PAGE
// =====================================

loadSampleIncidents();
normalizeIncidents();
renderIncidents();
