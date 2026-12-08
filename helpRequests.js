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
    updateDoc,
    runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Check admin and load requests
onAuthStateChanged(auth, async function(user) {

    if (!user) return;

    try {
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (!adminSnap.exists() ||
            adminSnap.data().role !== "admin") {
            return;
        }

        loadHelpRequests();

    } catch (error) {
        console.error("Admin verification failed:", error);
    }
});

// Load Help Requests
async function loadHelpRequests() {

    const container = document.getElementById("helpRequestsList");

    container.textContent = "Loading help requests...";

    try {
        const snapshot = await getDocs(
            collection(db, "helpRequests")
        );

        container.replaceChildren();

        if (snapshot.empty) {
            container.textContent = "No help requests received yet.";
            return;
        }
const availableItems = await getAvailableItems();
        snapshot.forEach(function(requestDoc) {

            const data = requestDoc.data();

            const card = document.createElement("div");
            card.className = "card";

            function addDetail(label, value) {
                const p = document.createElement("p");
                p.textContent = label + ": " + (value || "Not provided");
                card.appendChild(p);
            }

            const heading = document.createElement("h3");
            heading.textContent = data.applicantName || "Applicant";
            card.appendChild(heading);

            addDetail("Phone", data.phone);
            addDetail("Address", data.address);
            addDetail("Email", data.email);
            addDetail("Request Type", data.requestType);
            addDetail("Description", data.description);
            addDetail("Current Status", data.status);

            const label = document.createElement("label");
            label.textContent = "Update Status: ";
if (data.requestType === "Inventory") {

    const itemLabel = document.createElement("label");
    itemLabel.textContent = "Select Item: ";

    const itemSelect = document.createElement("select");

    const items = availableItems;

    items.forEach(function(item) {
        const option = document.createElement("option");

        option.value = item.itemName + "||" + item.unit;
        option.textContent =
            item.itemName + " - " +
            item.available + " " + item.unit;

        itemSelect.appendChild(option);
    });

    const quantityLabel = document.createElement("label");
    quantityLabel.textContent = "Quantity to Distribute: ";

    const quantityInput = document.createElement("input");
    quantityInput.type = "number";
    quantityInput.min = "1";
    quantityInput.placeholder = "Enter quantity";

    card.appendChild(itemLabel);
    card.appendChild(itemSelect);
    card.appendChild(quantityLabel);
    card.appendChild(quantityInput);
  const distributeButton = document.createElement("button");
distributeButton.textContent = "Distribute Items";

distributeButton.addEventListener("click", async function() {

    const selected = itemSelect.value.split("||");

    const itemName = selected[0];
    const unit = selected[1];
    const quantity = Number(quantityInput.value);

    try {
        await distributeItems(
            requestDoc.id,
            itemName,
            unit,
            quantity
        );

        alert("Items distributed successfully!");
        loadHelpRequests();

    } catch (error) {
        alert("Distribution failed: " + error.message);
    }
});

card.appendChild(distributeButton);
}
            const select = document.createElement("select");

            ["Pending", "Under Review", "Approved", "Rejected"]
                .forEach(function(status) {
                    const option = document.createElement("option");
                    option.value = status;
                    option.textContent = status;
                    select.appendChild(option);
                });

            select.value = data.status || "Pending";

            const button = document.createElement("button");
            button.textContent = "Save Status";

            button.addEventListener("click", async function() {

                try {
                    await updateDoc(
                        doc(db, "helpRequests", requestDoc.id),
                        { status: select.value }
                    );

                    alert("Request status updated!");
                    loadHelpRequests();

                } catch (error) {
                    alert("Error updating status: " + error.message);
                }
            });

            card.appendChild(label);
            card.appendChild(select);
            card.appendChild(button);

            container.appendChild(card);
        });

    } catch (error) {
        container.textContent =
            "Error loading requests: " + error.message;
    }
}
async function getAvailableItems() {

    const snapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    const totals = {};

    snapshot.forEach(function(itemDoc) {

        const data = itemDoc.data();

        if (data.status !== "Received") return;

        const itemName = data.itemName || "Unknown item";
        const unit = data.unit || "";
        const key = itemName + "||" + unit;

        if (!totals[key]) {
            totals[key] = {
                itemName: itemName,
                unit: unit,
                available: 0
            };
        }

        const quantity = Number(data.quantity) || 0;
        const distributed = Number(data.distributedQuantity) || 0;

        totals[key].available += Math.max(
            0,
            quantity - distributed
        );
    });

    return Object.values(totals).filter(function(item) {
        return item.available > 0;
    });
}
async function distributeItems(requestId, itemName, unit, quantity) {

    const requestRef = doc(db, "helpRequests", requestId);

    const donationsSnap = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    const donationRefs = donationsSnap.docs
        .filter(function(itemDoc) {
            const data = itemDoc.data();
            return data.status === "Received" &&
                data.itemName === itemName &&
                (data.unit || "") === unit;
        })
        .map(function(itemDoc) {
            return itemDoc.ref;
        });

    await runTransaction(db, async function(transaction) {

        const requestSnap = await transaction.get(requestRef);

        if (!requestSnap.exists()) {
            throw new Error("Help request not found.");
        }

        if (requestSnap.data().distribution) {
            throw new Error("Items have already been distributed.");
        }

        const donationSnaps = [];

        for (const donationRef of donationRefs) {
            donationSnaps.push(
                await transaction.get(donationRef)
            );
        }

        let remaining = Number(quantity);

        if (!Number.isFinite(remaining) || remaining <= 0) {
            throw new Error("Enter a valid quantity.");
        }

        const updates = [];

        donationSnaps.forEach(function(itemSnap) {

            if (!itemSnap.exists() || remaining <= 0) return;

            const data = itemSnap.data();

            if (data.status !== "Received") return;

            const donated = Number(data.quantity) || 0;
            const distributed = Number(data.distributedQuantity) || 0;
            const available = Math.max(0, donated - distributed);

            const take = Math.min(available, remaining);

            if (take > 0) {
                updates.push({
                    ref: itemSnap.ref,
                    quantity: distributed + take
                });

                remaining -= take;
            }
        });

        if (remaining > 0) {
            throw new Error("Not enough items available.");
        }

        updates.forEach(function(item) {
            transaction.update(item.ref, {
                distributedQuantity: item.quantity
            });
        });

        transaction.update(requestRef, {
            status: "Approved",
            distribution: {
                itemName: itemName,
                unit: unit,
                quantity: Number(quantity),
                distributedAt: new Date()
            }
        });
    });
}