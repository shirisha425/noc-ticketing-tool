
const ticketForm = document.getElementById("ticketForm");

const impactInput = document.getElementById("impact");
const urgencyInput = document.getElementById("urgency");
const priorityInput = document.getElementById("priority");
const categoryInput = document.getElementById("category");
const assignedTeamInput = document.getElementById("assignedTeam");
const assignedEngineerInput = document.getElementById("assignedEngineer");

const formMessage = document.getElementById("formMessage");

// ============================================
// PRIORITY CALCULATION
// ============================================

function calculatePriority(impact, urgency) {
    const priorityMatrix = {
        High: {
            High: "P1",
            Medium: "P2",
            Low: "P3"
        },
        Medium: {
            High: "P2",
            Medium: "P3",
            Low: "P4"
        },
        Low: {
            High: "P3",
            Medium: "P4",
            Low: "P4"
        }
    };

    if (!impact || !urgency) return "";

    return priorityMatrix[impact]?.[urgency] || "";
}

function updatePriority() {
    priorityInput.value = calculatePriority(
        impactInput.value,
        urgencyInput.value
    );
}

impactInput.addEventListener("change", updatePriority);
urgencyInput.addEventListener("change", updatePriority);

// ============================================
// LOCAL STORAGE - TICKETS
// ============================================

function getTickets() {
    try {
        const tickets = JSON.parse(
            localStorage.getItem("nocTickets") || "[]"
        );

        return Array.isArray(tickets) ? tickets : [];

    } catch (error) {
        console.error("Unable to read tickets:", error);
        alert("Unable to read existing tickets.");
        return null;
    }
}

function saveTickets(tickets) {
    try {
        localStorage.setItem(
            "nocTickets",
            JSON.stringify(tickets)
        );

        return true;

    } catch (error) {
        console.error("Unable to save tickets:", error);
        alert("Unable to save ticket data.");
        return false;
    }
}

// ============================================
// LOAD ACTIVE ENGINEERS FROM USERS & ROLES
// ============================================

function loadEngineers() {
    if (!assignedEngineerInput) return;

    const selectedTeam = assignedTeamInput.value;

    assignedEngineerInput.innerHTML =
        '<option value="">Select Engineer</option>';

    if (!selectedTeam) return;

    let users = [];

    try {
        users = JSON.parse(
            localStorage.getItem("nocUsers") || "[]"
        );

        if (!Array.isArray(users)) users = [];

    } catch (error) {
        console.error("Unable to load users:", error);
        return;
    }

    const eligibleUsers = users.filter(user => {
        return (
            user.status === "Active" &&
            user.team === selectedTeam &&
            ["L1 Engineer", "L2 Engineer", "L3 Engineer"].includes(user.role)
        );
    });

    if (eligibleUsers.length === 0) {
        const option = document.createElement("option");

        option.value = "";
        option.textContent = "No active engineers in this team";

        assignedEngineerInput.appendChild(option);
        return;
    }

    eligibleUsers.forEach(user => {
        const option = document.createElement("option");

        option.value = user.name;

        option.textContent =
            user.name + " (" + user.employeeId + ")";

        assignedEngineerInput.appendChild(option);
    });
}

// ============================================
// AUTOMATIC TEAM ASSIGNMENT
// ============================================

categoryInput.addEventListener("change", function () {
    const category = categoryInput.value;

    if (category === "Service / Network") {
        assignedTeamInput.value = "L2 Net + Comp Team";

    } else if (category === "Infra - Temp / Humidity / Power") {
        assignedTeamInput.value = "L2 Infra Team";

    } else if (category === "Other Enquiry") {
        assignedTeamInput.value = "Sales Queue";

    } else {
        assignedTeamInput.value = "";
    }

    loadEngineers();
});

// Reload engineers if team is manually changed.
assignedTeamInput.addEventListener("change", loadEngineers);

// Load engineer list when page opens.
loadEngineers();

// ============================================
// GENERATE UNIQUE TICKET ID
// ============================================

function generateTicketId(tickets) {
    const numbers = tickets.map(ticket => {
        const match = String(ticket.id || "").match(/^NOC-(\d+)$/);

        return match ? Number(match[1]) : 0;
    });

    const nextNumber = Math.max(0, ...numbers) + 1;

    return "NOC-" + String(nextNumber).padStart(5, "0");
}

// ============================================
// NORMALIZE TEXT FOR DUPLICATE CHECK
// ============================================

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}

// ============================================
// FIND POSSIBLE DUPLICATE TICKETS
// ============================================

function findDuplicateTickets(newTicket, tickets) {
    const activeStatuses = [
        "New",
        "Assigned",
        "In Progress",
        "Pending"
    ];

    return tickets.filter(ticket => {
        if (ticket.archived) return false;

        const status = ticket.status || "New";

        if (!activeStatuses.includes(status)) return false;

        const sameCustomer =
            normalizeText(ticket.customer) ===
            normalizeText(newTicket.customer);

        const sameCategory =
            normalizeText(ticket.category) ===
            normalizeText(newTicket.category);

        const existingService =
            normalizeText(ticket.affectedService);

        const newService =
            normalizeText(newTicket.affectedService);

        const sameService =
            existingService && newService
                ? existingService === newService
                : false;

        const sameDescription =
            normalizeText(ticket.description) ===
            normalizeText(newTicket.description);

        return sameCustomer &&
            sameCategory &&
            (sameService || sameDescription);
    });
}

