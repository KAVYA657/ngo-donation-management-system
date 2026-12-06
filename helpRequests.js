import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs,
    doc,
    getDoc,
    updateDoc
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
