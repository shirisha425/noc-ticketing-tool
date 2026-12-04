
const STORAGE_KEY = "nocAssets";

let assets = [];
let selectedAssetId = null;

/* LOAD SAVED ASSETS */

function loadAssets() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        assets = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(assets)) {
            assets = [];
        }
    } catch (error) {
        console.error("Error loading assets:", error);
        assets = [];
    }

    renderAssets();
}

/* SAVE DATA */

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
}

/* OPEN ADD FORM */

function openAssetForm() {
    const modal = document.getElementById("assetFormModal");
    const form = document.getElementById("assetForm");
    const message = document.getElementById("assetFormMessage");

    if (!modal || !form) {
        console.error("Asset form modal or form not found.");
        return;
    }

    form.reset();
    message.textContent = "";
    modal.style.display = "flex";
}

/* CLOSE ADD FORM */

function closeAssetForm() {
    document.getElementById("assetFormModal").style.display = "none";
}

/* ADD ASSET */

function addAsset(event) {
    event.preventDefault();

    const name = document.getElementById("assetName").value.trim();
    const type = document.getElementById("assetType").value;
    const serial = document.getElementById("assetSerial").value.trim();
    const ip = document.getElementById("assetIP").value.trim();
    const location = document.getElementById("assetLocation").value.trim();
    const team = document.getElementById("assetTeam").value.trim();
    const manufacturer = document.getElementById("assetManufacturer").value.trim();
    const model = document.getElementById("assetModel").value.trim();
    const status = document.getElementById("assetStatus").value;
    const notes = document.getElementById("assetNotes").value.trim();

    const message = document.getElementById("assetFormMessage");

    if (!name || !type || !location || !team) {
        message.textContent = "Please fill all required fields.";
        return;
    }

    const newAsset = {
        id: "AST-" + Date.now().toString().slice(-7),
        name,
        type,
        serial,
        ip,
        location,
        team,
        manufacturer,
        model,
        status,
        notes
    };

    assets.push(newAsset);

    saveToStorage();
    renderAssets();
    closeAssetForm();

    alert("Asset added successfully!");
}

/* DISPLAY ASSETS */

function renderAssets() {
    const tbody = document.getElementById("assetTableBody");

    if (!tbody) return;

    const search = document.getElementById("assetSearch").value.toLowerCase().trim();
    const type = document.getElementById("assetTypeFilter").value;
    const status = document.getElementById("assetStatusFilter").value;

    const filtered = assets.filter(asset => {
        const matchesSearch =
            asset.name.toLowerCase().includes(search) ||
            asset.id.toLowerCase().includes(search) ||
            (asset.ip || "").toLowerCase().includes(search);

        const matchesType = !type || asset.type === type;
        const matchesStatus = !status || asset.status === status;

        return matchesSearch && matchesType && matchesStatus;
    });

    tbody.innerHTML = "";

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-message">
                    No assets found. Click "+ Add New Asset" to register one.
                </td>
            </tr>
        `;
    }

    filtered.forEach(asset => {
        let statusClass = "status-active";

        if (asset.status === "Under Maintenance") {
            statusClass = "status-maintenance";
        }

        if (asset.status === "Inactive") {
            statusClass = "status-inactive";
        }

        const row = document.createElement("tr");

        const values = [
            asset.id,
            asset.name,
            asset.type,
            asset.ip || "-",
            asset.location,
            asset.team
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "status " + statusClass;
        badge.textContent = asset.status;
        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.className = "view-btn";
        viewButton.textContent = "View";
        viewButton.addEventListener("click", () => viewAsset(asset.id));

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tbody.appendChild(row);
    });

    updateSummary();
}

/* UPDATE SUMMARY */

function updateSummary() {
    document.getElementById("totalAssets").textContent = assets.length;

    document.getElementById("activeAssets").textContent =
        assets.filter(a => a.status === "Active").length;

    document.getElementById("maintenanceAssets").textContent =
        assets.filter(a => a.status === "Under Maintenance").length;

    document.getElementById("inactiveAssets").textContent =
        assets.filter(a => a.status === "Inactive").length;
}

/* VIEW ASSET */

function viewAsset(id) {
    const asset = assets.find(a => a.id === id);

    if (!asset) return;

    selectedAssetId = id;

    const details = document.getElementById("assetDetails");

    details.replaceChildren();

    const fields = [
        ["Asset ID", asset.id],
        ["Asset Name", asset.name],
        ["Type", asset.type],
        ["Serial Number", asset.serial || "-"],
        ["IP Address", asset.ip || "-"],
        ["Location", asset.location],
        ["Assigned Team", asset.team],
        ["Manufacturer", asset.manufacturer || "-"],
        ["Model", asset.model || "-"],
        ["Status", asset.status],
        ["Notes", asset.notes || "-"]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";
        paragraph.append(strong, document.createTextNode(value));
        details.appendChild(paragraph);
    });

    document.getElementById("updateAssetStatus").value = asset.status;
    document.getElementById("assetDetailsModal").style.display = "flex";
}

/* CLOSE DETAILS */

function closeAssetDetails() {
    document.getElementById("assetDetailsModal").style.display = "none";
}

/* UPDATE STATUS */

function saveAssetUpdate() {
    const asset = assets.find(a => a.id === selectedAssetId);

    if (!asset) return;

    asset.status = document.getElementById("updateAssetStatus").value;

    saveToStorage();
    renderAssets();
    closeAssetDetails();

    alert("Asset status updated successfully.");
}

/* INITIALIZE PAGE */

document.addEventListener("DOMContentLoaded", () => {
    loadAssets();

    document.getElementById("assetForm").addEventListener("submit", addAsset);

    document.getElementById("assetSearch").addEventListener("input", renderAssets);

    document.getElementById("assetTypeFilter").addEventListener("change", renderAssets);

    document.getElementById("assetStatusFilter").addEventListener("change", renderAssets);

    document.getElementById("assetFormModal").addEventListener("click", event => {
        if (event.target.id === "assetFormModal") {
            closeAssetForm();
        }
    });

    document.getElementById("assetDetailsModal").addEventListener("click", event => {
        if (event.target.id === "assetDetailsModal") {
            closeAssetDetails();
        }
    });
});

/* MAKE FUNCTIONS AVAILABLE TO HTML */

window.openAssetForm = openAssetForm;
window.closeAssetForm = closeAssetForm;
window.closeAssetDetails = closeAssetDetails;
window.viewAsset = viewAsset;
window.saveAssetUpdate = saveAssetUpdate;
