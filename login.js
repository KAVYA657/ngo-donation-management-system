
import { auth, db } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

let selectedRole = "donor";

// Select Donor or Admin
window.selectRole = function(role) {
    selectedRole = role;

    document.getElementById("donorTab").classList.toggle(
        "active", role === "donor"
    );

    document.getElementById("adminTab").classList.toggle(
        "active", role === "admin"
    );

    document.getElementById("loginButton").textContent =
        role === "admin" ? "Login as Admin" : "Login";

    document.getElementById("registerLink").style.display =
        role === "admin" ? "none" : "block";
};

// Login function
window.login = async function() {

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        alert("Please enter email and password!");
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        const user = userCredential.user;

        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        const isAdmin =
            adminSnap.exists() &&
            adminSnap.data().role === "admin";

        if (selectedRole === "admin") {

            if (!isAdmin) {
                await signOut(auth);
                alert("This account is not authorized as an admin.");
                return;
            }

            alert("Admin login successful!");
            window.location.href = "dashboard.html";

        } else {

            if (isAdmin) {
                await signOut(auth);
                alert("Please select Admin to log in with this account.");
                return;
            }

            alert("User login successful!");
            window.location.href = "user.html";
        }

    } catch (error) {
        alert("Login failed: " + error.message);
    }
};
