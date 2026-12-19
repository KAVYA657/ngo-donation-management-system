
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

let totalUserDonations = 0;
// Load Recent Donations
async function loadRecentDonations() {

    const recentTable = document.getElementById("recentDonationsTable");

    if (!recentTable) return;

    try {
        const snapshot = await getDocs(
            collectionGroup(db, "donations")
        );

        let donations = [];

        snapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            const amount = Number(data.amount || 0);

            if (data.name && data.email && amount > 0) {
                donations.push({
                    name: data.name,
                    amount: amount,
                    date: data.createdAt
                });
            }
        });

        donations.sort(function(a, b) {
            return (b.date?.seconds || 0) - (a.date?.seconds || 0);
        });

        const table = document.createElement("table");

        const header = document.createElement("tr");

        ["Name", "Amount", "Date"].forEach(function(value) {
            const th = document.createElement("th");
            th.textContent = value;
            header.appendChild(th);
        });

        table.appendChild(header);

        donations.slice(0, 5).forEach(function(item) {
            const row = document.createElement("tr");

            const date = item.date?.toDate
                ? item.date.toDate().toLocaleDateString("en-IN")
                : "N/A";

            [item.name, "₹" + item.amount, date].forEach(function(value) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

        if (donations.length === 0) {
            recentTable.textContent = "No donations available yet.";
        } else {
            recentTable.replaceChildren(table);
        }

    } catch (error) {
        console.error("Recent donations error:", error);
        recentTable.textContent = "Unable to load recent donations.";
    }
}

// Load money donations
async function loadUserDonations() {

    const moneySnapshot = await getDocs(
        collectionGroup(db, "donations")
    );

    totalUserDonations = 0;

    moneySnapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const amount = Number(data.amount || 0);

        if (data.name && data.email && amount > 0) {
            totalUserDonations += amount;
        }
    });

    document.getElementById("dashboardDonations").textContent =
        "₹" + totalUserDonations;
}


// Load donated items
async function loadItemDonations() {

    const itemSnapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    const resourceTotals = {};

    itemSnapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const quantity = Number(data.quantity || 0);

        if (data.name && data.email && data.itemName && quantity > 0) {

            resourceTotals[data.itemName] =
                (resourceTotals[data.itemName] || 0) + quantity;
        }
    });

    let totalItems = 0;

    Object.entries(resourceTotals).forEach(function(entry) {
        totalItems += entry[1];
    });

    document.getElementById("dashboardInventory").textContent =
        totalItems;
  // Create Inventory Stock Distribution Chart
const canvas = document.getElementById("inventoryStockChart");

if (canvas && typeof Chart !== "undefined") {

    if (window.inventoryChartInstance) {
        window.inventoryChartInstance.destroy();
    }

    window.inventoryChartInstance = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: Object.keys(resourceTotals),
            datasets: [{
                data: Object.values(resourceTotals),
                backgroundColor: [
                    "#7651A8",
                    "#E5B84B",
                    "#54A69B",
                    "#D99A55",
                    "#9274C5"
                ],
                borderWidth: 2,
                borderColor: "#FFFFFF"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
    position: "bottom",
    labels: {
        font: {
            size: 13
        },
        padding: 15
    }
}
            }
        }
    });
}
}


// Check admin login and load dashboard data
onAuthStateChanged(auth, async function(user) {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    try {

        const adminSnapshot = await getDoc(
            doc(db, "admins", user.uid)
        );

        if (
            !adminSnapshot.exists() ||
            adminSnapshot.data().role !== "admin"
        ) {
            window.location.href = "user.html";
            return;
        }

        await loadUserDonations();
await loadItemDonations();
await loadRecentDonations();

        console.log("Admin dashboard loaded successfully!");

    } catch(error) {

        console.error("Dashboard loading error:", error);

        alert(
            "Unable to load dashboard records: " +
            error.message
        );
    }
});
