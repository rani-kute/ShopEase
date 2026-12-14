const API_BASE_URL = "https://shopease-backend-qmmb.onrender.com/api/accounts";


// SAVE LOGIN DATA
function saveLoginData(data) {

    const loggedInUser = {
        name: data.name || data.username,
        username: data.username,
        email: data.email
    };

    sessionStorage.setItem(
        "loggedInUser",
        JSON.stringify(loggedInUser)
    );

    localStorage.setItem("accessToken", data.access);
    localStorage.setItem("refreshToken", data.refresh);
}


// USER REGISTRATION
const registerForm = document.getElementById("register-form");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("register-name").value.trim();
        const username = document.getElementById("register-username").value.trim();
        const email = document.getElementById("register-email").value.trim().toLowerCase();
        const password = document.getElementById("register-password").value;

        if (!name || !username || !email || !password) {
            alert("Please fill all fields.");
            return;
        }

        try {

            const response = await fetch(
                `${API_BASE_URL}/register/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name,
                        username: username,
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                // Automatically login after registration
                saveLoginData(data);

                alert("Registration successful! Welcome " + data.username);

                window.location.href = "index.html";

            } else {

                const errors = Object.values(data)
                    .flat()
                    .join("\n");

                alert(errors || "Registration failed.");

            }

        } catch (error) {

            alert("Cannot connect to server. Please check your Django backend.");

            console.error(error);

        }

    });

}


// USER LOGIN
const loginForm = document.getElementById("login-form");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("login-email").value.trim().toLowerCase();
        const password = document.getElementById("login-password").value;

        try {

            const response = await fetch(
                `${API_BASE_URL}/login/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                saveLoginData(data);

                alert("Login successful! Welcome " + data.username);

                window.location.href = "index.html";

            } else {

                alert(data.error || "Invalid email or password.");

            }

        } catch (error) {

            alert("Cannot connect to server. Please check your Django backend.");

            console.error(error);

        }

    });

}