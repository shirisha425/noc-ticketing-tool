
// ======================================
// NOC PROBLEM MANAGEMENT & RCA
// ======================================

const PROBLEM_STORAGE_KEY = "nocProblems";

let selectedProblemId = null;

// ======================================
// STORAGE FUNCTIONS
// ======================================

function getProblems() {
    return JSON.parse(localStorage.getItem(PROBLEM_STORAGE_KEY)) || [];
}

function saveProblems(problems) {
    localStorage.setItem(PROBLEM_STORAGE_KEY, JSON.stringify(problems));
}

// ======================================
// GENERATE PROBLEM ID
// ======================================

function generateProblemId(problems) {
    let highestNumber = 1000;

    problems.forEach(problem => {
        const number = parseInt(
            (problem.id || "").replace("PRB-", ""),
            10
        );

        if (!isNaN(number) && number > highestNumber) {
            highestNumber = number;
        }
    });

    return "PRB-" + (highestNumber + 1);
}

// ======================================
// HISTORY FUNCTIONS
// ======================================

function addProblemHistory(problem, action, details) {
    if (!problem.history) {
        problem.history = [];
    }

    problem.history.unshift({
        action: action,
        details: details,
        date: new Date().toISOString(),
        user: "NOC Admin"
    });
}

// ======================================
// NORMALIZE OLD RECORDS
// ======================================

function normalizeProblems() {
    const problems = getProblems();
    let changed = false;

    problems.forEach(problem => {
        if (!problem.engineer) {
            problem.engineer = "Not assigned";
            changed = true;
        }

        if (!problem.service) {
            problem.service = "Not specified";
            changed = true;
        }

        if (!problem.workaround) {
            problem.workaround = "Not available";
            changed = true;
        }

        if (!problem.rootCause) {
            problem.rootCause = "";
            changed = true;
        }

        if (!problem.permanentSolution) {
            problem.permanentSolution = "";
            changed = true;
        }

        if (!Array.isArray(problem.remarks)) {
            problem.remarks = [];
            changed = true;
        }

        if (!Array.isArray(problem.history)) {
            problem.history = [];

            problem.remarks.forEach(remark => {
                problem.history.push({
                    action: "Investigation Update",
                    details: remark.text || "",
                    date: remark.date || problem.createdAt || new Date().toISOString(),
                    user: "NOC Admin"
                });
            });

            changed = true;
        }

        if (!problem.createdAt) {
            problem.createdAt = new Date().toISOString();
            changed = true;
        }
    });

    if (changed) {
        saveProblems(problems);
    }
}

// ======================================
// SAMPLE DATA
// ======================================

function initializeProblems() {
    let problems = getProblems();

    if (problems.length === 0) {
        problems = [
            {
                id: "PRB-1001",
                title: "Repeated Core Router Connectivity Failure",
                relatedRecord: "INC-1001",
                priority: "P1",
                team: "L2 Net + Comp Team",
                engineer: "Network Engineer",
                service: "Core Router",
                description: "Repeated connectivity failures reported on the core router.",
                workaround: "Traffic temporarily redirected through the backup link.",
                rootCause: "",
                permanentSolution: "",
                status: "Investigating",
                remarks: [
                    {
                        text: "Investigation started by NOC team.",
                        date: new Date().toISOString()
                    }
                ],
                history: [
                    {
                        action: "Problem Created",
                        details: "Sample problem record created.",
                        date: new Date().toISOString(),
                        user: "NOC Admin"
                    },
                    {
                        action: "Investigation Started",
                        details: "Investigation started by NOC team.",
                        date: new Date().toISOString(),
                        user: "NOC Admin"
                    }
                ],
                createdAt: new Date().toISOString()
            },
            {
                id: "PRB-1002",
                title: "Recurring High CPU Utilization",
                relatedRecord: "NOC-00002",
                priority: "P2",
                team: "L2 Infra Team",
                engineer: "Infrastructure Engineer",
                service: "Server Infrastructure",
                description: "Server CPU utilization repeatedly reaches a high level.",
                workaround: "Unnecessary background services temporarily stopped.",
                rootCause: "",
                permanentSolution: "",
                status: "Open",
                remarks: [],
                history: [
                    {
                        action: "Problem Created",
                        details: "Sample problem record created.",
                        date: new Date().toISOString(),
                        user: "NOC Admin"
                    }
                ],
                createdAt: new Date().toISOString()
            }
        ];

        saveProblems(problems);
    }
}

// ======================================
// CREATE PROBLEM
// ======================================

const problemForm = document.getElementById("problemForm");

