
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

        const resourceTotals = {};
        const distributedTotals = {};

        itemSnapshot.forEach(function(docSnap) {

            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

            if (data.name && data.email && data.itemName && quantity > 0) {
                totalItems += quantity;
            }

            // Count only received items
            if (
                data.status === "Received" &&
                data.itemName &&
                quantity > 0
            ) {
                const itemName = data.itemName.trim().toLowerCase();

                resourceTotals[itemName] =
                    (resourceTotals[itemName] || 0) + quantity;
            }
        });

        // Load distribution records
        const distributionSnapshot = await getDocs(
            collection(db, "distributions")
        );

        distributionSnapshot.forEach(function(docSnap) {

            const data = docSnap.data();

            if (
                data.distributionType === "Items" &&
                data.itemName &&
                Number(data.quantity) > 0
            ) {
                const itemName = data.itemName.trim().toLowerCase();

                distributedTotals[itemName] =
                    (distributedTotals[itemName] || 0) +
                    Number(data.quantity);
            }
        });

        // Display summary
        document.getElementById("reportDonations").textContent =
            "₹" + totalDonations;

        document.getElementById("reportInventory").textContent =
            totalItems + " items";

        // Create stock table
        const stockContainer =
            document.getElementById("reportStockTable");

        const table = document.createElement("table");

        const header = document.createElement("tr");

        ["Item Name", "Received", "Distributed", "Available Stock", "Status"]
        .forEach(function(value) {
            const th = document.createElement("th");
            th.textContent = value;
            header.appendChild(th);
        });

        table.appendChild(header);

        Object.entries(resourceTotals).forEach(function(entry) {

            const itemName = entry[0];
            const received = entry[1];

            const distributed = distributedTotals[itemName] || 0;
            const available = Math.max(0, received - distributed);

            let status = "";
            let statusColor = "";

            if (available <= 5) {
                status = "Low Stock";
                statusColor = "#DC2626";
            } else if (available <= 20) {
                status = "Medium Stock";
                statusColor = "#D97706";
            } else {
                status = "High Stock";
                statusColor = "#16A34A";
            }

            const row = document.createElement("tr");

            [
                itemName.toUpperCase(),
                received,
                distributed,
                available
            ].forEach(function(value) {

                const td = document.createElement("td");
                td.textContent = value;
                row.appendChild(td);

            });

            const statusCell = document.createElement("td");
            statusCell.textContent = status;
            statusCell.style.color = statusColor;
            statusCell.style.fontWeight = "bold";

            row.appendChild(statusCell);
            table.appendChild(row);
        });

        if (Object.keys(resourceTotals).length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.textContent = "No received inventory items available.";

            row.appendChild(cell);
            table.appendChild(row);
        }

        stockContainer.replaceChildren(table);

    } catch (error) {

        console.error(error);
        alert("Unable to load reports: " + error.message);
    }
});
