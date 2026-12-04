
// =============================================
// NOC TICKETING TOOL - CHANGE REQUEST MANAGEMENT
// =============================================

const CHANGE_STORAGE_KEY = "nocChanges";

let changes = [];
let selectedChangeId = null;

// =============================================
// STORAGE FUNCTIONS
// =============================================

function loadChanges() {
    try {
        const stored = JSON.parse(
            localStorage.getItem(CHANGE_STORAGE_KEY) || "[]"
        );

        changes = Array.isArray(stored) ? stored : [];

        // Upgrade older records without deleting existing data
        changes = changes.map(change => ({
            ...change,
            relatedTicket: change.relatedTicket || "",
            impactAssessment: change.impactAssessment || "",
            validationPlan: change.validationPlan || "",
            remarks: Array.isArray(change.remarks) ? change.remarks : [],
            history: Array.isArray(change.history) ? change.history : []
        }));

        saveChanges();

    } catch (error) {
        console.error("Unable to load changes:", error);
        changes = [];
    }
}

function saveChanges() {
    localStorage.setItem(
        CHANGE_STORAGE_KEY,
        JSON.stringify(changes)
    );
}

// =============================================
// GENERATE CHANGE ID
// =============================================

function generateChangeId() {
    let highestNumber = 1000;

    changes.forEach(change => {
        const number = parseInt(
            String(change.id || "").replace("CHG-", ""),
            10
        );

        if (!isNaN(number) && number > highestNumber) {
            highestNumber = number;
        }
    });

    return "CHG-" + (highestNumber + 1);
}

// =============================================
// AUDIT HISTORY
// =============================================

function addChangeHistory(change, action, note = "") {
    change.history = change.history || [];

    change.history.push({
        action,
        note,
        date: new Date().toISOString(),
        user: "NOC Admin"
    });
}

// =============================================
// SUMMARY CARDS
// =============================================

function updateChangeSummary() {
    const total = changes.length;

    const pending = changes.filter(
        change => change.status === "Pending Approval"
    ).length;

    const approved = changes.filter(
        change => change.status === "Approved"
    ).length;

    const completed = changes.filter(
        change => change.status === "Completed"
    ).length;

    setChangeValue("totalChanges", total);
    setChangeValue("pendingChanges", pending);
    setChangeValue("approvedChanges", approved);
    setChangeValue("completedChanges", completed);
}

function setChangeValue(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

// =============================================
// STATUS BADGE CLASS
// =============================================

function getChangeStatusClass(status) {
    const classes = {
        "Draft": "status-draft",
        "Pending Approval": "status-pending",
        "Approved": "status-approved",
        "Rejected": "status-rejected",
        "In Progress": "status-progress",
        "Completed": "status-completed",
        "Cancelled": "status-cancelled"
    };

    return classes[status] || "";
}

// =============================================
// SAFE DATE FORMATTING
// =============================================

function formatChangeDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleString();
}

// =============================================
// RENDER CHANGE REQUEST TABLE
// =============================================

