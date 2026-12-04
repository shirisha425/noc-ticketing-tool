
const form = document.getElementById("loginForm");

const userId = document.getElementById("userId");
const password = document.getElementById("password");
const message = document.getElementById("loginMessage");

const togglePassword = document.getElementById("togglePassword");
const rememberMe = document.getElementById("rememberMe");

// Show and hide password
togglePassword.addEventListener("click", function () {

    if (password.type === "password") {
        password.type = "text";
        togglePassword.textContent = "Hide";
    } else {
        password.type = "password";
        togglePassword.textContent = "Show";
    }

});

// Login validation
form.addEventListener("submit", function (event) {

    event.preventDefault();

    const enteredUser = userId.value.trim().toLowerCase();
    const enteredPassword = password.value;

    if (
        (enteredUser === "admin" ||
         enteredUser === "admin@noc.com") &&
        enteredPassword === "Admin@123"
    ) {

        sessionStorage.setItem("nocAdminLoggedIn", "true");

        if (rememberMe.checked) {
            localStorage.setItem("nocAdminRemembered", "true");
        } else {
            localStorage.removeItem("nocAdminRemembered");
        }

        message.style.color = "green";
        message.textContent = "Login successful!";

        setTimeout(function () {
            window.location.href = "dashboard.html";
        }, 500);

    } else {

        message.style.color = "red";
        message.textContent = "Invalid User ID or Password";

    }

});
