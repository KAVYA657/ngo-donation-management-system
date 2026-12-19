
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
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

        const snapshot = await getDocs(
            collectionGroup(db, "itemDonations")
        );

        const resourceTotals = {};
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

        let total = 0;

        snapshot.forEach(function(docSnap) {

            const data = docSnap.data();
            const quantity = Number(data.quantity || 0);

            if (data.name && data.email && data.itemName && quantity > 0) {

                if (data.status === "Received") {
                    total += quantity;

                    resourceTotals[data.itemName] =
                        (resourceTotals[data.itemName] || 0) + quantity;
                }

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

        totalItems.textContent = "Total Items: " + total;

        itemDonationTable.replaceChildren(table);

    } catch (error) {
        console.error(error);

        itemDonationTable.textContent =
            "Unable to load inventory. Please try again.";
    }

});
