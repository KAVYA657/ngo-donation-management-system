import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    getDocs,
    addDoc,
    doc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const distributionForm = document.getElementById("distributionForm");
const distributionRecords = document.getElementById("distributionRecords");

let isAdmin = false;

// Check admin login
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        isAdmin = false;
        distributionRecords.textContent = "Please log in as admin.";
        return;
    }

    try {
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (adminSnap.exists() && adminSnap.data().role === "admin") {
            isAdmin = true;
            loadDistributions();
        } else {
            isAdmin = false;
            distributionRecords.textContent = "Admin access required.";
        }
    } catch (error) {
        console.error(error);
        distributionRecords.textContent = "Unable to verify admin access.";
    }
});

// Calculate available item stock
async function getAvailableStock(itemName) {
    const donationSnapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    const distributionSnapshot = await getDocs(
        collection(db, "distributions")
    );

    let receivedQuantity = 0;
    let distributedQuantity = 0;

    const searchName = itemName.trim().toLowerCase();

    donationSnapshot.forEach((document) => {
        const data = document.data();

        if (
            data.status === "Received" &&
            data.itemName?.trim().toLowerCase() === searchName
        ) {
            receivedQuantity += Number(data.quantity) || 0;
        }
    });

    distributionSnapshot.forEach((document) => {
        const data = document.data();

        if (
            data.distributionType === "Items" &&
            data.itemName?.trim().toLowerCase() === searchName
        ) {
            distributedQuantity += Number(data.quantity) || 0;
        }
    });

    return receivedQuantity - distributedQuantity;
}

// Save new distribution
distributionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) {
        alert("Only admin can save distribution records.");
        return;
    }

    const ngoName = document.getElementById("ngoName").value.trim();
    const ngoContact = document.getElementById("ngoContact").value.trim();
    const distributionType = document.getElementById("distributionType").value;
    const distributionDate = document.getElementById("distributionDate").value;

    let amount = null;
    let itemName = null;
    let quantity = null;

    if (distributionType === "Money") {
        amount = Number(
            document.getElementById("distributionAmount").value
        );

        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Enter a valid distribution amount.");
            return;
        }
    } else if (distributionType === "Items") {
        itemName = document.getElementById("distributionItem").value.trim();
        quantity = Number(
            document.getElementById("distributionQuantity").value
        );

        if (!itemName || !Number.isInteger(quantity) || quantity <= 0) {
            alert("Enter a valid item name and quantity.");
            return;
        }

        try {
            const availableStock = await getAvailableStock(itemName);

            if (quantity > availableStock) {
                alert(
                    `Only ${availableStock} ${itemName} available in recorded stock.`
                );
                return;
            }
        } catch (error) {
            console.error(error);
            alert("Unable to check item stock. Please try again.");
            return;
        }
    } else {
        alert("Please select a distribution type.");
        return;
    }

    try {
        await addDoc(collection(db, "distributions"), {
            ngoName,
            ngoContact,
            distributionType,
            amount,
            itemName,
            quantity,
            distributionDate,
            createdAt: serverTimestamp()
        });

        alert("Distribution record saved successfully!");

        distributionForm.reset();
        loadDistributions();

    } catch (error) {
        console.error(error);
        alert("Error saving distribution record.");
    }
});

// Display distribution records
async function loadDistributions() {
    if (!isAdmin) return;

    distributionRecords.textContent = "Loading records...";

    try {
        const snapshot = await getDocs(
            collection(db, "distributions")
        );

        distributionRecords.replaceChildren();

        if (snapshot.empty) {
            distributionRecords.textContent = "No distribution records yet.";
            return;
        }

        const records = [];

        snapshot.forEach((document) => {
            records.push(document.data());
        });

        records.sort((a, b) =>
            (b.distributionDate || "").localeCompare(
                a.distributionDate || ""
            )
        );

        records.forEach((data) => {
            const card = document.createElement("div");
            card.className = "card";

            const heading = document.createElement("h3");
            heading.textContent = data.ngoName || "NGO";
            card.appendChild(heading);

            const details = document.createElement("p");

            if (data.distributionType === "Money") {
                details.textContent =
                    `Type: Money | Amount: ₹${data.amount}`;
            } else {
                details.textContent =
                    `Type: Items | Item: ${data.itemName} | Quantity: ${data.quantity}`;
            }

            card.appendChild(details);

            const contact = document.createElement("p");
            contact.textContent = `Contact: ${data.ngoContact || "Not provided"}`;
            card.appendChild(contact);

            const date = document.createElement("p");
            date.textContent = `Date: ${data.distributionDate || "Not provided"}`;
            card.appendChild(date);

            distributionRecords.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        distributionRecords.textContent = "Unable to load distribution records.";
    }
}