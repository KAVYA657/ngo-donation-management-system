
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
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

        // Display report values
        document.getElementById("reportDonations").textContent =
            "₹" + totalDonations;

        document.getElementById("reportInventory").textContent =
            totalItems + " items";

    } catch (error) {

        console.error(error);
        alert("Unable to load reports: " + error.message);
    }
});
