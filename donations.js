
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

const totalAmount = document.getElementById("totalAmount");
const donationTable = document.getElementById("donationTable");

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
            collectionGroup(db, "donations")
        );

        let total = 0;

        const table = document.createElement("table");

        const header = document.createElement("tr");

        [
            "Name",
            "Address",
            "Email",
            "Amount",
            "Delete"
        ].forEach(function(item) {

            const th = document.createElement("th");
            th.textContent = item;
            header.appendChild(th);

        });

        table.appendChild(header);

        snapshot.forEach(function(docSnap) {

            const data = docSnap.data();
            const amount = Number(data.amount || 0);

            if (data.name && data.email && amount > 0) {

                total += amount;

                const row = document.createElement("tr");

                [
                    data.name,
                    data.address || "",
                    data.email,
                    "₹" + amount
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
                        "Are you sure you want to delete this donation record?"
                    );

                    if (!confirmDelete) return;

                    try {
                        await deleteDoc(docSnap.ref);

                        alert("Donation record deleted successfully!");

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

        totalAmount.textContent = "Total Donations: ₹" + total;

        donationTable.replaceChildren(table);

    } catch (error) {
        console.error(error);

        donationTable.textContent =
            "Unable to load donations. Please try again.";
    }

});