function renderChanges() {
    const tableBody = document.getElementById("changeTableBody");

    if (!tableBody) return;

    const searchText = (
        document.getElementById("changeSearch")?.value || ""
    ).toLowerCase().trim();

    const typeFilter =
        document.getElementById("changeTypeFilter")?.value || "";

    const statusFilter =
        document.getElementById("changeStatusFilter")?.value || "";

    const filteredChanges = changes.filter(change => {
        const matchesSearch =
            String(change.id || "").toLowerCase().includes(searchText) ||
            String(change.title || "").toLowerCase().includes(searchText);

        const matchesType =
            !typeFilter || change.changeType === typeFilter;

        const matchesStatus =
            !statusFilter || change.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
    });

    tableBody.textContent = "";

    if (filteredChanges.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 8;
        cell.textContent = "No change requests found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    filteredChanges.forEach(change => {
        const row = document.createElement("tr");

        const values = [
            change.id,
            change.title,
            change.changeType,
            change.risk,
            change.requestedBy,
            formatChangeDate(change.plannedStart),
            change.status
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 2 || index === 3 || index === 6) {
                const badge = document.createElement("span");

                badge.className = "change-badge";

                if (index === 2) {
                    badge.classList.add("change-type");
                }

                if (index === 3) {
                    badge.classList.add("change-risk");
                    badge.classList.add(
                        "risk-" + String(value || "").toLowerCase()
                    );
                }

                if (index === 6) {
                    badge.classList.add("change-status");
                    badge.classList.add(
                        getChangeStatusClass(value)
                    );
                }

                badge.textContent = value || "-";
                cell.appendChild(badge);

            } else {
                cell.textContent = value || "-";
            }

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.className = "change-action-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", () => {
            openChangeDetails(change.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });

    updateChangeSummary();
}

// =============================================
// OPEN AND CLOSE CREATE FORM
// =============================================

function openChangeForm() {
    const modal = document.getElementById("changeFormModal");

    if (modal) {
        modal.style.display = "block";
    }

    const message = document.getElementById("changeFormMessage");

    if (message) {
        message.textContent = "";
    }
}

function closeChangeForm() {
    const modal = document.getElementById("changeFormModal");

    if (modal) {
        modal.style.display = "none";
    }
}

// =============================================
// CREATE CHANGE REQUEST
// =============================================

document.getElementById("changeForm")
    ?.addEventListener("submit", function(event) {

        event.preventDefault();

        const getValue = id =>
            document.getElementById(id)?.value.trim() || "";

        const title = getValue("changeTitle");
        const changeType = getValue("changeType");
        const risk = getValue("changeRisk");
        const requestedBy = getValue("requestedBy");
        const assignedTeam = getValue("changeTeam");

        const relatedTicket = getValue("relatedTicket");

        const plannedStart = getValue("plannedStart");
        const plannedEnd = getValue("plannedEnd");

        const reason = getValue("changeReason");
        const impactAssessment = getValue("impactAssessment");
        const implementationPlan = getValue("implementationPlan");
        const backoutPlan = getValue("backoutPlan");
        const validationPlan = getValue("validationPlan");

        const message = document.getElementById("changeFormMessage");

        message.textContent = "";
        message.style.color = "red";

        if (
            !title ||
            !changeType ||
            !risk ||
            !requestedBy ||
            !assignedTeam ||
            !plannedStart ||
            !plannedEnd ||
            !reason ||
            !impactAssessment ||
            !implementationPlan ||
            !backoutPlan ||
            !validationPlan
        ) {
            message.textContent = "Please complete all required fields.";
            return;
        }

        const startDate = new Date(plannedStart);
        const endDate = new Date(plannedEnd);

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime())
        ) {
            message.textContent = "Please enter valid planned dates.";
            return;
        }

        if (endDate <= startDate) {
            message.textContent =
                "Planned end date must be after planned start date.";
            return;
        }

        const newChange = {
            id: generateChangeId(),

            title,
            changeType,
            risk,
            requestedBy,
            assignedTeam,
            relatedTicket,

            plannedStart: startDate.toISOString(),
            plannedEnd: endDate.toISOString(),

            reason,
            impactAssessment,
            implementationPlan,
            backoutPlan,
            validationPlan,

            status: "Pending Approval",

            remarks: [],
            history: [],

            createdAt: new Date().toISOString()
        };

        addChangeHistory(
            newChange,
            "Change Request Created",
            "Request submitted for approval."
        );

        changes.unshift(newChange);

        saveChanges();
        renderChanges();

        this.reset();

        message.style.color = "green";
        message.textContent =
            "Change request created successfully: " + newChange.id;

        setTimeout(() => {
            closeChangeForm();
        }, 1200);
    });

// =============================================
// DISPLAY CHANGE DETAILS
// =============================================

function addDetailField(container, label, value) {
    const paragraph = document.createElement("p");

    const strong = document.createElement("strong");
    strong.textContent = label + ": ";

    paragraph.appendChild(strong);
    paragraph.appendChild(
        document.createTextNode(String(value || "-"))
    );

    container.appendChild(paragraph);
}

function openChangeDetails(changeId) {
    const change = changes.find(
        item => item.id === changeId
    );

    if (!change) return;

    selectedChangeId = changeId;

    const details = document.getElementById("changeDetails");

    if (!details) return;

    details.textContent = "";

    const fields = [
        ["Change ID", change.id],
        ["Title", change.title],
        ["Change Type", change.changeType],
        ["Risk Level", change.risk],
        ["Requested By", change.requestedBy],
        ["Assigned Team", change.assignedTeam],
        ["Related Ticket", change.relatedTicket],
        ["Planned Start", formatChangeDate(change.plannedStart)],
        ["Planned End", formatChangeDate(change.plannedEnd)],
        ["Reason for Change", change.reason],
        ["Impact Assessment", change.impactAssessment],
        ["Implementation Plan", change.implementationPlan],
        ["Rollback Plan", change.backoutPlan],
        ["Validation Plan", change.validationPlan],
        ["Current Status", change.status],
        ["Created At", formatChangeDate(change.createdAt)],
        ["Approved At", formatChangeDate(change.approvedAt)],
        ["Completed At", formatChangeDate(change.completedAt)]
    ];

    fields.forEach(([label, value]) => {
        addDetailField(details, label, value);
    });

    const statusSelect =
        document.getElementById("updateChangeStatus");

    const remarksInput =
        document.getElementById("changeRemarks");

    if (statusSelect) {
        statusSelect.value = change.status;
    }

    if (remarksInput) {
        remarksInput.value = "";
    }

    renderChangeHistory(change);

    const modal = document.getElementById("changeDetailsModal");

    if (modal) {
        modal.style.display = "block";
    }
}

// =============================================
// CHANGE HISTORY
// =============================================

