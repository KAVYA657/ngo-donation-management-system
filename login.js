function login() {
    let username = document.getElementById("username").value;
    let password = document.getElementById("password").value;

    let savedUsername = localStorage.getItem("username");
    let savedPassword = localStorage.getItem("password");

    if (username === savedUsername && password === savedPassword &&
        savedUsername !== null) {

        alert("Login successful!");
        localStorage.setItem("isLoggedIn", "true");
        window.location.href = "./index.html";

    } else {
        alert("Invalid username or password!");
    }
}
