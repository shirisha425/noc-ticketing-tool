
// ======================================
// NOC USERS & ROLES MANAGEMENT
// ======================================

const USER_STORAGE_KEY = "nocUsers";

// Get Users Safely
function getUsers() {
    try {
        const users = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || "[]");
        return Array.isArray(users) ? users : [];
    } catch (error) {
        console.error("Unable to read user records:", error);
        return [];
    }
}

// Save Users
function saveUsers(users) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
}

// Initialize Sample Users
function initializeUsers() {
    let users = getUsers();

    if (users.length === 0) {
        users = [
            {
                id: "USR-1001",
                employeeId: "EMP001",
                name: "NOC Administrator",
                email: "admin@noc.com",
                contact: "9876543210",
                role: "Admin",
                team: "Management",
                status: "Active",
                createdAt: new Date().toISOString()
            },
            {
                id: "USR-1002",
                employeeId: "EMP002",
                name: "Network Engineer",
                email: "engineer@noc.com",
                contact: "9876543211",
                role: "L2 Engineer",
                team: "L2 Net + Comp Team",
                status: "Active",
                createdAt: new Date().toISOString()
            },
            {
                id: "USR-1003",
                employeeId: "EMP003",
                name: "Infrastructure Engineer",
                email: "infra@noc.com",
                contact: "9876543212",
                role: "L2 Engineer",
                team: "L2 Infra Team",
                status: "Inactive",
                createdAt: new Date().toISOString()
            },
            {
                id: "USR-1004",
                employeeId: "EMP004",
                name: "L1 Support Engineer",
                email: "support@noc.com",
                contact: "9876543213",
                role: "L1 Engineer",
                team: "L1 Support",
                status: "Active",
                createdAt: new Date().toISOString()
            }
        ];

        saveUsers(users);
    }
}

// Generate User Record ID
function generateUserId(users) {
    let highestNumber = 1000;

    users.forEach(user => {
        const number = parseInt(user.id.replace("USR-", ""), 10);

        if (!isNaN(number) && number > highestNumber) {
            highestNumber = number;
        }
    });

    return "USR-" + (highestNumber + 1);
}

// Open Add User Modal
function openUserForm() {
    document.getElementById("userFormModal").style.display = "flex";
}

// Close Add User Modal
function closeUserForm() {
    document.getElementById("userFormModal").style.display = "none";
    document.getElementById("userFormMessage").textContent = "";
}

// Close User Details Modal
function closeUserDetails() {
    document.getElementById("userDetailsModal").style.display = "none";
}

// Add New User
const userForm = document.getElementById("userForm");

if (userForm) {
    userForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const users = getUsers();

        const employeeId = document.getElementById("employeeId")
            .value.trim();

        const name = document.getElementById("userName")
            .value.trim();

        const email = document.getElementById("userEmail")
            .value.trim().toLowerCase();

        const contact = document.getElementById("userContact")
            .value.trim();

        const role = document.getElementById("userRole").value;
        const team = document.getElementById("userTeam").value;
        const status = document.getElementById("userStatus").value;

        const message = document.getElementById("userFormMessage");

        message.textContent = "";

        // Validate duplicate Employee ID
        const duplicateEmployee = users.some(user =>
            user.employeeId.toLowerCase() === employeeId.toLowerCase()
        );

        if (duplicateEmployee) {
            message.textContent = "Employee ID already exists.";
            return;
        }

        // Validate duplicate Email
        const duplicateEmail = users.some(user =>
            user.email.toLowerCase() === email
        );

        if (duplicateEmail) {
            message.textContent = "Email address already exists.";
            return;
        }

        // Validate Contact Number
        if (contact && !/^[0-9]{10}$/.test(contact)) {
            message.textContent = "Enter a valid 10-digit contact number.";
            return;
        }

        const newUser = {
            id: generateUserId(users),
            employeeId: employeeId,
            name: name,
            email: email,
            contact: contact,
            role: role,
            team: team,
            status: status,
            createdAt: new Date().toISOString()
        };

        users.unshift(newUser);

        saveUsers(users);

        userForm.reset();

        closeUserForm();
        renderUsers();

        alert("User added successfully!");
    });
}

