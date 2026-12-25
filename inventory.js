import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    getDocs,
    doc,
    getDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const totalItems = document.getElementById("totalItems");
const itemDonationTable = document.getElementById("itemDonationTable");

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

        // Get received item donations
        const snapshot = await getDocs(
            collectionGroup(db, "itemDonations")
        );

        // Get distribution records
        const distributionSnapshot = await getDocs(
            collection(db, "distributions")
        );

        const resourceTotals = {};
        const distributedTotals = {};

        // Calculate received quantities
        snapshot.forEach(function(docSnap) {

            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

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

        // Calculate distributed quantities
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

        
// Calculate available stock
let total = 0;

const stockList = document.createElement("div");
stockList.className = "card";

const stockHeading = document.createElement("h3");
stockHeading.textContent = "Available Stock After Distribution";
stockList.appendChild(stockHeading);

// Create available stock table
const stockTable = document.createElement("table");
const stockHeader = document.createElement("tr");

["Item Name", "Received", "Distributed", "Available Stock"]
.forEach(function(value) {
    const th = document.createElement("th");
    th.textContent = value;
    stockHeader.appendChild(th);
});

stockTable.appendChild(stockHeader);

Object.entries(resourceTotals).forEach(function(entry) {

    const itemName = entry[0];
    const received = entry[1];

    const distributed = distributedTotals[itemName] || 0;
    const available = Math.max(0, received - distributed);

    total += available;

    const row = document.createElement("tr");

    [
        itemName.toUpperCase(),
        received,
        distributed,
        available
    ].forEach(function(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    stockTable.appendChild(row);

    if (distributed > received) {
        console.warn(
            "Stock discrepancy for " + itemName
        );
    }
});

if (Object.keys(resourceTotals).length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "No received items available.";
    row.appendChild(cell);
    stockTable.appendChild(row);
}

stockList.appendChild(stockTable);

totalItems.textContent = "Total Available Items: " + total;

// Display stock summary
itemDonationTable.parentNode.insertBefore(
    stockList,
    itemDonationTable.parentNode.firstChild
);

        // Create original donation records table
        const table = document.createElement("table");
        const header = document.createElement("tr");

        [
            "Name",
            "Address",
            "Email",
            "Item",
            "Category",
            "Quantity",
            "Unit",
            "Status",
            "Delete"
        ].forEach(function(item) {

            const th = document.createElement("th");
            th.textContent = item;
            header.appendChild(th);

        });

        table.appendChild(header);

        // Display donation records without changing them
        snapshot.forEach(function(docSnap) {

            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

            if (data.name && data.email && data.itemName && quantity > 0) {

                const row = document.createElement("tr");

                [
                    data.name,
                    data.address || "",
                    data.email,
                    data.itemName,
                    data.category || "Not specified",
                    quantity,
                    data.unit || "Pieces",
                    data.status || "Pending Collection"
                ].forEach(function(value) {

                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);

                });

                const deleteCell = document.createElement("td");

                const deleteButton = document.createElement("button");
                deleteButton.textContent = "🗑️";
                deleteButton.title = "Delete record";
                deleteButton.style.cursor = "pointer";
                deleteButton.style.border = "none";
                deleteButton.style.background = "transparent";
                deleteButton.style.fontSize = "18px";

                deleteButton.addEventListener("click", async function() {

                    const confirmDelete = confirm(
                        "Are you sure you want to delete this inventory record?"
                    );

                    if (!confirmDelete) return;

                    try {
                        await deleteDoc(docSnap.ref);

                        alert("Inventory record deleted successfully!");

                        window.location.reload();

                    } catch(error) {
                        alert("Unable to delete record: " + error.message);
                    }

                });

                deleteCell.appendChild(deleteButton);
                row.appendChild(deleteCell);

                table.appendChild(row);
            }

        });

        itemDonationTable.replaceChildren(table);

    } catch (error) {

        console.error(error);

        itemDonationTable.textContent =
            "Unable to load inventory. Please try again.";
    }

});