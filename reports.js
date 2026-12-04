
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    getDocs,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

onAuthStateChanged(auth, async function(user) {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    try {
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (!adminSnap.exists() || adminSnap.data().role !== "admin") {
            window.location.href = "user.html";
            return;
        }

        // Load money donations
        const moneySnapshot = await getDocs(
            collectionGroup(db, "donations")
        );

        let totalDonations = 0;

        moneySnapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            const amount = Number(data.amount || 0);

            if (data.name && data.email && amount > 0) {
                totalDonations += amount;
            }
        });

        // Load item donations
        const itemSnapshot = await getDocs(
            collectionGroup(db, "itemDonations")
        );

        let totalItems = 0;

        itemSnapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

            if (data.name && data.email && data.itemName && quantity > 0) {
                totalItems += quantity;
            }
        });

        // Load volunteers
        const volunteerSnapshot = await getDocs(
            collection(db, "users", user.uid, "volunteers")
        );

        // Load expenses
        const expenseSnapshot = await getDocs(
            collection(db, "users", user.uid, "expenses")
        );

        let totalExpenses = 0;

        expenseSnapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            totalExpenses += Number(data.amount || 0);
        });

        const balance = totalDonations - totalExpenses;

        // Display report values
        document.getElementById("reportDonations").textContent =
            "₹" + totalDonations;

        document.getElementById("reportInventory").textContent =
            totalItems + " items";

        document.getElementById("reportVolunteers").textContent =
            volunteerSnapshot.size + " volunteers";

        document.getElementById("reportExpenses").textContent =
            "₹" + totalExpenses;

        document.getElementById("reportBalance").textContent =
            "₹" + balance;

    } catch (error) {
        console.error(error);
        alert("Unable to load reports: " + error.message);
    }
});