// ============================================
// ADD UPDATE TO EXISTING TICKET
// ============================================

function addUpdateToExistingTicket(
    existingTicket,
    newTicket,
    tickets
) {
    const now = new Date().toISOString();

    if (!Array.isArray(existingTicket.worklogs)) {
        existingTicket.worklogs = [];
    }

    if (!Array.isArray(existingTicket.history)) {
        existingTicket.history = [];
    }

    existingTicket.worklogs.push({
        type: "Customer Update",
        message: "Additional report received. " + newTicket.description,
        createdBy: "NOC Admin",
        createdAt: now
    });

    existingTicket.history.push({
        action: "Duplicate Report Updated",
        details:
            "Additional report received through " +
            newTicket.channel +
            ". Contact: " +
            (newTicket.contactPerson || "Not provided"),
        changedBy: "NOC Admin",
        changedAt: now
    });

    if (!saveTickets(tickets)) return;

    formMessage.style.color = "green";

    formMessage.textContent =
        "Update added successfully to existing ticket " +
        existingTicket.id +
        ". No new ticket was created.";

    ticketForm.reset();

    priorityInput.value = "";
    assignedTeamInput.value = "";

    if (assignedEngineerInput) {
        assignedEngineerInput.innerHTML =
            '<option value="">Select Engineer</option>';
    }
}

// ============================================
// FORM SUBMISSION
// ============================================

ticketForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const tickets = getTickets();

    if (tickets === null) return;

    const category = categoryInput.value;

    // Collect ticket details.
    const newTicket = {
        customer:
            document.getElementById("customer").value.trim(),

        contactPerson:
            document.getElementById("contactPerson").value.trim(),

        email:
            document.getElementById("email").value.trim(),

        mobile:
            document.getElementById("mobile").value.trim(),

        channel:
            document.getElementById("channel").value,

        location:
            document.getElementById("location").value.trim(),

        category: category,

        affectedService:
            document.getElementById("affectedService").value.trim(),

        impact: impactInput.value,

        urgency: urgencyInput.value,

        priority: priorityInput.value,

        assignedTeam: assignedTeamInput.value,

        assignedEngineer: assignedEngineerInput
            ? assignedEngineerInput.value
            : "",

        description:
            document.getElementById("description").value.trim(),

        status: "New",

        slaApplicable: category !== "Other Enquiry",

        createdAt: new Date().toISOString(),

        worklogs: [],

        history: []
    };

    // Validate priority.
    if (!newTicket.priority) {
        formMessage.style.color = "red";
        formMessage.textContent =
            "Please select Impact and Urgency.";
        return;
    }

    // Validate team.
    if (!newTicket.assignedTeam) {
        formMessage.style.color = "red";
        formMessage.textContent =
            "Please select a Category and Assigned Team.";
        return;
    }

    // Validate required information.
    if (
        !newTicket.customer ||
        !newTicket.contactPerson ||
        !newTicket.channel ||
        !newTicket.category ||
        !newTicket.description
    ) {
        formMessage.style.color = "red";
        formMessage.textContent =
            "Please fill in all required fields.";
        return;
    }

    // Validate engineer for engineer teams.
    if (
        ["L2 Net + Comp Team", "L2 Infra Team"].includes(newTicket.assignedTeam) &&
        !newTicket.assignedEngineer
    ) {
        formMessage.style.color = "red";
        formMessage.textContent =
            "Please select an active assigned engineer.";
        return;
    }

    // ========================================
    // DUPLICATE CHECK
    // ========================================

    const duplicates = findDuplicateTickets(newTicket, tickets);

    if (duplicates.length > 0) {
        const duplicate = duplicates[0];

        const confirmation = confirm(
            "POSSIBLE DUPLICATE TICKET FOUND!\n\n" +
            "Existing Ticket ID: " + duplicate.id + "\n" +
            "Customer: " + duplicate.customer + "\n" +
            "Category: " + duplicate.category + "\n" +
            "Affected Service: " + (duplicate.affectedService || "-") + "\n" +
            "Status: " + duplicate.status + "\n\n" +
            "Do you want to add this report as an update to " +
            duplicate.id + " instead of creating a new ticket?\n\n" +
            "Click OK to update the existing ticket.\n" +
            "Click Cancel to create a separate ticket."
        );

        if (confirmation) {
            addUpdateToExistingTicket(
                duplicate,
                newTicket,
                tickets
            );

            return;
        }
    }

    // ========================================
    // CREATE NEW TICKET
    // ========================================

    newTicket.id = generateTicketId(tickets);

    newTicket.history.push({
        action: "Ticket Created",
        details: "New ticket created through " + newTicket.channel,
        changedBy: "NOC Admin",
        changedAt: newTicket.createdAt
    });

    tickets.push(newTicket);

    if (!saveTickets(tickets)) return;

    formMessage.style.color = "green";

    formMessage.textContent =
        "Ticket created successfully! Ticket ID: " +
        newTicket.id;

    ticketForm.reset();

    priorityInput.value = "";
    assignedTeamInput.value = "";

    if (assignedEngineerInput) {
        assignedEngineerInput.innerHTML =
            '<option value="">Select Engineer</option>';
    }

    console.log("New Ticket Created:", newTicket);
});