if (problemForm) {
    problemForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const problems = getProblems();

        const title = document.getElementById("problemTitle").value.trim();
        const relatedRecord = document.getElementById("relatedRecord").value.trim();
        const priority = document.getElementById("problemPriority").value;
        const team = document.getElementById("problemTeam").value.trim();
        const engineer = document.getElementById("problemEngineer").value.trim();
        const service = document.getElementById("problemService").value.trim();
        const description = document.getElementById("problemDescription").value.trim();
        const workaround = document.getElementById("problemWorkaround").value.trim();

        const message = document.getElementById("problemFormMessage");

        if (!title || !priority || !team || !description) {
            message.textContent = "Please complete all required fields.";
            return;
        }

        const newProblem = {
            id: generateProblemId(problems),
            title: title,
            relatedRecord: relatedRecord || "Not linked",
            priority: priority,
            team: team,
            engineer: engineer || "Not assigned",
            service: service || "Not specified",
            description: description,
            workaround: workaround || "Not available",
            rootCause: "",
            permanentSolution: "",
            status: "Open",
            remarks: [],
            history: [],
            createdAt: new Date().toISOString()
        };

        addProblemHistory(
            newProblem,
            "Problem Created",
            "Problem record created."
        );

        problems.unshift(newProblem);

        saveProblems(problems);

        problemForm.reset();
        message.textContent = "";

        closeProblemForm();
        renderProblems();

        alert("Problem created successfully: " + newProblem.id);
    });
}

// ======================================
// MODAL FUNCTIONS
// ======================================

function openProblemForm() {
    document.getElementById("problemFormModal").style.display = "flex";
}

function closeProblemForm() {
    document.getElementById("problemFormModal").style.display = "none";

    const message = document.getElementById("problemFormMessage");

    if (message) {
        message.textContent = "";
    }
}

function closeProblemDetails() {
    document.getElementById("problemDetailsModal").style.display = "none";
    selectedProblemId = null;
}

// ======================================
// RENDER PROBLEM TABLE
// ======================================

function renderProblems() {
    const tableBody = document.getElementById("problemTableBody");

    if (!tableBody) return;

    const problems = getProblems();

    const search = document.getElementById("problemSearch").value
        .toLowerCase().trim();

    const priorityFilter = document.getElementById("problemPriorityFilter").value;
    const statusFilter = document.getElementById("problemStatusFilter").value;

    const filteredProblems = problems.filter(problem => {
        const matchesSearch =
            (problem.id || "").toLowerCase().includes(search) ||
            (problem.title || "").toLowerCase().includes(search) ||
            (problem.relatedRecord || "").toLowerCase().includes(search);

        const matchesPriority =
            !priorityFilter || problem.priority === priorityFilter;

        const matchesStatus =
            !statusFilter || problem.status === statusFilter;

        return matchesSearch && matchesPriority && matchesStatus;
    });

    tableBody.innerHTML = "";

    if (filteredProblems.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 8;
        cell.textContent = "No problem records found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    filteredProblems.forEach(problem => {
        const row = document.createElement("tr");

        const rootCauseStatus = problem.rootCause
            ? "Identified"
            : "Pending";

        const cells = [
            problem.id,
            problem.title,
            problem.relatedRecord,
            problem.priority,
            problem.team,
            rootCauseStatus,
            problem.status
        ];

        cells.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 3) {
                const badge = document.createElement("span");

                badge.className = "priority-badge priority-" + problem.priority;
                badge.textContent = value;

                cell.appendChild(badge);
            } else if (index === 5 || index === 6) {
                const badge = document.createElement("span");

                const statusClass = {
                    "Open": "status-open",
                    "Investigating": "status-investigating",
                    "Known Error": "status-known",
                    "Resolved": "status-resolved",
                    "Closed": "status-closed"
                };

                badge.className = "status-badge " +
                    (index === 5
                        ? (value === "Identified" ? "status-resolved" : "status-open")
                        : (statusClass[value] || "status-open"));

                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value || "-";
            }

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.className = "action-btn view-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", function() {
            viewProblem(problem.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });

    updateProblemSummary(problems);
}

// ======================================
// SUMMARY CARDS
// ======================================

function updateProblemSummary(problems) {
    document.getElementById("totalProblems").textContent = problems.length;

    document.getElementById("openProblems").textContent =
        problems.filter(problem => problem.status === "Open").length;

    document.getElementById("investigatingProblems").textContent =
        problems.filter(problem => problem.status === "Investigating").length;

    document.getElementById("resolvedProblems").textContent =
        problems.filter(problem =>
            problem.status === "Resolved" || problem.status === "Closed"
        ).length;
}

// ======================================
// DISPLAY PROBLEM DETAILS
// ======================================