function renderChangeHistory(change) {
    const historyContainer =
        document.getElementById("changeHistory");

    if (!historyContainer) return;

    historyContainer.textContent = "";

    const history = [
        ...(change.history || []),
        ...(change.remarks || []).map(remark => ({
            action: "Remark Added",
            note: remark.note,
            date: remark.date,
            user: remark.user || "NOC Admin"
        }))
    ].sort((a, b) => new Date(a.date) - new Date(b.date));

    if (history.length === 0) {
        historyContainer.textContent = "No change history available.";
        return;
    }

    history.forEach(entry => {
        const item = document.createElement("div");

        item.className = "change-history-entry";

        const heading = document.createElement("strong");
        heading.textContent = entry.action || "Update";

        const date = document.createElement("p");
        date.textContent = formatChangeDate(entry.date);

        const note = document.createElement("p");
        note.textContent = entry.note || "-";

        const user = document.createElement("small");
        user.textContent = "Updated by: " + (entry.user || "NOC Admin");

        item.appendChild(heading);
        item.appendChild(date);
        item.appendChild(note);
        item.appendChild(user);

        historyContainer.appendChild(item);
    });
}

// =============================================
// CLOSE DETAILS MODAL
// =============================================

function closeChangeDetails() {
    const modal = document.getElementById("changeDetailsModal");

    if (modal) {
        modal.style.display = "none";
    }

    selectedChangeId = null;
}

// =============================================
// STATUS TRANSITION RULES
// =============================================

const allowedChangeTransitions = {
    "Draft": [
        "Pending Approval",
        "Cancelled"
    ],

    "Pending Approval": [
        "Approved",
        "Rejected",
        "Cancelled"
    ],

    "Approved": [
        "In Progress",
        "Cancelled"
    ],

    "Rejected": [],

    "In Progress": [
        "Completed",
        "Cancelled"
    ],

    "Completed": [],

    "Cancelled": []
};

// =============================================
// SAVE CHANGE UPDATE
// =============================================

function saveChangeUpdate() {
    const change = changes.find(
        item => item.id === selectedChangeId
    );

    if (!change) {
        alert("Change request not found.");
        return;
    }

    const newStatus =
        document.getElementById("updateChangeStatus").value;

    const remarks =
        document.getElementById("changeRemarks").value.trim();

    if (newStatus !== change.status) {
        const allowed =
            allowedChangeTransitions[change.status] || [];

        if (!allowed.includes(newStatus)) {
            alert(
                "This status transition is not allowed from " +
                change.status + "."
            );
            return;
        }

        if (!remarks) {
            alert("Please enter remarks for the status update.");
            return;
        }

        if (newStatus === "In Progress") {
            if (new Date() < new Date(change.plannedStart)) {
                alert(
                    "Implementation cannot start before the planned start date."
                );
                return;
            }
        }

        if (newStatus === "Completed") {
            if (new Date() < new Date(change.plannedStart)) {
                alert(
                    "The change cannot be completed before its planned start date."
                );
                return;
            }
        }

        const previousStatus = change.status;

        change.status = newStatus;

        addChangeHistory(
            change,
            "Status Changed",
            previousStatus + " → " + newStatus + ". " + remarks
        );

        if (newStatus === "Approved") {
            change.approvedAt = new Date().toISOString();
            change.approvedBy = "NOC Admin";
        }

        if (newStatus === "Rejected") {
            change.rejectedAt = new Date().toISOString();
            change.rejectedBy = "NOC Admin";
        }

        if (newStatus === "In Progress") {
            change.startedAt = new Date().toISOString();
        }

        if (newStatus === "Completed") {
            change.completedAt = new Date().toISOString();
        }

        if (newStatus === "Cancelled") {
            change.cancelledAt = new Date().toISOString();
        }

    } else if (remarks) {
        addChangeHistory(
            change,
            "Remark Added",
            remarks
        );
    } else {
        alert("Please change the status or enter remarks.");
        return;
    }

    if (remarks) {
        change.remarks.push({
            note: remarks,
            date: new Date().toISOString(),
            user: "NOC Admin"
        });
    }

    saveChanges();
    renderChanges();

    openChangeDetails(change.id);

    alert("Change request updated successfully.");
}

// =============================================
// SEARCH AND FILTERS
// =============================================

document.getElementById("changeSearch")
    ?.addEventListener("input", renderChanges);

document.getElementById("changeTypeFilter")
    ?.addEventListener("change", renderChanges);

document.getElementById("changeStatusFilter")
    ?.addEventListener("change", renderChanges);

// =============================================
// CLOSE MODALS WHEN CLICKING OUTSIDE
// =============================================

document.querySelectorAll(".change-modal")
    .forEach(modal => {
        modal.addEventListener("click", function(event) {
            if (event.target === modal) {
                modal.style.display = "none";

                if (modal.id === "changeDetailsModal") {
                    selectedChangeId = null;
                }
            }
        });
    });

// =============================================
// INITIALIZE CHANGE MANAGEMENT
// =============================================

loadChanges();
renderChanges();