// Render User Table
function renderUsers() {
    const tableBody = document.getElementById("userTableBody");

    if (!tableBody) return;

    const users = getUsers();

    const search = document.getElementById("userSearch")
        .value.toLowerCase().trim();

    const roleFilter = document.getElementById("userRoleFilter").value;
    const statusFilter = document.getElementById("userStatusFilter").value;

    const filteredUsers = users.filter(user => {
        const searchableText = [
            user.employeeId,
            user.name,
            user.email,
            user.contact,
            user.team,
            user.role
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesRole = !roleFilter || user.role === roleFilter;
        const matchesStatus = !statusFilter || user.status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });

    tableBody.innerHTML = "";

    if (filteredUsers.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 8;
        cell.textContent = "No users found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    filteredUsers.forEach(user => {
        const row = document.createElement("tr");

        const values = [
            user.employeeId,
            user.name,
            user.email,
            user.role,
            user.team,
            user.contact || "Not provided"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // Status Cell
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className = "user-status " +
            (user.status === "Active" ? "user-active" : "user-inactive");

        statusBadge.textContent = user.status;

        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // Action Cell
        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.className = "action-btn view-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", function() {
            viewUser(user.id);
        });

        actionCell.appendChild(viewButton);

        const toggleButton = document.createElement("button");
        toggleButton.className = "action-btn toggle-btn";
        toggleButton.textContent =
            user.status === "Active" ? "Deactivate" : "Activate";

        toggleButton.addEventListener("click", function() {
            toggleUserStatus(user.id);
        });

        actionCell.appendChild(toggleButton);

        row.appendChild(actionCell);
        tableBody.appendChild(row);
    });

    updateUserSummary(users);
}

// Update Summary Cards
function updateUserSummary(users) {
    document.getElementById("totalUsers").textContent = users.length;

    document.getElementById("activeUsers").textContent =
        users.filter(user => user.status === "Active").length;

    document.getElementById("inactiveUsers").textContent =
        users.filter(user => user.status === "Inactive").length;

    document.getElementById("adminUsers").textContent =
        users.filter(user => user.role === "Admin").length;
}

// View User Details
function viewUser(userId) {
    const users = getUsers();

    const user = users.find(item => item.id === userId);

    if (!user) return;

    const details = document.getElementById("userDetails");

    details.innerHTML = "";

    const fields = [
        ["Employee ID", user.employeeId],
        ["Employee Name", user.name],
        ["Email Address", user.email],
        ["Contact Number", user.contact || "Not provided"],
        ["Role", user.role],
        ["Assigned Team", user.team],
        ["Account Status", user.status],
        ["Created Date", new Date(user.createdAt).toLocaleString()]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(value || "Not provided")
        );

        details.appendChild(paragraph);
    });

    document.getElementById("userDetailsModal").style.display = "flex";
}

// Activate / Deactivate User
function toggleUserStatus(userId) {
    const users = getUsers();

    const user = users.find(item => item.id === userId);

    if (!user) return;

    const newStatus =
        user.status === "Active" ? "Inactive" : "Active";

    const confirmation = confirm(
        "Are you sure you want to " +
        newStatus.toLowerCase() +
        " this user?"
    );

    if (!confirmation) return;

    user.status = newStatus;

    saveUsers(users);

    renderUsers();

    alert("User status updated successfully.");
}

// Search and Filter Events
document.getElementById("userSearch").addEventListener("input", renderUsers);

document.getElementById("userRoleFilter").addEventListener("change", renderUsers);

document.getElementById("userStatusFilter").addEventListener("change", renderUsers);

// Initialize Page
initializeUsers();
renderUsers();
