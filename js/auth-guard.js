
// NOC LOGIN AUTHENTICATION GUARD

(function () {
    if (window.location.hostname.endsWith(".github.io")) {
        return;
    }

    const isLoggedIn =
        sessionStorage.getItem("nocAdminLoggedIn") === "true";

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    // Allow the login page without authentication
    if (currentPage === "admin-login.html") {
        return;
    }

    // Redirect users who are not logged in
    if (!isLoggedIn) {
        window.location.replace("admin-login.html");
    }
})();