function viewProblem(problemId) {
    const problems = getProblems();

    const problem = problems.find(item => item.id === problemId);

    if (!problem) return;

    selectedProblemId = problemId;

    const details = document.getElementById("problemDetails");
    details.innerHTML = "";

    const fields = [
        ["Problem ID", problem.id],
        ["Title", problem.title],
        ["Related Ticket / Incident", problem.relatedRecord],
        ["Priority", problem.priority],
        ["Assigned Team", problem.team],
        ["Assigned Engineer", problem.engineer],
        ["Affected Service / CI", problem.service],
        ["Description", problem.description],
        ["Temporary Workaround", problem.workaround],
        ["Root Cause Analysis", problem.rootCause || "Not identified yet"],
        ["Permanent Solution", problem.permanentSolution || "Not recorded"],
        ["Status", problem.status],
        ["Created Date", new Date(problem.createdAt).toLocaleString()]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(String(value || "-"))
        );

        details.appendChild(paragraph);
    });

    renderProblemHistory(problem);

    document.getElementById("updateProblemStatus").value = problem.status;
    document.getElementById("rootCause").value = problem.rootCause || "";
    document.getElementById("permanentSolution").value =
        problem.permanentSolution || "";
    document.getElementById("problemRemarks").value = "";

    document.getElementById("problemDetailsModal").style.display = "flex";
}

// ======================================
// INVESTIGATION HISTORY
// ======================================

function renderProblemHistory(problem) {
    const historyContainer = document.getElementById("problemHistory");

    if (!historyContainer) return;

    historyContainer.innerHTML = "";

    const history = problem.history || [];

    if (history.length === 0) {
        historyContainer.textContent = "No investigation history available.";
        return;
    }

    history.forEach(entry => {
        const item = document.createElement("div");
        item.className = "incident-history-entry";

        const heading = document.createElement("strong");
        heading.textContent = entry.action || "Update";

        const description = document.createElement("p");
        description.textContent = entry.details || "";

        const date = document.createElement("small");
        date.textContent =
            (entry.user || "NOC Admin") + " | " +
            new Date(entry.date).toLocaleString();

        item.appendChild(heading);
        item.appendChild(description);
        item.appendChild(date);

        historyContainer.appendChild(item);
    });
}

// ======================================
// SAVE RCA UPDATE
// ======================================

function saveProblemUpdate() {
    if (!selectedProblemId) return;

    const problems = getProblems();

    const problem = problems.find(item => item.id === selectedProblemId);

    if (!problem) return;

    const status = document.getElementById("updateProblemStatus").value;
    const rootCause = document.getElementById("rootCause").value.trim();
    const permanentSolution =
        document.getElementById("permanentSolution").value.trim();
    const remarks = document.getElementById("problemRemarks").value.trim();

    // Closed problems cannot be reopened
    if (problem.status === "Closed" && status !== "Closed") {
        alert("Closed problems cannot be reopened from this screen.");
        return;
    }

    // Closing is allowed only after resolution
    if (status === "Closed" && problem.status !== "Resolved" && problem.status !== "Closed") {
        alert("Please resolve the problem before closing it.");
        return;
    }

    // RCA required for Known Error, Resolved and Closed
    if (
        ["Known Error", "Resolved", "Closed"].includes(status) &&
        !rootCause
    ) {
        alert("Please enter the Root Cause Analysis before selecting this status.");
        return;
    }

    // Permanent solution required for Resolved and Closed
    if (
        ["Resolved", "Closed"].includes(status) &&
        !permanentSolution
    ) {
        alert("Please enter the Permanent Solution before resolving or closing.");
        return;
    }

    const oldStatus = problem.status;
    const oldRootCause = problem.rootCause || "";
    const oldSolution = problem.permanentSolution || "";

    if (oldStatus !== status) {
        addProblemHistory(
            problem,
            "Status Changed",
            oldStatus + " → " + status
        );
    }

    if (oldRootCause !== rootCause) {
        addProblemHistory(
            problem,
            "Root Cause Updated",
            rootCause || "Root cause cleared."
        );
    }

    if (oldSolution !== permanentSolution) {
        addProblemHistory(
            problem,
            "Permanent Solution Updated",
            permanentSolution || "Permanent solution cleared."
        );
    }

    if (remarks) {
        if (!problem.remarks) {
            problem.remarks = [];
        }

        problem.remarks.push({
            text: remarks,
            date: new Date().toISOString()
        });

        addProblemHistory(
            problem,
            "Investigation Remark",
            remarks
        );
    }

    problem.status = status;
    problem.rootCause = rootCause;
    problem.permanentSolution = permanentSolution;
    problem.updatedAt = new Date().toISOString();

    saveProblems(problems);

    viewProblem(problem.id);
    renderProblems();

    alert("Problem RCA updated successfully.");
}

// ======================================
// SEARCH AND FILTER EVENTS
// ======================================

document.getElementById("problemSearch")
    .addEventListener("input", renderProblems);

document.getElementById("problemPriorityFilter")
    .addEventListener("change", renderProblems);

document.getElementById("problemStatusFilter")
    .addEventListener("change", renderProblems);

// ======================================
// INITIALIZE PAGE
// ======================================

initializeProblems();
normalizeProblems();
renderProblems();
