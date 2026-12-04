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

const totalItems = document.getElementById("totalItems");
const inventoryList = document.getElementById("inventoryList");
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

        const snapshot = await getDocs(
            collectionGroup(db, "itemDonations")
        );

        const resourceTotals = {};
        const table = document.createElement("table");

        const header = document.createElement("tr");

        ["Name", "Address", "Email", "Item", "Quantity", "Date"]
            .forEach(function(item) {
                const th = document.createElement("th");
                th.textContent = item;
                header.appendChild(th);
            });

        table.appendChild(header);

        let total = 0;

        snapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

            if (data.name && data.email && data.itemName && quantity > 0) {

                resourceTotals[data.itemName] =
                    (resourceTotals[data.itemName] || 0) + quantity;

                total += quantity;

                const date = data.createdAt?.toDate
                    ? data.createdAt.toDate().toLocaleDateString()
                    : "";

                const row = document.createElement("tr");

                [
                    data.name,
                    data.address || "",
                    data.email,
                    data.itemName,
                    quantity,
                    date
                ].forEach(function(value) {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                table.appendChild(row);
            }
        });

        totalItems.textContent = "Total Items: " + total;

        inventoryList.replaceChildren();

        Object.entries(resourceTotals).forEach(function(entry) {
            const record = document.createElement("p");
            record.textContent = entry[0] + " - Quantity: " + entry[1];
            inventoryList.appendChild(record);
        });

        itemDonationTable.replaceChildren(table);

    } catch (error) {
        console.error(error);
        itemDonationTable.textContent =
            "Unable to load inventory. Please try again.";
    }
});