import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collectionGroup,
    getDocs,
    doc,
    getDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const totalItems = document.getElementById("totalItems");
const itemDonationTable = document.getElementById("itemDonationTable");
async function getVolunteers(user) {
    const snapshot = await getDocs(
        collection(db, "users", user.uid, "volunteers")
    );

    return snapshot.docs.map(function(docSnap) {
        return {
            id: docSnap.id,
            name: docSnap.data().name,
            phone: docSnap.data().phone
        };
    });
}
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
const volunteers = await getVolunteers(user);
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
    "Date",
    "Assign Volunteer",
    "Update Collection"
]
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

                if (data.status === "Received") {
    total += quantity;

    resourceTotals[data.itemName] =
        (resourceTotals[data.itemName] || 0) + quantity;
}

                const date = data.createdAt?.toDate
                    ? data.createdAt.toDate().toLocaleDateString()
                    : "";

                const row = document.createElement("tr");
[
    data.name,
    data.address || "",
    data.email,
    data.itemName,
    data.category || "Not specified",
    quantity,
    data.unit || "Pieces",
    data.status || "Pending Collection",
    date
].forEach(function(value) {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                const volunteerCell = document.createElement("td");

const volunteerSelect = document.createElement("select");

const defaultOption = document.createElement("option");
defaultOption.value = "";
defaultOption.textContent = "Select Volunteer";
volunteerSelect.appendChild(defaultOption);

volunteers.forEach(function(volunteer) {
    const option = document.createElement("option");
    option.value = volunteer.id;
    option.textContent = volunteer.name + " - " + volunteer.phone;
    volunteerSelect.appendChild(option);
});

volunteerCell.appendChild(volunteerSelect);
              volunteerSelect.value = data.volunteerId || "";

volunteerSelect.addEventListener("change", async function() {

    const selectedVolunteer = volunteers.find(function(volunteer) {
        return volunteer.id === volunteerSelect.value;
    });

    if (!selectedVolunteer) return;

    try {
        await updateDoc(docSnap.ref, {
            volunteerId: selectedVolunteer.id,
            volunteerName: selectedVolunteer.name,
            volunteerPhone: selectedVolunteer.phone,
            status: "Assigned"
        });

        alert("Volunteer assigned successfully!");

    } catch(error) {
        alert("Assignment failed: " + error.message);
    }
});
row.appendChild(volunteerCell);

const actionCell = document.createElement("td");

const statusSelect = document.createElement("select");

const statuses = [
    "Pending Collection",
    "Assigned",
    "Collected",
    "Received"
];

statuses.forEach(function(status) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    statusSelect.appendChild(option);
});

statusSelect.value = data.status || "Pending Collection";

statusSelect.addEventListener("change", async function() {
    try {
        await updateDoc(docSnap.ref, {
            status: statusSelect.value
        });

        alert("Collection status updated!");

    } catch(error) {
        alert("Status update failed: " + error.message);
    }
});

actionCell.appendChild(statusSelect);
row.appendChild(actionCell);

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