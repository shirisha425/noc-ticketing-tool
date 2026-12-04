
// ======================================
// NOC KNOWLEDGE BASE MANAGEMENT
// ======================================

const KB_STORAGE_KEY = "nocKnowledgeArticles";

// Get Articles
function getArticles() {
    return JSON.parse(localStorage.getItem(KB_STORAGE_KEY)) || [];
}

// Save Articles
function saveArticles(articles) {
    localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(articles));
}

// Generate Article ID
function generateArticleId(articles) {
    let highestNumber = 1000;

    articles.forEach(article => {
        const number = parseInt(article.id.replace("KB-", ""), 10);

        if (!isNaN(number) && number > highestNumber) {
            highestNumber = number;
        }
    });

    return "KB-" + (highestNumber + 1);
}

// Initialize Sample Articles
function initializeArticles() {
    let articles = getArticles();

    if (articles.length === 0) {
        articles = [
            {
                id: "KB-1001",
                title: "Router Connectivity Troubleshooting",
                category: "Router",
                keywords: "Router, Connectivity, Ping, Network",
                problem: "Router is not responding to network connectivity checks.",
                cause: "Possible causes include power failure, interface issues, cable problems or routing configuration errors.",
                steps: "1. Check router power and status LEDs.\n2. Verify physical cable connections.\n3. Check interface status.\n4. Test connectivity using ping.\n5. Review routing configuration and device logs.",
                solution: "Restore the physical connection or correct the interface or routing configuration after verifying the issue.",
                author: "NOC Team",
                status: "Published",
                views: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: "KB-1002",
                title: "High CPU Utilization on Server",
                category: "Server",
                keywords: "Server, CPU, Performance, Monitoring",
                problem: "Server CPU utilization remains unusually high.",
                cause: "A resource-intensive process, unexpected workload or background service may be consuming CPU resources.",
                steps: "1. Check current CPU utilization.\n2. Identify processes consuming high CPU.\n3. Review system logs.\n4. Check recent application or configuration changes.\n5. Escalate to the server team if required.",
                solution: "After identifying the cause, optimize or restart the affected service according to the approved procedure.",
                author: "Infrastructure Team",
                status: "Published",
                views: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: "KB-1003",
                title: "Network Interface Down",
                category: "Network",
                keywords: "Network, Interface, Port, Switch",
                problem: "A network interface or switch port is showing down status.",
                cause: "Possible causes include cable disconnection, port shutdown, hardware failure or configuration issues.",
                steps: "1. Identify the affected device and interface.\n2. Check physical connectivity.\n3. Verify interface administrative and operational status.\n4. Review device logs.\n5. Escalate to the responsible network team.",
                solution: "Restore connectivity or correct the interface configuration after confirming the root cause.",
                author: "NOC Team",
                status: "Draft",
                views: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];

        saveArticles(articles);
    }
}

// Create Article Form
const articleForm = document.getElementById("articleForm");

if (articleForm) {
    articleForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const articles = getArticles();

        const title = document.getElementById("articleTitle").value.trim();
        const category = document.getElementById("articleCategory").value;
        const keywords = document.getElementById("articleKeywords").value.trim();
        const problem = document.getElementById("articleProblem").value.trim();
        const cause = document.getElementById("articleCause").value.trim();
        const steps = document.getElementById("articleSteps").value.trim();
        const solution = document.getElementById("articleSolution").value.trim();
        const author = document.getElementById("articleAuthor").value.trim();
        const status = document.getElementById("articleStatus").value;

        const message = document.getElementById("articleFormMessage");

        if (!title || !category || !problem || !steps) {
            message.textContent = "Please complete all required fields.";
            return;
        }

        const newArticle = {
            id: generateArticleId(articles),
            title: title,
            category: category,
            keywords: keywords,
            problem: problem,
            cause: cause || "Not specified",
            steps: steps,
            solution: solution || "Not specified",
            author: author || "NOC Admin",
            status: status,
            views: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        articles.unshift(newArticle);

        saveArticles(articles);

        articleForm.reset();
        message.textContent = "";

        closeArticleForm();
        renderArticles();

        alert("Article saved successfully: " + newArticle.id);
    });
}

// Open Create Article Modal
function openArticleForm() {
    document.getElementById("articleFormModal").style.display = "flex";
}

// Close Create Article Modal
function closeArticleForm() {
    document.getElementById("articleFormModal").style.display = "none";
    document.getElementById("articleFormMessage").textContent = "";
}

// Close Article Details Modal
function closeArticleDetails() {
    document.getElementById("articleDetailsModal").style.display = "none";
}

// Render Articles Table
function renderArticles() {
    const tableBody = document.getElementById("articleTableBody");

    if (!tableBody) return;

    const articles = getArticles();

    const search = document.getElementById("articleSearch").value.toLowerCase();
    const categoryFilter = document.getElementById("articleCategoryFilter").value;
    const statusFilter = document.getElementById("articleStatusFilter").value;

    const filteredArticles = articles.filter(article => {
        const searchableText = [
            article.id,
            article.title,
            article.keywords,
            article.problem,
            article.steps,
            article.solution
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);

        const matchesCategory =
            !categoryFilter || article.category === categoryFilter;

        const matchesStatus =
            !statusFilter || article.status === statusFilter;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    tableBody.innerHTML = "";

    if (filteredArticles.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 8;
        cell.textContent = "No knowledge articles found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    filteredArticles.forEach(article => {
        const row = document.createElement("tr");

        const values = [
            article.id,
            article.title,
            article.category,
            article.author,
            article.status,
            article.views,
            new Date(article.updatedAt).toLocaleDateString()
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 4) {
                const badge = document.createElement("span");

                badge.className = "status-badge " +
                    (value === "Published" ? "status-published" : "status-draft");

                badge.textContent = value;

                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.className = "action-btn view-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", function() {
            viewArticle(article.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });

    updateArticleSummary(articles);
}

// Update Summary Cards
function updateArticleSummary(articles) {
    document.getElementById("totalArticles").textContent = articles.length;

    document.getElementById("publishedArticles").textContent =
        articles.filter(article => article.status === "Published").length;

    document.getElementById("draftArticles").textContent =
        articles.filter(article => article.status === "Draft").length;

    document.getElementById("totalViews").textContent =
        articles.reduce((total, article) => total + (Number(article.views) || 0), 0);
}

// View Article Details
function viewArticle(articleId) {
    const articles = getArticles();

    const article = articles.find(item => item.id === articleId);

    if (!article) return;

    // Increase article view count
    article.views = (Number(article.views) || 0) + 1;

    saveArticles(articles);

    const details = document.getElementById("articleDetails");

    details.innerHTML = "";

    const fields = [
        ["Article ID", article.id],
        ["Article Title", article.title],
        ["Category", article.category],
        ["Keywords", article.keywords || "Not provided"],
        ["Author", article.author],
        ["Status", article.status],
        ["Problem Description", article.problem],
        ["Possible Cause", article.cause],
        ["Troubleshooting Steps", article.steps],
        ["Solution", article.solution],
        ["Views", article.views],
        ["Last Updated", new Date(article.updatedAt).toLocaleString()]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(document.createTextNode(value || "Not provided"));

        details.appendChild(paragraph);
    });

    renderArticles();

    document.getElementById("articleDetailsModal").style.display = "flex";
}

// Search and Filter Events
document.getElementById("articleSearch").addEventListener("input", renderArticles);

document.getElementById("articleCategoryFilter").addEventListener("change", renderArticles);

document.getElementById("articleStatusFilter").addEventListener("change", renderArticles);

// Initialize Page
initializeArticles();
renderArticles();
