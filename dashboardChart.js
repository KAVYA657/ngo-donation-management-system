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

let donationSnapshot = null;
let distributionSnapshot = null;
let inventoryChart = null;

function updateInventoryChart() {

    if (!donationSnapshot || !distributionSnapshot) return;

    const receivedItems = {};
    const distributedItems = {};

    donationSnapshot.forEach(function(item) {

        const data = item.data();

        if (data.status !== "Received") return;

        const name = data.itemName?.trim().toLowerCase();
        const quantity = Number(data.quantity) || 0;

        if (name && quantity > 0) {
            receivedItems[name] =
                (receivedItems[name] || 0) + quantity;
        }
    });

    distributionSnapshot.forEach(function(item) {

        const data = item.data();

        if (data.distributionType !== "Items") return;

        const name = data.itemName?.trim().toLowerCase();
        const quantity = Number(data.quantity) || 0;

        if (name && quantity > 0) {
            distributedItems[name] =
                (distributedItems[name] || 0) + quantity;
        }
    });

    let availableStock = 0;
    let totalDistributed = 0;

    Object.entries(receivedItems).forEach(function(entry) {

        const name = entry[0];
        const received = entry[1];
        const distributed = distributedItems[name] || 0;

        availableStock += Math.max(0, received - distributed);
        totalDistributed += distributed;
    });

    const canvas = document.getElementById("inventoryStockChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (inventoryChart) {
        inventoryChart.data.datasets[0].data = [
            availableStock,
            totalDistributed
        ];

        inventoryChart.update();
    } else {

        inventoryChart = new Chart(canvas, {
            type: "pie",

            data: {
                labels: [
                    "Available Stock",
                    "Distributed Stock"
                ],

                datasets: [{
                    data: [
                        availableStock,
                        totalDistributed
                    ],
                    backgroundColor: [
                        "#7651A8",
                        "#E5B84B"
                    ]
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}

onAuthStateChanged(auth, async function(user) {

    if (!user) return;

    try {

        const adminSnap = await getDoc(
            doc(db, "admins", user.uid)
        );

        if (!adminSnap.exists() ||
            adminSnap.data().role !== "admin") {
            return;
        }

        onSnapshot(
            collectionGroup(db, "itemDonations"),

            function(snapshot) {
                donationSnapshot = snapshot;
                updateInventoryChart();
            },

            function(error) {
                console.error("Donation chart error:", error);
            }
        );

        onSnapshot(
            collection(db, "distributions"),

            function(snapshot) {
                distributionSnapshot = snapshot;
                updateInventoryChart();
            },

            function(error) {
                console.error("Distribution chart error:", error);
            }
        );

    } catch(error) {
        console.error("Dashboard chart error:", error);
    }
});