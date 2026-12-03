
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    addDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Check login
onAuthStateChanged(auth, function(user) {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    document.getElementById("userEmail").textContent =
        "Logged in as: " + user.email;

});

// Logout
window.logout = async function() {
    await signOut(auth);
    window.location.href = "login.html";
};

// Donate money
document.getElementById("moneyForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const name = document.getElementById("fullName").value.trim();
    const address = document.getElementById("address").value.trim();
    const amount = Number(document.getElementById("amount").value);

    if (!name || !address || amount <= 0) return;

    try {

        await addDoc(
            collection(db, "users", user.uid, "donations"),
            {
                name: name,
                address: address,
                email: user.email,
                amount: amount,
                createdAt: new Date()
            }
        );

        alert("Money donation submitted successfully!");
        this.reset();

    } catch (error) {
        alert("Donation failed: " + error.message);
    }

});

// Donate items
document.getElementById("itemForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const name = document.getElementById("itemFullName").value.trim();
    const address = document.getElementById("itemAddress").value.trim();
    const itemName = document.getElementById("itemName").value.trim();
    const quantity = Number(document.getElementById("quantity").value);

    if (!name || !address || !itemName || quantity <= 0) return;

    try {

        await addDoc(
            collection(db, "users", user.uid, "itemDonations"),
            {
                name: name,
                address: address,
                email: user.email,
                itemName: itemName,
                quantity: quantity,
                createdAt: new Date()
            }
        );

        alert("Item donation submitted successfully!");
        this.reset();

    } catch (error) {
        alert("Item donation failed: " + error.message);
    }

});
