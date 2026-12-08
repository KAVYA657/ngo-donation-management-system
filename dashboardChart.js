import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    onSnapshot,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

let chart;
let inventoryChart;
let availableStock = 0;
let distributedStock = 0;

function updateInventoryChart() {
    const canvas = document.getElementById("inventoryStockChart");

    if (!canvas) return;

    if (inventoryChart) {
        inventoryChart.data.datasets[0].data = [
            availableStock,
            distributedStock
        ];
        inventoryChart.update();
        return;
    }

    inventoryChart = new Chart(canvas, {
        type: "pie",
        data: {
            labels: ["Available Stock", "Distributed Stock"],
            datasets: [{
                data: [availableStock, distributedStock],
                backgroundColor: ["#269B72", "#E6A044"]
            }]
        },
        options: {
            responsive: true
        }
    });
}
let totalDonations = 0;
let totalExpenses = 0;

function updateChart() {
    const canvas = document.getElementById("donationExpenseChart");

    if (!canvas) return;
const balanceElement = document.getElementById("dashboardBalance");

if (balanceElement) {
    balanceElement.textContent =
        "₹" + (totalDonations - totalExpenses).toLocaleString("en-IN");
}
    if (chart) {
        chart.data.datasets[0].data = [
            totalDonations,
            totalExpenses
        ];
        chart.update();
        return;
    }

    chart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: ["Donations", "Expenses"],
            datasets: [{
                label: "Amount (₹)",
                data: [totalDonations, totalExpenses],
                backgroundColor: ["#6c4ccf", "#e69b45"]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

onAuthStateChanged(auth, async function(user) {
    if (!user) return;

    try {
        const adminSnap = await getDoc(doc(db, "admins", user.uid));

        if (!adminSnap.exists() || adminSnap.data().role !== "admin") {
            return;
        }
onSnapshot(
    collectionGroup(db, "itemDonations"),
    function(snapshot) {
        availableStock = 0;
        distributedStock = 0;

        snapshot.forEach(function(item) {
            const data = item.data();

            if (data.status !== "Received") return;

            const quantity = Number(data.quantity) || 0;
            const distributed = Number(data.distributedQuantity) || 0;

            availableStock += Math.max(0, quantity - distributed);
            distributedStock += distributed;
        });

        updateInventoryChart();
    },
    function(error) {
        console.error("Inventory chart error:", error);
    }
);
        onSnapshot(
            collectionGroup(db, "donations"),
            function(snapshot) {
                totalDonations = 0;

                snapshot.forEach(function(item) {
                    const data = item.data();
                    const amount = Number(data.amount || 0);

                    if (data.name && data.email && amount > 0) {
                        totalDonations += amount;
                    }
                });

                updateChart();
            },
            function(error) {
                console.error("Donation chart error:", error);
            }
        );

        onSnapshot(
            collection(db, "users", user.uid, "expenses"),
            function(snapshot) {
                totalExpenses = 0;

                snapshot.forEach(function(item) {
                    totalExpenses += Number(item.data().amount || 0);
                });

                updateChart();
            },
            function(error) {
                console.error("Expense chart error:", error);
            }
        );

    } catch (error) {
        console.error("Chart error:", error);
    }
});
