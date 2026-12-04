
// NOC SYSTEM SETTINGS

const SETTINGS_KEY = "nocSystemSettings";

const defaultSettings = {
    companyName: "",
    applicationName: "NOC Ticketing Tool",
    adminEmail: "",
    ticketPrefix: "NOC",
    defaultPriority: "P3",
    timezone: "Asia/Kolkata",

    slaWarning1: 50,
    slaWarning2: 75,
    slaWarning3: 90,

    newTicketNotification: true,
    slaNotification: true,
    alarmNotification: true,
    incidentNotification: true
};

// Safely read settings
function getSettings() {
    try {
        const saved = localStorage.getItem(SETTINGS_KEY);

        if (!saved) {
            return { ...defaultSettings };
        }

        return {
            ...defaultSettings,
            ...JSON.parse(saved)
        };
    } catch (error) {
        console.error("Unable to read settings:", error);
        return { ...defaultSettings };
    }
}

// Save settings
function storeSettings(settings) {
    localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify(settings)
    );
}

// Display a message
function showSettingsMessage(elementId, message, type) {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.className = "settings-message " + type;
}

// Load saved values into forms
function loadSettings() {
    const settings = getSettings();

    const fields = [
        "companyName",
        "applicationName",
        "adminEmail",
        "ticketPrefix",
        "defaultPriority",
        "timezone",
        "slaWarning1",
        "slaWarning2",
        "slaWarning3"
    ];

    fields.forEach(function (field) {
        const element = document.getElementById(field);

        if (element) {
            element.value = settings[field];
        }
    });

    const checkboxes = [
        "newTicketNotification",
        "slaNotification",
        "alarmNotification",
        "incidentNotification"
    ];

    checkboxes.forEach(function (field) {
        const element = document.getElementById(field);

        if (element) {
            element.checked = settings[field];
        }
    });
}

// Save general settings
function saveGeneralSettings(event) {
    event.preventDefault();

    const settings = getSettings();

    settings.companyName =
        document.getElementById("companyName").value.trim();

    settings.applicationName =
        document.getElementById("applicationName").value.trim();

    settings.adminEmail =
        document.getElementById("adminEmail").value.trim();

    settings.ticketPrefix =
        document.getElementById("ticketPrefix").value.trim().toUpperCase();

    settings.defaultPriority =
        document.getElementById("defaultPriority").value;

    settings.timezone =
        document.getElementById("timezone").value;

    if (!settings.applicationName || !settings.ticketPrefix) {
        showSettingsMessage(
            "generalSettingsMessage",
            "Application name and ticket prefix are required.",
            "error"
        );
        return;
    }

    if (
        settings.adminEmail &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.adminEmail)
    ) {
        showSettingsMessage(
            "generalSettingsMessage",
            "Please enter a valid administrator email.",
            "error"
        );
        return;
    }

    storeSettings(settings);

    showSettingsMessage(
        "generalSettingsMessage",
        "General settings saved successfully.",
        "success"
    );
}

// Save SLA warning settings
function saveSLASettings(event) {
    event.preventDefault();

    const settings = getSettings();

    const warning1 = Number(
        document.getElementById("slaWarning1").value
    );

    const warning2 = Number(
        document.getElementById("slaWarning2").value
    );

    const warning3 = Number(
        document.getElementById("slaWarning3").value
    );

    if (
        !Number.isFinite(warning1) ||
        !Number.isFinite(warning2) ||
        !Number.isFinite(warning3) ||
        warning1 <= 0 ||
        warning1 >= warning2 ||
        warning2 >= warning3 ||
        warning3 >= 100
    ) {
        showSettingsMessage(
            "slaSettingsMessage",
            "Enter valid warning values in increasing order, below 100%.",
            "error"
        );
        return;
    }

    settings.slaWarning1 = warning1;
    settings.slaWarning2 = warning2;
    settings.slaWarning3 = warning3;

    storeSettings(settings);

    showSettingsMessage(
        "slaSettingsMessage",
        "SLA warning settings saved successfully.",
        "success"
    );
}

// Save notification preferences
function saveNotificationSettings(event) {
    event.preventDefault();

    const settings = getSettings();

    const checkboxes = [
        "newTicketNotification",
        "slaNotification",
        "alarmNotification",
        "incidentNotification"
    ];

    checkboxes.forEach(function (field) {
        settings[field] =
            document.getElementById(field).checked;
    });

    storeSettings(settings);

    showSettingsMessage(
        "notificationSettingsMessage",
        "Notification preferences saved successfully.",
        "success"
    );
}

// Reset all settings
function resetSettings() {
    const confirmed = confirm(
        "Are you sure you want to reset all settings to default values?"
    );

    if (!confirmed) return;

    storeSettings({ ...defaultSettings });

    loadSettings();

    showSettingsMessage(
        "generalSettingsMessage",
        "Settings have been reset to default values.",
        "success"
    );

    showSettingsMessage(
        "slaSettingsMessage",
        "SLA warning values have been reset.",
        "success"
    );

    showSettingsMessage(
        "notificationSettingsMessage",
        "Notification preferences have been reset.",
        "success"
    );
}

// Connect forms after page loads
document.addEventListener("DOMContentLoaded", function () {
    loadSettings();

    const generalForm =
        document.getElementById("generalSettingsForm");

    const slaForm =
        document.getElementById("slaSettingsForm");

    const notificationForm =
        document.getElementById("notificationSettingsForm");

    if (generalForm) {
        generalForm.addEventListener(
            "submit",
            saveGeneralSettings
        );
    }

    if (slaForm) {
        slaForm.addEventListener(
            "submit",
            saveSLASettings
        );
    }

    if (notificationForm) {
        notificationForm.addEventListener(
            "submit",
            saveNotificationSettings
        );
    }
});
