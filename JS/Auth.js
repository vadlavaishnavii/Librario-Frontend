const registerForm = document.getElementById("registerForm");
if (registerForm) {
    registerForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const name     = document.getElementById("name").value.trim();
        const email    = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirm  = document.getElementById("confirmPassword").value;
        const role     = document.getElementById("role").value;
        const err      = document.getElementById("errorMsg");
        err.innerText  = "";

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return (err.innerText = "Invalid email format.");
        if (password.length < 6)
            return (err.innerText = "Password must be at least 6 characters.");
        if (password !== confirm)
            return (err.innerText = "Passwords do not match.");

        fetch("http://localhost:8080/api/users/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password, role })
        })
        .then(r => r.json())
        .then(data => {
            if (data.error) return (err.innerText = data.error);
            localStorage.setItem("user", JSON.stringify(data));
            redirectByRole(data.role);
        })
        .catch(() => (err.innerText = "Registration failed. Is the server running?"));
    });
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const email    = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const err      = document.getElementById("loginError");
        if (err) err.innerText = "";

        fetch("http://localhost:8080/api/users/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        })
        .then(r => { if (!r.ok) throw new Error("Invalid credentials"); return r.json(); })
        .then(data => {
            // ── Check selected role chip matches actual role from backend ──
            const selectedRole = document.getElementById("selectedRole")?.value || "";
            if (selectedRole && data.role !== selectedRole) {
                if (err) err.innerText = `This account is not a ${selectedRole.toLowerCase()}. Please select the correct role.`;
                return;
            }
            localStorage.setItem("user", JSON.stringify(data));
            redirectByRole(data.role);
        })
        .catch(ex => { if (err) err.innerText = ex.message; else alert(ex.message); });
    });
}

// ── Redirect based on actual role from backend ────────────────────────────
function redirectByRole(role) {
    if (role === "ADMIN" || role === "LIBRARIAN") {
        window.location.href = "/librario-frontend/HTML/dashboard.html";
    } else {
        // MEMBER goes to books page for now (we'll build member dashboard later)
        window.location.href = "/librario-frontend/HTML/books.html";
    }
}

function logout() {
    localStorage.removeItem("user");
    window.location.href = "/librario-frontend/HTML/landing.html";
}